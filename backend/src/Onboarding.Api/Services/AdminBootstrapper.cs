using Microsoft.EntityFrameworkCore;
using Onboarding.Api.Common;
using Onboarding.Api.Data;
using Onboarding.Api.Domain;

namespace Onboarding.Api.Services;

/// <summary>
/// Tworzy pierwsze konto administratora, jeśli w bazie nie ma żadnego
/// (konfiguracja: sekcja <c>Bootstrap</c>). Dzięki temu świeża instalacja jest od razu używalna.
/// </summary>
public static class AdminBootstrapper
{
    public static async Task EnsureAdminAsync(IServiceProvider services, IConfiguration config, ILogger logger)
    {
        var email = config["Bootstrap:AdminEmail"];
        var password = config["Bootstrap:AdminPassword"];
        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password)) return;

        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        if (await db.Users.AnyAsync(u => u.Role == UserRole.Admin)) return;

        var admin = new User
        {
            Email = ValidationRules.NormalizeEmail(email),
            FirstName = "Administrator",
            LastName = "Systemu",
            Role = UserRole.Admin,
            MustChangePassword = true,
        };
        scope.ServiceProvider.GetRequiredService<PasswordService>().SetPassword(admin, password);
        db.Users.Add(admin);
        await db.SaveChangesAsync();

        logger.LogWarning("Utworzono początkowe konto administratora {Email}. Zmień hasło po pierwszym logowaniu.", admin.Email);
    }
}
