/* Công dụng file: Kiểm tra, nhập và xuất gói nội dung mẫu, thẻ và đơn vị; không phải bản sao tài khoản/bản nháp. */
using VanBan.Repositories;
using System.Text.Json.Nodes;

namespace VanBan.Domain;

public static class Bundle
{
    static readonly HashSet<string> Keys = ["id", "cat", "title", "summary", "body", "levels", "tools", "preview", "tags", "units", "fieldRules", "tagOrigins"];
    public static void Validate(JsonObject bundle)
    {
        J.Require(bundle.All(x => new[] { "format", "templates", "tags", "units" }.Contains(x.Key)) && bundle.Integer("format") == 1 && bundle["templates"] is JsonArray && bundle["tags"] is JsonArray, "Snapshot phải là gói nội dung phiên bản 1, không chứa tài khoản/bản nháp.");
        var tags = bundle.Strings("tags"); J.Require(tags.All(t => t.Length is >= 1 and <= 40 && t == t.Trim() && t.Split(',').All(part => part.Trim().Length > 0)), "Tên thẻ không hợp lệ.");
        var units = bundle.ContainsKey("units") ? bundle.Strings("units") : []; ValidateNames(units);
        var ids = new HashSet<string>();
        foreach (var row in (JsonArray)bundle["templates"]!)
        {
            J.Require(row is JsonObject r && r.Count == 4 && new[] { "item", "order", "active", "deleted" }.All(r.ContainsKey) && r["item"] is JsonObject, "Snapshot chỉ chứa nội dung mẫu, thứ tự và trạng thái.");
            var record = (JsonObject)row!; var item = (JsonObject)record["item"]!;
            J.Require(item.All(x => Keys.Contains(x.Key)) && ids.Add(Storage.Id(item.String("id"))), "Mã mẫu trùng hoặc mẫu chứa trường ngoài nội dung được phép.");
            J.Text(item, "title", 500); J.Text(item, "cat", 250); J.Text(item, "summary", 5000); J.Text(item, "body", 100000);
            record.Integer("order"); record.Boolean("active"); record.Boolean("deleted");
            var levels = item.Strings("levels"); J.Require(levels.Count > 0 && levels.All(Storage.Levels.Contains) && item["preview"] is JsonArray, "Bố cục hoặc vai trò sử dụng mẫu không hợp lệ.");
            Storage.ValidateBlocks(item["preview"]);
            var assignedTags = item.ContainsKey("tags") ? item.Strings("tags") : []; J.Require(assignedTags.Count <= 12 && assignedTags.All(tags.Contains), "Mẫu tham chiếu thẻ không có trong snapshot hoặc vượt 12 thẻ.");
            if (item.ContainsKey("tagOrigins"))
            {
                J.Require(item["tagOrigins"] is JsonObject, "Nguồn gốc thẻ không hợp lệ.");
                foreach (var (combined, origins) in (JsonObject)item["tagOrigins"]!)
                {
                    var parts = Management.SplitTags([combined]);
                    J.Require(assignedTags.Contains(combined) && origins is JsonArray a && a.Count is > 0 and <= 40 && a.All(n => n is JsonValue v && v.TryGetValue<string>(out var s) && s.Length is >= 1 and <= 40 && !s.Contains(',') && parts.Contains(s, StringComparer.OrdinalIgnoreCase)), "Nguồn gốc thẻ không hợp lệ.");
                }
            }
            var assignedUnits = item.ContainsKey("units") ? item.Strings("units") : []; ValidateNames(assignedUnits);
            J.Require(!bundle.ContainsKey("units") || assignedUnits.All(units.Contains), "Đơn vị của mẫu không có trong danh mục snapshot.");
            if (item.ContainsKey("fieldRules")) Storage.ValidateRules(item.String("body"), item["fieldRules"]);
        }
    }
    static void ValidateNames(List<string> names) => J.Require(names.Distinct().Count() == names.Count && names.All(n => n.Length is >= 1 and <= 200 && n == n.Trim()), "Danh mục đơn vị không hợp lệ.");
    public static ContentBundle Export(IUnitOfWork db)
    {
        var templates = new List<ContentBundleTemplate>();
        foreach (var row in db.Templates.ListForExport())
        {
            var source = JsonData.Object(row.ContentJson); var item = new JsonObject(); foreach (var (key, value) in source) if (Keys.Contains(key)) item[key] = value?.DeepClone();
            TagMembership.Prune(item);
            templates.Add(new ContentBundleTemplate(item, row.SortOrder, row.IsActive, row.IsDeleted));
        }
        var bundle = new ContentBundle(1, templates.ToArray(), db.Catalog.ListTagNames().ToArray(), Storage.Units(db).ToArray()); Validate(ToJson(bundle)); return bundle;
    }
    public static ContentImportResult Import(IUnitOfWork db, JsonObject bundle)
    {
        Validate(bundle); var content = ReadValidated(bundle); Management.EnsureTags(db, content.Tags); var records = Management.LockUnits(db);
        var units = (content.Units ?? []).Concat(content.Templates.SelectMany(r => r.Item.ContainsKey("units") ? r.Item.Strings("units") : [])).Distinct();
        foreach (var name in units)
        {
            var existing = records.FirstOrDefault(r => string.Equals(r.Name, name, StringComparison.OrdinalIgnoreCase));
            J.Require(existing is null || !existing.IsDeleted, "Snapshot tham chiếu đơn vị đã gỡ; không tự khôi phục đơn vị.");
            if (existing is null) db.Catalog.EnsureUnit(name);
        }
        var inserted = 0; var skipped = 0;
        foreach (var row in content.Templates)
        {
            var item = (JsonObject)row.Item.DeepClone(); var id = item.String("id");
            if (db.Templates.LockId(id) is not null) { skipped++; continue; }
            item["tags"] = J.Array(Management.EnsureTags(db, item.ContainsKey("tags") ? item.Strings("tags") : [])); item["units"] = J.Array(Storage.ValidateUnits(db, item));
            db.Templates.InsertImported(id, item.String("cat"), item.String("title"), item.ToJsonString(), row.Order, row.Active, row.Deleted);
            db.Templates.RecordBaseline(id); inserted++;
        }
        return new ContentImportResult(inserted, skipped);
    }
    static readonly System.Text.Json.JsonSerializerOptions JsonOptions = new(System.Text.Json.JsonSerializerDefaults.Web);
    public static JsonObject ToJson(ContentBundle bundle) => System.Text.Json.JsonSerializer.SerializeToNode(bundle, JsonOptions)!.AsObject();
    // Validate the original JSON first: omitted units and an explicitly empty list differ.
    public static ContentBundle Read(JsonObject bundle) { Validate(bundle); return ReadValidated(bundle); }
    static ContentBundle ReadValidated(JsonObject bundle) => new(bundle.Integer("format"),
        ((JsonArray)bundle["templates"]!).Select(node => { var row = (JsonObject)node!; return new ContentBundleTemplate((JsonObject)row["item"]!.DeepClone(), row.Integer("order"), row.Boolean("active"), row.Boolean("deleted")); }).ToArray(),
        bundle.Strings("tags").ToArray(), bundle.ContainsKey("units") ? bundle.Strings("units").ToArray() : null);

}
