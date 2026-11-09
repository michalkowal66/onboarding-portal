using FastEndpoints;
using Onboarding.Api.Data;

namespace Onboarding.Api.Features.Users;

public record GetUserRequest(int Id);

public class GetUserEndpoint(AppDbContext db) : Endpoint<GetUserRequest, UserDto>
{
    public override void Configure()
    {
        Get("admin/users/{id}");
        Roles(Common.Roles.Admin);
    }

    public override async Task HandleAsync(GetUserRequest req, CancellationToken ct)
    {
        var user = await db.Users.FindAsync([req.Id], ct);
        if (user is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        await Send.OkAsync(UserDto.From(user), ct);
    }
}
