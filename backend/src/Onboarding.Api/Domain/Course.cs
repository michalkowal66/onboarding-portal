namespace Onboarding.Api.Domain;

public class Course
{
    /// <summary>
    /// Minimalny próg zaliczenia wymagany przez kartę zlecenia – kurs może mieć próg wyższy, ale nigdy niższy.
    /// </summary>
    public const int MinPassThresholdPercent = 80;
    public const int DefaultPassThresholdPercent = MinPassThresholdPercent;

    public int Id { get; set; }
    public required string Title { get; set; }
    public string Description { get; set; } = "";
    public int PassThresholdPercent { get; set; } = DefaultPassThresholdPercent;
    public int? TimeLimitMinutes { get; set; }
    public bool ShuffleQuestions { get; set; } = true;
    public bool ShuffleAnswers { get; set; } = true;
    public bool IsPublished { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public List<Module> Modules { get; set; } = [];
    public List<Question> Questions { get; set; } = [];
    public List<CourseAssignment> Assignments { get; set; } = [];
}
