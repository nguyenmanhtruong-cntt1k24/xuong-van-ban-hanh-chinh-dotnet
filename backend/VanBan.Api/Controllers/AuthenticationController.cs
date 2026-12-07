/* Công dụng file: Nhận HTTP và chuyển tới dịch vụ cho xác thực tài khoản. */
using Microsoft.AspNetCore.Mvc;
using VanBan.Services;

namespace VanBan.Controllers;

[Route("api/auth")]
public sealed class AuthenticationController(IAuthenticationService service) : ControllerBase
{
    [HttpGet]
    public IResult Current() => Results.Json(service.Current(HttpRequestContext.Read(HttpContext)));

    [HttpPost]
    public async Task<IResult> Execute()
    {
        var result = service.Execute(HttpRequestContext.Read(HttpContext), ApiRequestBody.Authentication(await ApiRequestBody.Read(HttpContext)));
        if (result.CookieToken is not null) HttpRequestContext.SetCookie(HttpContext, result.CookieToken);
        return Results.Json(result.Body, statusCode: result.Outcome == AuthenticationOutcome.Registered ? StatusCodes.Status201Created : StatusCodes.Status200OK);
    }
}
