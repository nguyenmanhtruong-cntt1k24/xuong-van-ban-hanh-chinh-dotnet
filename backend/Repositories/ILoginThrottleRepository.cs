/* Công dụng file: Khai báo hợp đồng cho giới hạn thử đăng nhập. */
namespace VanBan.Repositories;

public interface ILoginThrottleRepository
{
    bool TryCharge(string keyHash, int limit, int minutes);
}
