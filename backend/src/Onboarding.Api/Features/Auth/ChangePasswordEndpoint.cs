using FastEndpoints;
using FluentValidation;
using Onboarding.Api.Common;
using Onboarding.Api.Data;
using Onboarding.Api.Features.Users;
using Onboarding.Api.Services;

namespace Onboarding.Api.Features.Auth;

public record ChangePasswordRequest(string CurrentPassword, string NewPassword);

public class ChangePasswordValidator : Validator<ChangePasswordRequest>
{
    public ChangePasswordValidator()
    {
        RuleFor(x => x.CurrentPassword).NotEmpty().WithMessage("Podaj obecne hasło.");
        RuleFor(x => x.NewPassword).StrongPassword()
            .NotEqual(x => x.CurrentPassword).WithMessage("Nowe hasło musi różnić się od obecnego.");
    }
}

public class ChangePasswordEndpoint(AppDbContext db, PasswordService passwords) : Endpoint<ChangePasswordRequest, UserDto>
{
    public override void Configure()
    {
        Post("auth/change-password");
        Summary(s => s.Summary = "Zmiana własnego hasła");
    }

    public override async Task HandleAsync(ChangePasswordRequest req, CancellationToken ct)
    {
        var user = await db.Users.FindAsync([User.GetUserId()], ct);
        if (user is null)
        {
            await Send.UnauthorizedAsync(ct);
            return;
        }

        if (!passwords.Verify(user, req.CurrentPassword))
            ThrowError(r => r.CurrentPassword, "Obecne hasło jest nieprawidłowe.");

        passwords.SetPassword(user, req.NewPassword);
        user.MustChangePassword = false;
        await db.SaveChangesAsync(ct);

        await Send.OkAsync(UserDto.From(user), ct);
    }
}
