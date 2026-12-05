using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Onboarding.Api.Data;

namespace Onboarding.Api.Tests;

/// <summary>
/// Pilnuje, żeby skrypt bazy w repozytorium (produkt cząstkowy) był zgodny z migracjami EF Core.
/// Jeśli test nie przechodzi: uruchom ./db/generate-schema.sh i dołącz zmieniony db/schema.sql do commita.
/// </summary>
public class SchemaScriptTests
{
    [Fact]
    public void Committed_schema_script_matches_migrations()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseNpgsql("Host=localhost") // tylko generowanie SQL – bez połączenia z bazą
            .UseSnakeCaseNamingConvention()
            .Options;
        using var db = new AppDbContext(options);

        var expected = db.GetService<IMigrator>()
            .GenerateScript(options: MigrationsSqlGenerationOptions.Idempotent);
        var committed = File.ReadAllText(FindRepoFile("db", "schema.sql"));

        Assert.True(Normalize(expected) == Normalize(StripHeader(committed)),
            "db/schema.sql jest nieaktualny względem migracji. Uruchom ./db/generate-schema.sh.");
    }

    /// <summary>Usuwa nagłówek z komentarzem dodawany przez generate-schema.sh.</summary>
    private static string StripHeader(string script)
    {
        var lines = script.Replace("\r\n", "\n").Split('\n');
        return string.Join('\n', lines.SkipWhile(l => l.StartsWith("--") || l.Length == 0));
    }

    private static string Normalize(string sql) => sql.TrimStart('\uFEFF').Replace("\r\n", "\n").Trim();

    private static string FindRepoFile(params string[] parts)
    {
        for (var dir = new DirectoryInfo(AppContext.BaseDirectory); dir is not null; dir = dir.Parent)
        {
            var path = Path.Combine([dir.FullName, .. parts]);
            if (File.Exists(path)) return path;
        }
        throw new FileNotFoundException($"Nie znaleziono pliku {Path.Combine(parts)} w katalogach nadrzędnych.");
    }
}
