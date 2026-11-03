namespace Onboarding.Api.Domain;

public class CourseAssignment
{
    public int UserId { get; set; }
    public User User { get; set; } = null!;
    public int CourseId { get; set; }
    public Course Course { get; set; } = null!;
    public DateTime AssignedAt { get; set; } = DateTime.UtcNow;
    public int? AssignedById { get; set; }
}

public class ModuleProgress
{
    public int UserId { get; set; }
    public User User { get; set; } = null!;
    public int ModuleId { get; set; }
    public Module Module { get; set; } = null!;
    public DateTime CompletedAt { get; set; } = DateTime.UtcNow;
}
