/* Công dụng file: Khai báo hợp đồng dịch vụ cho xác thực tài khoản. */
using System.Text.Json.Nodes;

namespace VanBan.Services;

public interface IAuthenticationService
{
    (CurrentAccountResponse? Account, string? Error) Current(RequestContext context);
    void RequireCurrent(RequestContext context);
    AuthenticationResult Execute(RequestContext context, AuthenticationRequest data);
}
