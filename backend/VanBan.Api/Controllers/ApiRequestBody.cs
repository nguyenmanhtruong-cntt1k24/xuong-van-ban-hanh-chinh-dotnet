/* Công dụng file: Đọc và kiểm tra JSON đầu vào dùng chung cho các Controller. */
using System.Text.Json.Nodes;

namespace VanBan.Controllers;

internal static class ApiRequestBody
{
    public static AuthenticationRequest Authentication(JsonObject data) => new(data.String("action"), data.String("username"), data.String("password"), data.String("name"), data.String("currentPassword"));
    public static AiRequest Ai(JsonObject data) => new(data.String("provider"), data.String("key"), data.String("model"), data.String("prompt"), data.String("mode", "generate"));
    public static SaveWorkspaceRequest Workspace(JsonObject data) => new(data.String("key"), data["value"]);

    public static AdministrationRequest Administration(JsonObject data)
    {
        static int? Number(JsonObject data, string key) => data[key] is JsonValue v && v.TryGetValue<int>(out var number) ? number : null;
        var content = new JsonObject();
        foreach (var key in new[] { "title", "summary", "body", "cat", "fieldRules", "tags", "units", "levels", "preview" })
            if (data.ContainsKey(key)) content[key] = data[key]?.DeepClone();
        return new(data.String("kind"), data.String("id"), Number(data, "id"), data.String("name"),
            data.String("username"), data.String("password"), data.String("role"),
            data["active"] is JsonValue flag && flag.TryGetValue<bool>(out var active) ? active : null,
            Number(data, "targetId"), Number(data, "version"), data.ContainsKey("expectedVersion"), Number(data, "expectedVersion"),
            data.String("sourceId"), content, data["bundle"] as JsonObject);
    }

    public static async Task<JsonObject> Read(HttpContext context)
    {
        // Stream limit also covers requests without Content-Length.
        using var memory = new MemoryStream();
        var buffer = new byte[8192];
        int count;
        while ((count = await context.Request.Body.ReadAsync(buffer, context.RequestAborted)) > 0)
        {
            if (memory.Length + count > 2_000_000) throw new BusinessException(BusinessError.Validation, "Dữ liệu quá lớn.");
            memory.Write(buffer, 0, count);
        }
        if (memory.Length == 0) throw new BusinessException(BusinessError.Validation, "Dữ liệu rỗng.");
        return JsonNode.Parse(memory.ToArray()) as JsonObject
            ?? throw new BusinessException(BusinessError.Validation, "Yêu cầu một đối tượng JSON.");
    }
}
