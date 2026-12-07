/* Công dụng file: Tiếp nhận yêu cầu xác thực tài khoản và chuyển cho dịch vụ xử lý. */
using Microsoft.AspNetCore.Mvc;
using VanBan.Services;

namespace VanBan.Controllers;

[Route("api/auth")]
public sealed class AuthenticationController(IAuthenticationService service) : ControllerBase
{
    [HttpGet]
    public IResult Current()
    {
        var (account, error) = service.Current(HttpRequestContext.Read(HttpContext));
        return account is null
            ? Results.Json(new { error }, statusCode: StatusCodes.Status401Unauthorized)
            : Results.Json(account);
    }

    [HttpPost]
    public async Task<IResult> Execute()
    {
        AuthenticationResult result;
        try
        {
            var request = ApiRequestBody.Authentication(await ApiRequestBody.Read(HttpContext));
            result = service.Execute(HttpRequestContext.Read(HttpContext), request);
        }
        catch (BusinessException error)
        {
            return Results.Json(new { error = error.Message }, statusCode: BusinessErrorHttp.Status(error.Code));
        }

        if (result.CookieToken is not null) HttpRequestContext.SetCookie(HttpContext, result.CookieToken);
        return Results.Json(result.Body, statusCode: result.Outcome == AuthenticationOutcome.Registered ? StatusCodes.Status201Created : StatusCodes.Status200OK);
    }
}
