using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using Onboarding.Api.Common;
using Onboarding.Api.Data;
using Onboarding.Api.Domain;

namespace Onboarding.Api.Features.Users;

public class ListUsersRequest : PagedRequest
{
    [QueryParam] public string? Search { get; set; }
    [QueryParam] public UserRole? Role { get; set; }
}

public class ListUsersValidator : Validator<ListUsersRequest>
{
    public ListUsersValidator() => this.AddPagingRules();
}

public class ListUsersEndpoint(AppDbContext db) : Endpoint<ListUsersRequest, PagedResult<UserDto>>
{
    public override void Configure()
    {
        Get("admin/users");
        Roles(Common.Roles.Admin);
        Summary(s => s.Summary = "Lista użytkowników z wyszukiwaniem i stronicowaniem (admin)");
    }

    public override async Task HandleAsync(ListUsersRequest req, CancellationToken ct)
    {
        var query = db.Users.AsNoTracking();

        if (req.Role is { } role)
            query = query.Where(u => u.Role == role);

        if (!string.IsNullOrWhiteSpace(req.Search))
        {
            var pattern = $"%{EscapeLike(req.Search.Trim())}%";
            query = query.Where(u =>
                EF.Functions.ILike(u.Email, pattern) ||
                EF.Functions.ILike(u.FirstName + " " + u.LastName, pattern) ||
                EF.Functions.ILike(u.LastName + " " + u.FirstName, pattern));
        }

        var page = await query
            .OrderBy(u => u.LastName).ThenBy(u => u.FirstName).ThenBy(u => u.Id)
            .Select(u => new UserDto(u.Id, u.Email, u.FirstName, u.LastName, u.Role, u.IsActive, u.MustChangePassword, u.CreatedAt))
            .ToPagedAsync(req, ct);

        await Send.OkAsync(page, ct);
    }

    /// <summary>Znaki % i _ wpisane przez użytkownika traktujemy dosłownie, a nie jako wzorzec.</summary>
    internal static string EscapeLike(string value) =>
        value.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_");
}
