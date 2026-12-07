/* Công dụng file: Khai báo hợp đồng dịch vụ cho xuất Word. */
using System.Text.Json.Nodes;

namespace VanBan.Services;

public interface IDocumentExportService
{
    byte[] Export(RequestContext context, DocumentExportRequest data);
}
