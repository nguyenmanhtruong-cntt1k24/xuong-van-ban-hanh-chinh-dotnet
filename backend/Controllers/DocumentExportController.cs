/* Công dụng file: Nhận HTTP và chuyển tới dịch vụ cho xuất Word. */
using Microsoft.AspNetCore.Mvc;
using VanBan.Services;

namespace VanBan.Controllers;

[Route("api/export")]
public sealed class DocumentExportController(IDocumentExportService service) : ControllerBase
{
    [HttpPost]
    public async Task<IResult> Export()
    {
        var data = await ApiRequestBody.Read(HttpContext);
        return Results.File(service.Export(HttpContext, data),
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "van-ban.docx");
    }
}
