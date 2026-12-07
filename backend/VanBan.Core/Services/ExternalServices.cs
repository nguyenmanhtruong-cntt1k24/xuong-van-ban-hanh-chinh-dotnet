namespace VanBan.Ports;
// The document port accepts a typed envelope and extensible layout blocks.
public interface IWordDocumentWriter { byte[] Make(DocumentExportRequest data); }
