using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.EntityFrameworkCore;
using Onboarding.Api.Data;

namespace Onboarding.Api.Common;

/// <summary>
/// Przy każdym żądaniu sprawdza, czy konto z ciasteczka nadal istnieje, jest aktywne i ma tę samą rolę.
/// Dezaktywacja konta lub zmiana roli przez admina działa więc natychmiast, a nie dopiero po wygaśnięciu sesji.
/// </summary>
public static class SessionValidator
{
    public const string MustChangePasswordItem = "MustChangePassword";

    public static async Task ValidateAsync(CookieValidatePrincipalContext ctx)
    {
        var idValue = ctx.Principal?.FindFirstValue(ClaimsExtensions.UserIdClaim);
        if (!int.TryParse(idValue, out var userId))
        {
            await RejectAsync(ctx);
            return;
        }

        var db = ctx.HttpContext.RequestServices.GetRequiredService<AppDbContext>();
        var user = await db.Users.AsNoTracking()
            .Where(u => u.Id == userId)
            .Select(u => new { u.IsActive, u.Role, u.MustChangePassword })
            .SingleOrDefaultAsync();

        if (user is null || !user.IsActive || !ctx.Principal!.IsInRole(user.Role.ToString()))
        {
            await RejectAsync(ctx);
            return;
        }

        ctx.HttpContext.Items[MustChangePasswordItem] = user.MustChangePassword;
    }

    private static async Task RejectAsync(CookieValidatePrincipalContext ctx)
    {
        ctx.RejectPrincipal();
        await ctx.HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
    }
}
