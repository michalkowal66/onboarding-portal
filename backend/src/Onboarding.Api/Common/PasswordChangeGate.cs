namespace Onboarding.Api.Common;

/// <summary>
/// Konto z hasłem tymczasowym może jedynie sprawdzić swoje dane, zmienić hasło lub się wylogować.
/// Wymuszenie działa po stronie serwera, a nie tylko przez przekierowanie w interfejsie.
/// </summary>
public static class PasswordChangeGate
{
    private static readonly string[] AllowedPaths =
    [
        "/api/auth/me",
        "/api/auth/change-password",
        "/api/auth/logout",
        "/api/auth/login",
    ];

    public static IApplicationBuilder UsePasswordChangeGate(this IApplicationBuilder app) =>
        app.Use(async (ctx, next) =>
        {
            var mustChange = ctx.Items.TryGetValue(SessionValidator.MustChangePasswordItem, out var value) && value is true;
            var path = ctx.Request.Path;

            if (mustChange && path.StartsWithSegments("/api") &&
                !AllowedPaths.Any(p => path.Equals(p, StringComparison.OrdinalIgnoreCase)))
            {
                ctx.Response.StatusCode = StatusCodes.Status403Forbidden;
                await ctx.Response.WriteAsJsonAsync(new
                {
                    status = 403,
                    title = "Forbidden",
                    detail = "Przed dalszą pracą musisz zmienić hasło tymczasowe.",
                    errors = new[] { new { name = "generalErrors", reason = "Przed dalszą pracą musisz zmienić hasło tymczasowe." } },
                });
                return;
            }

            await next();
        });
}
