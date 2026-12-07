using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
using VanBan.Services;
namespace VanBan;
public sealed class AiCompletionClient(IHttpClientFactory clients) : IAiCompletionClient
{
    public async Task<string> Complete(string endpoint, string key, string model, string task, string prompt, CancellationToken cancellationToken)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, endpoint); request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", key);
        request.Content = JsonContent.Create(new { model, messages = new[] { new { role = "system", content = "Bạn là trợ lý soạn văn bản hành chính bằng tiếng Việt. Không tự bịa căn cứ pháp lý, số hiệu, dữ kiện. Giữ chỗ trống cho thông tin thiếu. " + task }, new { role = "user", content = prompt } } });
        try
        {
            using var response = await clients.CreateClient("ai").SendAsync(request, cancellationToken);
            if (!response.IsSuccessStatusCode) throw new BusinessException(BusinessError.Validation, (int)response.StatusCode switch { 401 => "API key không hợp lệ.", 403 => "Tài khoản không có quyền truy cập model.", 429 => "Đã hết hạn mức hoặc gửi quá nhiều yêu cầu.", _ => "Nhà cung cấp AI trả lỗi. Kiểm tra tên model và tài khoản." });
            var result = await response.Content.ReadFromJsonAsync<JsonObject>(cancellationToken); var text = result?["choices"]?[0]?["message"]?["content"]?.GetValue<string>(); J.Require(!string.IsNullOrWhiteSpace(text), "AI không trả về nội dung văn bản."); return text!;
        }
        catch (HttpRequestException) { throw new BusinessException(BusinessError.Validation, "Không kết nối được AI. Kiểm tra Internet và thử lại."); }
        catch (TaskCanceledException) { throw new BusinessException(BusinessError.Validation, "Kết nối AI hết thời gian chờ. Hãy thử lại."); }
    }
}
