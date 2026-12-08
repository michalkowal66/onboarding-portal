using System.Globalization;
using System.Text.Json.Serialization;
using FastEndpoints;
using FastEndpoints.Security;
using FastEndpoints.Swagger;
using FluentValidation;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;
using Onboarding.Api.Common;
using Onboarding.Api.Data;
using Onboarding.Api.Services;
using Onboarding.Api.Services.Pdf;

var builder = WebApplication.CreateBuilder(args);

// Zaświadczenia PDF: wyłącznie osadzony font Lato (z polskimi znakami) – PDF wygląda tak samo na każdym serwerze.
LatoFontResolver.EnsureRegistered();
ValidatorOptions.Global.LanguageManager.Culture = new CultureInfo("pl");

// Brak domyślnego connection stringa poza środowiskiem Development – w produkcji
// musi zostać podany jawnie (np. zmienna środowiskowa ConnectionStrings__Default).
var connectionString = builder.Configuration.GetConnectionString("Default");
if (string.IsNullOrWhiteSpace(connectionString))
    throw new InvalidOperationException(
        "Brak konfiguracji bazy danych. Ustaw zmienną środowiskową ConnectionStrings__Default.");

builder.Services.AddDbContext<AppDbContext>(options => options
    .UseNpgsql(connectionString)
    .UseSnakeCaseNamingConvention());

builder.Services.AddSingleton<PasswordService>();

// Klucze szyfrujące ciasteczka sesji – w kontenerze zapisywane na wolumenie, żeby restart nie wylogowywał użytkowników.
var keysPath = builder.Configuration["DataProtection:KeysPath"];
if (!string.IsNullOrWhiteSpace(keysPath))
{
    builder.Services.AddDataProtection()
        .SetApplicationName("Onboarding.Api")
        .PersistKeysToFileSystem(new DirectoryInfo(keysPath));
}

builder.Services
    .AddAuthenticationCookie(validFor: TimeSpan.FromHours(8), options =>
    {
        options.Cookie.Name = "onboarding.auth";
        options.Cookie.HttpOnly = true;
        options.Cookie.SameSite = SameSiteMode.Strict;
        options.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
        options.SlidingExpiration = true;
        // API dla SPA: zamiast przekierowań na stronę logowania zwracamy kody HTTP.
        options.Events.OnRedirectToLogin = ctx =>
        {
            ctx.Response.StatusCode = StatusCodes.Status401Unauthorized;
            return Task.CompletedTask;
        };
        options.Events.OnValidatePrincipal = SessionValidator.ValidateAsync;
        options.Events.OnRedirectToAccessDenied = ctx =>
        {
            ctx.Response.StatusCode = StatusCodes.Status403Forbidden;
            return Task.CompletedTask;
        };
    })
    .AddAuthorization()
    .AddFastEndpoints()
    .SwaggerDocument(o =>
    {
        o.DocumentSettings = s =>
        {
            s.Title = "Platforma szkoleń wdrożeniowych – API";
            s.Version = "v1";
        };
        o.ShortSchemaNames = true;
        o.EnableJWTBearerAuth = false;
    });

var app = builder.Build();

if (app.Configuration.GetValue<bool>("Database:MigrateOnStartup"))
{
    using var scope = app.Services.CreateScope();
    await scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.MigrateAsync();
}

if (app.Configuration.GetValue<bool>("Database:SeedDemoData"))
{
    await DemoDataSeeder.SeedIfEmptyAsync(app.Services, app.Logger);
}

await AdminBootstrapper.EnsureAdminAsync(app.Services, app.Configuration, app.Logger);

// Cache plików frontendu: pliki z hashem w nazwie (assets/*) – na stałe; index.html – zawsze aktualny,
// żeby po wdrożeniu nowej wersji przeglądarka od razu pobrała nowe nazwy plików.
var spaStaticFiles = new StaticFileOptions
{
    OnPrepareResponse = ctx => ctx.Context.Response.Headers.CacheControl =
        ctx.Context.Request.Path.StartsWithSegments("/assets")
            ? "public, max-age=31536000, immutable"
            : "no-cache",
};

app.UseDefaultFiles();
app.UseStaticFiles(spaStaticFiles);

app.UseAuthentication();
app.UseAuthorization();
app.UsePasswordChangeGate();

app.UseFastEndpoints(c =>
{
    c.Endpoints.RoutePrefix = "api";
    c.Endpoints.ShortNames = true;
    c.Errors.UseProblemDetails();
    c.Serializer.Options.Converters.Add(new JsonStringEnumConverter());
});

if (app.Environment.IsDevelopment())
{
    app.UseSwaggerGen();
}

// Nieznane ścieżki API → 404 (zamiast index.html SPA).
app.Map("/api/{**rest}", () => Results.NotFound());

// SPA: wszystkie pozostałe ścieżki obsługuje React Router.
app.MapFallbackToFile("index.html", spaStaticFiles);

app.Run();

public partial class Program;
