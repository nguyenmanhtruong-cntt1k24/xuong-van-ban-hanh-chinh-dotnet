/* Công dụng file: Đọc và kiểm tra chuỗi kết nối DefaultConnection dùng chung cho runtime và migration. */
using Microsoft.Data.SqlClient;

namespace VanBan.Data;

public static class SqlServerConfiguration
{
    public static string ConnectionString(IConfiguration configuration)
    {
        var connection = configuration.GetConnectionString("DefaultConnection");
        if (string.IsNullOrWhiteSpace(connection))
            throw new BusinessException(BusinessError.Unavailable, "Chưa cấu hình SQL Server. Đặt ConnectionStrings__DefaultConnection; xem DATABASE.md.");
        var settings = new SqlConnectionStringBuilder(connection);
        if (string.IsNullOrWhiteSpace(settings.DataSource) || string.IsNullOrWhiteSpace(settings.InitialCatalog))
            throw new BusinessException(BusinessError.Unavailable, "DefaultConnection phải chỉ rõ Server và Database; xem DATABASE.md.");
        return settings.ConnectionString;
    }
}
