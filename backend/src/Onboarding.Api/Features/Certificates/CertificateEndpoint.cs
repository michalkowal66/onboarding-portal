using System.Text;
using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using Microsoft.Net.Http.Headers;
using Onboarding.Api.Common;
using Onboarding.Api.Data;
using Onboarding.Api.Domain;
using Onboarding.Api.Services;

namespace Onboarding.Api.Features.Certificates;

public record CertificateRequest(Guid Id);

/// <summary>
/// Kryterium odbioru: zaświadczenia NIE da się wygenerować przy wyniku poniżej progu.
/// Warunek sprawdza serwer – ukrycie przycisku w interfejsie nie jest zabezpieczeniem.
/// </summary>
public class CertificateEndpoint(AppDbContext db) : Endpoint<CertificateRequest>
{
    public override void Configure()
    {
        Get("attempts/{id}/certificate");
        Roles(Common.Roles.Learner, Common.Roles.Admin);
        Summary(s =>
        {
            s.Summary = "Zaświadczenie PDF dla zaliczonego podejścia";
            s.Description = "Kursant: tylko własne podejście. Administrator: dowolne. Niezaliczone podejście → 403.";
        });
    }

    public override async Task HandleAsync(CertificateRequest req, CancellationToken ct)
    {
        var query = db.TestAttempts.Where(a => a.Id == req.Id);
        if (!User.IsAdmin())
        {
            var userId = User.GetUserId();
            query = query.Where(a => a.UserId == userId);
        }

        var attempt = await query
            .Select(a => new
            {
                a.Id,
                a.Passed,
                a.SubmittedAt,
                a.ScorePercent,
                a.PassThresholdPercent,
                a.CorrectCount,
                a.TotalCount,
                a.User.FirstName,
                a.User.LastName,
                CourseTitle = a.Course.Title,
            })
            .SingleOrDefaultAsync(ct);

        // Cudze podejście = 404 (nie ujawniamy, że istnieje).
        if (attempt is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        // Dodatkowe, bezwzględne zabezpieczenie: wynik co najmniej 80% niezależnie od progu zapisanego w kursie.
        var meetsAbsoluteMinimum = attempt.CorrectCount * 100 >= Course.MinPassThresholdPercent * attempt.TotalCount;
        if (attempt.SubmittedAt is null || !attempt.Passed || attempt.TotalCount == 0 || !meetsAbsoluteMinimum)
            ThrowError(
                $"Zaświadczenie jest dostępne tylko po zaliczeniu testu (wynik co najmniej {Math.Max(attempt.PassThresholdPercent, Course.MinPassThresholdPercent)}%).",
                StatusCodes.Status403Forbidden);

        var pdf = new CertificateDocument(new CertificateData(
            attempt.FirstName, attempt.LastName, attempt.CourseTitle, attempt.SubmittedAt.Value,
            attempt.ScorePercent, attempt.PassThresholdPercent, attempt.Id)).GeneratePdf();

        var disposition = new ContentDispositionHeaderValue("attachment");
        disposition.SetHttpFileName($"Zaswiadczenie-{Slug(attempt.CourseTitle)}-{Slug(attempt.LastName)}.pdf");
        HttpContext.Response.Headers[HeaderNames.ContentDisposition] = disposition.ToString();
        HttpContext.Response.Headers[HeaderNames.CacheControl] = "no-store";

        await Send.BytesAsync(pdf, contentType: "application/pdf", cancellation: ct);
    }

    /// <summary>Nazwa pliku bez polskich znaków i spacji (zgodność ze starszymi przeglądarkami i systemami plików).</summary>
    private static string Slug(string value)
    {
        var map = new Dictionary<char, string>
        {
            ['ą'] = "a", ['ć'] = "c", ['ę'] = "e", ['ł'] = "l", ['ń'] = "n", ['ó'] = "o", ['ś'] = "s", ['ź'] = "z", ['ż'] = "z",
            ['Ą'] = "A", ['Ć'] = "C", ['Ę'] = "E", ['Ł'] = "L", ['Ń'] = "N", ['Ó'] = "O", ['Ś'] = "S", ['Ź'] = "Z", ['Ż'] = "Z",
        };
        var sb = new StringBuilder();
        foreach (var c in value.Trim())
        {
            if (map.TryGetValue(c, out var r)) sb.Append(r);
            else if (char.IsAsciiLetterOrDigit(c)) sb.Append(c);
            else if (sb.Length > 0 && sb[^1] != '-') sb.Append('-');
        }
        var slug = sb.ToString().Trim('-');
        return slug.Length == 0 ? "kurs" : slug[..Math.Min(slug.Length, 60)];
    }
}
