using VanBan.Entities;
using VanBan.Repositories;
using System.Text.Json.Nodes;
using static VanBan.Domain.AdministrationAudit;
using static VanBan.Domain.CatalogManagement;
using static VanBan.Domain.TemplateManagement;

namespace VanBan.Domain;

public static class AdministrationAudit
{
    public static void Audit(IUnitOfWork db, Account user, string action, object target) => db.Audit.Append(user.Id, action, target.ToString()![..Math.Min(250, target.ToString()!.Length)]);
    public static void Record(IUnitOfWork db, Account user, string id, string action)
    {
        db.Templates.RecordVersion(user.Id, action, id); Audit(db, user, action, id);
    }
}
