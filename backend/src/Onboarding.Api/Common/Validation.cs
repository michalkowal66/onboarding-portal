using FluentValidation;

namespace Onboarding.Api.Common;

public static class ValidationRules
{
    public const int MinPasswordLength = 8;

    public static IRuleBuilderOptions<T, string> ValidEmail<T>(this IRuleBuilder<T, string> rule) =>
        rule.NotEmpty().WithMessage("Adres e-mail jest wymagany.")
            .MaximumLength(256).WithMessage("Adres e-mail może mieć maksymalnie 256 znaków.")
            .EmailAddress().WithMessage("Podaj poprawny adres e-mail.");

    public static IRuleBuilderOptions<T, string> StrongPassword<T>(this IRuleBuilder<T, string> rule) =>
        rule.NotEmpty().WithMessage("Hasło jest wymagane.")
            .MinimumLength(MinPasswordLength).WithMessage($"Hasło musi mieć co najmniej {MinPasswordLength} znaków.")
            .MaximumLength(128).WithMessage("Hasło może mieć maksymalnie 128 znaków.")
            .Matches("[A-Za-ząćęłńóśźżĄĆĘŁŃÓŚŹŻ]").WithMessage("Hasło musi zawierać co najmniej jedną literę.")
            .Matches("[0-9]").WithMessage("Hasło musi zawierać co najmniej jedną cyfrę.");

    public static IRuleBuilderOptions<T, string> PersonName<T>(this IRuleBuilder<T, string> rule, string label) =>
        rule.NotEmpty().WithMessage($"{label} jest wymagane.")
            .MaximumLength(100).WithMessage($"{label} może mieć maksymalnie 100 znaków.");

    public static string NormalizeEmail(string email) => email.Trim().ToLowerInvariant();
}
