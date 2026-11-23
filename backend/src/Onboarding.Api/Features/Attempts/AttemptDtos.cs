using Onboarding.Api.Domain;

namespace Onboarding.Api.Features.Attempts;

/// <summary>Odpowiedź do wyboru – BEZ informacji o poprawności (kursant nie może jej odczytać z API).</summary>
public record AttemptOptionDto(int Id, string Text);

public record AttemptQuestionDto(
    int Id,
    string Text,
    QuestionType Type,
    List<AttemptOptionDto> Options,
    List<int> SelectedOptionIds,
    /// <summary>Uzupełniane wyłącznie po wysłaniu testu.</summary>
    bool? IsCorrect);

public record AttemptResultDto(int CorrectCount, int TotalCount, decimal ScorePercent, bool Passed, int PassThresholdPercent, bool AutoSubmitted);

public record AttemptDto(
    Guid Id,
    int CourseId,
    string CourseTitle,
    DateTime StartedAt,
    DateTime? ExpiresAt,
    DateTime? SubmittedAt,
    DateTime ServerNow,
    List<AttemptQuestionDto> Questions,
    AttemptResultDto? Result);

public record AttemptHistoryItemDto(
    Guid Id,
    int CourseId,
    string CourseTitle,
    DateTime StartedAt,
    DateTime SubmittedAt,
    int CorrectCount,
    int TotalCount,
    decimal ScorePercent,
    bool Passed,
    bool AutoSubmitted);
