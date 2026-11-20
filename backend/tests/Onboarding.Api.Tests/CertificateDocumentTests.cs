using System.Text;
using Onboarding.Api.Services;
using QuestPDF.Infrastructure;

namespace Onboarding.Api.Tests;

public class CertificateDocumentTests
{
    static CertificateDocumentTests()
    {
        QuestPDF.Settings.License = LicenseType.Community;
        QuestPDF.Settings.UseSystemFonts = false;
        // Brak glifu (np. „ł” w foncie) przerywa generowanie zamiast cicho wstawić pusty znak.
        QuestPDF.Settings.ThrowOnMissingTextGlyphs = true;
    }

    [Fact]
    public void Generates_pdf_with_polish_characters()
    {
        var data = new CertificateData(
            "Łucja", "Źdźbło-Żółkiewska", "Zasady bezpiecznej pracy – BHP (ąćęłńóśźż)",
            new DateTime(2026, 11, 20, 13, 5, 0, DateTimeKind.Utc), 86.67m, 80, Guid.NewGuid());

        var pdf = new CertificateDocument(data).GeneratePdf();

        Assert.True(pdf.Length > 1000);
        Assert.Equal("%PDF-", Encoding.ASCII.GetString(pdf, 0, 5));
    }
}
