/* Công dụng file: Điều phối nghiệp vụ và giao dịch cho quản trị. */
using System.Text.Json.Nodes;
using VanBan.Repositories;

namespace VanBan.Services;

public sealed class AdministrationService(IUnitOfWorkFactory units) : IAdministrationService
{
    public AdministrationSnapshot Snapshot(RequestContext context)
    {
        using var db = units.Create();
        var result = Management.Snapshot(db, Auth.Current(db, context, editor: true));
        db.Commit();
        return result;
    }

    public AdministrationResult Update(RequestContext context, AdministrationRequest data)
    {
        using var db = units.Create();
        var result = Management.Update(db, Auth.Current(db, context, editor: true), data);
        db.Commit();
        return result;
    }
}
