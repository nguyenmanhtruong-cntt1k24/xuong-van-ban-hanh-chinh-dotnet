/* Công dụng file: Khai báo hợp đồng dịch vụ cho quản trị. */
using System.Text.Json.Nodes;

namespace VanBan.Services;

public interface IAdministrationService
{
    object Snapshot(HttpContext context);
    JsonObject Update(HttpContext context, JsonObject data);
}
