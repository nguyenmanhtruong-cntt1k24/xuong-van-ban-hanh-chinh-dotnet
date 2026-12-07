using System.Text.Json.Nodes;
using System.Text.Json.Serialization;
namespace VanBan.Contracts;

// Document content is extensible; its surrounding metadata has a fixed contract.
public sealed record TemplateHistoryVersion(int Version, JsonObject Item, bool Active, bool Deleted, string At, string Actor, string Action);
public sealed record ContentBundleTemplate(JsonObject Item, int Order, bool Active, bool Deleted);
public sealed record ContentBundle(int Format, ContentBundleTemplate[] Templates, string[] Tags,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string[]? Units);
public sealed record ContentImportResult(int Inserted, int Skipped);
