using System.Security.Claims;

namespace Onboarding.Api.Common;

public static class ClaimsExtensions
{
    public const string UserIdClaim = ClaimTypes.NameIdentifier;

    public static int GetUserId(this ClaimsPrincipal principal) =>
        int.Parse(principal.FindFirstValue(UserIdClaim)
                  ?? throw new InvalidOperationException("Brak identyfikatora użytkownika w sesji."));

    public static bool IsAdmin(this ClaimsPrincipal principal) => principal.IsInRole(Roles.Admin);
}

public static class Roles
{
    public const string Admin = nameof(Domain.UserRole.Admin);
    public const string Learner = nameof(Domain.UserRole.Learner);
}
