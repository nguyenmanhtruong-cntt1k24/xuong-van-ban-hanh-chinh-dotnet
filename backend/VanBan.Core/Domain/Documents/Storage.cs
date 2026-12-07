/* Công dụng file: Đọc dữ liệu làm việc, quản lý trạng thái/bản nháp và kiểm tra dữ liệu mẫu cùng quy tắc trường điền. */
using VanBan.Repositories;
using System.Text;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;

namespace VanBan.Domain;

public static partial class Storage
{
    public static readonly string[] Levels = ["LD", "CV", "KS", "VT", "GV"];
    [GeneratedRegex("^[A-Z0-9-]{1,40}$", RegexOptions.CultureInvariant)] private static partial Regex IdPattern();
    public static string Id(string id) { J.Require(IdPattern().IsMatch(id), "Mã mẫu gồm tối đa 40 chữ in hoa, số hoặc dấu gạch ngang."); return id; }
    public static List<string> Units(IUnitOfWork db) => db.Catalog.ListActiveUnitNames();
    public static List<string> ValidateUnits(IUnitOfWork db, JsonObject data)
    {
        var units = data.ContainsKey("units") ? data.Strings("units") : [];
        var names = Units(db);
        J.Require(units.Distinct().Count() == units.Count && units.All(names.Contains), "Chọn các đơn vị khác nhau trong danh mục của trường."); return units;
    }
    public static WorkspaceSnapshot Snapshot(IUnitOfWork db, Account user)
    {
        var templates = db.Templates.ListPublished().Select(r => JsonData.Object(r.ContentJson)).ToArray();
        var state = new JsonObject();
        foreach (var row in db.State.ListSettings(user.Profile)) state[row.Key] = JsonData.Object(row.ContentJson)["value"]?.DeepClone();
        foreach (var row in db.State.ListDrafts(user.Profile)) state["workbench.draft." + row.TemplateId] = JsonData.Object(row.ContentJson);
        return new(state, templates, Units(db));
    }
    public static void ValidateBlocks(JsonNode? node)
    {
        J.Require(node is JsonArray blocks && blocks.Count <= 10000, "Bố cục phải là danh sách tối đa 10.000 khối nội dung.");
        static bool Text(JsonNode? value) => value is JsonValue v && v.TryGetValue<string>(out _);
        static bool Lines(JsonNode? value) => Text(value) || value is JsonArray lines && lines.All(Text);
        foreach (var entry in (JsonArray)node!)
        {
            J.Require(entry is JsonObject, "Khối nội dung không hợp lệ.");
            var block = (JsonObject)entry!;
            J.Require(Text(block["k"]) && block.String("k").Length is > 0 and <= 40, "Loại khối nội dung không hợp lệ.");
            foreach (var key in new[] { "t", "l1", "l2", "r1", "r2", "dt", "org", "form" })
                if (block.ContainsKey(key)) J.Require(Text(block[key]), "Nội dung khối phải là văn bản.");
            foreach (var key in new[] { "no", "vv", "mk", "nn", "sig" })
                if (block.ContainsKey(key)) J.Require(Lines(block[key]), "Các dòng nội dung không hợp lệ.");
            foreach (var key in new[] { "left", "right" })
                if (block.ContainsKey(key)) J.Require(block[key] is JsonArray lines && lines.All(Text), "Các dòng chữ ký phải là danh sách văn bản.");
            if (block.ContainsKey("nq")) J.Require(block["nq"] is JsonValue flag && flag.TryGetValue<bool>(out _), "Lựa chọn quốc hiệu không hợp lệ.");
            if (block.String("k") == "table" || block.ContainsKey("rows"))
                J.Require(block["rows"] is JsonArray rows && rows.Count <= 10000 && rows.All(r => r is JsonArray cells && cells.Count <= 100 && cells.All(Text)), "Bảng phải gồm các dòng và ô văn bản hợp lệ.");
        }
    }
    public static void ValidateRules(string body, JsonNode? node)
    {
        J.Require(node is JsonArray rules && rules.Count <= 1000, "Danh sách trường đánh dấu không hợp lệ (tối đa 1.000 mục).");
        int previous = 0;
        foreach (var item in (JsonArray)node!)
        {
            J.Require(item is JsonObject rule && rule.Count == 5 && new[] { "start", "end", "token", "label", "mode" }.All(rule.ContainsKey), "Thông tin trường đánh dấu không hợp lệ.");
            var r = (JsonObject)item!; var start = r.Integer("start"); var end = r.Integer("end");
            J.Require(start >= previous && end > start && end <= body.Length && end - start <= 2000, "Vị trí các trường đánh dấu không hợp lệ hoặc chồng lấn.");
            J.Require(!(start > 0 && char.IsLowSurrogate(body[start])) && !(end < body.Length && char.IsLowSurrogate(body[end])), "Vị trí đánh dấu cắt giữa ký tự Unicode.");
            var label = r.String("label");
            J.Require(label.Length is >= 1 and <= 180 && label == label.Trim() && r.String("mode") is "field" or "text", "Tên trường hoặc lựa chọn không hợp lệ.");
            J.Require(body[start..end] == r.String("token"), "Nội dung đánh dấu đã thay đổi. Hãy tải lại và xác nhận trường."); previous = end;
        }
    }
    public static string ValidateState(string key, JsonNode? value)
    {
        if (key is "stpnd30.practice.unit" or "stpnd30.practice.field") J.Require(value is JsonValue v && v.TryGetValue<string>(out var s) && s.Length <= 1000, "Tên cơ quan/đơn vị tối đa 1000 ký tự.");
        else if (key == "stpnd30.practice.level") J.Require(value is JsonValue v && v.TryGetValue<string>(out var s) && (s == "" || Levels.Contains(s)), "Vai trò không hợp lệ.");
        else if (key == "stpnd30.practice.fav") J.Require(value is JsonArray a && a.Count <= 500 && a.All(x => x is JsonValue v && v.TryGetValue<string>(out var s) && IdPattern().IsMatch(s)), "Danh sách yêu thích không hợp lệ.");
        else if (key.StartsWith("workbench.draft.") && IdPattern().IsMatch(key[16..]))
        {
            J.Require(value is JsonObject o && o.All(x => new[] { "values", "text", "context", "dirty", "blocks", "fieldRanges" }.Contains(x.Key)), "Bản nháp không hợp lệ.");
            var d = (JsonObject)value!;
            J.Require(d["values"] is JsonObject fields && fields.All(x => x.Value is JsonValue v && v.TryGetValue<string>(out _)) && d["text"] is JsonValue text && text.TryGetValue<string>(out _) && d["context"] is JsonValue context && context.TryGetValue<string>(out _) && d["dirty"] is JsonValue dirty && dirty.TryGetValue<bool>(out _) && d["blocks"] is JsonArray, "Nội dung bản nháp không hợp lệ.");
            ValidateBlocks(d["blocks"]);
            if (d.ContainsKey("fieldRanges"))
            {
                J.Require(d["fieldRanges"] is JsonArray ranges && ranges.Count <= 10000, "Vị trí trường trong bản nháp không hợp lệ.");
                foreach (var r in (JsonArray)d["fieldRanges"]!)
                {
                    J.Require(r is JsonObject, "Vị trí trường trong bản nháp không hợp lệ."); var range = (JsonObject)r!;
                    J.Require(range["key"] is JsonValue k && k.TryGetValue<string>(out _) && range["token"] is JsonValue t && t.TryGetValue<string>(out _), "Vị trí trường trong bản nháp không hợp lệ.");
                    var start = range.Integer("start"); var end = range.Integer("end"); J.Require(start >= 0 && start <= end && end <= d.String("text").Length, "Vị trí trường trong bản nháp không hợp lệ.");
                }
            }
        }
        else throw new BusinessException(BusinessError.Validation, "Không hỗ trợ loại dữ liệu này.");
        var payload = value?.ToJsonString() ?? "null"; J.Require(Encoding.UTF8.GetByteCount(payload) <= 1000000, "Dữ liệu vượt quá 1 MB."); return payload;
    }
    public static SavedResponse Save(IUnitOfWork db, Account user, SaveWorkspaceRequest data)
    {
        var key = data.Key; var value = data.Value; var payload = ValidateState(key, value); var draft = key.StartsWith("workbench.draft."); var record = draft ? key[16..] : key;
        if (draft) J.Require(db.Templates.FindPublishedId(record) is not null, "Không tìm thấy mẫu văn bản.");
        else if (key == "stpnd30.practice.fav")
        {
            var names = db.Templates.ListIds().ToHashSet();
            J.Require(((JsonArray)value!).All(x => names.Contains(x!.GetValue<string>())), "Danh sách chứa mã mẫu không tồn tại.");
        }
        if (!draft) payload = new JsonObject { ["value"] = value?.DeepClone() }.ToJsonString();
        db.State.Save(user.Profile, record, payload, draft);
        return new();
    }
}
