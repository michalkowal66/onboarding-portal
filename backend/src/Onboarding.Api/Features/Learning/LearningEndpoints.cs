using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using Onboarding.Api.Common;
using Onboarding.Api.Data;
using Onboarding.Api.Domain;
using Onboarding.Api.Features.Attempts;
using Onboarding.Api.Features.Modules;
using Onboarding.Api.Services;

namespace Onboarding.Api.Features.Learning;

public record MyCourseDto(
    int Id,
    string Title,
    string Description,
    int ModuleCount,
    int CompletedModules,
    int QuestionCount,
    int? TimeLimitMinutes,
    int PassThresholdPercent,
    int ProgressPercent,
    CourseStatus Status,
    int AttemptCount,
    decimal? BestScorePercent,
    Guid? OpenAttemptId,
    DateTime AssignedAt);

public record MyModuleSummaryDto(int Id, int Order, string Title, bool Completed, bool Locked);

public record MyCourseDetailDto(MyCourseDto Course, List<MyModuleSummaryDto> Modules);

public record MyModuleDto(
    int Id,
    int CourseId,
    string CourseTitle,
    int Order,
    int ModuleCount,
    string Title,
    string ContentMarkdown,
    List<AttachmentDto> Attachments,
    bool Completed,
    int? PreviousModuleId,
    int? NextModuleId);

internal static class LearningQueries
{
    public static async Task<List<MyCourseDto>> GetMyCoursesAsync(AppDbContext db, int userId, int? courseId, CancellationToken ct)
    {
        await AttemptService.FinalizeExpiredAsync(db, ct, userId, courseId);

        var courses = await db.VisibleCourses(userId)
            .Where(c => courseId == null || c.Id == courseId)
            .OrderBy(c => c.Title)
            .Select(c => new
            {
                c.Id,
                c.Title,
                c.Description,
                QuestionCount = c.Questions.Count(q => !q.IsArchived),
                c.TimeLimitMinutes,
                c.PassThresholdPercent,
                AssignedAt = c.Assignments.Where(a => a.UserId == userId).Select(a => a.AssignedAt).First(),
            })
            .ToListAsync(ct);

        var progress = await LearnerAccess.GetProgressAsync(db, userId, courses.Select(c => c.Id).ToList(), ct);

        return courses.Select(c =>
        {
            var p = progress[c.Id];
            return new MyCourseDto(c.Id, c.Title, c.Description, p.ModuleCount, p.CompletedModules, c.QuestionCount,
                c.TimeLimitMinutes, c.PassThresholdPercent, p.ProgressPercent, p.Status, p.AttemptCount,
                p.BestScorePercent, p.OpenAttemptId, c.AssignedAt);
        }).ToList();
    }

    /// <summary>Moduły kursu z flagą ukończenia i blokady (moduł jest dostępny po ukończeniu wszystkich poprzednich).</summary>
    public static async Task<List<MyModuleSummaryDto>> GetModulesAsync(AppDbContext db, int userId, int courseId, CancellationToken ct)
    {
        var modules = await db.Modules
            .Where(m => m.CourseId == courseId)
            .OrderBy(m => m.Order)
            .Select(m => new { m.Id, m.Order, m.Title, Completed = db.ModuleProgress.Any(p => p.UserId == userId && p.ModuleId == m.Id) })
            .ToListAsync(ct);

        var result = new List<MyModuleSummaryDto>(modules.Count);
        var previousCompleted = true;
        foreach (var m in modules)
        {
            result.Add(new MyModuleSummaryDto(m.Id, m.Order, m.Title, m.Completed, Locked: !previousCompleted));
            previousCompleted &= m.Completed;
        }
        return result;
    }
}

// ---------- GET my/courses ----------

public class MyCoursesEndpoint(AppDbContext db) : EndpointWithoutRequest<List<MyCourseDto>>
{
    public override void Configure()
    {
        Get("my/courses");
        Roles(Common.Roles.Learner);
        Summary(s => s.Summary = "Kursy przypisane zalogowanemu kursantowi wraz z postępem");
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.OkAsync(await LearningQueries.GetMyCoursesAsync(db, User.GetUserId(), null, ct), ct);
}

// ---------- GET my/courses/{id} ----------

public record MyCourseRequest(int Id);

public class MyCourseEndpoint(AppDbContext db) : Endpoint<MyCourseRequest, MyCourseDetailDto>
{
    public override void Configure()
    {
        Get("my/courses/{id}");
        Roles(Common.Roles.Learner);
    }

    public override async Task HandleAsync(MyCourseRequest req, CancellationToken ct)
    {
        var userId = User.GetUserId();
        var course = (await LearningQueries.GetMyCoursesAsync(db, userId, req.Id, ct)).SingleOrDefault();
        if (course is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        var modules = await LearningQueries.GetModulesAsync(db, userId, req.Id, ct);
        await Send.OkAsync(new MyCourseDetailDto(course, modules), ct);
    }
}

// ---------- GET my/modules/{id} ----------

public record MyModuleRequest(int Id);

public class MyModuleEndpoint(AppDbContext db) : Endpoint<MyModuleRequest, MyModuleDto>
{
    public override void Configure()
    {
        Get("my/modules/{id}");
        Roles(Common.Roles.Learner);
        Summary(s => s.Summary = "Treść modułu (tylko przypisany kurs i odblokowany moduł)");
    }

    public override async Task HandleAsync(MyModuleRequest req, CancellationToken ct)
    {
        var userId = User.GetUserId();
        var module = await db.Modules
            .Where(m => m.Id == req.Id && db.VisibleCourses(userId).Any(c => c.Id == m.CourseId))
            .Select(m => new { m.Id, m.CourseId, CourseTitle = m.Course.Title, m.Title, m.ContentMarkdown })
            .SingleOrDefaultAsync(ct);
        if (module is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        var modules = await LearningQueries.GetModulesAsync(db, userId, module.CourseId, ct);
        var index = modules.FindIndex(m => m.Id == module.Id);
        var current = modules[index];
        if (current.Locked)
            ThrowError("Ten moduł będzie dostępny po ukończeniu poprzednich.", StatusCodes.Status403Forbidden);

        var attachments = await db.Attachments
            .Where(a => a.ModuleId == module.Id)
            .OrderBy(a => a.UploadedAt)
            .Select(a => new AttachmentDto(a.Id, a.FileName, a.ContentType, a.SizeBytes, "/api/attachments/" + a.Id))
            .ToListAsync(ct);

        await Send.OkAsync(new MyModuleDto(
            module.Id, module.CourseId, module.CourseTitle, index + 1, modules.Count, module.Title, module.ContentMarkdown,
            attachments, current.Completed,
            index > 0 ? modules[index - 1].Id : null,
            index < modules.Count - 1 ? modules[index + 1].Id : null), ct);
    }
}

// ---------- POST my/modules/{id}/complete ----------

public record CompleteModuleResponse(int? NextModuleId, bool AllModulesCompleted);

public class CompleteModuleEndpoint(AppDbContext db) : Endpoint<MyModuleRequest, CompleteModuleResponse>
{
    public override void Configure()
    {
        Post("my/modules/{id}/complete");
        Roles(Common.Roles.Learner);
        Summary(s => s.Summary = "Oznaczenie modułu jako przeczytanego (idempotentne)");
    }

    public override async Task HandleAsync(MyModuleRequest req, CancellationToken ct)
    {
        var userId = User.GetUserId();
        var courseId = await db.Modules
            .Where(m => m.Id == req.Id && db.VisibleCourses(userId).Any(c => c.Id == m.CourseId))
            .Select(m => (int?)m.CourseId)
            .SingleOrDefaultAsync(ct);
        if (courseId is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        var modules = await LearningQueries.GetModulesAsync(db, userId, courseId.Value, ct);
        var index = modules.FindIndex(m => m.Id == req.Id);
        if (modules[index].Locked)
            ThrowError("Najpierw ukończ poprzednie moduły.", StatusCodes.Status403Forbidden);

        if (!modules[index].Completed)
        {
            db.ModuleProgress.Add(new ModuleProgress { UserId = userId, ModuleId = req.Id });
            try
            {
                await db.SaveChangesAsync(ct);
            }
            catch (DbUpdateException)
            {
                // Równoległe kliknięcie – rekord już istnieje, wynik jest ten sam.
            }
        }

        var allCompleted = modules.Where((_, i) => i != index).All(m => m.Completed);
        await Send.OkAsync(new CompleteModuleResponse(
            index < modules.Count - 1 ? modules[index + 1].Id : null, allCompleted), ct);
    }
}
