using System.Reflection;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using Onboarding.Api.Data;

namespace Onboarding.Api.Services;

/// <summary>
/// Wczytuje dane testowe z <c>db/seed.sql</c> (zasób osadzony) do pustej bazy.
/// Włączane opcją <c>Database:SeedDemoData</c> – domyślnie tylko w środowisku Development.
/// Ten sam plik jest produktem cząstkowym „skrypt bazy danych z danymi testowymi”.
/// </summary>
public static class DemoDataSeeder
{
    private const string ResourceName = "Onboarding.Api.Seed.seed.sql";

    public static async Task SeedIfEmptyAsync(IServiceProvider services, ILogger logger, CancellationToken ct = default)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        if (await db.Users.AnyAsync(ct) || await db.Courses.AnyAsync(ct)) return;

        await using var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream(ResourceName)
            ?? throw new InvalidOperationException($"Brak zasobu {ResourceName}.");
        using var reader = new StreamReader(stream);
        var sql = await reader.ReadToEndAsync(ct);

        // Bezpośrednio przez Npgsql – skrypt zawiera bloki $…$ i własną transakcję.
        var connection = (NpgsqlConnection)db.Database.GetDbConnection();
        await connection.OpenAsync(ct);
        await using (var command = new NpgsqlCommand(sql, connection))
        {
            await command.ExecuteNonQueryAsync(ct);
        }
        await connection.CloseAsync();

        logger.LogWarning("Wczytano dane testowe (db/seed.sql). Konta demonstracyjne mają znane hasła – nie używaj ich produkcyjnie.");
    }
}
