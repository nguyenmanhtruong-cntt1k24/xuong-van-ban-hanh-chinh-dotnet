/* Công dụng file: Entity BrowserProfile: mô hình dữ liệu C# được ánh xạ tới bảng/cột SQL Server trong ApplicationDbContext. */
namespace VanBan.Entities;

public sealed class BrowserProfile
{
    public string AccessHash { get; set; } = "";
    public DateTime CreatedAt { get; set; }
}
