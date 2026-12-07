using System.Globalization;
using Onboarding.Api.Common;
using Onboarding.Api.Services.Pdf;
using PdfSharp.Drawing;
using PdfSharp.Pdf;

namespace Onboarding.Api.Services;

public record CertificateData(
    string FirstName,
    string LastName,
    string CourseTitle,
    DateTime PassedAtUtc,
    decimal ScorePercent,
    int PassThresholdPercent,
    Guid CertificateId);

/// <summary>Zaświadczenie o ukończeniu szkolenia (A4 poziomo) generowane przez PDFsharp (licencja MIT).</summary>
public class CertificateDocument(CertificateData data)
{
    private static readonly CultureInfo Polish = CultureInfo.GetCultureInfo("pl-PL");

    private static readonly XColor Accent = XColor.FromArgb(0x1F, 0x3A, 0x5F);
    private static readonly XColor Muted = XColor.FromArgb(0x6B, 0x72, 0x80);
    private static readonly XColor Text = XColor.FromArgb(0x21, 0x21, 0x21);
    private static readonly XColor Rule = XColor.FromArgb(0xBD, 0xBD, 0xBD);

    private const double Margin = 28;

    public byte[] GeneratePdf()
    {
        LatoFontResolver.EnsureRegistered();

        using var document = new PdfDocument();
        document.Info.Title = $"Zaświadczenie – {data.CourseTitle}";
        document.Info.Author = "Platforma szkoleń wdrożeniowych";
        document.Info.Subject = $"Zaświadczenie o ukończeniu szkolenia: {data.FirstName} {data.LastName}";

        var page = document.AddPage();
        page.Size = PdfSharp.PageSize.A4;
        page.Orientation = PdfSharp.PageOrientation.Landscape;

        using (var gfx = XGraphics.FromPdfPage(page))
        {
            Compose(gfx, page.Width.Point, page.Height.Point);
        }

        using var output = new MemoryStream();
        document.Save(output);
        return output.ToArray();
    }

    private void Compose(XGraphics gfx, double width, double height)
    {
        // Podwójna ramka
        var outer = new XRect(Margin, Margin, width - 2 * Margin, height - 2 * Margin);
        gfx.DrawRectangle(new XPen(Accent, 2), outer);
        var inner = outer;
        inner.Inflate(-6, -6);
        gfx.DrawRectangle(new XPen(Accent, 0.75), inner);

        var content = inner;
        content.Inflate(-60, -40);
        var center = content.X + content.Width / 2;
        var y = content.Y + 12;

        y = DrawSpaced(gfx, "PLATFORMA SZKOLEŃ WDROŻENIOWYCH", Font(11), Muted, center, y, spacing: 1.6) + 30;
        y = DrawSpaced(gfx, "ZAŚWIADCZENIE", Font(40, XFontStyleEx.Bold), Accent, center, y, spacing: 3) + 6;
        y = DrawCentered(gfx, "o ukończeniu szkolenia wewnętrznego", Font(16, XFontStyleEx.Italic), Muted, center, y) + 30;
        y = DrawCentered(gfx, "Niniejszym zaświadcza się, że", Font(14), Text, center, y) + 8;
        y = DrawCentered(gfx, $"{data.FirstName} {data.LastName}", Font(32, XFontStyleEx.Bold), Text, center, y) + 6;
        gfx.DrawLine(new XPen(Rule, 0.75), center - 160, y, center + 160, y);
        y += 16;
        y = DrawCentered(gfx, "ukończył(a) szkolenie", Font(14), Text, center, y) + 6;

        foreach (var line in WrapLines(gfx, $"„{data.CourseTitle}”", Font(22, XFontStyleEx.Bold), content.Width))
            y = DrawCentered(gfx, line, Font(22, XFontStyleEx.Bold), Accent, center, y) + 2;

        y += 8;
        DrawSegmentsCentered(gfx, center, y,
            ("i zaliczył(a) test końcowy z wynikiem ", Font(14)),
            ($"{data.ScorePercent.ToString("0.##", Polish)}%", Font(14, XFontStyleEx.Bold)),
            ($" (wymagane minimum: {data.PassThresholdPercent}%).", Font(14)));

        // Stopka: data zaliczenia i numer zaświadczenia
        var passedAt = PolishTime.FromUtc(data.PassedAtUtc);
        var footerTop = content.Bottom - 34;
        var footer = new XRect(content.X, footerTop, content.Width, 40);
        gfx.DrawString("Data zaliczenia", Font(10), new XSolidBrush(Muted), footer, XStringFormats.TopLeft);
        gfx.DrawString(passedAt.ToString("d MMMM yyyy 'r.'", Polish), Font(14, XFontStyleEx.Bold), new XSolidBrush(Text),
            new XRect(footer.X, footerTop + 14, footer.Width, 20), XStringFormats.TopLeft);
        gfx.DrawString("Numer zaświadczenia", Font(10), new XSolidBrush(Muted), footer, XStringFormats.TopRight);
        gfx.DrawString(data.CertificateId.ToString().ToUpperInvariant(), Font(10), new XSolidBrush(Text),
            new XRect(footer.X, footerTop + 16, footer.Width, 20), XStringFormats.TopRight);
    }

    private static XFont Font(double size, XFontStyleEx style = XFontStyleEx.Regular) =>
        new(LatoFontResolver.FamilyName, size, style, new XPdfFontOptions(PdfFontEncoding.Unicode));

    /// <summary>Rysuje wyśrodkowany wiersz i zwraca pozycję Y pod nim.</summary>
    private static double DrawCentered(XGraphics gfx, string text, XFont font, XColor color, double center, double y)
    {
        var size = gfx.MeasureString(text, font);
        gfx.DrawString(text, font, new XSolidBrush(color), new XRect(center - size.Width / 2, y, size.Width, size.Height), XStringFormats.TopLeft);
        return y + size.Height;
    }

    /// <summary>Wyśrodkowany tekst ze zwiększonymi odstępami między literami.</summary>
    private static double DrawSpaced(XGraphics gfx, string text, XFont font, XColor color, double center, double y, double spacing)
    {
        var widths = text.Select(c => gfx.MeasureString(c.ToString(), font).Width).ToArray();
        var height = gfx.MeasureString(text, font).Height;
        var x = center - (widths.Sum() + spacing * (text.Length - 1)) / 2;
        var brush = new XSolidBrush(color);
        for (var i = 0; i < text.Length; i++)
        {
            gfx.DrawString(text[i].ToString(), font, brush, new XRect(x, y, widths[i], height), XStringFormats.TopLeft);
            x += widths[i] + spacing;
        }
        return y + height;
    }

    /// <summary>Wiersz złożony z fragmentów o różnych stylach (np. pogrubiony wynik), wyśrodkowany jako całość.</summary>
    private static void DrawSegmentsCentered(XGraphics gfx, double center, double y, params (string Text, XFont Font)[] segments)
    {
        var sizes = segments.Select(s => gfx.MeasureString(s.Text, s.Font)).ToArray();
        var x = center - sizes.Sum(s => s.Width) / 2;
        var brush = new XSolidBrush(Text);
        for (var i = 0; i < segments.Length; i++)
        {
            gfx.DrawString(segments[i].Text, segments[i].Font, brush, new XRect(x, y, sizes[i].Width, sizes[i].Height), XStringFormats.TopLeft);
            x += sizes[i].Width;
        }
    }

    /// <summary>Dzieli długi tekst (np. nazwę kursu) na wiersze mieszczące się w podanej szerokości.</summary>
    private static List<string> WrapLines(XGraphics gfx, string text, XFont font, double maxWidth)
    {
        var lines = new List<string>();
        var current = "";
        foreach (var word in text.Split(' ', StringSplitOptions.RemoveEmptyEntries))
        {
            var candidate = current.Length == 0 ? word : $"{current} {word}";
            if (current.Length > 0 && gfx.MeasureString(candidate, font).Width > maxWidth)
            {
                lines.Add(current);
                current = word;
            }
            else
            {
                current = candidate;
            }
        }
        if (current.Length > 0) lines.Add(current);
        return lines;
    }
}
