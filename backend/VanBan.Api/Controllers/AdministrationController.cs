/* Công dụng file: Nhận HTTP và chuyển tới dịch vụ cho quản trị. */
using Microsoft.AspNetCore.Mvc;
using VanBan.Services;

namespace VanBan.Controllers;

[Route("api/admin")]
public sealed class AdministrationController(IAdministrationService service) : ControllerBase
{
    [HttpGet]
    public IResult Snapshot() => Results.Json(service.Snapshot(HttpRequestContext.Read(HttpContext)));

    [HttpPost]
    public async Task<IResult> Update() => Results.Json(service.Update(HttpRequestContext.Read(HttpContext), ApiRequestBody.Administration(await ApiRequestBody.Read(HttpContext))));

    [HttpPut]
    public async Task<IResult> Replace() => await UpdateWithMethod("template", "restore-template", "restore-version", "rename-tag", "rename-unit", "edit-user", "user");

    [HttpDelete]
    public async Task<IResult> Delete() => await UpdateWithMethod("delete-template", "delete-tag", "delete-unit", "delete-user");

    private async Task<IResult> UpdateWithMethod(params string[] allowedKinds)
    {
        var data = await ApiRequestBody.Read(HttpContext);
        var kind = data["kind"]?.GetValue<string>();
        if (kind is null || !allowedKinds.Contains(kind))
            throw new BusinessException(BusinessError.Validation, "Thao tác không phù hợp với phương thức HTTP.");
        return Results.Json(service.Update(HttpRequestContext.Read(HttpContext), ApiRequestBody.Administration(data)));
    }
}
