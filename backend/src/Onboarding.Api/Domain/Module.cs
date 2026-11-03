namespace Onboarding.Api.Domain;

public class Module
{
    public int Id { get; set; }
    public int CourseId { get; set; }
    public Course Course { get; set; } = null!;
    public int Order { get; set; }
    public required string Title { get; set; }
    public string ContentMarkdown { get; set; } = "";

    public List<Attachment> Attachments { get; set; } = [];
}
