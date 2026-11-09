using FastEndpoints;
using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Onboarding.Api.Data;
using Onboarding.Api.Common;
using Onboarding.Api.Domain;
using Onboarding.Api.Features.Courses;

namespace Onboarding.Api.Features.Modules;

public static class ModuleQueries
{
    public static Task<ModuleDetailDto?> GetDetailAsync(AppDbContext db, int moduleId, CancellationToken ct) =>
        db.Modules
            .Where(m => m.Id == moduleId)
            .Select(m => new ModuleDetailDto(
                m.Id, m.CourseId, m.Course.Title, m.Order, m.Title, m.ContentMarkdown,
                m.Attachments
                    .OrderBy(a => a.UploadedAt)
                    .Select(a => new AttachmentDto(a.Id, a.FileName, a.ContentType, a.SizeBytes, "/api/attachments/" + a.Id))
                    .ToList()))
            .SingleOrDefaultAsync(ct);
}

public interface IModuleContent
{
    string Title { get; }
    string ContentMarkdown { get; }
}

public static class ModuleRules
{
    public const int MaxContentLength = 100_000;

    public static void AddModuleRules<T>(this AbstractValidator<T> v) where T : IModuleContent
    {
        v.RuleFor(x => x.Title)
            .NotEmpty().WithMessage("Tytuł modułu jest wymagany.")
            .MaximumLength(200).WithMessage("Tytuł może mieć maksymalnie 200 znaków.");
        v.RuleFor(x => x.ContentMarkdown)
            .MaximumLength(MaxContentLength).WithMessage("Treść modułu jest zbyt długa.");
    }
}

// ---------- GET admin/modules/{id} ----------

public record ModuleIdRequest(int Id);

public class GetModuleEndpoint(AppDbContext db) : Endpoint<ModuleIdRequest, ModuleDetailDto>
{
    public override void Configure()
    {
        Get("admin/modules/{id}");
        Roles(Common.Roles.Admin);
    }

    public override async Task HandleAsync(ModuleIdRequest req, CancellationToken ct)
    {
        var module = await ModuleQueries.GetDetailAsync(db, req.Id, ct);
        if (module is null) await Send.NotFoundAsync(ct);
        else await Send.OkAsync(module, ct);
    }
}

// ---------- POST admin/courses/{courseId}/modules ----------

public class CreateModuleRequest : IModuleContent
{
    public int CourseId { get; set; }
    public string Title { get; set; } = "";
    public string ContentMarkdown { get; set; } = "";
}

public class CreateModuleValidator : Validator<CreateModuleRequest>
{
    public CreateModuleValidator() => this.AddModuleRules();
}

public class CreateModuleEndpoint(AppDbContext db) : Endpoint<CreateModuleRequest, ModuleDetailDto>
{
    public override void Configure()
    {
        Post("admin/courses/{courseId}/modules");
        Roles(Common.Roles.Admin);
        Summary(s => s.Summary = "Dodanie modułu na końcu kursu");
    }

    public override async Task HandleAsync(CreateModuleRequest req, CancellationToken ct)
    {
        if (!await db.Courses.AnyAsync(c => c.Id == req.CourseId, ct))
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        var nextOrder = await db.Modules.Where(m => m.CourseId == req.CourseId).MaxAsync(m => (int?)m.Order, ct) ?? 0;
        var module = new Module
        {
            CourseId = req.CourseId,
            Order = nextOrder + 1,
            Title = req.Title.Trim(),
            ContentMarkdown = req.ContentMarkdown,
        };
        db.Modules.Add(module);
        await db.SaveChangesAsync(ct);

        await Send.CreatedAtAsync<GetModuleEndpoint>(new { id = module.Id },
            (await ModuleQueries.GetDetailAsync(db, module.Id, ct))!, cancellation: ct);
    }
}

// ---------- PUT admin/modules/{id} ----------

public class UpdateModuleRequest : IModuleContent
{
    public int Id { get; set; }
    public string Title { get; set; } = "";
    public string ContentMarkdown { get; set; } = "";
}

public class UpdateModuleValidator : Validator<UpdateModuleRequest>
{
    public UpdateModuleValidator() => this.AddModuleRules();
}

public class UpdateModuleEndpoint(AppDbContext db) : Endpoint<UpdateModuleRequest, ModuleDetailDto>
{
    public override void Configure()
    {
        Put("admin/modules/{id}");
        Roles(Common.Roles.Admin);
    }

    public override async Task HandleAsync(UpdateModuleRequest req, CancellationToken ct)
    {
        var module = await db.Modules.FindAsync([req.Id], ct);
        if (module is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        module.Title = req.Title.Trim();
        module.ContentMarkdown = req.ContentMarkdown;
        await db.SaveChangesAsync(ct);

        await Send.OkAsync((await ModuleQueries.GetDetailAsync(db, module.Id, ct))!, ct);
    }
}

// ---------- DELETE admin/modules/{id} ----------

public class DeleteModuleEndpoint(AppDbContext db) : Endpoint<ModuleIdRequest>
{
    public override void Configure()
    {
        Delete("admin/modules/{id}");
        Roles(Common.Roles.Admin);
        Summary(s => s.Summary = "Usunięcie modułu wraz z załącznikami");
    }

    public override async Task HandleAsync(ModuleIdRequest req, CancellationToken ct)
    {
        var module = await db.Modules.FindAsync([req.Id], ct);
        if (module is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        await PublishGuard.EnsureNotLastModuleAsync(db, module.CourseId, ct,
            message => ThrowError(message, StatusCodes.Status409Conflict));

        db.Modules.Remove(module);
        await db.SaveChangesAsync(ct);

        // Domykamy numerację, żeby kolejność pozostała ciągła.
        await Reordering.NormalizeModulesAsync(db, module.CourseId, ct);
        await Send.NoContentAsync(ct);
    }
}

// ---------- PUT admin/courses/{courseId}/modules/order ----------

public class ReorderModulesRequest
{
    public int CourseId { get; set; }
    public List<int> ModuleIds { get; set; } = [];
}

public class ReorderModulesEndpoint(AppDbContext db) : Endpoint<ReorderModulesRequest>
{
    public override void Configure()
    {
        Put("admin/courses/{courseId}/modules/order");
        Roles(Common.Roles.Admin);
        Summary(s => s.Summary = "Zmiana kolejności modułów (pełna lista identyfikatorów)");
    }

    public override async Task HandleAsync(ReorderModulesRequest req, CancellationToken ct)
    {
        var modules = await db.Modules.Where(m => m.CourseId == req.CourseId).ToListAsync(ct);
        if (!Reordering.IsPermutation(modules.Select(m => m.Id), req.ModuleIds))
            ThrowError(r => r.ModuleIds, "Lista musi zawierać dokładnie wszystkie moduły kursu.");

        Reordering.Apply(modules, req.ModuleIds, m => m.Id, (m, order) => m.Order = order);
        await db.SaveChangesAsync(ct);
        await Send.NoContentAsync(ct);
    }
}
