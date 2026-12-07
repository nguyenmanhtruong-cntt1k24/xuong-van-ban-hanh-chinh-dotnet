/* Công dụng file: Xử lý tài khoản, mật khẩu, phiên đăng nhập bằng cookie và kiểm tra quyền truy cập. */
using VanBan.Entities;
using VanBan.Repositories;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;

namespace VanBan.Domain;

public sealed record Account(int Id, string Username, string Name, string Role, bool Active, string Profile)
{
    public PublicAccount Public() => new(Id, Username, Name, Role, Active);
}

public static partial class Auth
{
    public const string Cookie = "xuong_phien";
    [GeneratedRegex("^[a-zA-Z0-9_.-]{3,50}$", RegexOptions.CultureInvariant)] private static partial Regex LoginPattern();
    [GeneratedRegex("^[a-f0-9]{64}$", RegexOptions.CultureInvariant)] private static partial Regex TokenPattern();
    public static string Hash(string value) => Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(value)));
    public static string Random() => Convert.ToHexStringLower(RandomNumberGenerator.GetBytes(32));
    public static string Username(string value) { J.Require(LoginPattern().IsMatch(value), "Tên đăng nhập gồm 3–50 chữ không dấu, số hoặc dấu _ . -"); return value.ToLowerInvariant(); }
    public static string PasswordHash(string password)
    {
        J.Require(password.Length is >= 10 and <= 128, "Mật khẩu cần từ 10 đến 128 ký tự.");
        var salt = Convert.ToHexStringLower(RandomNumberGenerator.GetBytes(16));
        return $"pbkdf2_sha256$600000${salt}${Convert.ToHexStringLower(Rfc2898DeriveBytes.Pbkdf2(Encoding.UTF8.GetBytes(password), Encoding.UTF8.GetBytes(salt), 600000, HashAlgorithmName.SHA256, 32))}";
    }
    public static bool Matches(string password, string encoded)
    {
        try
        {
            var parts = encoded.Split('$');
            if (password.Length > 128 || parts.Length != 4 || parts[0] != "pbkdf2_sha256" || !int.TryParse(parts[1], out var count) || count is < 10000 or > 2000000) return false;
            var actual = Rfc2898DeriveBytes.Pbkdf2(Encoding.UTF8.GetBytes(password), Encoding.UTF8.GetBytes(parts[2]), count, HashAlgorithmName.SHA256, 32);
            return CryptographicOperations.FixedTimeEquals(actual, Convert.FromHexString(parts[3]));
        }
        catch (FormatException) { return false; }
    }
    public static Account From(UserAccount account) => new(account.Id, account.Username, account.FullName, account.Role, account.IsActive, account.ProfileHash);
    public static string? Token(RequestContext context) => context.SessionToken is { } token && TokenPattern().IsMatch(token) ? Hash(token) : null;
    internal const string SignInRequiredMessage = "Vui lòng đăng nhập để sử dụng.";
    internal const string SessionExpiredMessage = "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.";

    public static Account Current(IUnitOfWork db, RequestContext context, bool accountHeader = true, bool editor = false)
    {
        var hash = Token(context) ?? throw new BusinessException(BusinessError.Unauthenticated, SignInRequiredMessage);
        var row = db.Accounts.FindSessionAccount(hash);
        if (row is null) throw new BusinessException(BusinessError.Unauthenticated, SessionExpiredMessage);
        var user = From(row);
        if (accountHeader && context.AccountId != user.Id.ToString()) throw new BusinessException(BusinessError.Unauthenticated, "Tài khoản trên trình duyệt đã thay đổi. Vui lòng tải lại trang.");
        if (editor) Check(db, user);
        return user;
    }
    public static string Check(IUnitOfWork db, Account user, bool admin = false)
    {
        var row = db.Accounts.LockRole(user.Id);
        if (row is null || !row.IsActive || (admin ? row.Role != "quantri" : row.Role is not ("quantri" or "bientap"))) throw new BusinessException(BusinessError.Forbidden, "Bạn không có quyền thực hiện thao tác này.");
        return row.Role;
    }
    public static void Throttle(ILoginThrottleRepository throttle, string key, int limit = 10, int minutes = 15)
    {
        if (!throttle.TryCharge(Hash(key), limit, minutes))
            throw new BusinessException(BusinessError.RateLimited, "Bạn đã thử quá nhiều lần. Vui lòng thử lại sau ít phút.");
    }
    public static Account Register(IUnitOfWork db, AuthenticationRequest data, string role = "nguoidung", bool active = true)
    {
        var name = J.Text(data.Name, "name", 120); var login = Username(data.Username); var encoded = PasswordHash(data.Password); var profile = Random();
        J.Require(db.Accounts.LockUsername(login) is null, "Tên đăng nhập đã được sử dụng.");
        db.Accounts.InsertProfile(profile);
        var id = db.Accounts.InsertAccount(login, name, encoded, role, profile, active);
        return new Account(id, login, name, role, active, profile);
    }
    public static (Account User, string Token) Login(IUnitOfWork db, AuthenticationRequest data)
    {
        var login = Username(data.Username);
        var row = db.Accounts.FindLogin(login);
        var valid = Matches(data.Password, row is null ? "pbkdf2_sha256$600000$dummy$" + new string('0', 64) : row.PasswordHash);
        if (row is null || !valid || !row.IsActive) throw new BusinessException(BusinessError.Unauthenticated, "Tên đăng nhập hoặc mật khẩu không đúng, hoặc tài khoản đã bị khóa.");
        var token = Random();
        db.Accounts.InsertSession(Hash(token), row.Id);
        db.Accounts.ResetLoginAttempts(Hash("name:" + login));
        return (From(row), token);
    }
    public static void Logout(IUnitOfWork db, RequestContext context)
    {
        if (Token(context) is { } hash) db.Accounts.RevokeSession(hash);
    }
    public static void ChangePassword(IUnitOfWork db, Account user, AuthenticationRequest data)
    {
        var encoded = PasswordHash(data.Password);
        var row = db.Accounts.LockPassword(user.Id);
        J.Require(row is not null && Matches(data.CurrentPassword, row.PasswordHash), "Mật khẩu hiện tại không đúng.");
        db.Accounts.UpdatePassword(encoded, user.Id);
        db.Accounts.RevokeAccountSessions(user.Id);
    }
}
