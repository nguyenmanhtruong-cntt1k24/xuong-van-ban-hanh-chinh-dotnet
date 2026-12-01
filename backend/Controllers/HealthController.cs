/* Công dụng file: Nhận HTTP và chuyển tới dịch vụ cho kiểm tra trạng thái hệ thống. */
using Microsoft.AspNetCore.Mvc;
using VanBan.Services;

namespace VanBan.Controllers;

[Route("api/health")]
public sealed class HealthController(IHealthService service) : ControllerBase
{
    [HttpGet]
    public IResult Get() => service.IsReady()
        ? Results.Json(new { status = "ready", database = "connected", engine = "sqlserver" })
        : Results.Json(new { status = "unavailable", database = "disconnected", engine = "sqlserver" }, statusCode: 503);
}
