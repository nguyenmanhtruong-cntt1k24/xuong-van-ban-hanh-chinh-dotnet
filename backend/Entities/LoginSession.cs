/* Công dụng file: Entity LoginSession: mô hình dữ liệu C# được ánh xạ tới bảng/cột SQL Server trong ApplicationDbContext. */
namespace VanBan.Entities;

public sealed class LoginSession
{
    public string TokenHash { get; set; } = "";
    public int AccountId { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime ExpiresAt { get; set; }
    public bool IsRevoked { get; set; }
}
