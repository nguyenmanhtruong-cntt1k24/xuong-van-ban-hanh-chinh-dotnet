using System.Text.Json;
using System.Text.Json.Nodes;
using VanBan;
using VanBan.Contracts;
using VanBan.Domain;
using VanBan.Entities;
using VanBan.Errors;
using VanBan.Repositories;
using VanBan.Services;

internal static class AdministrationRegression
{
    public static void Run(Action<bool, string> check)
    {
        var calls = new List<string>();
        var role = "quantri";
        var names = new List<string>();
        var item = JsonNode.Parse("""{"id":"TPL","cat":"Category","title":"Title","summary":"Summary","body":"Body","levels":["CV"],"preview":[],"tags":[],"units":["School"],"fieldRules":[]}""")!.AsObject();
        var row = new DocumentTemplate { Id = "TPL", ContentJson = item.ToJsonString(), Version = 2, IsActive = true };
        var account = new UserAccount { Id = 42, Role = role, IsActive = true, Username = "sample", ProfileHash = "profile" };
        var accounts = Stub<IAccountsRepository>.Make((method, _) => method.Name switch
        {
            "FindSessionAccount" => account,
            "LockRole" => Role(),
            _ => throw new Exception("Unexpected accounts call " + method.Name)
        });
        UserAccount Role() { calls.Add("role"); return new UserAccount { Id = 42, Role = role, IsActive = true }; }
        var catalog = Stub<ICatalogRepository>.Make((method, args) =>
        {
            calls.Add(method.Name);
            return method.Name switch
            {
                "LockTags" => new List<Tag>(), "LockUnits" => new List<OrganizationalUnit>(),
                "ListActiveUnitNames" => names, "ListTagNames" => new List<string>(),
                "EnsureUnit" => Ensure((string)args[0]!),
                _ => throw new Exception("Unexpected catalog call " + method.Name)
            };
        });
        int Ensure(string name) { names.Add(name); return 1; }
        var templates = Stub<ITemplatesRepository>.Make((method, _) =>
        {
            calls.Add(method.Name);
            return method.Name switch
            {
                "LockTemplate" => row, "LockId" => null,
                "ListHistory" => new List<TemplateHistoryEntry> { new(new TemplateVersion { Version = 2, ContentJson = "{\"custom\":{\"nested\":true}}", Action = "template", CreatedAt = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc) }, null) },
                "ListForExport" => new List<DocumentTemplate> { row },
                "Update" or "RecordVersion" or "InsertImported" or "RecordBaseline" => 1,
                _ => throw new Exception("Unexpected template call " + method.Name)
            };
        });
        var audit = Stub<IAuditRepository>.Make((method, _) => { calls.Add(method.Name); return 1; });
        var unit = Stub<IUnitOfWork>.Make((method, _) => method.Name switch
        {
            "get_Accounts" => accounts, "get_Catalog" => catalog, "get_Templates" => templates, "get_Audit" => audit,
            "Commit" or "Dispose" => Mark(method.Name),
            _ => throw new Exception("Unexpected unit call " + method.Name)
        });
        object? Mark(string name) { calls.Add(name); return null; }
        var service = new AdministrationService(Stub<IUnitOfWorkFactory>.Make((_, _) => unit));
        var context = new RequestContext(new string('a', 64), "42", "127.0.0.1");
        AdministrationRequest Command(string kind, bool expected = false, int? version = null) => new(kind, "TPL", null, "", "", "", "", null, null, null, expected, version, "", new JsonObject(), null);
        void Reject(Action action, BusinessError code, string name)
        {
            try { action(); } catch (BusinessException error) { check(error.Code == code, name); return; }
            throw new Exception("Expected rejection: " + name);
        }

        var history = service.Update(context, Command("history"));
        check(history.Saved && history.Versions is [{ Actor: "Hệ thống", Version: 2 }] && history.Versions[0].Item["custom"]?["nested"]?.GetValue<bool>() == true, "History handler preserves open content and actor fallback");
        check(calls.Contains("Commit") && !calls.Contains("LockTags"), "History commits successful read without mutation locks");
        calls.Clear();
        role = "bientap";
        Reject(() => service.Update(context, Command("edit-user")), BusinessError.Forbidden, "Account authorization precedes invalid numeric metadata");
        check(!calls.Contains("Commit") && !calls.Contains("LockTemplate"), "Rejected account operation neither writes nor commits");
        role = "quantri";
        foreach (var version in new int?[] { null, 1 })
        {
            calls.Clear();
            Reject(() => service.Update(context, Command("delete-template", true, version)), BusinessError.Validation, "Invalid or stale expected version rejects deletion");
            check(!calls.Contains("Update") && !calls.Contains("Commit"), "Version conflict stops before mutation and commit");
        }
        calls.Clear();
        var deleted = service.Update(context, Command("delete-template"));
        check(deleted.Saved && calls.IndexOf("LockTags") < calls.IndexOf("LockUnits") && calls.IndexOf("Update") < calls.IndexOf("RecordVersion") && calls.IndexOf("RecordVersion") < calls.IndexOf("Append") && calls.IndexOf("Append") < calls.IndexOf("Commit"), "Delete without expectedVersion retains lock, version, audit and commit order");

        var envelope = new JsonObject { ["format"] = 1, ["tags"] = new JsonArray(), ["templates"] = new JsonArray(new JsonObject { ["item"] = item.DeepClone(), ["order"] = 0, ["active"] = true, ["deleted"] = false }) };
        var parsed = Bundle.Read(envelope);
        check(parsed.Units is null && !Bundle.ToJson(parsed).ContainsKey("units"), "Bundle DTO roundtrip preserves omitted units");
        calls.Clear();
        var imported = Bundle.Import(unit, envelope);
        check(imported == new ContentImportResult(1, 0) && names.Contains("School") && calls.IndexOf("LockTags") < calls.IndexOf("LockUnits") && calls.Contains("RecordBaseline"), "Legacy bundle infers units and records imported baseline");
        envelope["units"] = new JsonArray();
        calls.Clear();
        Reject(() => Bundle.Import(unit, envelope), BusinessError.Validation, "Explicit empty bundle units rejects referenced unit");
        check(calls.Count == 0, "Invalid bundle is fully validated before repository operations");
        envelope["units"] = new JsonArray("School");
        calls.Clear();
        var exported = service.Update(context, Command("export-content"));
        var json = JsonSerializer.SerializeToNode(exported, new JsonSerializerOptions(JsonSerializerDefaults.Web))!.AsObject();
        check(json["saved"]!.GetValue<bool>() && json["bundle"]?["format"]?.GetValue<int>() == 1 && json["bundle"]?["templates"] is JsonArray, "Export handler preserves saved envelope and typed bundle wire contract");
    }
}
