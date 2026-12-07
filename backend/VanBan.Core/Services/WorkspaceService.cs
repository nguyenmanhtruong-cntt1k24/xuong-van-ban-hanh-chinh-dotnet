/* Công dụng file: Điều phối nghiệp vụ và giao dịch cho dữ liệu làm việc. */
using System.Text.Json.Nodes;
using VanBan.Repositories;

namespace VanBan.Services;

public sealed class WorkspaceService(IUnitOfWorkFactory units) : IWorkspaceService
{
    public WorkspaceSnapshot Snapshot(RequestContext context)
    {
        using var db = units.Create();
        var result = Storage.Snapshot(db, Auth.Current(db, context));
        db.Commit();
        return result;
    }

    public SavedResponse Save(RequestContext context, SaveWorkspaceRequest data)
    {
        using var db = units.Create();
        var result = Storage.Save(db, Auth.Current(db, context), data);
        db.Commit();
        return result;
    }
}
