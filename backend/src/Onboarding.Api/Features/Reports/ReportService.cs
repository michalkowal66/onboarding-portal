using Microsoft.EntityFrameworkCore;
using Onboarding.Api.Data;
using Onboarding.Api.Features.Attempts;
using Onboarding.Api.Services;

namespace Onboarding.Api.Features.Reports;

public record CourseReportSummaryDto(
    int CourseId,
    string Title,
    bool IsPublished,
    int AssignedCount,
    int PassedCount,
    int FailedCount,
    int InProgressCount,
    int NotStartedCount,
    int AttemptCount,
    /// <summary>Średnia ze wszystkich wysłanych podejść.</summary>
    decimal? AverageScorePercent,
    /// <summary>Średnia z najlepszych wyników poszczególnych osób.</summary>
    decimal? AverageBestScorePercent,
    int PassRatePercent,
    /// <summary>Osoby wypisane z kursu, które mają w nim historię podejść.</summary>
    int FormerLearnerCount,
    /// <summary>Podejścia osób wypisanych – część AttemptCount.</summary>
    int FormerAttemptCount);

public record LearnerReportRowDto(
    int UserId,
    string FirstName,
    string LastName,
    string Email,
    bool IsActive,
    CourseStatus Status,
    int ProgressPercent,
    int CompletedModules,
    int ModuleCount,
    int AttemptCount,
    decimal? BestScorePercent,
    DateTime? LastAttemptAt,
    DateTime? PassedAt,
    Guid? PassedAttemptId,
    /// <summary>Rozpoczęty, jeszcze niewysłany test (np. porzucony w kursie bez limitu czasu).</summary>
    DateTime? OpenAttemptStartedAt,
    /// <summary>false = osoba wypisana z kursu, widoczna w raporcie ze względu na historię podejść.</summary>
    bool IsAssigned,
    DateTime? AssignedAt);

public record CourseReportDto(CourseReportSummaryDto Summary, List<LearnerReportRowDto> Learners);

/// <summary>
/// Raport dla działu kadr: kto zaliczył, kto jeszcze nie, średnie wyniki.
/// Wiersze raportu to osoby przypisane do kursu oraz osoby wypisane, które mają w nim historię podejść
/// (odpięcie kursu nie usuwa historii, więc raport musi ją pokazywać).
/// Statusy, zdawalność i średni najlepszy wynik dotyczą osób przypisanych; liczba podejść i średni wynik
/// podejść – wszystkich podejść do kursu. Dane liczone kilkoma zapytaniami zbiorczymi.
/// </summary>
public static class ReportService
{
    private record AttemptStats(int Count, decimal? Best, decimal Sum, DateTime? Last, DateTime? PassedAt, Guid? PassedId);

    public static async Task<List<CourseReportDto>> BuildAsync(AppDbContext db, int? courseId, CancellationToken ct)
    {
        await AttemptService.FinalizeExpiredAsync(db, ct, courseId: courseId);

        var courses = await db.Courses
            .Where(c => courseId == null || c.Id == courseId)
            .OrderBy(c => c.Title)
            .Select(c => new { c.Id, c.Title, c.IsPublished, ModuleCount = c.Modules.Count })
            .ToListAsync(ct);
        var courseIds = courses.Select(c => c.Id).ToList();

        var assignments = await db.CourseAssignments
            .Where(a => courseIds.Contains(a.CourseId))
            .Select(a => new
            {
                a.CourseId, a.UserId, a.AssignedAt,
                a.User.FirstName, a.User.LastName, a.User.Email, a.User.IsActive,
            })
            .ToListAsync(ct);

        var completed = await db.ModuleProgress
            .Where(p => courseIds.Contains(p.Module.CourseId))
            .GroupBy(p => new { p.UserId, p.Module.CourseId })
            .Select(g => new { g.Key.UserId, g.Key.CourseId, Count = g.Count() })
            .ToDictionaryAsync(x => (x.UserId, x.CourseId), x => x.Count, ct);

        var submitted = await db.TestAttempts
            .Where(a => courseIds.Contains(a.CourseId) && a.SubmittedAt != null)
            .Select(a => new { a.Id, a.UserId, a.CourseId, a.ScorePercent, a.Passed, SubmittedAt = a.SubmittedAt!.Value })
            .ToListAsync(ct);

        var stats = submitted
            .GroupBy(a => (a.UserId, a.CourseId))
            .ToDictionary(g => g.Key, g =>
            {
                var passed = g.Where(a => a.Passed).OrderBy(a => a.SubmittedAt).FirstOrDefault();
                return new AttemptStats(g.Count(), g.Max(a => a.ScorePercent), g.Sum(a => a.ScorePercent),
                    g.Max(a => a.SubmittedAt), passed?.SubmittedAt, passed?.Id);
            });

        var openAttempts = await db.TestAttempts
            .Where(a => courseIds.Contains(a.CourseId) && a.SubmittedAt == null)
            .GroupBy(a => new { a.UserId, a.CourseId })
            .Select(g => new { g.Key.UserId, g.Key.CourseId, StartedAt = g.Max(a => a.StartedAt) })
            .ToListAsync(ct);
        var open = openAttempts.ToDictionary(a => (a.UserId, a.CourseId), a => a.StartedAt);

        // Osoby wypisane z kursu, które mają w nim podejścia (wysłane lub rozpoczęte).
        var assignedKeys = assignments.Select(a => (a.UserId, a.CourseId)).ToHashSet();
        var formerKeys = submitted.Select(a => (a.UserId, a.CourseId)).Concat(open.Keys)
            .Where(k => !assignedKeys.Contains(k))
            .ToHashSet();
        var formerUserIds = formerKeys.Select(k => k.UserId).Distinct().ToList();
        var formerUsers = await db.Users
            .Where(u => formerUserIds.Contains(u.Id))
            .Select(u => new { u.Id, u.FirstName, u.LastName, u.Email, u.IsActive })
            .ToDictionaryAsync(u => u.Id, ct);

        var participants = assignments
            .Select(a => new Participant(a.CourseId, a.UserId, a.FirstName, a.LastName, a.Email, a.IsActive, true, a.AssignedAt))
            .Concat(formerKeys.Select(k =>
            {
                var u = formerUsers[k.UserId];
                return new Participant(k.CourseId, u.Id, u.FirstName, u.LastName, u.Email, u.IsActive, false, null);
            }))
            .ToList();

        return courses.Select(course =>
        {
            var rows = participants
                .Where(p => p.CourseId == course.Id)
                .Select(p =>
                {
                    var key = (p.UserId, course.Id);
                    stats.TryGetValue(key, out var s);
                    var progress = new CourseProgress(
                        course.ModuleCount, completed.GetValueOrDefault(key), s?.Count ?? 0, s?.Best,
                        s?.PassedAt is not null, open.ContainsKey(key) ? Guid.Empty : null);
                    return new LearnerReportRowDto(
                        p.UserId, p.FirstName, p.LastName, p.Email, p.IsActive, progress.Status, progress.ProgressPercent,
                        Math.Min(progress.CompletedModules, course.ModuleCount), course.ModuleCount, progress.AttemptCount,
                        s?.Best, s?.Last, s?.PassedAt, s?.PassedId,
                        open.TryGetValue(key, out var openStartedAt) ? openStartedAt : null, p.IsAssigned, p.AssignedAt);
                })
                .OrderByDescending(r => r.IsAssigned).ThenBy(r => r.LastName).ThenBy(r => r.FirstName)
                .ToList();

            var assigned = rows.Where(r => r.IsAssigned).ToList();
            var former = rows.Where(r => !r.IsAssigned).ToList();
            var courseAttempts = submitted.Where(a => a.CourseId == course.Id).ToList();
            var bestScores = assigned.Where(r => r.BestScorePercent is not null).Select(r => r.BestScorePercent!.Value).ToList();
            var passedCount = assigned.Count(r => r.Status == CourseStatus.Passed);

            var summary = new CourseReportSummaryDto(
                course.Id, course.Title, course.IsPublished,
                AssignedCount: assigned.Count,
                PassedCount: passedCount,
                FailedCount: assigned.Count(r => r.Status == CourseStatus.Failed),
                InProgressCount: assigned.Count(r => r.Status is CourseStatus.InProgress or CourseStatus.ReadyForTest),
                NotStartedCount: assigned.Count(r => r.Status == CourseStatus.NotStarted),
                AttemptCount: courseAttempts.Count,
                AverageScorePercent: courseAttempts.Count == 0 ? null : Round(courseAttempts.Average(a => a.ScorePercent)),
                AverageBestScorePercent: bestScores.Count == 0 ? null : Round(bestScores.Average()),
                PassRatePercent: assigned.Count == 0 ? 0 : (int)Math.Round(passedCount * 100m / assigned.Count, MidpointRounding.AwayFromZero),
                FormerLearnerCount: former.Count,
                FormerAttemptCount: former.Sum(r => r.AttemptCount));

            return new CourseReportDto(summary, rows);
        }).ToList();
    }

    private record Participant(
        int CourseId, int UserId, string FirstName, string LastName, string Email, bool IsActive, bool IsAssigned, DateTime? AssignedAt);

    private static decimal Round(decimal value) => Math.Round(value, 2, MidpointRounding.AwayFromZero);
}
