using VanBan.Entities;
using VanBan.Repositories;
using System.Text.Json.Nodes;
using static VanBan.Domain.AdministrationAudit;
using static VanBan.Domain.CatalogManagement;
using static VanBan.Domain.TemplateManagement;

namespace VanBan.Domain;

public static class AdministrationQueries
{
    public static AdministrationSnapshot Snapshot(IUnitOfWork db, Account user)
    {
        var role = Auth.Check(db, user); var templates = new List<JsonObject>(); var trash = new List<JsonObject>();
        foreach (var r in db.Templates.ListManaged())
        { var item = JsonData.Object(r.ContentJson); item["active"] = r.IsActive; item["version"] = r.Version; item["updatedAt"] = JsonData.Iso(r.UpdatedAt); (r.IsDeleted ? trash : templates).Add(item); }
        var tags = db.Catalog.ListTags().Select(r => new CatalogCount(r.Id, r.Name, templates.Count(t => t["tags"] is JsonArray a && a.Any(x => x?.GetValue<string>() == r.Name)))).ToArray();
        var units = db.Catalog.ListActiveUnits().Select(r => new CatalogCount(r.Id, r.Name, templates.Count(t => t["units"] is JsonArray a && a.Any(x => x?.GetValue<string>() == r.Name)))).ToArray();
        var users = role == "quantri" ? db.Accounts.ListActive().Select(r => Auth.From(r).Public()).ToArray() : [];
        var activities = role == "quantri" ? db.Audit.ListRecent().Select(r => new Activity(r.Entry.Id, r.Entry.Action, r.Entry.Target, JsonData.Iso(r.Entry.CreatedAt), r.ActorName ?? "Hệ thống")).ToArray() : [];
        return new(users, templates, role == "quantri" ? trash : [], tags, units.Select(x => x.Name), units, activities, role);
    }
}
