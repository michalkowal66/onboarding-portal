using FluentValidation;
using Onboarding.Api.Domain;

namespace Onboarding.Api.Features.Courses;

/// <summary>Wspólne pola ustawień kursu (tworzenie i edycja).</summary>
public interface ICourseSettings
{
    string Title { get; }
    string Description { get; }
    int PassThresholdPercent { get; }
    int? TimeLimitMinutes { get; }
    bool ShuffleQuestions { get; }
    bool ShuffleAnswers { get; }
}

public static class CourseRules
{
    public const int MaxTimeLimitMinutes = 600;

    public static void AddCourseSettingsRules<T>(this AbstractValidator<T> v) where T : ICourseSettings
    {
        v.RuleFor(x => x.Title)
            .NotEmpty().WithMessage("Nazwa kursu jest wymagana.")
            .MaximumLength(200).WithMessage("Nazwa kursu może mieć maksymalnie 200 znaków.");
        v.RuleFor(x => x.Description)
            .MaximumLength(2000).WithMessage("Opis może mieć maksymalnie 2000 znaków.");
        v.RuleFor(x => x.PassThresholdPercent)
            .InclusiveBetween(Course.MinPassThresholdPercent, 100)
            .WithMessage($"Próg zaliczenia musi mieścić się w zakresie {Course.MinPassThresholdPercent}–100%.");
        v.RuleFor(x => x.TimeLimitMinutes)
            .InclusiveBetween(1, MaxTimeLimitMinutes)
            .When(x => x.TimeLimitMinutes is not null)
            .WithMessage($"Limit czasu musi mieścić się w zakresie 1–{MaxTimeLimitMinutes} minut.");
    }
}
