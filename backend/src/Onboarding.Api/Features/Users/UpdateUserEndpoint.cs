using FastEndpoints;
using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Onboarding.Api.Common;
using Onboarding.Api.Data;
using Onboarding.Api.Domain;

namespace Onboarding.Api.Features.Users;

public class UpdateUserRequest
{
    public int Id { get; set; }
    public string Email { get; set; } = "";
    public string FirstName { get; set; } = "";
    public string LastName { get; set; } = "";
    public UserRole Role { get; set; }
    public bool IsActive { get; set; }
}

public class UpdateUserValidator : Validator<UpdateUserRequest>
{
    public UpdateUserValidator()
    {
        RuleFor(x => x.Email).ValidEmail();
        RuleFor(x => x.FirstName).PersonName("Imię");
        RuleFor(x => x.LastName).PersonName("Nazwisko");
        RuleFor(x => x.Role).IsInEnum().WithMessage("Nieprawidłowa rola.");
    }
}

public class UpdateUserEndpoint(AppDbContext db) : Endpoint<UpdateUserRequest, UserDto>
{
    public override void Configure()
    {
        Put("admin/users/{id}");
        Roles(Common.Roles.Admin);
        Summary(s => s.Summary = "Edycja danych, roli i aktywności konta");
    }

    public override async Task HandleAsync(UpdateUserRequest req, CancellationToken ct)
    {
        var user = await db.Users.FindAsync([req.Id], ct);
        if (user is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        // Administrator nie może sam odebrać sobie dostępu – zapobiega to zablokowaniu systemu.
        if (user.Id == User.GetUserId())
        {
            if (!req.IsActive) ThrowError(r => r.IsActive, "Nie możesz dezaktywować własnego konta.");
            if (req.Role != UserRole.Admin) ThrowError(r => r.Role, "Nie możesz odebrać sobie roli administratora.");
        }

        var email = ValidationRules.NormalizeEmail(req.Email);
        if (email != user.Email && await db.Users.AnyAsync(u => u.Email == email, ct))
            ThrowError(r => r.Email, "Użytkownik z tym adresem e-mail już istnieje.");

        user.Email = email;
        user.FirstName = req.FirstName.Trim();
        user.LastName = req.LastName.Trim();
        user.Role = req.Role;
        user.IsActive = req.IsActive;
        await db.SaveChangesAsync(ct);

        await Send.OkAsync(UserDto.From(user), ct);
    }
}
