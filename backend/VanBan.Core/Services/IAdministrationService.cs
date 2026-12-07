/* Công dụng file: Khai báo hợp đồng dịch vụ cho quản trị. */
using System.Text.Json.Nodes;

namespace VanBan.Services;

public interface IAdministrationService
{
    AdministrationSnapshot Snapshot(RequestContext context);
    AdministrationResult Update(RequestContext context, AdministrationRequest data);
}
