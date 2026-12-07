/* Công dụng file: Lưu quan hệ mẫu với thẻ và nguồn gốc khi gộp, giúp tách mẫu về đúng thẻ ban đầu. */
using System.Text.Json.Nodes;

namespace VanBan.Domain;

// Lưu nguồn gốc theo từng mẫu, không suy đoán từ tên hoặc nội dung văn bản.
public static class TagMembership
{
    public static void Prune(JsonObject item)
    {
        if (item["tagOrigins"] is not JsonObject origins) return;
        var tags = item.ContainsKey("tags") ? item.Strings("tags") : [];
        foreach (var key in origins.Select(pair => pair.Key).Where(key => !tags.Contains(key)).ToArray()) origins.Remove(key);
    }
    static List<string> Origins(JsonObject item, string tag)
    {
        if (item["tagOrigins"] is JsonObject origins && origins[tag] is JsonArray saved)
            return saved.Select(n => n!.GetValue<string>()).Distinct(StringComparer.OrdinalIgnoreCase).ToList();
        J.Require(!tag.Contains(','), "Mẫu thuộc thẻ gộp cũ chưa có thông tin thẻ gốc. Cần phân loại lại mẫu trước khi gộp/tách.");
        return [tag];
    }

    public static void Merge(JsonObject item, string first, string second, string combined)
    {
        var tags = item.Strings("tags");
        var affected = tags.Where(t => t == first || t == second || t == combined).ToList();
        if (!affected.Any(t => t == first || t == second)) return;
        var originals = affected.SelectMany(t => Origins(item, t)).Distinct(StringComparer.OrdinalIgnoreCase).ToList();
        var map = item["tagOrigins"] as JsonObject ?? new JsonObject();
        if (item["tagOrigins"] is null) item["tagOrigins"] = map;
        map.Remove(first); map.Remove(second);
        map[combined] = J.Array(originals);
        item["tags"] = J.Array(tags.Select(t => t == first || t == second ? combined : t).Distinct(StringComparer.OrdinalIgnoreCase));
    }

    public static void Split(JsonObject item, string combined)
    {
        var tags = item.Strings("tags");
        if (!tags.Contains(combined)) return;
        var originals = Origins(item, combined);
        item["tags"] = J.Array(tags.SelectMany(t => t == combined ? originals : new List<string> { t }).Distinct(StringComparer.OrdinalIgnoreCase));
        (item["tagOrigins"] as JsonObject)?.Remove(combined);
    }
}
