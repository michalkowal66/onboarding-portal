namespace Onboarding.Api.Domain;

public class TestAttempt
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public int UserId { get; set; }
    public User User { get; set; } = null!;
    public int CourseId { get; set; }
    public Course Course { get; set; } = null!;

    public DateTime StartedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ExpiresAt { get; set; }
    public DateTime? SubmittedAt { get; set; }

    /// <summary>Test zamknięty automatycznie po upływie limitu czasu.</summary>
    public bool AutoSubmitted { get; set; }

    /// <summary>Próg zaliczenia obowiązujący w chwili rozpoczęcia podejścia.</summary>
    public int PassThresholdPercent { get; set; }

    /// <summary>Kolejność pytań wylosowana przy starcie; odświeżenie strony jej nie zmienia.</summary>
    public int[] QuestionOrder { get; set; } = [];

    public int CorrectCount { get; set; }
    public int TotalCount { get; set; }
    public decimal ScorePercent { get; set; }
    public bool Passed { get; set; }

    public List<AttemptAnswer> Answers { get; set; } = [];

    /// <summary>Token współbieżności (kolumna systemowa xmin) – chroni przed podwójnym wysłaniem testu.</summary>
    public uint Version { get; set; }

    public bool IsSubmitted => SubmittedAt is not null;
}

public class AttemptAnswer
{
    public Guid AttemptId { get; set; }
    public TestAttempt Attempt { get; set; } = null!;
    public int QuestionId { get; set; }
    public Question Question { get; set; } = null!;

    /// <summary>Kolejność odpowiedzi wylosowana przy starcie podejścia.</summary>
    public int[] OptionOrder { get; set; } = [];
    public int[] SelectedOptionIds { get; set; } = [];
    public bool IsCorrect { get; set; }
}
