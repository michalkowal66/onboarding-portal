using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using Onboarding.Api.Data;

namespace Onboarding.Api.Features.Courses;

public class DeleteCourseEndpoint(AppDbContext db) : Endpoint<CourseIdRequest>
{
    public override void Configure()
    {
        Delete("admin/courses/{id}");
        Roles(Common.Roles.Admin);
        Summary(s => s.Summary = "Usunięcie kursu (tylko bez historii podejść)");
    }

    public override async Task HandleAsync(CourseIdRequest req, CancellationToken ct)
    {
        var course = await db.Courses.FindAsync([req.Id], ct);
        if (course is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        // Historia podejść jest dowodem przeszkolenia – takiego kursu nie usuwamy.
        if (await db.TestAttempts.AnyAsync(a => a.CourseId == course.Id, ct))
            ThrowError("Kurs ma zapisaną historię podejść do testu i nie może zostać usunięty. Możesz cofnąć jego publikację.",
                StatusCodes.Status409Conflict);

        db.Courses.Remove(course);
        await db.SaveChangesAsync(ct);
        await Send.NoContentAsync(ct);
    }
}
