using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using Onboarding.Api.Common;
using Onboarding.Api.Data;
using Onboarding.Api.Domain;

namespace Onboarding.Api.Features.Users;

public class ListUsersRequest
{
    [QueryParam] public string? Search { get; set; }
    [QueryParam] public UserRole? Role { get; set; }
}

public class ListUsersEndpoint(AppDbContext db) : Endpoint<ListUsersRequest, List<UserDto>>
{
    public override void Configure()
    {
        Get("admin/users");
        Roles(Common.Roles.Admin);
        Summary(s => s.Summary = "Lista użytkowników (admin)");
    }

    public override async Task HandleAsync(ListUsersRequest req, CancellationToken ct)
    {
        var query = db.Users.AsNoTracking();

        if (req.Role is { } role)
            query = query.Where(u => u.Role == role);

        if (!string.IsNullOrWhiteSpace(req.Search))
        {
            var pattern = $"%{req.Search.Trim()}%";
            query = query.Where(u =>
                EF.Functions.ILike(u.Email, pattern) ||
                EF.Functions.ILike(u.FirstName, pattern) ||
                EF.Functions.ILike(u.LastName, pattern) ||
                EF.Functions.ILike(u.FirstName + " " + u.LastName, pattern));
        }

        var users = await query
            .OrderBy(u => u.LastName).ThenBy(u => u.FirstName)
            .ToListAsync(ct);

        await Send.OkAsync(users.Select(UserDto.From).ToList(), ct);
    }
}
