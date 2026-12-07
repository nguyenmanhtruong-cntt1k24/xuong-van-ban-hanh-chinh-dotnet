using VanBan.Entities;
using VanBan.Repositories;
using System.Text.Json.Nodes;
using static VanBan.Domain.AdministrationAudit;
using static VanBan.Domain.CatalogManagement;
using static VanBan.Domain.TemplateManagement;

namespace VanBan.Domain;

public static class AccountManagement
{
    public static AdministrationResult Update(IUnitOfWork db, Account user, AdministrationRequest data)
    {
        Auth.Check(db, user, true); var kind = data.Kind; var target = kind == "create-user" ? 0 : data.Integer("id");
        if (kind != "create-user") { J.Require(target != user.Id, "Hãy dùng mục tài khoản cá nhân để sửa tài khoản đang đăng nhập."); J.Require(db.Accounts.LockId(target) is not null, "Không tìm thấy tài khoản."); }
        if (kind == "delete-user") db.Accounts.SoftDelete(target);
        else
        {
            var role = data.Role; var active = data.Boolean("active"); J.Require(role is "quantri" or "bientap" or "nguoidung", "Vai trò không hợp lệ.");
            if (kind == "user") db.Accounts.UpdateRole(role, active, target);
            else if (kind == "create-user") target = Auth.Register(db, new AuthenticationRequest("register", data.Username, data.Password, data.Name), role, active).Id;
            else
            {
                var name = J.Text(data.Name, "name", 120); var login = Auth.Username(data.Username);
                J.Require(db.Accounts.FindDuplicateUsername(login, target) is null, "Tên đăng nhập đã được sử dụng, kể cả tài khoản đã xóa.");
                db.Accounts.Update(login, name, role, active, target);
                if (data.Password.Length > 0) db.Accounts.UpdatePassword(Auth.PasswordHash(data.Password), target);
            }
        }
        db.Accounts.RevokeAccountSessions(target); Audit(db, user, kind, target); return new AdministrationResult { Id = JsonValue.Create(target) };
    }
}
