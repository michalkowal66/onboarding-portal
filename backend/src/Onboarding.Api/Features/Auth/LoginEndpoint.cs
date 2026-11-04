using System.Security.Claims;
using FastEndpoints;
using FastEndpoints.Security;
using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Onboarding.Api.Common;
using Onboarding.Api.Data;
using Onboarding.Api.Features.Users;
using Onboarding.Api.Services;

namespace Onboarding.Api.Features.Auth;

public record LoginRequest(string Email, string Password);

public class LoginValidator : Validator<LoginRequest>
{
    public LoginValidator()
    {
        RuleFor(x => x.Email).NotEmpty().WithMessage("Adres e-mail jest wymagany.");
        RuleFor(x => x.Password).NotEmpty().WithMessage("Hasło jest wymagane.");
    }
}

public class LoginEndpoint(AppDbContext db, PasswordService passwords) : Endpoint<LoginRequest, UserDto>
{
    public const string InvalidCredentials = "Nieprawidłowy adres e-mail lub hasło.";

    public override void Configure()
    {
        Post("auth/login");
        AllowAnonymous();
        Summary(s => s.Summary = "Logowanie (ustawia ciasteczko sesji)");
    }

    public override async Task HandleAsync(LoginRequest req, CancellationToken ct)
    {
        var email = ValidationRules.NormalizeEmail(req.Email);
        var user = await db.Users.SingleOrDefaultAsync(u => u.Email == email, ct);

        // Ten sam komunikat dla nieistniejącego konta i złego hasła – nie ujawniamy, które konta istnieją.
        if (user is null || !passwords.Verify(user, req.Password))
            ThrowError(InvalidCredentials, StatusCodes.Status400BadRequest);

        if (!user.IsActive)
            ThrowError("Konto jest nieaktywne. Skontaktuj się z działem kadr.", StatusCodes.Status403Forbidden);

        await db.SaveChangesAsync(ct); // zapisuje ewentualny rehash hasła

        await CookieAuth.SignInAsync(u =>
        {
            u.Roles.Add(user.Role.ToString());
            u.Claims.Add(new Claim(ClaimsExtensions.UserIdClaim, user.Id.ToString()));
            u.Claims.Add(new Claim(ClaimTypes.Email, user.Email));
            u.Claims.Add(new Claim(ClaimTypes.Name, user.FullName));
        });

        await Send.OkAsync(UserDto.From(user), ct);
    }
}
