/* Công dụng file: Tạo DbContext ở thời điểm thiết kế để công cụ dotnet-ef tạo và quản lý migration. */
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace VanBan.Data;

/// <summary>Used by dotnet ef; it never reads private runtime state or migrates on startup.</summary>
public sealed class ApplicationDbContextFactory : IDesignTimeDbContextFactory<ApplicationDbContext>
{
    public ApplicationDbContext CreateDbContext(string[] args)
    {
        var configuration = new ConfigurationBuilder()
            .SetBasePath(Directory.GetCurrentDirectory())
            .AddJsonFile("appsettings.json", optional: true)
            .AddEnvironmentVariables()
            .Build();
        return new ApplicationDbContext(new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseSqlServer(SqlServerConfiguration.ConnectionString(configuration), sql => sql.MigrationsHistoryTable("__EFMigrationsHistory", "dbo")).Options);
    }
}
