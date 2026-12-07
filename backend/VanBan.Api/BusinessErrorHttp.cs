namespace VanBan;

public static class BusinessErrorHttp
{
    public static int Status(BusinessError code) => code switch
    {
        BusinessError.Validation => StatusCodes.Status400BadRequest,
        BusinessError.Unauthenticated => StatusCodes.Status401Unauthorized,
        BusinessError.Forbidden => StatusCodes.Status403Forbidden,
        BusinessError.RateLimited => StatusCodes.Status429TooManyRequests,
        BusinessError.Unavailable => StatusCodes.Status503ServiceUnavailable,
        _ => StatusCodes.Status500InternalServerError
    };
}
