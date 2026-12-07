namespace VanBan.Errors;

// Codes describe application failures; transport adapters choose how to represent them.
public enum BusinessError { Validation, Unauthenticated, Forbidden, RateLimited, Unavailable }
public sealed class BusinessException(BusinessError code, string message) : Exception(message)
{
    public BusinessError Code { get; } = code;
}
