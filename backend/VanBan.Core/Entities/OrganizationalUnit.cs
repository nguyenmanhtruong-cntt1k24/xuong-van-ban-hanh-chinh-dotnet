/* Công dụng file: Entity OrganizationalUnit: mô hình dữ liệu C# được ánh xạ tới bảng/cột SQL Server trong ApplicationDbContext. */
namespace VanBan.Entities;

public sealed class OrganizationalUnit
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public bool IsDeleted { get; set; }
}
