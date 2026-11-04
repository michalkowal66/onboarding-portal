using FastEndpoints;
using FastEndpoints.Security;

namespace Onboarding.Api.Features.Auth;

public class LogoutEndpoint : EndpointWithoutRequest
{
    public override void Configure()
    {
        Post("auth/logout");
        AllowAnonymous();
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        await CookieAuth.SignOutAsync();
        await Send.NoContentAsync(ct);
    }
}
