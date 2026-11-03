using FastEndpoints;
using FastEndpoints.Security;
using FastEndpoints.Swagger;
using Microsoft.EntityFrameworkCore;
using Onboarding.Api.Data;
using QuestPDF.Infrastructure;

var builder = WebApplication.CreateBuilder(args);

QuestPDF.Settings.License = LicenseType.Community;

builder.Services.AddDbContext<AppDbContext>(options => options
    .UseNpgsql(builder.Configuration.GetConnectionString("Default"))
    .UseSnakeCaseNamingConvention());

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

app.UseDefaultFiles();
app.UseStaticFiles();

app.UseAuthentication();
app.UseAuthorization();

app.UseFastEndpoints(c =>
{
    c.Endpoints.RoutePrefix = "api";
    c.Endpoints.ShortNames = true;
    c.Errors.UseProblemDetails();
});

if (app.Environment.IsDevelopment())
{
    app.UseSwaggerGen();
}

// Nieznane ścieżki API → 404 (zamiast index.html SPA).
app.Map("/api/{**rest}", () => Results.NotFound());

// SPA: wszystkie pozostałe ścieżki obsługuje React Router.
app.MapFallbackToFile("index.html");

app.Run();

public partial class Program;
