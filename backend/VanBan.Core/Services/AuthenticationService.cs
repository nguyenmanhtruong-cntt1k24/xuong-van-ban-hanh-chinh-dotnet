/* Công dụng file: Điều phối nghiệp vụ và giao dịch cho xác thực tài khoản. */
using System.Text.Json.Nodes;
using VanBan.Repositories;

namespace VanBan.Services;


public sealed class AuthenticationService(IUnitOfWorkFactory units, ILoginThrottleRepository throttle) : IAuthenticationService
{
    public (CurrentAccountResponse? Account, string? Error) Current(RequestContext context)
    {
        if (Auth.Token(context) is not { } hash)
            return (null, Auth.SignInRequiredMessage);

        using var db = units.Create();
        var account = db.Accounts.FindSessionAccount(hash);
        db.Commit();
        if (account is null)
            return (null, Auth.SessionExpiredMessage);

        return (new CurrentAccountResponse(Auth.From(account).Public()), null);
    }

    public void RequireCurrent(RequestContext context)
    {
        using var db = units.Create();
        Auth.Current(db, context);
        db.Commit();
    }

    public AuthenticationResult Execute(RequestContext context, AuthenticationRequest data)
    {
        var action = data.Action;
        var address = context.ClientAddress;
        // Charge login attempts independently before opening the main transaction.
        if (action == "register") Auth.Throttle(throttle, "register:" + address, 20, 60);
        if (action == "login")
        {
            Auth.Throttle(throttle, "ip:" + address, 30);
            Auth.Throttle(throttle, "name:" + Auth.Username(data.Username));
        }
        if (action == "password")
        {
            using var check = units.Create();
            var actor = Auth.Current(check, context);
            check.Commit();
            Auth.Throttle(throttle, "password:" + actor.Id);
        }
        using var db = units.Create();
        switch (action)
        {
            case "register":
                Auth.Register(db, data);
                db.Commit();
                return new(new AuthenticationResponse { Message = "Đăng ký thành công. Bạn có thể đăng nhập." }, AuthenticationOutcome.Registered);
            case "login":
                var result = Auth.Login(db, data);
                Auth.Logout(db, context);
                db.Commit();
                return new(new AuthenticationResponse { User = result.User.Public() }, CookieToken: result.Token);
            case "logout":
                Auth.Logout(db, context);
                db.Commit();
                return new(new AuthenticationResponse { Ok = true }, CookieToken: "");
            case "password":
                var user = Auth.Current(db, context);
                Auth.ChangePassword(db, user, data);
                db.Commit();
                return new(new AuthenticationResponse { Ok = true }, CookieToken: "");
            default:
                throw new BusinessException(BusinessError.Validation, "Thao tác đăng nhập không hợp lệ.");
        }
    }
}
