using System.Buffers.Binary;
using System.Text;
using Onboarding.Api.Services;
using Onboarding.Api.Services.Pdf;

namespace Onboarding.Api.Tests;

public class CertificateDocumentTests
{
    private static CertificateData Sample(string courseTitle = "Zasady bezpiecznej pracy") => new(
        "Łucja", "Źdźbło-Żółkiewska", courseTitle,
        new DateTime(2026, 11, 20, 13, 5, 0, DateTimeKind.Utc), 86.67m, 80, Guid.NewGuid());

    [Fact]
    public void Generates_valid_pdf()
    {
        var pdf = new CertificateDocument(Sample()).GeneratePdf();

        Assert.True(pdf.Length > 1000);
        Assert.Equal("%PDF-", Encoding.ASCII.GetString(pdf, 0, 5));
        Assert.Contains("%%EOF", Encoding.ASCII.GetString(pdf[^32..]));
    }

    [Fact]
    public void Long_course_title_is_wrapped_without_errors()
    {
        var title = string.Join(' ', Enumerable.Repeat("Bardzo długa nazwa szkolenia wdrożeniowego", 6));

        var pdf = new CertificateDocument(Sample(title)).GeneratePdf();

        Assert.Equal("%PDF-", Encoding.ASCII.GetString(pdf, 0, 5));
    }

    /// <summary>
    /// PDFsharp nie zgłasza błędu przy brakującym znaku w foncie – wstawia pusty glif. Dlatego sprawdzamy
    /// bezpośrednio tablicę znaków (cmap) osadzonych plików TTF: wszystkie polskie litery i znaki z szablonu.
    /// </summary>
    [Theory]
    [MemberData(nameof(FontFaces))]
    public void Embedded_font_contains_all_polish_characters(string faceName)
    {
        const string required = "ąćęłńóśźżĄĆĘŁŃÓŚŹŻ„”–%()-.,:0123456789"
            + "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

        var mapped = TrueTypeCmap.ReadCodePoints(LatoFontResolver.ReadFontFile(faceName));

        var missing = required.Where(c => !mapped.Contains(c)).ToArray();
        Assert.True(missing.Length == 0, $"Font {faceName} nie zawiera znaków: {new string(missing)}");
    }

    public static TheoryData<string> FontFaces => [.. LatoFontResolver.FaceNames];
}

/// <summary>Minimalny odczyt tablicy cmap z pliku TrueType (formaty 4 i 12) – na potrzeby testu pokrycia znaków.</summary>
internal static class TrueTypeCmap
{
    public static HashSet<int> ReadCodePoints(byte[] font)
    {
        var data = font.AsSpan();
        int numTables = BinaryPrimitives.ReadUInt16BigEndian(data[4..]);
        var cmapOffset = -1;
        for (var i = 0; i < numTables; i++)
        {
            var record = data[(12 + 16 * i)..];
            if (Encoding.ASCII.GetString(record[..4]) == "cmap")
                cmapOffset = (int)BinaryPrimitives.ReadUInt32BigEndian(record[8..]);
        }
        if (cmapOffset < 0) throw new InvalidDataException("Brak tablicy cmap.");

        var cmap = data[cmapOffset..];
        int subtables = BinaryPrimitives.ReadUInt16BigEndian(cmap[2..]);
        var result = new HashSet<int>();
        for (var i = 0; i < subtables; i++)
        {
            var entry = cmap[(4 + 8 * i)..];
            var platform = BinaryPrimitives.ReadUInt16BigEndian(entry);
            var encoding = BinaryPrimitives.ReadUInt16BigEndian(entry[2..]);
            if (platform != 3 || (encoding != 1 && encoding != 10)) continue; // Windows Unicode

            var sub = cmap[(int)BinaryPrimitives.ReadUInt32BigEndian(entry[4..])..];
            switch (BinaryPrimitives.ReadUInt16BigEndian(sub))
            {
                case 4: ReadFormat4(sub, result); break;
                case 12: ReadFormat12(sub, result); break;
            }
        }
        return result;
    }

    private static void ReadFormat4(ReadOnlySpan<byte> sub, HashSet<int> result)
    {
        int segCount = BinaryPrimitives.ReadUInt16BigEndian(sub[6..]) / 2;
        var endCodes = sub[14..];
        var startCodes = sub[(16 + 2 * segCount)..];
        var idDeltas = sub[(16 + 4 * segCount)..];
        var idRangeOffsets = sub[(16 + 6 * segCount)..];
        for (var s = 0; s < segCount; s++)
        {
            int end = BinaryPrimitives.ReadUInt16BigEndian(endCodes[(2 * s)..]);
            int start = BinaryPrimitives.ReadUInt16BigEndian(startCodes[(2 * s)..]);
            var delta = BinaryPrimitives.ReadInt16BigEndian(idDeltas[(2 * s)..]);
            int rangeOffset = BinaryPrimitives.ReadUInt16BigEndian(idRangeOffsets[(2 * s)..]);
            for (var c = start; c <= end && c != 0xFFFF; c++)
            {
                int glyph;
                if (rangeOffset == 0) glyph = (c + delta) & 0xFFFF;
                else
                {
                    var glyphIndexPos = 2 * s + rangeOffset + 2 * (c - start);
                    glyph = BinaryPrimitives.ReadUInt16BigEndian(idRangeOffsets[glyphIndexPos..]);
                    if (glyph != 0) glyph = (glyph + delta) & 0xFFFF;
                }
                if (glyph != 0) result.Add(c);
            }
        }
    }

    private static void ReadFormat12(ReadOnlySpan<byte> sub, HashSet<int> result)
    {
        var groups = BinaryPrimitives.ReadUInt32BigEndian(sub[12..]);
        for (var g = 0; g < groups; g++)
        {
            var group = sub[(16 + 12 * g)..];
            var start = BinaryPrimitives.ReadUInt32BigEndian(group);
            var end = BinaryPrimitives.ReadUInt32BigEndian(group[4..]);
            for (var c = start; c <= end; c++) result.Add((int)c);
        }
    }
}
