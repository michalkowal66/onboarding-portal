using System.Globalization;
using System.Text;
using Onboarding.Api.Common;

namespace Onboarding.Api.Features.Reports;

/// <summary>
/// Prosty zapis CSV zgodny z polskim Excelem: separator „;”, przecinek dziesiętny, UTF-8 z BOM.
/// Daty w UTC są zamieniane na czas polski.
/// Wartości zaczynające się od =, +, -, @ są poprzedzane apostrofem (ochrona przed CSV injection).
/// </summary>
public class Csv
{
    private static readonly CultureInfo Polish = CultureInfo.GetCultureInfo("pl-PL");
    private readonly StringBuilder _sb = new();

    public Csv Row(params object?[] values)
    {
        _sb.AppendJoin(';', values.Select(Format)).Append("\r\n");
        return this;
    }

    public byte[] ToBytes() => [.. Encoding.UTF8.GetPreamble(), .. Encoding.UTF8.GetBytes(_sb.ToString())];

    private static string Format(object? value)
    {
        var text = value switch
        {
            null => "",
            decimal d => d.ToString("0.##", Polish),
            DateTime dt => (dt.Kind == DateTimeKind.Utc ? PolishTime.FromUtc(dt) : dt).ToString("yyyy-MM-dd HH:mm", Polish),
            bool b => b ? "tak" : "nie",
            _ => Convert.ToString(value, Polish) ?? "",
        };

        if (text.Length > 0 && "=+-@\t\r".Contains(text[0]) && value is string)
            text = "'" + text;

        return text.IndexOfAny([';', '"', '\n', '\r']) >= 0 ? $"\"{text.Replace("\"", "\"\"")}\"" : text;
    }
}
