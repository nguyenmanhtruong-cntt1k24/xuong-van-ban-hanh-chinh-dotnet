/* Công dụng file: Entity LoginAttempt: mô hình dữ liệu C# được ánh xạ tới bảng/cột SQL Server trong ApplicationDbContext. */
namespace VanBan.Entities;

public sealed class LoginAttempt
{
    public string KeyHash { get; set; } = "";
    public int AttemptCount { get; set; }
    public DateTime StartedAt { get; set; }
}
