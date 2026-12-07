using System.Text.Json.Nodes;
namespace VanBan;

public static class J
{
    public static string String(this JsonObject data, string key, string fallback = "") => data[key] is JsonValue v && v.TryGetValue<string>(out var s) ? s : fallback;
    public static int Integer(this JsonObject data, string key) => data[key] is JsonValue v && v.TryGetValue<int>(out var i) ? i : throw new BusinessException(BusinessError.Validation, $"Trường {key} phải là số nguyên.");
    public static bool Boolean(this JsonObject data, string key) => data[key] is JsonValue v && v.TryGetValue<bool>(out var b) ? b : throw new BusinessException(BusinessError.Validation, $"Trạng thái {key} không hợp lệ.");
    public static List<string> Strings(this JsonObject data, string key) => data[key] is JsonArray a && a.All(x => x is JsonValue v && v.TryGetValue<string>(out _)) ? a.Select(x => x!.GetValue<string>()).ToList() : throw new BusinessException(BusinessError.Validation, $"Danh sách {key} không hợp lệ.");
    public static JsonArray Array(IEnumerable<string> values) => new(values.Select(x => (JsonNode?)JsonValue.Create(x)).ToArray());
    public static void Require(bool condition, string error) { if (!condition) throw new BusinessException(BusinessError.Validation, error); }
    public static string Text(JsonObject data, string key, int max)
    {
        return Text(data.String(key), key, max);
    }
    public static string Text(string text, string key, int max)
    {
        Require(text.Trim().Length > 0 && text.Length <= max, $"Trường {key} cần từ 1 đến {max} ký tự."); return text.Trim();
    }
}

public static class JsonData
{
    public static JsonObject Object(object? value) => JsonNode.Parse((string)value!)!.AsObject();
    public static string Iso(object? value) => DateTime.SpecifyKind((DateTime)value!, DateTimeKind.Utc).ToString("O");
}
