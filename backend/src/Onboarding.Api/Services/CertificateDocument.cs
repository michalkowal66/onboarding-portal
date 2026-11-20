using System.Globalization;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace Onboarding.Api.Services;

public record CertificateData(
    string FirstName,
    string LastName,
    string CourseTitle,
    DateTime PassedAtUtc,
    decimal ScorePercent,
    int PassThresholdPercent,
    Guid CertificateId);

/// <summary>Zaświadczenie o ukończeniu szkolenia (A4 poziomo) generowane przez QuestPDF.</summary>
public class CertificateDocument(CertificateData data) : IDocument
{
    private static readonly CultureInfo Polish = CultureInfo.GetCultureInfo("pl-PL");
    private static readonly TimeZoneInfo PolishTime = ResolvePolishTimeZone();

    /// <summary>Font wbudowany w QuestPDF – zawiera polskie znaki diakrytyczne.</summary>
    private const string FontFamily = "Lato";
    private const string Accent = "#1F3A5F";
    private const string Muted = "#6B7280";

    public DocumentMetadata GetMetadata() => new()
    {
        Title = $"Zaświadczenie – {data.CourseTitle}",
        Author = "Platforma szkoleń wdrożeniowych",
        Subject = $"Zaświadczenie o ukończeniu szkolenia: {data.FirstName} {data.LastName}",
        Language = "pl-PL",
    };

    public void Compose(IDocumentContainer container)
    {
        var passedAt = TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(data.PassedAtUtc, DateTimeKind.Utc), PolishTime);

        container.Page(page =>
        {
            page.Size(PageSizes.A4.Landscape());
            page.Margin(28);
            page.DefaultTextStyle(t => t.FontFamily(FontFamily).FontSize(14).FontColor(Colors.Grey.Darken4));

            page.Content()
                .Border(2).BorderColor(Accent)
                .Padding(6)
                .Border(0.75f).BorderColor(Accent)
                .PaddingVertical(40).PaddingHorizontal(60)
                .Column(col =>
                {
                    col.Spacing(10);

                    col.Item().AlignCenter().Text("PLATFORMA SZKOLEŃ WDROŻENIOWYCH")
                        .FontSize(11).LetterSpacing(0.15f).FontColor(Muted);

                    col.Item().PaddingTop(18).AlignCenter().Text("ZAŚWIADCZENIE")
                        .FontSize(40).Bold().LetterSpacing(0.08f).FontColor(Accent);

                    col.Item().AlignCenter().Text("o ukończeniu szkolenia wewnętrznego")
                        .FontSize(16).Italic().FontColor(Muted);

                    col.Item().PaddingTop(26).AlignCenter().Text("Niniejszym zaświadcza się, że");

                    col.Item().AlignCenter().Text($"{data.FirstName} {data.LastName}")
                        .FontSize(32).Bold();

                    col.Item().AlignCenter().Width(320).LineHorizontal(0.75f).LineColor(Colors.Grey.Lighten1);

                    col.Item().PaddingTop(6).AlignCenter().Text("ukończył(a) szkolenie");

                    col.Item().AlignCenter().Text($"„{data.CourseTitle}”")
                        .FontSize(22).SemiBold().FontColor(Accent);

                    col.Item().AlignCenter().Text(text =>
                    {
                        text.Span("i zaliczył(a) test końcowy z wynikiem ");
                        text.Span($"{data.ScorePercent.ToString("0.##", Polish)}%").Bold();
                        text.Span($" (wymagane minimum: {data.PassThresholdPercent}%).");
                    });

                    col.Item().ExtendVertical().AlignBottom().Row(row =>
                    {
                        row.RelativeItem().Column(c =>
                        {
                            c.Item().Text("Data zaliczenia").FontSize(10).FontColor(Muted);
                            c.Item().Text(passedAt.ToString("d MMMM yyyy 'r.'", Polish)).SemiBold();
                        });
                        row.RelativeItem().AlignRight().Column(c =>
                        {
                            c.Item().AlignRight().Text("Numer zaświadczenia").FontSize(10).FontColor(Muted);
                            c.Item().AlignRight().Text(data.CertificateId.ToString().ToUpperInvariant()).FontSize(10);
                        });
                    });
                });
        });
    }

    public byte[] GeneratePdf() => Document.Create(Compose).WithMetadata(GetMetadata()).GeneratePdf();

    private static TimeZoneInfo ResolvePolishTimeZone()
    {
        foreach (var id in new[] { "Europe/Warsaw", "Central European Standard Time" })
        {
            if (TimeZoneInfo.TryFindSystemTimeZoneById(id, out var tz)) return tz;
        }
        return TimeZoneInfo.Utc;
    }
}
