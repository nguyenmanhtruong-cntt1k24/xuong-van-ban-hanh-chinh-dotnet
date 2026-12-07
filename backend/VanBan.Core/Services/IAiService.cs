/* Công dụng file: Khai báo hợp đồng dịch vụ cho AI. */
using System.Text.Json.Nodes;

namespace VanBan.Services;

public interface IAiService
{
    Task<string> Generate(RequestContext context, AiRequest data, CancellationToken cancellationToken);
}
