/* Công dụng file: Điều phối nghiệp vụ và giao dịch cho AI. */
using System.Text.Json.Nodes;

namespace VanBan.Services;

public sealed class AiService(IAuthenticationService authentication, IAiCompletionClient completions) : IAiService
{
    public async Task<string> Generate(RequestContext context, AiRequest data, CancellationToken cancellationToken)
    {
        authentication.RequireCurrent(context);
        var key = data.Key.Trim(); var model = data.Model.Trim(); var provider = data.Provider;
        var endpoint = provider switch { "openai" => "https://api.openai.com/v1/chat/completions", "gemini" => "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", _ => "" };
        J.Require(key.Length > 0 && model.Length > 0 && endpoint.Length > 0, "Hãy nhập API key, tên model và chọn nhà cung cấp.");
        J.Require(key.Length <= 2000 && model.Length <= 200 && !key.Contains('\r') && !key.Contains('\n'), "API key hoặc model không hợp lệ.");
        var mode = data.Mode; J.Require(mode is "generate" or "review", "Chế độ AI không hợp lệ.");
        var task = mode == "generate" ? "Soạn văn bản hoàn chỉnh dựa trên yêu cầu và mẫu. Chỉ trả nội dung văn bản." : "Rà soát bản thảo: nêu rõ vị trí, vấn đề và đề xuất sửa. Phân biệt nhận xét về nội dung với thể thức; không khẳng định tuân thủ pháp luật khi chưa đủ căn cứ.";
        return await completions.Complete(endpoint, key, model, task, data.Prompt, cancellationToken);
    }
}
