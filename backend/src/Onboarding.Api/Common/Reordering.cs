using Microsoft.EntityFrameworkCore;
using Onboarding.Api.Data;

namespace Onboarding.Api.Common;

/// <summary>Pomocnicze operacje na polu Order (kolejność modułów i pytań, numerowana od 1).</summary>
public static class Reordering
{
    public static bool IsPermutation(IEnumerable<int> existingIds, IReadOnlyCollection<int> requestedIds)
    {
        var existing = existingIds.ToHashSet();
        return requestedIds.Count == existing.Count
               && requestedIds.Distinct().Count() == requestedIds.Count
               && requestedIds.All(existing.Contains);
    }

    public static void Apply<T>(IEnumerable<T> items, IReadOnlyList<int> orderedIds, Func<T, int> id, Action<T, int> setOrder)
    {
        var position = orderedIds.Select((itemId, index) => (itemId, index)).ToDictionary(x => x.itemId, x => x.index + 1);
        foreach (var item in items) setOrder(item, position[id(item)]);
    }

    public static async Task NormalizeModulesAsync(AppDbContext db, int courseId, CancellationToken ct)
    {
        var modules = await db.Modules.Where(m => m.CourseId == courseId).OrderBy(m => m.Order).ToListAsync(ct);
        for (var i = 0; i < modules.Count; i++) modules[i].Order = i + 1;
        await db.SaveChangesAsync(ct);
    }

    public static async Task NormalizeQuestionsAsync(AppDbContext db, int courseId, CancellationToken ct)
    {
        var questions = await db.Questions.Where(q => q.CourseId == courseId && !q.IsArchived).OrderBy(q => q.Order).ToListAsync(ct);
        for (var i = 0; i < questions.Count; i++) questions[i].Order = i + 1;
        await db.SaveChangesAsync(ct);
    }
}
