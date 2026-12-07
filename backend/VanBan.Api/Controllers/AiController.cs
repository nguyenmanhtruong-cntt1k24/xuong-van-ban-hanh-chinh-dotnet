/* Công dụng file: Nhận HTTP và chuyển tới dịch vụ cho AI. */
using Microsoft.AspNetCore.Mvc;
using VanBan.Services;

namespace VanBan.Controllers;

[Route("api/ai")]
public sealed class AiController(IAiService service) : ControllerBase
{
    [HttpPost]
    public async Task<IResult> Generate()
    {
        var data = await ApiRequestBody.Read(HttpContext);
        var text = await service.Generate(HttpRequestContext.Read(HttpContext), ApiRequestBody.Ai(data), HttpContext.RequestAborted);
        return Results.Json(new { text });
    }
}
