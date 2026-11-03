namespace Onboarding.Api.Domain;

public class Course
{
    public const int DefaultPassThresholdPercent = 80;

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
