namespace Onboarding.Api.Domain;

public class Question
{
    public int Id { get; set; }
    public int CourseId { get; set; }
    public Course Course { get; set; } = null!;
    public int Order { get; set; }
    public required string Text { get; set; }
    public QuestionType Type { get; set; }

    /// <summary>Pytania użyte w podejściach nie są usuwane, tylko archiwizowane.</summary>
    public bool IsArchived { get; set; }

    public List<AnswerOption> Options { get; set; } = [];
}

public class AnswerOption
{
    public int Id { get; set; }
    public int QuestionId { get; set; }
    public Question Question { get; set; } = null!;
    public int Order { get; set; }
    public required string Text { get; set; }
    public bool IsCorrect { get; set; }
}
