/* Công dụng file: Entity UserSetting: mô hình dữ liệu C# được ánh xạ tới bảng/cột SQL Server trong ApplicationDbContext. */
namespace VanBan.Entities;

public sealed class UserSetting
{
    public string ProfileHash { get; set; } = "";
    public string Key { get; set; } = "";
    public string ContentJson { get; set; } = "";
    public DateTime UpdatedAt { get; set; }
}
