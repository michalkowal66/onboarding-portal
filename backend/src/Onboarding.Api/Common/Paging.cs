using FastEndpoints;
using FluentValidation;
using Microsoft.EntityFrameworkCore;

namespace Onboarding.Api.Common;

/// <summary>Jedna strona wyników listy.</summary>
public record PagedResult<T>(List<T> Items, int Page, int PageSize, int TotalCount)
{
    public int TotalPages => TotalCount == 0 ? 1 : (int)Math.Ceiling(TotalCount / (double)PageSize);
}

/// <summary>Parametry stronicowania z adresu (?page=2&amp;pageSize=20). Strony numerowane od 1.</summary>
public abstract class PagedRequest
{
    public const int DefaultPageSize = 20;
    public const int MaxPageSize = 100;

    [QueryParam] public int Page { get; set; } = 1;
    [QueryParam] public int PageSize { get; set; } = DefaultPageSize;
}

public static class PagingExtensions
{
    public static void AddPagingRules<T>(this AbstractValidator<T> v) where T : PagedRequest
    {
        v.RuleFor(x => x.Page).GreaterThanOrEqualTo(1).WithMessage("Numer strony musi być większy od zera.");
        v.RuleFor(x => x.PageSize).InclusiveBetween(1, PagedRequest.MaxPageSize)
            .WithMessage($"Rozmiar strony musi mieścić się w zakresie 1–{PagedRequest.MaxPageSize}.");
    }

    /// <summary>Stronicowanie zapytania po stronie bazy (COUNT + OFFSET/LIMIT).</summary>
    public static async Task<PagedResult<T>> ToPagedAsync<T>(this IQueryable<T> query, PagedRequest req, CancellationToken ct)
    {
        var total = await query.CountAsync(ct);
        var items = await query.Skip((req.Page - 1) * req.PageSize).Take(req.PageSize).ToListAsync(ct);
        return new PagedResult<T>(items, req.Page, req.PageSize, total);
    }

    /// <summary>Stronicowanie listy już zbudowanej w pamięci (np. wiersze raportu z agregatami).</summary>
    public static PagedResult<T> ToPaged<T>(this IReadOnlyCollection<T> items, PagedRequest req) =>
        new(items.Skip((req.Page - 1) * req.PageSize).Take(req.PageSize).ToList(), req.Page, req.PageSize, items.Count);
}
