using Onboarding.Api.Domain;

namespace Onboarding.Api.Features.Courses;

public record CourseListItemDto(
    int Id,
    string Title,
    string Description,
    bool IsPublished,
    int ModuleCount,
    int QuestionCount,
    int AssignedCount,
    DateTime CreatedAt);

public record CourseSettingsDto(
    int Id,
    string Title,
    string Description,
    int PassThresholdPercent,
    int? TimeLimitMinutes,
    bool ShuffleQuestions,
    bool ShuffleAnswers,
    bool IsPublished,
    bool HasAttempts,
    DateTime CreatedAt);

public record ModuleSummaryDto(int Id, int Order, string Title, int AttachmentCount);

public record AnswerOptionDto(int Id, string Text, bool IsCorrect);

public record QuestionDto(int Id, int Order, string Text, QuestionType Type, List<AnswerOptionDto> Options)
{
    public static QuestionDto From(Question q) => new(
        q.Id, q.Order, q.Text, q.Type,
        q.Options.OrderBy(o => o.Order).Select(o => new AnswerOptionDto(o.Id, o.Text, o.IsCorrect)).ToList());
}

public record CourseDetailDto(CourseSettingsDto Course, List<ModuleSummaryDto> Modules, List<QuestionDto> Questions);
