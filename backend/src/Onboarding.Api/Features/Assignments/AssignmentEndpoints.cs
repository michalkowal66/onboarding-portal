using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using Onboarding.Api.Common;
using Onboarding.Api.Data;
using Onboarding.Api.Domain;

namespace Onboarding.Api.Features.Assignments;

public record UserAssignmentDto(int CourseId, string Title, bool IsPublished, bool Assigned, DateTime? AssignedAt);

public static class AssignmentService
{
    public static async Task<List<UserAssignmentDto>> GetForUserAsync(AppDbContext db, int userId, CancellationToken ct) =>
        await db.Courses
            .OrderBy(c => c.Title)
            .Select(c => new
            {
                c.Id,
                c.Title,
                c.IsPublished,
                Assignment = c.Assignments.Where(a => a.UserId == userId).Select(a => (DateTime?)a.AssignedAt).FirstOrDefault(),
            })
            .Select(x => new UserAssignmentDto(x.Id, x.Title, x.IsPublished, x.Assignment != null, x.Assignment))
            .ToListAsync(ct);

    /// <summary>
    /// Ustawia pełną listę przypisanych kursów. Odpięcie kursu nie usuwa historii podejść ani postępu –
    /// po ponownym przypisaniu kursant kontynuuje od miejsca, w którym skończył.
    /// </summary>
    public static async Task SetAsync(AppDbContext db, int userId, IReadOnlyCollection<int> courseIds, int assignedById, CancellationToken ct)
    {
        var current = await db.CourseAssignments.Where(a => a.UserId == userId).ToListAsync(ct);
        var wanted = courseIds.ToHashSet();

        db.CourseAssignments.RemoveRange(current.Where(a => !wanted.Contains(a.CourseId)));

        var existing = current.Select(a => a.CourseId).ToHashSet();
        foreach (var courseId in wanted.Where(id => !existing.Contains(id)))
            db.CourseAssignments.Add(new CourseAssignment { UserId = userId, CourseId = courseId, AssignedById = assignedById });

        await db.SaveChangesAsync(ct);
    }

    public static async Task<string?> ValidateAsync(AppDbContext db, User user, IReadOnlyCollection<int> courseIds, CancellationToken ct)
    {
        if (courseIds.Count == 0) return null;
        if (user.Role != UserRole.Learner) return "Kursy można przypisywać tylko kursantom.";

        var distinct = courseIds.Distinct().ToList();
        var found = await db.Courses.CountAsync(c => distinct.Contains(c.Id), ct);
        return found == distinct.Count ? null : "Wybrano nieistniejący kurs.";
    }
}

// ---------- GET admin/users/{id}/assignments ----------

public record UserIdRequest(int Id);

public class GetUserAssignmentsEndpoint(AppDbContext db) : Endpoint<UserIdRequest, List<UserAssignmentDto>>
{
    public override void Configure()
    {
        Get("admin/users/{id}/assignments");
        Roles(Common.Roles.Admin);
        Summary(s => s.Summary = "Wszystkie kursy z informacją, czy są przypisane użytkownikowi");
    }

    public override async Task HandleAsync(UserIdRequest req, CancellationToken ct)
    {
        if (!await db.Users.AnyAsync(u => u.Id == req.Id, ct))
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        await Send.OkAsync(await AssignmentService.GetForUserAsync(db, req.Id, ct), ct);
    }
}

// ---------- PUT admin/users/{id}/assignments ----------

public class SetAssignmentsRequest
{
    public int Id { get; set; }
    public List<int> CourseIds { get; set; } = [];
}

public class SetUserAssignmentsEndpoint(AppDbContext db) : Endpoint<SetAssignmentsRequest, List<UserAssignmentDto>>
{
    public override void Configure()
    {
        Put("admin/users/{id}/assignments");
        Roles(Common.Roles.Admin);
        Summary(s => s.Summary = "Ustawienie listy kursów przypisanych kursantowi");
    }

    public override async Task HandleAsync(SetAssignmentsRequest req, CancellationToken ct)
    {
        var user = await db.Users.FindAsync([req.Id], ct);
        if (user is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        var error = await AssignmentService.ValidateAsync(db, user, req.CourseIds, ct);
        if (error is not null) ThrowError(r => r.CourseIds, error);

        await AssignmentService.SetAsync(db, user.Id, req.CourseIds, User.GetUserId(), ct);
        await Send.OkAsync(await AssignmentService.GetForUserAsync(db, user.Id, ct), ct);
    }
}
