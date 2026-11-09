namespace Onboarding.Api.Features.Modules;

public record AttachmentDto(int Id, string FileName, string ContentType, long SizeBytes, string Url);

public record ModuleDetailDto(
    int Id,
    int CourseId,
    string CourseTitle,
    int Order,
    string Title,
    string ContentMarkdown,
    List<AttachmentDto> Attachments);
