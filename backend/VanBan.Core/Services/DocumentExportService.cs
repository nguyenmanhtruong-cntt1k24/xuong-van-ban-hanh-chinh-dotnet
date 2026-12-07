/* Công dụng file: Điều phối nghiệp vụ và giao dịch cho xuất Word. */
using System.Text.Json.Nodes;

namespace VanBan.Services;

public sealed class DocumentExportService(IAuthenticationService authentication, IWordDocumentWriter writer) : IDocumentExportService
{
    public byte[] Export(RequestContext context, DocumentExportRequest data)
    {
        authentication.RequireCurrent(context);
        return writer.Make(data);
    }
}
