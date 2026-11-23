using Microsoft.EntityFrameworkCore;
using Onboarding.Api.Data;
using Onboarding.Api.Domain;
using Onboarding.Api.Services;

namespace Onboarding.Api.Features.Attempts;

public static class AttemptService
{
    /// <summary>Tolerancja na opóźnienia sieci przy wysyłaniu testu po upływie limitu czasu.</summary>
    public static readonly TimeSpan GracePeriod = TimeSpan.FromSeconds(30);

    public static bool IsPastDeadline(TestAttempt attempt, DateTime now) =>
        attempt.ExpiresAt is { } expiresAt && now > expiresAt + GracePeriod;

    /// <summary>
    /// Zamyka podejścia, którym minął limit czasu – z odpowiedziami zapisanymi przed terminem.
    /// Wywoływane przy odczytach (lista kursów, historia, raporty), dzięki czemu nie potrzeba zadania w tle.
    /// </summary>
    public static async Task FinalizeExpiredAsync(AppDbContext db, CancellationToken ct, int? userId = null, int? courseId = null)
    {
        var deadline = DateTime.UtcNow - GracePeriod;
        var expired = await db.TestAttempts
            .Where(a => a.SubmittedAt == null && a.ExpiresAt != null && a.ExpiresAt < deadline)
            .Where(a => userId == null || a.UserId == userId)
            .Where(a => courseId == null || a.CourseId == courseId)
            .Include(a => a.Answers).ThenInclude(x => x.Question).ThenInclude(q => q.Options)
            .AsSplitQuery()
            .ToListAsync(ct);
        if (expired.Count == 0) return;

        foreach (var attempt in expired) FinalizeAsTimedOut(attempt);

        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateConcurrencyException)
        {
            // Inne żądanie zamknęło te podejścia w tym samym czasie – wynik jest identyczny.
            foreach (var entry in db.ChangeTracker.Entries()) entry.State = EntityState.Detached;
        }
    }

    public static void FinalizeAsTimedOut(TestAttempt attempt)
    {
        Grade(attempt, attempt.ExpiresAt!.Value);
        attempt.AutoSubmitted = true;
    }

    /// <summary>Ładuje podejście należące do użytkownika (cudze = null → 404).</summary>
    public static Task<TestAttempt?> FindOwnAsync(AppDbContext db, Guid attemptId, int userId, CancellationToken ct) =>
        db.TestAttempts
            .Include(a => a.Course)
            .Include(a => a.Answers)
            .ThenInclude(x => x.Question)
            .ThenInclude(q => q.Options)
            .AsSplitQuery()
            .SingleOrDefaultAsync(a => a.Id == attemptId && a.UserId == userId, ct);

    public static AttemptDto ToDto(TestAttempt attempt)
    {
        var answers = attempt.Answers.ToDictionary(a => a.QuestionId);
        var submitted = attempt.IsSubmitted;

        var questions = attempt.QuestionOrder.Select(questionId =>
        {
            var answer = answers[questionId];
            var question = answer.Question;
            var options = question.Options.ToDictionary(o => o.Id);
            return new AttemptQuestionDto(
                question.Id,
                question.Text,
                question.Type,
                answer.OptionOrder.Where(options.ContainsKey).Select(id => new AttemptOptionDto(id, options[id].Text)).ToList(),
                answer.SelectedOptionIds.ToList(),
                submitted ? answer.IsCorrect : null);
        }).ToList();

        var result = submitted
            ? new AttemptResultDto(attempt.CorrectCount, attempt.TotalCount, attempt.ScorePercent, attempt.Passed,
                attempt.PassThresholdPercent, attempt.AutoSubmitted)
            : null;

        return new AttemptDto(attempt.Id, attempt.CourseId, attempt.Course.Title, attempt.StartedAt, attempt.ExpiresAt,
            attempt.SubmittedAt, DateTime.UtcNow, questions, result);
    }

    /// <summary>Sprawdza, czy zaznaczone odpowiedzi należą do pytania i są zgodne z jego typem.</summary>
    public static string? ValidateSelection(Question question, IReadOnlyCollection<int> selected)
    {
        var validIds = question.Options.Select(o => o.Id).ToHashSet();
        if (selected.Any(id => !validIds.Contains(id)))
            return "Zaznaczono odpowiedź, która nie należy do pytania.";
        if (question.Type == QuestionType.SingleChoice && selected.Distinct().Count() > 1)
            return "W pytaniu jednokrotnego wyboru można zaznaczyć tylko jedną odpowiedź.";
        return null;
    }

    /// <summary>Liczy wynik i zapisuje go w podejściu (wywołujący zapisuje zmiany w bazie).</summary>
    public static void Grade(TestAttempt attempt, DateTime submittedAt)
    {
        var keys = attempt.Answers
            .Select(a => new QuestionKey(a.QuestionId, a.Question.Options.Where(o => o.IsCorrect).Select(o => o.Id).ToHashSet()))
            .ToList();
        var selected = attempt.Answers.ToDictionary(a => a.QuestionId, a => (IReadOnlyCollection<int>)a.SelectedOptionIds);

        var score = ScoringService.Score(keys, selected, attempt.PassThresholdPercent);

        foreach (var answer in attempt.Answers)
            answer.IsCorrect = score.QuestionResults[answer.QuestionId];

        attempt.CorrectCount = score.CorrectCount;
        attempt.TotalCount = score.TotalCount;
        attempt.ScorePercent = score.ScorePercent;
        attempt.Passed = score.Passed;
        attempt.SubmittedAt = submittedAt;
    }
}
