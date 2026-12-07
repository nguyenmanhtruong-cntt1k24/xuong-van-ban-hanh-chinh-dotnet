using System.Text.Json.Nodes;
using VanBan.Services;
namespace VanBan;
public sealed class WordDocumentWriter : IWordDocumentWriter
{
    public byte[] Make(DocumentExportRequest data) => WordExport.Make(data);
}
