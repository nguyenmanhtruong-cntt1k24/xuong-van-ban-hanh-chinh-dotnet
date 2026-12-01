/* Công dụng file: Entity UserAccount: mô hình dữ liệu C# được ánh xạ tới bảng/cột SQL Server trong ApplicationDbContext. */
namespace VanBan.Entities;

public sealed class UserAccount
{
    public int Id { get; set; }
    public string Username { get; set; } = "";
    public string FullName { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public string Role { get; set; } = "";
    public bool IsActive { get; set; }
    public string ProfileHash { get; set; } = "";
    public DateTime CreatedAt { get; set; }
    public bool IsDeleted { get; set; }
}
