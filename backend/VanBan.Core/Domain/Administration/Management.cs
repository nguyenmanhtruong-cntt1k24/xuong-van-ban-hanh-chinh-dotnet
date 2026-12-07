using VanBan.Entities;
using VanBan.Repositories;
using System.Text.Json.Nodes;
using static VanBan.Domain.AdministrationAudit;
using static VanBan.Domain.CatalogManagement;
using static VanBan.Domain.TemplateManagement;

namespace VanBan.Domain;

public static class Management
{
    public static AdministrationSnapshot Snapshot(IUnitOfWork db, Account user) => AdministrationQueries.Snapshot(db, user);
    public static AdministrationResult Update(IUnitOfWork db, Account user, AdministrationRequest request)
    {
        var data = request.ToData();
        var kind = data.String("kind");
        if (kind is "create-user" or "edit-user" or "delete-user" or "user") return AccountManagement.Update(db, user, request);
        if (kind is "create-tag" or "rename-tag" or "delete-tag" or "merge-tag" or "split-tag") return CatalogManagement.ManageTag(db, user, request);
        if (kind is "create-unit" or "rename-unit" or "delete-unit") return CatalogManagement.ManageUnit(db, user, request);
        Auth.Check(db, user, kind is "delete-template" or "restore-template" or "export-content" or "import-content");
        if (kind == "export-content") return new AdministrationResult { Bundle = Bundle.Export(db) };
        if (kind == "import-content") { var imported = Bundle.Import(db, data["bundle"] as JsonObject ?? throw new BusinessException(BusinessError.Validation, "Gói nội dung không hợp lệ.")); return new AdministrationResult { Inserted = imported.Inserted, Skipped = imported.Skipped }; }
        return TemplateManagement.Update(db, user, data);
    }
    public static void Audit(IUnitOfWork db, Account user, string action, object target) => AdministrationAudit.Audit(db, user, action, target);
    public static void Record(IUnitOfWork db, Account user, string id, string action) => AdministrationAudit.Record(db, user, id, action);
    public static List<Tag> LockTags(IUnitOfWork db) => CatalogManagement.LockTags(db);
    public static List<OrganizationalUnit> LockUnits(IUnitOfWork db) => CatalogManagement.LockUnits(db);
    public static List<string> SplitTags(IEnumerable<string> names) => CatalogManagement.SplitTags(names);
    public static List<string> EnsureTags(IUnitOfWork db, IEnumerable<string> names) => CatalogManagement.EnsureTags(db, names);
    public static void Write(IUnitOfWork db, Account user, string id, JsonObject item, bool active, bool deleted, string action) => TemplateManagement.Write(db, user, id, item, active, deleted, action);
}
