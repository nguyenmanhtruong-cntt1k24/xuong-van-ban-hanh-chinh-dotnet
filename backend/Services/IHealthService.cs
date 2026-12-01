/* Công dụng file: Khai báo hợp đồng dịch vụ cho kiểm tra trạng thái hệ thống. */
using System.Text.Json.Nodes;

namespace VanBan.Services;

public interface IHealthService
{
    bool IsReady();
}
