/* Công dụng file: Khai báo hợp đồng dịch vụ cho dữ liệu làm việc. */
using System.Text.Json.Nodes;

namespace VanBan.Services;

public interface IWorkspaceService
{
    WorkspaceSnapshot Snapshot(RequestContext context);
    SavedResponse Save(RequestContext context, SaveWorkspaceRequest data);
}
