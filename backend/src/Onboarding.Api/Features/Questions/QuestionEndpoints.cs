using FastEndpoints;
using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Onboarding.Api.Common;
using Onboarding.Api.Data;
using Onboarding.Api.Domain;
using Onboarding.Api.Features.Courses;

namespace Onboarding.Api.Features.Questions;

public record AnswerOptionInput(string Text, bool IsCorrect);

public interface IQuestionContent
{
    string Text { get; }
    QuestionType Type { get; }
    List<AnswerOptionInput> Options { get; }
}

/// <summary>Reguły poprawności pytania – te same obowiązują w formularzu (Zod).</summary>
public static class QuestionRules
{
    public const int MinOptions = 2;
    public const int MaxOptions = 10;

    public static void AddQuestionRules<T>(this AbstractValidator<T> v) where T : IQuestionContent
    {
        v.RuleFor(x => x.Text)
            .NotEmpty().WithMessage("Treść pytania jest wymagana.")
            .MaximumLength(1000).WithMessage("Treść pytania może mieć maksymalnie 1000 znaków.");
        v.RuleFor(x => x.Type).IsInEnum().WithMessage("Nieprawidłowy typ pytania.");
        v.RuleFor(x => x.Options)
            .Cascade(CascadeMode.Stop)
            .NotNull().WithMessage("Dodaj odpowiedzi do pytania.")
            .Must(o => o.Count >= MinOptions).WithMessage($"Pytanie musi mieć co najmniej {MinOptions} odpowiedzi.")
            .Must(o => o.Count <= MaxOptions).WithMessage($"Pytanie może mieć maksymalnie {MaxOptions} odpowiedzi.")
            .Must(o => o.Any(x => x.IsCorrect)).WithMessage("Zaznacz co najmniej jedną poprawną odpowiedź.")
            .Must(o => o.Select(x => (x.Text ?? "").Trim().ToLowerInvariant()).Distinct().Count() == o.Count)
                .WithMessage("Odpowiedzi nie mogą się powtarzać.");
        v.RuleFor(x => x.Options)
            .Must(o => o.Count(x => x.IsCorrect) == 1)
            .When(x => x.Type == QuestionType.SingleChoice && x.Options is not null)
            .WithMessage("Pytanie jednokrotnego wyboru musi mieć dokładnie jedną poprawną odpowiedź.");
        v.RuleForEach(x => x.Options).ChildRules(option =>
        {
            option.RuleFor(o => o.Text)
                .NotEmpty().WithMessage("Treść odpowiedzi jest wymagana.")
                .MaximumLength(500).WithMessage("Odpowiedź może mieć maksymalnie 500 znaków.");
        });
    }

    public static List<AnswerOption> ToOptions(this IEnumerable<AnswerOptionInput> inputs) =>
        inputs.Select((o, i) => new AnswerOption { Text = o.Text.Trim(), IsCorrect = o.IsCorrect, Order = i + 1 }).ToList();
}

// ---------- POST admin/courses/{courseId}/questions ----------

public class CreateQuestionRequest : IQuestionContent
{
    public int CourseId { get; set; }
    public string Text { get; set; } = "";
    public QuestionType Type { get; set; }
    public List<AnswerOptionInput> Options { get; set; } = [];
}

public class CreateQuestionValidator : Validator<CreateQuestionRequest>
{
    public CreateQuestionValidator() => this.AddQuestionRules();
}

public class CreateQuestionEndpoint(AppDbContext db) : Endpoint<CreateQuestionRequest, QuestionDto>
{
    public override void Configure()
    {
        Post("admin/courses/{courseId}/questions");
        Roles(Common.Roles.Admin);
        Summary(s => s.Summary = "Dodanie pytania testowego na końcu listy");
    }

    public override async Task HandleAsync(CreateQuestionRequest req, CancellationToken ct)
    {
        if (!await db.Courses.AnyAsync(c => c.Id == req.CourseId, ct))
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        var maxOrder = await db.Questions
            .Where(q => q.CourseId == req.CourseId && !q.IsArchived)
            .MaxAsync(q => (int?)q.Order, ct) ?? 0;

        var question = new Question
        {
            CourseId = req.CourseId,
            Order = maxOrder + 1,
            Text = req.Text.Trim(),
            Type = req.Type,
            Options = req.Options.ToOptions(),
        };
        db.Questions.Add(question);
        await db.SaveChangesAsync(ct);

        await Send.OkAsync(QuestionDto.From(question), ct);
    }
}

// ---------- PUT admin/questions/{id} ----------

public class UpdateQuestionRequest : IQuestionContent
{
    public int Id { get; set; }
    public string Text { get; set; } = "";
    public QuestionType Type { get; set; }
    public List<AnswerOptionInput> Options { get; set; } = [];
}

public class UpdateQuestionValidator : Validator<UpdateQuestionRequest>
{
    public UpdateQuestionValidator() => this.AddQuestionRules();
}

public class UpdateQuestionEndpoint(AppDbContext db) : Endpoint<UpdateQuestionRequest, QuestionDto>
{
    public override void Configure()
    {
        Put("admin/questions/{id}");
        Roles(Common.Roles.Admin);
        Summary(s => s.Summary = "Edycja pytania. Pytanie z historią podejść jest archiwizowane i zastępowane nową wersją.");
    }

    public override async Task HandleAsync(UpdateQuestionRequest req, CancellationToken ct)
    {
        var question = await db.Questions
            .Include(q => q.Options)
            .SingleOrDefaultAsync(q => q.Id == req.Id && !q.IsArchived, ct);
        if (question is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        var usedInAttempts = await db.AttemptAnswers.AnyAsync(a => a.QuestionId == question.Id, ct);
        if (usedInAttempts)
        {
            // Wyniki zapisanych podejść muszą dać się odtworzyć – stara wersja zostaje w archiwum.
            question.IsArchived = true;
            question = new Question
            {
                CourseId = question.CourseId,
                Order = question.Order,
                Text = req.Text.Trim(),
                Type = req.Type,
                Options = req.Options.ToOptions(),
            };
            db.Questions.Add(question);
        }
        else
        {
            question.Text = req.Text.Trim();
            question.Type = req.Type;
            db.AnswerOptions.RemoveRange(question.Options);
            question.Options = req.Options.ToOptions();
        }

        await db.SaveChangesAsync(ct);
        await Send.OkAsync(QuestionDto.From(question), ct);
    }
}

// ---------- DELETE admin/questions/{id} ----------

public record QuestionIdRequest(int Id);

public class DeleteQuestionEndpoint(AppDbContext db) : Endpoint<QuestionIdRequest>
{
    public override void Configure()
    {
        Delete("admin/questions/{id}");
        Roles(Common.Roles.Admin);
        Summary(s => s.Summary = "Usunięcie pytania (z historią podejść – archiwizacja)");
    }

    public override async Task HandleAsync(QuestionIdRequest req, CancellationToken ct)
    {
        var question = await db.Questions.SingleOrDefaultAsync(q => q.Id == req.Id && !q.IsArchived, ct);
        if (question is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        await PublishGuard.EnsureNotLastQuestionAsync(db, question.CourseId, ct, ThrowLastItem);

        if (await db.AttemptAnswers.AnyAsync(a => a.QuestionId == question.Id, ct))
            question.IsArchived = true;
        else
            db.Questions.Remove(question);

        await db.SaveChangesAsync(ct);
        await Reordering.NormalizeQuestionsAsync(db, question.CourseId, ct);
        await Send.NoContentAsync(ct);
    }

    private void ThrowLastItem(string message) => ThrowError(message, StatusCodes.Status409Conflict);
}

// ---------- PUT admin/courses/{courseId}/questions/order ----------

public class ReorderQuestionsRequest
{
    public int CourseId { get; set; }
    public List<int> QuestionIds { get; set; } = [];
}

public class ReorderQuestionsEndpoint(AppDbContext db) : Endpoint<ReorderQuestionsRequest>
{
    public override void Configure()
    {
        Put("admin/courses/{courseId}/questions/order");
        Roles(Common.Roles.Admin);
    }

    public override async Task HandleAsync(ReorderQuestionsRequest req, CancellationToken ct)
    {
        var questions = await db.Questions.Where(q => q.CourseId == req.CourseId && !q.IsArchived).ToListAsync(ct);
        if (!Reordering.IsPermutation(questions.Select(q => q.Id), req.QuestionIds))
            ThrowError(r => r.QuestionIds, "Lista musi zawierać dokładnie wszystkie pytania kursu.");

        Reordering.Apply(questions, req.QuestionIds, q => q.Id, (q, order) => q.Order = order);
        await db.SaveChangesAsync(ct);
        await Send.NoContentAsync(ct);
    }
}
