using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using Onboarding.Api.Data;

namespace Onboarding.Api.Features.Health;

public record HealthResponse(string Status, bool Database);

public class HealthEndpoint(AppDbContext db) : EndpointWithoutRequest<HealthResponse>
{
    public override void Configure()
    {
        Get("health");
        AllowAnonymous();
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        var dbOk = await db.Database.CanConnectAsync(ct);
        await Send.OkAsync(new HealthResponse(dbOk ? "ok" : "degraded", dbOk), ct);
    }
}
