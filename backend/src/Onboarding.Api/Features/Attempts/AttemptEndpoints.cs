using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using Onboarding.Api.Common;
using Onboarding.Api.Data;
using Onboarding.Api.Domain;
using Onboarding.Api.Services;

namespace Onboarding.Api.Features.Attempts;

// ---------- POST my/courses/{courseId}/attempts ----------

public record StartAttemptRequest(int CourseId);
public record StartAttemptResponse(Guid AttemptId, bool Resumed);

public class StartAttemptEndpoint(AppDbContext db) : Endpoint<StartAttemptRequest, StartAttemptResponse>
{
    public override void Configure()
    {
        Post("my/courses/{courseId}/attempts");
        Roles(Common.Roles.Learner);
        Summary(s => s.Summary = "Rozpoczęcie testu (lub powrót do niezakończonego podejścia)");
    }

    public override async Task HandleAsync(StartAttemptRequest req, CancellationToken ct)
    {
        var userId = User.GetUserId();
        var course = await db.VisibleCourses(userId).SingleOrDefaultAsync(c => c.Id == req.CourseId, ct);
        if (course is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        await AttemptService.FinalizeExpiredAsync(db, ct, userId, course.Id);

        var open = await db.TestAttempts
            .Where(a => a.UserId == userId && a.CourseId == course.Id && a.SubmittedAt == null)
            .OrderByDescending(a => a.StartedAt)
            .FirstOrDefaultAsync(ct);
        if (open is not null)
        {
            await Send.OkAsync(new StartAttemptResponse(open.Id, Resumed: true), ct);
            return;
        }

        var progress = (await LearnerAccess.GetProgressAsync(db, userId, [course.Id], ct))[course.Id];
        if (progress.Passed)
            ThrowError("Ten kurs został już zaliczony.", StatusCodes.Status409Conflict);
        if (!progress.AllModulesCompleted)
            ThrowError("Test będzie dostępny po ukończeniu wszystkich modułów.", StatusCodes.Status409Conflict);

        var questions = await db.Questions
            .Where(q => q.CourseId == course.Id && !q.IsArchived)
            .Include(q => q.Options)
            .OrderBy(q => q.Order)
            .ToListAsync(ct);
        if (questions.Count == 0)
            ThrowError("Test nie zawiera jeszcze pytań.", StatusCodes.Status409Conflict);

        var startedAt = DateTime.UtcNow;
        var attempt = new TestAttempt
        {
            UserId = userId,
            CourseId = course.Id,
            StartedAt = startedAt,
            ExpiresAt = course.TimeLimitMinutes is { } minutes ? startedAt.AddMinutes(minutes) : null,
            PassThresholdPercent = course.PassThresholdPercent,
            QuestionOrder = AttemptShuffler.Order(questions.Select(q => q.Id), course.ShuffleQuestions, Random.Shared),
            Answers = questions.Select(q => new AttemptAnswer
            {
                QuestionId = q.Id,
                OptionOrder = AttemptShuffler.Order(
                    q.Options.OrderBy(o => o.Order).Select(o => o.Id), course.ShuffleAnswers, Random.Shared),
            }).ToList(),
        };
        db.TestAttempts.Add(attempt);
        await db.SaveChangesAsync(ct);

        await Send.OkAsync(new StartAttemptResponse(attempt.Id, Resumed: false), ct);
    }
}

// ---------- GET my/attempts/{id} ----------

public record AttemptIdRequest(Guid Id);

public class GetAttemptEndpoint(AppDbContext db) : Endpoint<AttemptIdRequest, AttemptDto>
{
    public override void Configure()
    {
        Get("my/attempts/{id}");
        Roles(Common.Roles.Learner);
        Summary(s => s.Summary = "Podejście: pytania do rozwiązania albo wynik po wysłaniu");
    }

    public override async Task HandleAsync(AttemptIdRequest req, CancellationToken ct)
    {
        var attempt = await AttemptService.FindOwnAsync(db, req.Id, User.GetUserId(), ct);
        if (attempt is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        // Czas minął, a test nie został wysłany (np. zamknięta karta) – zamykamy go teraz.
        if (!attempt.IsSubmitted && AttemptService.IsPastDeadline(attempt, DateTime.UtcNow))
        {
            AttemptService.FinalizeAsTimedOut(attempt);
            await db.SaveChangesAsync(ct);
        }

        await Send.OkAsync(AttemptService.ToDto(attempt), ct);
    }
}

// ---------- PUT my/attempts/{id}/answers/{questionId} ----------

public class SaveAnswerRequest
{
    public Guid Id { get; set; }
    public int QuestionId { get; set; }
    public List<int> SelectedOptionIds { get; set; } = [];
}

public class SaveAnswerEndpoint(AppDbContext db) : Endpoint<SaveAnswerRequest>
{
    public override void Configure()
    {
        Put("my/attempts/{id}/answers/{questionId}");
        Roles(Common.Roles.Learner);
        Summary(s => s.Summary = "Autozapis odpowiedzi w trakcie testu");
    }

    public override async Task HandleAsync(SaveAnswerRequest req, CancellationToken ct)
    {
        var attempt = await AttemptService.FindOwnAsync(db, req.Id, User.GetUserId(), ct);
        var answer = attempt?.Answers.SingleOrDefault(a => a.QuestionId == req.QuestionId);
        if (attempt is null || answer is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }
        if (attempt.IsSubmitted)
            ThrowError("Test został już wysłany.", StatusCodes.Status409Conflict);
        if (AttemptService.IsPastDeadline(attempt, DateTime.UtcNow))
        {
            AttemptService.FinalizeAsTimedOut(attempt);
            await db.SaveChangesAsync(ct);
            ThrowError("Czas na rozwiązanie testu minął.", StatusCodes.Status409Conflict);
        }

        var error = AttemptService.ValidateSelection(answer.Question, req.SelectedOptionIds);
        if (error is not null) ThrowError(r => r.SelectedOptionIds, error);

        answer.SelectedOptionIds = req.SelectedOptionIds.Distinct().ToArray();
        await db.SaveChangesAsync(ct);
        await Send.NoContentAsync(ct);
    }
}

// ---------- POST my/attempts/{id}/submit ----------

public record SubmittedAnswer(int QuestionId, List<int> SelectedOptionIds);

public class SubmitAttemptRequest
{
    public Guid Id { get; set; }

    /// <summary>Ostateczne odpowiedzi; pytania pominięte zachowują ostatni autozapis.</summary>
    public List<SubmittedAnswer> Answers { get; set; } = [];

    /// <summary>
    /// Przeglądarka wysłała test, bo skończył się czas. Wpływa wyłącznie na oznaczenie podejścia,
    /// nie na wynik – termin i tak egzekwuje serwer.
    /// </summary>
    public bool TimedOut { get; set; }
}

public class SubmitAttemptEndpoint(AppDbContext db) : Endpoint<SubmitAttemptRequest, AttemptDto>
{
    public override void Configure()
    {
        Post("my/attempts/{id}/submit");
        Roles(Common.Roles.Learner);
        Summary(s => s.Summary = "Wysłanie testu – serwer liczy wynik i zapisuje podejście w historii");
    }

    public override async Task HandleAsync(SubmitAttemptRequest req, CancellationToken ct)
    {
        var attempt = await AttemptService.FindOwnAsync(db, req.Id, User.GetUserId(), ct);
        if (attempt is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }
        if (attempt.IsSubmitted)
            ThrowError("Test został już wysłany.", StatusCodes.Status409Conflict);

        var now = DateTime.UtcNow;
        if (AttemptService.IsPastDeadline(attempt, now))
        {
            // Po terminie (z tolerancją) liczą się tylko odpowiedzi zapisane przed jego upływem.
            AttemptService.FinalizeAsTimedOut(attempt);
            await SaveOrConflictAsync(ct);
            await Send.OkAsync(AttemptService.ToDto(attempt), ct);
            return;
        }

        var answers = attempt.Answers.ToDictionary(a => a.QuestionId);
        foreach (var submitted in req.Answers)
        {
            if (!answers.TryGetValue(submitted.QuestionId, out var answer))
                ThrowError(r => r.Answers, "Odpowiedź dotyczy pytania spoza tego testu.");

            var error = AttemptService.ValidateSelection(answer.Question, submitted.SelectedOptionIds);
            if (error is not null) ThrowError(r => r.Answers, error);

            answer.SelectedOptionIds = submitted.SelectedOptionIds.Distinct().ToArray();
        }

        // Wysłanie w okresie tolerancji zapisujemy z czasem nie późniejszym niż termin.
        var submittedAt = attempt.ExpiresAt is { } expiresAt && now > expiresAt ? expiresAt : now;
        AttemptService.Grade(attempt, submittedAt);
        attempt.AutoSubmitted = req.TimedOut && attempt.ExpiresAt is not null;

        await SaveOrConflictAsync(ct);
        await Send.OkAsync(AttemptService.ToDto(attempt), ct);
    }

    private async Task SaveOrConflictAsync(CancellationToken ct)
    {
        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateConcurrencyException)
        {
            // Równoległe wysłanie z drugiej karty – wynik zapisało już pierwsze żądanie.
            ThrowError("Test został już wysłany.", StatusCodes.Status409Conflict);
        }
    }
}

// ---------- GET my/attempts ----------

public class AttemptHistoryRequest
{
    [QueryParam] public int? CourseId { get; set; }
}

public class AttemptHistoryEndpoint(AppDbContext db) : Endpoint<AttemptHistoryRequest, List<AttemptHistoryItemDto>>
{
    public override void Configure()
    {
        Get("my/attempts");
        Roles(Common.Roles.Learner);
        Summary(s => s.Summary = "Historia wysłanych podejść zalogowanego kursanta (data, wynik)");
    }

    public override async Task HandleAsync(AttemptHistoryRequest req, CancellationToken ct)
    {
        var userId = User.GetUserId();
        await AttemptService.FinalizeExpiredAsync(db, ct, userId);

        var history = await db.TestAttempts
            .Where(a => a.UserId == userId && a.SubmittedAt != null)
            .Where(a => req.CourseId == null || a.CourseId == req.CourseId)
            .OrderByDescending(a => a.SubmittedAt)
            .Select(a => new AttemptHistoryItemDto(a.Id, a.CourseId, a.Course.Title, a.StartedAt, a.SubmittedAt!.Value,
                a.CorrectCount, a.TotalCount, a.ScorePercent, a.Passed, a.AutoSubmitted))
            .ToListAsync(ct);

        await Send.OkAsync(history, ct);
    }
}
