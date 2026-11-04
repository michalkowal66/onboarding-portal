using Microsoft.AspNetCore.Identity;
using Onboarding.Api.Domain;

namespace Onboarding.Api.Services;

/// <summary>Haszowanie haseł (PBKDF2) z wykorzystaniem PasswordHasher z ASP.NET Core Identity.</summary>
public class PasswordService
{
    private readonly PasswordHasher<User> _hasher = new();

    public void SetPassword(User user, string password) =>
        user.PasswordHash = _hasher.HashPassword(user, password);

    public bool Verify(User user, string password)
    {
        if (string.IsNullOrEmpty(user.PasswordHash)) return false;

        var result = _hasher.VerifyHashedPassword(user, user.PasswordHash, password);
        if (result == PasswordVerificationResult.SuccessRehashNeeded)
            SetPassword(user, password);

        return result != PasswordVerificationResult.Failed;
    }
}
