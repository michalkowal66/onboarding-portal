using FastEndpoints;
using Onboarding.Api.Data;
using Onboarding.Api.Domain;

namespace Onboarding.Api.Features.Courses;

public record CreateCourseRequest(
    string Title,
    string Description,
    int PassThresholdPercent,
    int? TimeLimitMinutes,
    bool ShuffleQuestions,
    bool ShuffleAnswers) : ICourseSettings;

public class CreateCourseValidator : Validator<CreateCourseRequest>
{
    public CreateCourseValidator() => this.AddCourseSettingsRules();
}

public class CreateCourseEndpoint(AppDbContext db) : Endpoint<CreateCourseRequest, CourseSettingsDto>
{
    public override void Configure()
    {
        Post("admin/courses");
        Roles(Common.Roles.Admin);
        Summary(s => s.Summary = "Utworzenie kursu (jako szkic – nieopublikowany)");
    }

    public override async Task HandleAsync(CreateCourseRequest req, CancellationToken ct)
    {
        var course = new Course
        {
            Title = req.Title.Trim(),
            Description = req.Description.Trim(),
            PassThresholdPercent = req.PassThresholdPercent,
            TimeLimitMinutes = req.TimeLimitMinutes,
            ShuffleQuestions = req.ShuffleQuestions,
            ShuffleAnswers = req.ShuffleAnswers,
            IsPublished = false,
        };
        db.Courses.Add(course);
        await db.SaveChangesAsync(ct);

        var dto = (await CourseQueries.GetSettingsAsync(db, course.Id, ct))!;
        await Send.CreatedAtAsync<GetCourseEndpoint>(new { id = course.Id }, dto, cancellation: ct);
    }
}
