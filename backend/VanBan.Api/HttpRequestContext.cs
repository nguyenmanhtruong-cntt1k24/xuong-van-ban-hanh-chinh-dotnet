namespace VanBan;

/// <summary>Maps HTTP cookie/header and validated tunnel IP into application input.</summary>
internal static class HttpRequestContext
{
    public static RequestContext Read(HttpContext context) => new(
        context.Request.Cookies.TryGetValue(Auth.Cookie, out var token) ? token : null,
        context.Request.Headers["X-Account-ID"].ToString(), TunnelOptions.ClientAddress(context));

    public static void SetCookie(HttpContext context, string token) => context.Response.Cookies.Append(Auth.Cookie, token,
        new CookieOptions { HttpOnly = true, SameSite = SameSiteMode.Strict,
            Secure = context.Request.IsHttps || TunnelOptions.IsValidated(context), Path = "/",
            MaxAge = token.Length > 0 ? null : TimeSpan.Zero });
}
