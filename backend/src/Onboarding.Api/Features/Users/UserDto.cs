using Onboarding.Api.Domain;

namespace Onboarding.Api.Features.Users;

public record UserDto(
    int Id,
    string Email,
    string FirstName,
    string LastName,
    UserRole Role,
    bool IsActive,
    bool MustChangePassword,
    DateTime CreatedAt)
{
    public static UserDto From(User u) =>
        new(u.Id, u.Email, u.FirstName, u.LastName, u.Role, u.IsActive, u.MustChangePassword, u.CreatedAt);
}
