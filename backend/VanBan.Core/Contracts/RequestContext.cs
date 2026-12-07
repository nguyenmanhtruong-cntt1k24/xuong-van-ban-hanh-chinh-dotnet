namespace VanBan;

/// <summary>Request facts supplied by the HTTP adapter; no transport dependencies.</summary>
public sealed record RequestContext(string? SessionToken, string AccountId, string ClientAddress);
