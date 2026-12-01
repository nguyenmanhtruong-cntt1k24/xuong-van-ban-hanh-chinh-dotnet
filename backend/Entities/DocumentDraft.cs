/* Công dụng file: Entity DocumentDraft: mô hình dữ liệu C# được ánh xạ tới bảng/cột SQL Server trong ApplicationDbContext. */
namespace VanBan.Entities;

public sealed class DocumentDraft
{
    public string ProfileHash { get; set; } = "";
    public string TemplateId { get; set; } = "";
    public string ContentJson { get; set; } = "";
    public DateTime UpdatedAt { get; set; }
}
