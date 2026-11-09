using Microsoft.EntityFrameworkCore;
using Onboarding.Api.Data;

namespace Onboarding.Api.Features.Courses;

/// <summary>Opublikowany kurs musi zawsze mieć co najmniej jeden moduł i jedno pytanie.</summary>
public static class PublishGuard
{
    public static async Task EnsureNotLastModuleAsync(AppDbContext db, int courseId, CancellationToken ct, Action<string> fail)
    {
        var course = await db.Courses.Where(c => c.Id == courseId)
            .Select(c => new { c.IsPublished, Count = c.Modules.Count })
            .SingleAsync(ct);
        if (course.IsPublished && course.Count <= 1)
            fail("Nie można usunąć ostatniego modułu opublikowanego kursu. Najpierw cofnij publikację.");
    }

    public static async Task EnsureNotLastQuestionAsync(AppDbContext db, int courseId, CancellationToken ct, Action<string> fail)
    {
        var course = await db.Courses.Where(c => c.Id == courseId)
            .Select(c => new { c.IsPublished, Count = c.Questions.Count(q => !q.IsArchived) })
            .SingleAsync(ct);
        if (course.IsPublished && course.Count <= 1)
            fail("Nie można usunąć ostatniego pytania opublikowanego kursu. Najpierw cofnij publikację.");
    }
}
