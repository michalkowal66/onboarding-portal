using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using Onboarding.Api.Data;

namespace Onboarding.Api.Features.Courses;

public class ListCoursesEndpoint(AppDbContext db) : EndpointWithoutRequest<List<CourseListItemDto>>
{
    public override void Configure()
    {
        Get("admin/courses");
        Roles(Common.Roles.Admin);
        Summary(s => s.Summary = "Lista kursów (admin)");
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        var courses = await db.Courses
            .OrderBy(c => c.Title)
            .Select(c => new CourseListItemDto(
                c.Id,
                c.Title,
                c.Description,
                c.IsPublished,
                c.Modules.Count,
                c.Questions.Count(q => !q.IsArchived),
                c.Assignments.Count,
                c.CreatedAt))
            .ToListAsync(ct);

        await Send.OkAsync(courses, ct);
    }
}
