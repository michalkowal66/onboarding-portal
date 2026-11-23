using System.Text;
using Onboarding.Api.Features.Reports;

namespace Onboarding.Api.Tests;

public class CsvTests
{
    private static string Write(params object?[] values)
    {
        var bytes = new Csv().Row(values).ToBytes();
        Assert.Equal(Encoding.UTF8.GetPreamble(), bytes[..3]); // BOM – Excel poprawnie odczyta polskie znaki
        return Encoding.UTF8.GetString(bytes[3..]);
    }

    [Fact]
    public void Uses_semicolon_and_polish_decimal_separator()
    {
        Assert.Equal("Żółć;86,67;tak;\r\n", Write("Żółć", 86.67m, true, null));
    }

    [Fact]
    public void Quotes_values_with_separators_and_quotes()
    {
        Assert.Equal("\"a;b\";\"say \"\"hi\"\"\"\r\n", Write("a;b", "say \"hi\""));
    }

    [Theory]
    [InlineData("=HYPERLINK(\"x\")")]
    [InlineData("+48 123")]
    [InlineData("-1+1")]
    [InlineData("@SUM(A1)")]
    public void Neutralizes_formula_injection(string value)
    {
        Assert.StartsWith("'", Write(value).TrimStart('"'));
    }

    [Fact]
    public void Formats_dates_in_sortable_form()
    {
        Assert.Equal("2026-11-20 13:05\r\n", Write(new DateTime(2026, 11, 20, 13, 5, 0)));
    }
}

public class CsvTimeZoneTests
{
    [Fact]
    public void Utc_dates_are_written_in_polish_time()
    {
        var bytes = new Csv().Row(new DateTime(2026, 7, 1, 10, 0, 0, DateTimeKind.Utc)).ToBytes();

        // Lipiec – czas letni, UTC+2.
        Assert.Equal("2026-07-01 12:00\r\n", Encoding.UTF8.GetString(bytes[3..]));
    }
}
