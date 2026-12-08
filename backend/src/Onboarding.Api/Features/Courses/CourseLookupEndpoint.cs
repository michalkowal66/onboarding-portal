using FastEndpoints;
using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Onboarding.Api.Data;
using Onboarding.Api.Features.Users;

namespace Onboarding.Api.Features.Courses;

public record CourseOptionDto(int Id, string Title, bool IsPublished);

public class CourseLookupRequest
{
    [QueryParam] public string? Search { get; set; }
    [QueryParam] public int Limit { get; set; } = CourseLookupEndpoint.DefaultLimit;
}

public class CourseLookupValidator : Validator<CourseLookupRequest>
{
    public CourseLookupValidator() =>
        RuleFor(x => x.Limit).InclusiveBetween(1, CourseLookupEndpoint.MaxLimit)
            .WithMessage($"Limit musi mieścić się w zakresie 1–{CourseLookupEndpoint.MaxLimit}.");
}

/// <summary>
/// Podpowiedzi kursów do pola wyboru (np. przy przypisywaniu kursów) – wyszukiwanie po nazwie z limitem wyników,
/// więc działa tak samo szybko przy kilku i przy kilku tysiącach kursów.
/// </summary>
public class CourseLookupEndpoint(AppDbContext db) : Endpoint<CourseLookupRequest, List<CourseOptionDto>>
{
    public const int DefaultLimit = 10;
    public const int MaxLimit = 50;

    public override void Configure()
    {
        Get("admin/courses/lookup");
        Roles(Common.Roles.Admin);
        Summary(s => s.Summary = "Wyszukiwanie kursów po nazwie (podpowiedzi)");
    }

    public override async Task HandleAsync(CourseLookupRequest req, CancellationToken ct)
    {
        var query = db.Courses.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(req.Search))
            query = query.Where(c => EF.Functions.ILike(c.Title, $"%{ListUsersEndpoint.EscapeLike(req.Search.Trim())}%"));

        var options = await query
            .OrderByDescending(c => c.IsPublished).ThenBy(c => c.Title)
            .Take(req.Limit)
            .Select(c => new CourseOptionDto(c.Id, c.Title, c.IsPublished))
            .ToListAsync(ct);

        await Send.OkAsync(options, ct);
    }
}
