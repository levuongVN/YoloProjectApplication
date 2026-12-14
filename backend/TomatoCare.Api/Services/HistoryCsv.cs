using System.Globalization;
using System.Text;

namespace TomatoCare.Api.Services;

internal static class HistoryCsv
{
    public const int MaxRows = 1000;

    internal static string Escape(string? value)
    {
        value ??= "";
        var first = 0;
        while (first < value.Length && (char.IsWhiteSpace(value[first]) || char.IsControl(value[first]) ||
            char.GetUnicodeCategory(value[first]) == UnicodeCategory.Format)) first++;
        if ((value.Length > 0 && value[0] is '\t' or '\r' or '\n') ||
            (first < value.Length && value[first] is '=' or '+' or '-' or '@' or '＝' or '＋' or '－' or '＠'))
            value = "'" + value;
        return "\"" + value.Replace("\"", "\"\"") + "\"";
    }

    public static byte[] Encode(IEnumerable<HistoryCsvRow> rows)
    {
        var result = new StringBuilder("\uFEFF");
        Append(result, ["Mã kết quả", "Tiêu đề", "Thời điểm lưu UTC", "Lớp chính", "Độ tin cậy", "Số vùng",
            "Phiên bản model", "Suy luận (ms)", "Ghi chú", "Phản hồi"]);
        foreach (var row in rows)
            Append(result, [row.Id.ToString(), row.Title, row.CreatedAt.ToUniversalTime().ToString("O", CultureInfo.InvariantCulture),
                row.ClassName, row.Confidence?.ToString(CultureInfo.InvariantCulture), row.Regions.ToString(CultureInfo.InvariantCulture),
                row.Version, row.InferenceMs.ToString(CultureInfo.InvariantCulture), row.Note,
                row.HasFeedback ? "Đã phản hồi" : "Chưa phản hồi"]);
        return Encoding.UTF8.GetBytes(result.ToString());
    }

    private static void Append(StringBuilder result, IEnumerable<string?> fields) =>
        result.AppendJoin(',', fields.Select(Escape)).Append("\r\n");
}

internal sealed record HistoryCsvRow(Guid Id, string? Title, DateTimeOffset CreatedAt, string? ClassName,
    decimal? Confidence, int Regions, string Version, int InferenceMs, string? Note, bool HasFeedback);
