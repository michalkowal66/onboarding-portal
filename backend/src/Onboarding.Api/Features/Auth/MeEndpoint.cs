using FastEndpoints;
using Onboarding.Api.Common;
using Onboarding.Api.Data;
using Onboarding.Api.Features.Users;

namespace Onboarding.Api.Features.Auth;

public class MeEndpoint(AppDbContext db) : EndpointWithoutRequest<UserDto>
{
    public override void Configure()
    {
        Get("auth/me");
        Summary(s => s.Summary = "Dane zalogowanego użytkownika");
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        var user = await db.Users.FindAsync([User.GetUserId()], ct);
        if (user is null)
        {
            await Send.UnauthorizedAsync(ct);
            return;
        }

        await Send.OkAsync(UserDto.From(user), ct);
    }
}
