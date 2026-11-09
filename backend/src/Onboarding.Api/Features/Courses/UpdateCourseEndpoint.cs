using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using Onboarding.Api.Data;

namespace Onboarding.Api.Features.Courses;

public class UpdateCourseRequest : ICourseSettings
{
    public int Id { get; set; }
    public string Title { get; set; } = "";
    public string Description { get; set; } = "";
    public int PassThresholdPercent { get; set; }
    public int? TimeLimitMinutes { get; set; }
    public bool ShuffleQuestions { get; set; }
    public bool ShuffleAnswers { get; set; }
    public bool IsPublished { get; set; }
}

public class UpdateCourseValidator : Validator<UpdateCourseRequest>
{
    public UpdateCourseValidator() => this.AddCourseSettingsRules();
}

public class UpdateCourseEndpoint(AppDbContext db) : Endpoint<UpdateCourseRequest, CourseSettingsDto>
{
    public override void Configure()
    {
        Put("admin/courses/{id}");
        Roles(Common.Roles.Admin);
        Summary(s => s.Summary = "Edycja ustawień kursu i publikacja");
    }

    public override async Task HandleAsync(UpdateCourseRequest req, CancellationToken ct)
    {
        var course = await db.Courses.FindAsync([req.Id], ct);
        if (course is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        // Opublikowany kurs musi dać się przejść do końca: materiał + test.
        if (req.IsPublished && !course.IsPublished)
        {
            if (!await db.Modules.AnyAsync(m => m.CourseId == course.Id, ct))
                ThrowError(r => r.IsPublished, "Nie można opublikować kursu bez modułów z materiałem.");
            if (!await db.Questions.AnyAsync(q => q.CourseId == course.Id && !q.IsArchived, ct))
                ThrowError(r => r.IsPublished, "Nie można opublikować kursu bez pytań testowych.");
        }

        course.Title = req.Title.Trim();
        course.Description = req.Description.Trim();
        course.PassThresholdPercent = req.PassThresholdPercent;
        course.TimeLimitMinutes = req.TimeLimitMinutes;
        course.ShuffleQuestions = req.ShuffleQuestions;
        course.ShuffleAnswers = req.ShuffleAnswers;
        course.IsPublished = req.IsPublished;
        await db.SaveChangesAsync(ct);

        await Send.OkAsync((await CourseQueries.GetSettingsAsync(db, course.Id, ct))!, ct);
    }
}
