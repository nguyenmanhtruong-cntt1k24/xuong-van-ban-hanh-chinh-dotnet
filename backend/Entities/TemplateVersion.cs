/* Công dụng file: Entity TemplateVersion: mô hình dữ liệu C# được ánh xạ tới bảng/cột SQL Server trong ApplicationDbContext. */
namespace VanBan.Entities;

public sealed class TemplateVersion
{
    public string TemplateId { get; set; } = "";
    public int Version { get; set; }
    public string ContentJson { get; set; } = "";
    public bool IsActive { get; set; }
    public bool IsDeleted { get; set; }
    public int? AccountId { get; set; }
    public string Action { get; set; } = "";
    public DateTime CreatedAt { get; set; }
}
