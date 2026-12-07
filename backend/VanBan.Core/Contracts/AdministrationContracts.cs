using System.Text.Json.Nodes;
using System.Text.Json.Serialization;
namespace VanBan.Contracts;

public sealed record CatalogCount(int Id, string Name, int Count);
public sealed record Activity(int Id, string Action, string Target, string At, string Actor);
public sealed record AdministrationSnapshot(PublicAccount[] Users, List<JsonObject> Templates, List<JsonObject> Trash,
    CatalogCount[] Tags, IEnumerable<string> Units, CatalogCount[] UnitRecords, Activity[] Activities, string Role);

// A command has typed administrative metadata and an open template document patch.
// Optional numeric/boolean values remain nullable so validation still occurs after authorization.
public sealed record AdministrationRequest(string Kind, string TemplateId, int? RecordId, string Name,
    string Username, string Password, string Role, bool? Active, int? TargetId, int? Version,
    bool HasExpectedVersion, int? ExpectedVersion, string SourceId, JsonObject Content, JsonObject? Bundle)
{
    // Scalar validation remains deferred until the responsible handler has authorized the caller.
    internal int Integer(string key) => (key switch { "id" => RecordId, "targetId" => TargetId, "version" => Version, "expectedVersion" => ExpectedVersion, _ => null })
        ?? throw new BusinessException(BusinessError.Validation, $"Tr\u01b0\u1eddng {key} ph\u1ea3i l\u00e0 s\u1ed1 nguy\u00ean.");
    internal bool Boolean(string key) => Active ?? throw new BusinessException(BusinessError.Validation, $"Tr\u1ea1ng th\u00e1i {key} kh\u00f4ng h\u1ee3p l\u1ec7.");
    internal JsonObject ToData()
    {
        var data = (JsonObject)Content.DeepClone();
        data["kind"] = Kind;
        data["id"] = Kind is "create-user" or "edit-user" or "delete-user" or "user" or "create-tag" or "rename-tag" or "delete-tag" or "merge-tag" or "split-tag" or "create-unit" or "rename-unit" or "delete-unit"
            ? JsonValue.Create(RecordId) : JsonValue.Create(TemplateId);
        data["name"] = Name; data["username"] = Username; data["password"] = Password; data["role"] = Role;
        data["active"] = Active; data["targetId"] = TargetId; data["version"] = Version; data["sourceId"] = SourceId;
        if (HasExpectedVersion) data["expectedVersion"] = ExpectedVersion;
        data["bundle"] = Bundle?.DeepClone();
        return data;
    }
}
public sealed record AdministrationResult
{
    public bool Saved { get; init; } = true;
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] public JsonNode? Id { get; init; }
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] public ContentBundle? Bundle { get; init; }
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] public TemplateHistoryVersion[]? Versions { get; init; }
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] public int? Inserted { get; init; }
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] public int? Skipped { get; init; }
}
