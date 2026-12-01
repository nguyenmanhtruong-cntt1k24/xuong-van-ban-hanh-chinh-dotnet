/* Công dụng file: Khai báo hợp đồng dịch vụ cho xác thực tài khoản. */
using System.Text.Json.Nodes;

namespace VanBan.Services;

public interface IAuthenticationService
{
    object Current(HttpContext context);
    void RequireCurrent(HttpContext context);
    AuthenticationResult Execute(HttpContext context, JsonObject data);
}
