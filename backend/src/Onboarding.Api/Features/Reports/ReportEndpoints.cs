using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using Microsoft.Net.Http.Headers;
using Onboarding.Api.Common;
using Onboarding.Api.Data;
using Onboarding.Api.Features.Attempts;
using Onboarding.Api.Services;

namespace Onboarding.Api.Features.Reports;

internal static class ReportLabels
{
    public static string Status(CourseStatus status) => status switch
    {
        CourseStatus.NotStarted => "Nierozpoczęty",
        CourseStatus.InProgress => "W trakcie",
        CourseStatus.ReadyForTest => "Czeka na test",
        CourseStatus.Failed => "Test niezaliczony",
        CourseStatus.Passed => "Zaliczony",
        _ => status.ToString(),
    };

    public static async Task SendCsvAsync(HttpContext http, byte[] content, string fileName, CancellationToken ct)
    {
        var disposition = new ContentDispositionHeaderValue("attachment");
        disposition.SetHttpFileName(fileName);
        http.Response.Headers[HeaderNames.ContentDisposition] = disposition.ToString();
        http.Response.ContentType = "text/csv; charset=utf-8";
        await http.Response.Body.WriteAsync(content, ct);
    }

    public static string Stamp() => DateTime.UtcNow.ToString("yyyy-MM-dd");
}

// ---------- GET admin/reports/courses ----------

public class CoursesReportEndpoint(AppDbContext db) : EndpointWithoutRequest<List<CourseReportSummaryDto>>
{
    public override void Configure()
    {
        Get("admin/reports/courses");
        Roles(Common.Roles.Admin);
        Summary(s => s.Summary = "Podsumowanie wszystkich kursów: kto zaliczył, kto nie, średnie wyniki");
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        var reports = await ReportService.BuildAsync(db, null, ct);
        await Send.OkAsync(reports.Select(r => r.Summary).ToList(), ct);
    }
}

// ---------- GET admin/reports/courses/{id} ----------

public record CourseReportRequest(int Id);

/// <summary>Filtr wierszy raportu kursu: wszyscy, jeszcze nie zaliczyli albo konkretny status.</summary>
public enum LearnerFilter
{
    All,
    Pending,
    /// <summary>W trakcie lub czeka na test – jak licznik „W trakcie” w podsumowaniu.</summary>
    Active,
    /// <summary>Osoby wypisane z kursu, które mają w nim historię podejść.</summary>
    Former,
    NotStarted,
    InProgress,
    ReadyForTest,
    Failed,
    Passed,
}

public class CourseReportPageRequest : PagedRequest
{
    public int Id { get; set; }
    [QueryParam] public string? Search { get; set; }
    [QueryParam] public LearnerFilter Filter { get; set; } = LearnerFilter.All;
}

public class CourseReportPageValidator : Validator<CourseReportPageRequest>
{
    public CourseReportPageValidator() => this.AddPagingRules();
}

/// <summary>Podsumowanie liczone ze wszystkich przypisanych osób; lista osób – filtrowana i stronicowana.</summary>
public record CourseReportPageDto(CourseReportSummaryDto Summary, PagedResult<LearnerReportRowDto> Learners);

public class CourseReportEndpoint(AppDbContext db) : Endpoint<CourseReportPageRequest, CourseReportPageDto>
{
    public override void Configure()
    {
        Get("admin/reports/courses/{id}");
        Roles(Common.Roles.Admin);
        Summary(s => s.Summary = "Raport kursu: status przypisanych osób (wyszukiwanie, filtr statusu, stronicowanie)");
    }

    public override async Task HandleAsync(CourseReportPageRequest req, CancellationToken ct)
    {
        var report = (await ReportService.BuildAsync(db, req.Id, ct)).SingleOrDefault();
        if (report is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        IEnumerable<LearnerReportRowDto> rows = report.Learners;
        if (!string.IsNullOrWhiteSpace(req.Search))
        {
            var term = req.Search.Trim();
            rows = rows.Where(r =>
                $"{r.FirstName} {r.LastName}".Contains(term, StringComparison.CurrentCultureIgnoreCase) ||
                $"{r.LastName} {r.FirstName}".Contains(term, StringComparison.CurrentCultureIgnoreCase) ||
                r.Email.Contains(term, StringComparison.OrdinalIgnoreCase));
        }

        // Filtry statusów dotyczą osób przypisanych – tak jak liczniki w podsumowaniu.
        rows = req.Filter switch
        {
            LearnerFilter.All => rows,
            LearnerFilter.Former => rows.Where(r => !r.IsAssigned),
            LearnerFilter.Pending => rows.Where(r => r.IsAssigned && r.Status != CourseStatus.Passed),
            LearnerFilter.Active => rows.Where(r => r.IsAssigned && (r.Status is CourseStatus.InProgress or CourseStatus.ReadyForTest)),
            _ => rows.Where(r => r.IsAssigned && r.Status.ToString() == req.Filter.ToString()),
        };

        await Send.OkAsync(new CourseReportPageDto(report.Summary, rows.ToList().ToPaged(req)), ct);
    }
}

// ---------- GET admin/reports/courses.csv ----------

public class CoursesReportCsvEndpoint(AppDbContext db) : EndpointWithoutRequest
{
    public override void Configure()
    {
        Get("admin/reports/courses.csv");
        Roles(Common.Roles.Admin);
        Summary(s => s.Summary = "Eksport podsumowania kursów do CSV");
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        var csv = new Csv().Row("Kurs", "Opublikowany", "Przypisanych", "Zaliczyło", "Nie zaliczyło", "W trakcie",
            "Nie rozpoczęło", "Zdawalność [%]", "Liczba podejść", "Średni wynik [%]", "Średni najlepszy wynik [%]",
            "Wypisani z historią podejść");

        foreach (var s in (await ReportService.BuildAsync(db, null, ct)).Select(r => r.Summary))
            csv.Row(s.Title, s.IsPublished, s.AssignedCount, s.PassedCount, s.FailedCount, s.InProgressCount,
                s.NotStartedCount, s.PassRatePercent, s.AttemptCount, s.AverageScorePercent, s.AverageBestScorePercent,
                s.FormerLearnerCount);

        await ReportLabels.SendCsvAsync(HttpContext, csv.ToBytes(), $"raport-kursy-{ReportLabels.Stamp()}.csv", ct);
    }
}

// ---------- GET admin/reports/courses/{id}.csv ----------

public class CourseReportCsvEndpoint(AppDbContext db) : Endpoint<CourseReportRequest>
{
    public override void Configure()
    {
        Get("admin/reports/courses/{id}.csv");
        Roles(Common.Roles.Admin);
        Summary(s => s.Summary = "Eksport raportu kursu do CSV");
    }

    public override async Task HandleAsync(CourseReportRequest req, CancellationToken ct)
    {
        var report = (await ReportService.BuildAsync(db, req.Id, ct)).SingleOrDefault();
        if (report is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        var csv = new Csv().Row("Nazwisko", "Imię", "E-mail", "Konto aktywne", "Status", "Postęp [%]", "Ukończone moduły",
            "Liczba podejść", "Najlepszy wynik [%]", "Ostatnie podejście", "Data zaliczenia", "Rozpoczęty test (niewysłany)",
            "Przypisany do kursu", "Przypisano");
        foreach (var r in report.Learners)
            csv.Row(r.LastName, r.FirstName, r.Email, r.IsActive, ReportLabels.Status(r.Status), r.ProgressPercent,
                $"{r.CompletedModules}/{r.ModuleCount}", r.AttemptCount, r.BestScorePercent, r.LastAttemptAt, r.PassedAt, r.OpenAttemptStartedAt,
                r.IsAssigned ? "tak" : "nie (wypisany z kursu)", r.AssignedAt);

        await ReportLabels.SendCsvAsync(HttpContext, csv.ToBytes(), $"raport-kurs-{report.Summary.CourseId}-{ReportLabels.Stamp()}.csv", ct);
    }
}

// ---------- GET admin/users/{id}/attempts ----------

public record UserAttemptsRequest(int Id);

public class UserAttemptsEndpoint(AppDbContext db) : Endpoint<UserAttemptsRequest, List<AttemptHistoryItemDto>>
{
    public override void Configure()
    {
        Get("admin/users/{id}/attempts");
        Roles(Common.Roles.Admin);
        Summary(s => s.Summary = "Pełna historia podejść wybranego pracownika");
    }

    public override async Task HandleAsync(UserAttemptsRequest req, CancellationToken ct)
    {
        if (!await db.Users.AnyAsync(u => u.Id == req.Id, ct))
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        await AttemptService.FinalizeExpiredAsync(db, ct, req.Id);
        var history = await db.TestAttempts
            .Where(a => a.UserId == req.Id && a.SubmittedAt != null)
            .OrderByDescending(a => a.SubmittedAt)
            .Select(a => new AttemptHistoryItemDto(a.Id, a.CourseId, a.Course.Title, a.StartedAt, a.SubmittedAt!.Value,
                a.CorrectCount, a.TotalCount, a.ScorePercent, a.Passed, a.AutoSubmitted))
            .ToListAsync(ct);

        await Send.OkAsync(history, ct);
    }
}
