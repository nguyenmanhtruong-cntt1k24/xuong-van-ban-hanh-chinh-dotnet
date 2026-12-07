using System.Text.Json.Nodes;
namespace VanBan.Contracts;

// Values and template documents are deliberately extensible JSON; the operation envelope is typed.
public sealed record SaveWorkspaceRequest(string Key, JsonNode? Value);
public sealed record SavedResponse(bool Saved = true);
public sealed record WorkspaceSnapshot(JsonObject State, JsonObject[] Templates, List<string> Units);
