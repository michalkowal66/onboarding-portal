using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using Microsoft.Net.Http.Headers;
using Onboarding.Api.Common;
using Onboarding.Api.Data;
using Onboarding.Api.Domain;
using Onboarding.Api.Features.Modules;
using Onboarding.Api.Services;

namespace Onboarding.Api.Features.Attachments;

// ---------- POST admin/modules/{moduleId}/attachments ----------

public class UploadAttachmentRequest
{
    public int ModuleId { get; set; }
    public IFormFile? File { get; set; }
}

public class UploadAttachmentEndpoint(AppDbContext db) : Endpoint<UploadAttachmentRequest, AttachmentDto>
{
    public override void Configure()
    {
        Post("admin/modules/{moduleId}/attachments");
        Roles(Common.Roles.Admin);
        AllowFileUploads();
        Summary(s => s.Summary = $"Dodanie załącznika do modułu ({FileSignature.AllowedTypesDescription}, maks. 10 MB)");
    }

    public override async Task HandleAsync(UploadAttachmentRequest req, CancellationToken ct)
    {
        if (!await db.Modules.AnyAsync(m => m.Id == req.ModuleId, ct))
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        var file = req.File;
        if (file is null || file.Length == 0)
            ThrowError(r => r.File!, "Wybierz plik do przesłania.");
        if (file.Length > Attachment.MaxSizeBytes)
            ThrowError(r => r.File!, "Plik jest za duży (maksymalnie 10 MB).");

        using var buffer = new MemoryStream((int)file.Length);
        await file.CopyToAsync(buffer, ct);
        var data = buffer.ToArray();

        var contentType = FileSignature.Detect(data.AsSpan(0, Math.Min(data.Length, 16)));
        if (contentType is null)
            ThrowError(r => r.File!, $"Nieobsługiwany format pliku. Dozwolone: {FileSignature.AllowedTypesDescription}.");

        var attachment = new Attachment
        {
            ModuleId = req.ModuleId,
            FileName = SanitizeFileName(file.FileName),
            ContentType = contentType,
            SizeBytes = data.Length,
            Data = data,
        };
        db.Attachments.Add(attachment);
        await db.SaveChangesAsync(ct);

        await Send.OkAsync(new AttachmentDto(attachment.Id, attachment.FileName, attachment.ContentType,
            attachment.SizeBytes, $"/api/attachments/{attachment.Id}"), ct);
    }

    private static string SanitizeFileName(string fileName)
    {
        var name = Path.GetFileName(fileName).Trim();
        foreach (var c in Path.GetInvalidFileNameChars()) name = name.Replace(c, '_');
        if (name.Length > 255) name = name[^255..];
        return string.IsNullOrWhiteSpace(name) ? "plik" : name;
    }
}

// ---------- DELETE admin/attachments/{id} ----------

public record AttachmentIdRequest(int Id);

public class DeleteAttachmentEndpoint(AppDbContext db) : Endpoint<AttachmentIdRequest>
{
    public override void Configure()
    {
        Delete("admin/attachments/{id}");
        Roles(Common.Roles.Admin);
    }

    public override async Task HandleAsync(AttachmentIdRequest req, CancellationToken ct)
    {
        var deleted = await db.Attachments.Where(a => a.Id == req.Id).ExecuteDeleteAsync(ct);
        if (deleted == 0) await Send.NotFoundAsync(ct);
        else await Send.NoContentAsync(ct);
    }
}

// ---------- GET attachments/{id} ----------

public class DownloadAttachmentEndpoint(AppDbContext db) : Endpoint<AttachmentIdRequest>
{
    public override void Configure()
    {
        Get("attachments/{id}");
        Summary(s => s.Summary = "Pobranie załącznika (admin: każdy; kursant: tylko z przypisanego, opublikowanego kursu)");
    }

    public override async Task HandleAsync(AttachmentIdRequest req, CancellationToken ct)
    {
        var query = db.Attachments.Where(a => a.Id == req.Id);

        if (!User.IsAdmin())
        {
            var userId = User.GetUserId();
            query = query.Where(a =>
                a.Module.Course.IsPublished &&
                a.Module.Course.Assignments.Any(x => x.UserId == userId));
        }

        var attachment = await query
            .Select(a => new { a.FileName, a.ContentType, a.Data })
            .SingleOrDefaultAsync(ct);

        // Brak dostępu = 404, żeby nie ujawniać istnienia cudzych zasobów.
        if (attachment is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        HttpContext.Response.Headers[HeaderNames.XContentTypeOptions] = "nosniff";
        HttpContext.Response.Headers[HeaderNames.CacheControl] = "private, max-age=3600";
        var disposition = new ContentDispositionHeaderValue("inline");
        disposition.SetHttpFileName(attachment.FileName);
        HttpContext.Response.Headers[HeaderNames.ContentDisposition] = disposition.ToString();

        await Send.BytesAsync(attachment.Data, contentType: attachment.ContentType, cancellation: ct);
    }
}
