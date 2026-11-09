using FastEndpoints;
using FluentValidation;
using Onboarding.Api.Common;
using Onboarding.Api.Data;
using Onboarding.Api.Services;

namespace Onboarding.Api.Features.Users;

public class ResetPasswordRequest
{
    public int Id { get; set; }
    public string NewPassword { get; set; } = "";
}

public class ResetPasswordValidator : Validator<ResetPasswordRequest>
{
    public ResetPasswordValidator() => RuleFor(x => x.NewPassword).StrongPassword();
}

public class ResetPasswordEndpoint(AppDbContext db, PasswordService passwords) : Endpoint<ResetPasswordRequest, UserDto>
{
    public override void Configure()
    {
        Post("admin/users/{id}/reset-password");
        Roles(Common.Roles.Admin);
        Summary(s => s.Summary = "Nadanie nowego hasła tymczasowego");
    }

    public override async Task HandleAsync(ResetPasswordRequest req, CancellationToken ct)
    {
        var user = await db.Users.FindAsync([req.Id], ct);
        if (user is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        passwords.SetPassword(user, req.NewPassword);
        user.MustChangePassword = true;
        await db.SaveChangesAsync(ct);

        await Send.OkAsync(UserDto.From(user), ct);
    }
}
