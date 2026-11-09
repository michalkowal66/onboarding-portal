using FastEndpoints;
using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Onboarding.Api.Common;
using Onboarding.Api.Data;
using Onboarding.Api.Domain;
using Onboarding.Api.Services;

namespace Onboarding.Api.Features.Users;

public record CreateUserRequest(string Email, string FirstName, string LastName, UserRole Role, string Password);

public class CreateUserValidator : Validator<CreateUserRequest>
{
    public CreateUserValidator()
    {
        RuleFor(x => x.Email).ValidEmail();
        RuleFor(x => x.FirstName).PersonName("Imię");
        RuleFor(x => x.LastName).PersonName("Nazwisko");
        RuleFor(x => x.Role).IsInEnum().WithMessage("Nieprawidłowa rola.");
        RuleFor(x => x.Password).StrongPassword();
    }
}

public class CreateUserEndpoint(AppDbContext db, PasswordService passwords) : Endpoint<CreateUserRequest, UserDto>
{
    public override void Configure()
    {
        Post("admin/users");
        Roles(Common.Roles.Admin);
        Summary(s => s.Summary = "Założenie konta (hasło tymczasowe – wymagana zmiana przy pierwszym logowaniu)");
    }

    public override async Task HandleAsync(CreateUserRequest req, CancellationToken ct)
    {
        var email = ValidationRules.NormalizeEmail(req.Email);
        if (await db.Users.AnyAsync(u => u.Email == email, ct))
            ThrowError(r => r.Email, "Użytkownik z tym adresem e-mail już istnieje.");

        var user = new User
        {
            Email = email,
            FirstName = req.FirstName.Trim(),
            LastName = req.LastName.Trim(),
            Role = req.Role,
            MustChangePassword = true,
        };
        passwords.SetPassword(user, req.Password);

        db.Users.Add(user);
        await db.SaveChangesAsync(ct);

        await Send.CreatedAtAsync<GetUserEndpoint>(new { id = user.Id }, UserDto.From(user), cancellation: ct);
    }
}
