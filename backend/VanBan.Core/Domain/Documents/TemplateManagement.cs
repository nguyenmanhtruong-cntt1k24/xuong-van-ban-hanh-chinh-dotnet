using VanBan.Entities;
using VanBan.Repositories;
using System.Text.Json.Nodes;
using static VanBan.Domain.AdministrationAudit;
using static VanBan.Domain.CatalogManagement;
using static VanBan.Domain.TemplateManagement;

namespace VanBan.Domain;

public static class TemplateManagement
{
    static readonly Dictionary<string, int> Fields = new() { ["title"] = 500, ["summary"] = 5000, ["body"] = 100000 };
    internal static DocumentTemplate Template(IUnitOfWork db, string id) => db.Templates.LockTemplate(id) ?? throw new BusinessException(BusinessError.Validation, "Không tìm thấy mẫu.");
    static void Content(IUnitOfWork db, JsonObject data)
    {
        foreach (var (key, max) in Fields) J.Text(data, key, max);
        data.Boolean("active");
        if (data.ContainsKey("fieldRules")) Storage.ValidateRules(data.String("body"), data["fieldRules"]);
        if (data.ContainsKey("tags")) { var tags = data.Strings("tags"); J.Require(tags.Count <= 12 && tags.All(t => t.Trim().Length is >= 1 and <= 40), "Tối đa 12 thẻ, mỗi thẻ từ 1 đến 40 ký tự."); }
        if (data.ContainsKey("units")) Storage.ValidateUnits(db, data);
        if (data.ContainsKey("levels")) { var levels = data.Strings("levels"); J.Require(levels.Count > 0 && levels.All(Storage.Levels.Contains), "Chọn ít nhất một vai trò sử dụng mẫu hợp lệ."); }
        if (data.ContainsKey("cat")) J.Text(data, "cat", 250);
        if (data.ContainsKey("preview")) Storage.ValidateBlocks(data["preview"]);
    }
    public static void Write(IUnitOfWork db, Account user, string id, JsonObject item, bool active, bool deleted, string action)
    {
        TagMembership.Prune(item);
        db.Templates.Update(item.String("title"), item.String("cat", "Chưa phân loại"), item.ToJsonString(), active, deleted, id); Record(db, user, id, action);
    }
    public static AdministrationResult Update(IUnitOfWork db, Account user, JsonObject data)
    {
        var kind = data.String("kind");
        var id = Storage.Id(data.String("id"));
        if (kind == "history")
        {
            Template(db, id);
            return new AdministrationResult { Versions = db.Templates.ListHistory(id).Select(r => new TemplateHistoryVersion(r.Version.Version, JsonData.Object(r.Version.ContentJson), r.Version.IsActive, r.Version.IsDeleted, JsonData.Iso(r.Version.CreatedAt), r.ActorName ?? "Hệ thống", r.Version.Action)).ToArray() };
        }
        LockTags(db); LockUnits(db);
        if (kind is "create-template" or "duplicate-template")
        {
            JsonObject item; bool active;
            if (kind == "duplicate-template")
            {
                var source = Template(db, Storage.Id(data.String("sourceId"))); J.Require(!source.IsDeleted, "Không thể nhân bản mẫu trong thùng rác.");
                item = JsonData.Object(source.ContentJson); item["units"] = J.Array((item["units"] is JsonArray ? item.Strings("units") : []).Where(Storage.Units(db).Contains));
                var title = item.String("title"); item["title"] = title[..Math.Min(490, title.Length)] + " (bản sao)"; active = false;
            }
            else
            {
                Content(db, data); item = new JsonObject(); foreach (var key in Fields.Keys) item[key] = key == "body" ? data.String(key) : data.String(key).Trim();
                item["cat"] = data.ContainsKey("cat") ? data.String("cat").Trim() : "Chưa phân loại"; item["fieldRules"] = data["fieldRules"]?.DeepClone() ?? new JsonArray(); item["levels"] = data["levels"]?.DeepClone() ?? J.Array(Storage.Levels); item["tools"] = "Claude · ChatGPT · Gemini"; item["preview"] = data["preview"]?.DeepClone() ?? new JsonArray(); item["tags"] = J.Array(EnsureTags(db, data.ContainsKey("tags") ? data.Strings("tags") : [])); item["units"] = J.Array(Storage.ValidateUnits(db, data)); active = data.Boolean("active");
            }
            item["id"] = id;
            J.Require(db.Templates.LockId(id) is null, "Mã mẫu đã tồn tại, kể cả trong thùng rác. Hãy chọn mã khác.");
            db.Templates.Insert(id, item.String("cat"), item.String("title"), item.ToJsonString(), active); Record(db, user, id, kind); return new AdministrationResult { Id = JsonValue.Create(id) };
        }
        var row = Template(db, id); var current = JsonData.Object(row.ContentJson); var deleted = row.IsDeleted; var version = row.Version;
        if (data.ContainsKey("expectedVersion")) J.Require(data.Integer("expectedVersion") == version, "Mẫu đã được người khác cập nhật. Hãy tải lại dữ liệu trước khi lưu.");
        if (kind == "restore-template") { J.Require(deleted, "Mẫu không nằm trong thùng rác."); Write(db, user, id, current, false, false, kind); return new AdministrationResult(); }
        J.Require(!deleted, "Mẫu đã nằm trong thùng rác. Hãy khôi phục trước.");
        if (kind == "delete-template") Write(db, user, id, current, false, true, kind);
        else if (kind == "restore-version")
        {
            var saved = db.Templates.FindVersion(id, data.Integer("version")); J.Require(saved is not null, "Không tìm thấy phiên bản.");
            current = JsonData.Object(saved!.ContentJson); current["tags"] = J.Array(EnsureTags(db, current.ContainsKey("tags") ? current.Strings("tags") : [])); current["units"] = J.Array((current.ContainsKey("units") ? current.Strings("units") : []).Where(Storage.Units(db).Contains)); Write(db, user, id, current, false, false, kind);
        }
        else if (kind == "template")
        {
            Content(db, data);
            if (data.ContainsKey("fieldRules")) current["fieldRules"] = data["fieldRules"]?.DeepClone(); else if (data.String("body") != current.String("body")) current["fieldRules"] = new JsonArray();
            foreach (var key in Fields.Keys) current[key] = key == "body" ? data.String(key) : data.String(key).Trim();
            if (data.ContainsKey("tags")) current["tags"] = J.Array(EnsureTags(db, data.Strings("tags")));
            if (data.ContainsKey("levels")) current["levels"] = J.Array(data.Strings("levels").Distinct());
            if (data.ContainsKey("units")) current["units"] = J.Array(Storage.ValidateUnits(db, data));
            if (data.ContainsKey("cat")) current["cat"] = data.String("cat").Trim();
            if (data.ContainsKey("preview")) current["preview"] = data["preview"]?.DeepClone();
            Write(db, user, id, current, data.Boolean("active"), false, kind);
        }
        else throw new BusinessException(BusinessError.Validation, "Thao tác quản lý không hợp lệ.");
        return new AdministrationResult();
    }
}
