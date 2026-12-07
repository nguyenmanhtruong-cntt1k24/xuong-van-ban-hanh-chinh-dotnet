/* Công dụng file: Tạo DbContext ở thời điểm thiết kế để công cụ dotnet-ef tạo và quản lý migration. */
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace VanBan.Data;

/// <summary>Used by dotnet ef; it never reads private runtime state or migrates on startup.</summary>
public sealed class ApplicationDbContextFactory : IDesignTimeDbContextFactory<ApplicationDbContext>
{
    public ApplicationDbContext CreateDbContext(string[] args)
    {
        // Support tooling from the API project, backend solution, or repository root.
        var current = Directory.GetCurrentDirectory();
        var settingsDirectory = new[] { current, Path.Combine(current, "VanBan.Api"), Path.Combine(current, "backend", "VanBan.Api") }
            .FirstOrDefault(path => File.Exists(Path.Combine(path, "appsettings.json"))) ?? current;
        var configuration = new ConfigurationBuilder()
            .SetBasePath(settingsDirectory)
            .AddJsonFile("appsettings.json", optional: true)
            .AddEnvironmentVariables()
            .Build();
        return new ApplicationDbContext(new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseSqlServer(SqlServerConfiguration.ConnectionString(configuration), sql => sql.MigrationsHistoryTable("__EFMigrationsHistory", "dbo")).Options);
    }
}
