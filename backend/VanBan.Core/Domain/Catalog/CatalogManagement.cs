using VanBan.Entities;
using VanBan.Repositories;
using System.Text.Json.Nodes;
using static VanBan.Domain.AdministrationAudit;
using static VanBan.Domain.CatalogManagement;
using static VanBan.Domain.TemplateManagement;

namespace VanBan.Domain;

public static class CatalogManagement
{
    public static List<Tag> LockTags(IUnitOfWork db) => db.Catalog.LockTags();
    public static List<OrganizationalUnit> LockUnits(IUnitOfWork db) => db.Catalog.LockUnits();
    public static List<string> SplitTags(IEnumerable<string> names) => names.SelectMany(n => n.Split(',')).Select(n => n.Trim()).Where(n => n.Length > 0).Select(n => char.ToUpperInvariant(n[0]) + n[1..]).Distinct(StringComparer.OrdinalIgnoreCase).ToList();
    public static List<string> EnsureTags(IUnitOfWork db, IEnumerable<string> names)
    {
        LockTags(db); var result = new List<string>();
        foreach (var name in names.Select(n => n.Trim()).Where(n => n.Length > 0).Distinct(StringComparer.OrdinalIgnoreCase))
        {
            J.Require(name.Length <= 40, "Tên thẻ tối đa 40 ký tự.");
            var row = db.Catalog.FindTagName(name);
            if (row is null) db.Catalog.InsertTag(name);
            result.Add(row ?? name);
        }
        return result.Distinct().ToList();
    }
    public static AdministrationResult ManageUnit(IUnitOfWork db, Account user, AdministrationRequest data)
    {
        var kind = data.Kind; Auth.Check(db, user, kind == "delete-unit"); LockTags(db); var rows = LockUnits(db); var name = kind == "delete-unit" ? "" : J.Text(data.Name, "name", 200); var id = kind == "create-unit" ? 0 : data.Integer("id");
        if (kind != "delete-unit") J.Require(db.Catalog.FindDuplicateUnit(name, id) is null, "Tên đơn vị đã tồn tại hoặc đã được gỡ. Hãy chọn tên khác.");
        if (kind == "create-unit") { var created = db.Catalog.InsertUnit(name); Audit(db, user, kind, name); return new AdministrationResult { Id = JsonValue.Create(created) }; }
        var old = rows.FirstOrDefault(r => r.Id == id && !r.IsDeleted); J.Require(old is not null, "Không tìm thấy đơn vị. Vui lòng tải lại danh sách.");
        Propagate(db, user, "units", old!.Name, kind == "rename-unit" ? name : null, kind);
        if (kind == "rename-unit") db.Catalog.RenameUnit(name, id); else db.Catalog.SoftDeleteUnit(id);
        Audit(db, user, kind, old!.Name + (name.Length > 0 ? " → " + name : "")); return new AdministrationResult();
    }
    public static AdministrationResult ManageTag(IUnitOfWork db, Account user, AdministrationRequest data)
    {
        var kind = data.Kind; Auth.Check(db, user, kind != "create-tag"); var rows = LockTags(db); LockUnits(db); var id = kind == "create-tag" ? 0 : data.Integer("id"); string? name = null;
        if (kind is "create-tag" or "rename-tag") { name = J.Text(data.Name, "name", 40); J.Require(!name.Contains(','), "Mỗi lần nhập một thẻ riêng, không dùng dấu phẩy."); J.Require(db.Catalog.FindDuplicateTag(name, id) is null, "Tên thẻ đã tồn tại."); }
        if (kind == "create-tag") { db.Catalog.InsertTag(name); Audit(db, user, kind, name!); return new AdministrationResult(); }
        var old = rows.FirstOrDefault(r => r.Id == id); J.Require(old is not null, "Không tìm thấy thẻ. Vui lòng tải lại danh sách.");
        if (kind == "merge-tag") {
            var targetId = data.Integer("targetId"); J.Require(targetId != id, "Chọn một thẻ khác để gộp.");
            var target = rows.FirstOrDefault(r => r.Id == targetId); J.Require(target is not null, "Không tìm thấy thẻ.");
            name = string.Join(", ", SplitTags([old!.Name, target!.Name]));
            J.Require(name.Length <= 40, "Tên thẻ gộp tối đa 40 ký tự.");
            EnsureTags(db, [name]);
            foreach (var r in db.Templates.LockAll()) {
                var item = JsonData.Object(r.ContentJson);
                if (!item.Strings("tags").Any(t => t == old.Name || t == target.Name)) continue;
                TagMembership.Merge(item, old.Name, target.Name, name);
                Write(db, user, r.Id, item, r.IsActive, r.IsDeleted, kind);
            }
            if (old.Name != name) db.Catalog.DeleteTag(id);
            if (target.Name != name) db.Catalog.DeleteTag(targetId);
            Audit(db, user, kind, old.Name + " + " + target.Name + " → " + name); return new AdministrationResult();
        }
        if (kind == "split-tag") {
            var names = SplitTags([old!.Name]); J.Require(names.Count > 1, "Thẻ này không có nhiều tên để tách.");
            EnsureTags(db, names);
            foreach (var r in db.Templates.LockAll()) {
                var item = JsonData.Object(r.ContentJson); if (!item.Strings("tags").Contains(old.Name)) continue;
                TagMembership.Split(item, old.Name);
                J.Require(item.Strings("tags").Count <= 12, "Tách thẻ sẽ khiến một mẫu vượt quá 12 thẻ. Hãy giảm số thẻ của mẫu trước.");
                item["tags"] = J.Array(EnsureTags(db, item.Strings("tags")));
                Write(db, user, r.Id, item, r.IsActive, r.IsDeleted, kind);
            }
            db.Catalog.DeleteTag(id); Audit(db, user, kind, old.Name); return new AdministrationResult();
        }
        Propagate(db, user, "tags", old!.Name, name, kind);
        if (kind == "rename-tag") db.Catalog.RenameTag(name, id); else db.Catalog.DeleteTag(id);
        Audit(db, user, kind, old!.Name + (name is not null ? " → " + name : "")); return new AdministrationResult();
    }
    internal static void Propagate(IUnitOfWork db, Account user, string field, string old, string? name, string action)
    {
        foreach (var r in db.Templates.LockAll())
        {
            var item = JsonData.Object(r.ContentJson); if (!item.ContainsKey(field) || !item.Strings(field).Contains(old)) continue;
            item[field] = J.Array(item.Strings(field).Select(t => t == old ? name : t).Where(t => t is not null).Select(t => t!).Distinct()); Write(db, user, r.Id, item, r.IsActive, r.IsDeleted, action);
        }
    }
}
