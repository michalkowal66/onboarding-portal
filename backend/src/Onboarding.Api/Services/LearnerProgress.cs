using Microsoft.EntityFrameworkCore;
using Onboarding.Api.Data;
using Onboarding.Api.Domain;

namespace Onboarding.Api.Services;

public enum CourseStatus
{
    NotStarted,
    InProgress,
    ReadyForTest,
    Failed,
    Passed,
}

/// <summary>Stan kursu z perspektywy kursanta – źródło paska postępu i odblokowywania kolejnych kroków.</summary>
public record CourseProgress(
    int ModuleCount,
    int CompletedModules,
    int AttemptCount,
    decimal? BestScorePercent,
    bool Passed,
    Guid? OpenAttemptId)
{
    public bool AllModulesCompleted => CompletedModules >= ModuleCount;

    /// <summary>Moduły + test końcowy traktowany jako ostatni krok kursu.</summary>
    public int ProgressPercent
    {
        get
        {
            var steps = ModuleCount + 1;
            var done = Math.Min(CompletedModules, ModuleCount) + (Passed ? 1 : 0);
            return (int)Math.Round(done * 100m / steps, MidpointRounding.AwayFromZero);
        }
    }

    public CourseStatus Status =>
        Passed ? CourseStatus.Passed
        : AllModulesCompleted && AttemptCount > 0 ? CourseStatus.Failed
        : AllModulesCompleted ? CourseStatus.ReadyForTest
        : CompletedModules > 0 || AttemptCount > 0 ? CourseStatus.InProgress
        : CourseStatus.NotStarted;
}

public static class LearnerAccess
{
    /// <summary>Kursy widoczne dla kursanta: przypisane mu i opublikowane.</summary>
    public static IQueryable<Course> VisibleCourses(this AppDbContext db, int userId) =>
        db.Courses.Where(c => c.IsPublished && c.Assignments.Any(a => a.UserId == userId));

    public static async Task<Dictionary<int, CourseProgress>> GetProgressAsync(
        AppDbContext db, int userId, IReadOnlyCollection<int> courseIds, CancellationToken ct)
    {
        var modules = await db.Modules
            .Where(m => courseIds.Contains(m.CourseId))
            .GroupBy(m => m.CourseId)
            .Select(g => new { CourseId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.CourseId, x => x.Count, ct);

        var completed = await db.ModuleProgress
            .Where(p => p.UserId == userId && courseIds.Contains(p.Module.CourseId))
            .GroupBy(p => p.Module.CourseId)
            .Select(g => new { CourseId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.CourseId, x => x.Count, ct);

        var attempts = await db.TestAttempts
            .Where(a => a.UserId == userId && a.SubmittedAt != null && courseIds.Contains(a.CourseId))
            .GroupBy(a => a.CourseId)
            .Select(g => new
            {
                CourseId = g.Key,
                Count = g.Count(),
                Best = g.Max(a => (decimal?)a.ScorePercent),
                Passed = g.Any(a => a.Passed),
            })
            .ToDictionaryAsync(x => x.CourseId, ct);

        var open = await db.TestAttempts
            .Where(a => a.UserId == userId && a.SubmittedAt == null && courseIds.Contains(a.CourseId))
            .GroupBy(a => a.CourseId)
            .Select(g => new { CourseId = g.Key, Id = g.OrderByDescending(a => a.StartedAt).Select(a => a.Id).First() })
            .ToDictionaryAsync(x => x.CourseId, x => x.Id, ct);

        return courseIds.ToDictionary(id => id, id =>
        {
            attempts.TryGetValue(id, out var a);
            return new CourseProgress(
                modules.GetValueOrDefault(id),
                completed.GetValueOrDefault(id),
                a?.Count ?? 0,
                a?.Best,
                a?.Passed ?? false,
                open.TryGetValue(id, out var openId) ? openId : null);
        });
    }
}
