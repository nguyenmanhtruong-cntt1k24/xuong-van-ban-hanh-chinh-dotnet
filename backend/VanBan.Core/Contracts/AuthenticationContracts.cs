using System.Text.Json.Serialization;
namespace VanBan.Contracts;

public sealed record AuthenticationRequest(string Action, string Username = "", string Password = "", string Name = "", string CurrentPassword = "");
public sealed record PublicAccount(int Id, string Username, string Name, string Role, bool Active);
public sealed record CurrentAccountResponse(PublicAccount User);
public enum AuthenticationOutcome { Completed, Registered }
public sealed record AuthenticationResponse
{
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] public PublicAccount? User { get; init; }
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] public string? Message { get; init; }
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] public bool? Ok { get; init; }
}
public sealed record AuthenticationResult(AuthenticationResponse Body, AuthenticationOutcome Outcome = AuthenticationOutcome.Completed, string? CookieToken = null);
