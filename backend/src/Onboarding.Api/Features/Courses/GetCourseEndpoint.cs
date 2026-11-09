using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using Onboarding.Api.Data;

namespace Onboarding.Api.Features.Courses;

public record CourseIdRequest(int Id);

public class GetCourseEndpoint(AppDbContext db) : Endpoint<CourseIdRequest, CourseDetailDto>
{
    public override void Configure()
    {
        Get("admin/courses/{id}");
        Roles(Common.Roles.Admin);
        Summary(s => s.Summary = "Szczegóły kursu z modułami i pytaniami (admin)");
    }

    public override async Task HandleAsync(CourseIdRequest req, CancellationToken ct)
    {
        var detail = await CourseQueries.GetDetailAsync(db, req.Id, ct);
        if (detail is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        await Send.OkAsync(detail, ct);
    }
}

public static class CourseQueries
{
    public static async Task<CourseSettingsDto?> GetSettingsAsync(AppDbContext db, int courseId, CancellationToken ct) =>
        await db.Courses
            .Where(c => c.Id == courseId)
            .Select(c => new CourseSettingsDto(
                c.Id, c.Title, c.Description, c.PassThresholdPercent, c.TimeLimitMinutes,
                c.ShuffleQuestions, c.ShuffleAnswers, c.IsPublished,
                db.TestAttempts.Any(a => a.CourseId == c.Id),
                c.CreatedAt))
            .SingleOrDefaultAsync(ct);

    public static async Task<CourseDetailDto?> GetDetailAsync(AppDbContext db, int courseId, CancellationToken ct)
    {
        var settings = await GetSettingsAsync(db, courseId, ct);
        if (settings is null) return null;

        var modules = await db.Modules
            .Where(m => m.CourseId == courseId)
            .OrderBy(m => m.Order)
            .Select(m => new ModuleSummaryDto(m.Id, m.Order, m.Title, m.Attachments.Count))
            .ToListAsync(ct);

        var questions = await db.Questions
            .Where(q => q.CourseId == courseId && !q.IsArchived)
            .Include(q => q.Options)
            .OrderBy(q => q.Order)
            .AsNoTracking()
            .ToListAsync(ct);

        return new CourseDetailDto(settings, modules, questions.Select(QuestionDto.From).ToList());
    }
}
