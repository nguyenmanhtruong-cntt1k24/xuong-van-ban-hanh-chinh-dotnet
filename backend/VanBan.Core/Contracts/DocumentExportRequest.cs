using System.Text.Json.Nodes;
namespace VanBan.Contracts;
public sealed record DocumentExportRequest(string Text, JsonNode? Blocks);
