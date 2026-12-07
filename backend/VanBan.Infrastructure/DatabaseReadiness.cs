/* Công dụng file: Điều phối nghiệp vụ và giao dịch cho kiểm tra trạng thái hệ thống. */
using Microsoft.Data.SqlClient;
using VanBan.Repositories;
using VanBan.Services;

namespace VanBan.Services;

public sealed class DatabaseReadiness(IUnitOfWorkFactory units) : IDatabaseReadiness
{
    public bool IsReady()
    {
        try
        {
            using var db = units.Create();
            db.CheckSchema();
            db.Commit();
            return true;
        }
        catch (Exception error) when (error is SqlException or BusinessException)
        {
            return false;
        }
    }
}
