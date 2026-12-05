using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using FastEndpoints.Testing;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.DependencyInjection;
using Onboarding.Api.Data;
using Onboarding.Api.Domain;
using Onboarding.Api.Services;
using Testcontainers.PostgreSql;

[assembly: AssemblyFixture(typeof(Onboarding.Api.Tests.Integration.ApiFixture))]

namespace Onboarding.Api.Tests.Integration;

/// <summary>
/// Aplikacja uruchomiona w pamięci (WebApplicationFactory) na prawdziwym PostgreSQL w kontenerze (Testcontainers).
/// Jedna instancja dla wszystkich testów – każdy test tworzy własne, unikalne dane.
/// Wymaga działającego Dockera.
/// </summary>
public class ApiFixture : AppFixture<Program>
{
    public const string AdminEmail = "admin.testy@firma.pl";
    public const string Password = "Haslo12345";

    public static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() },
    };

    private PostgreSqlContainer _db = null!;

    protected override async ValueTask PreSetupAsync()
    {
        _db = new PostgreSqlBuilder("postgres:17-alpine").Build();
        await _db.StartAsync();
    }

    protected override void ConfigureApp(IWebHostBuilder a)
    {
        a.UseEnvironment("Testing");
        a.UseSetting("ConnectionStrings:Default", _db.GetConnectionString());
        a.UseSetting("Database:MigrateOnStartup", "true");
        a.UseSetting("Database:SeedDemoData", "false");
        // Logi aplikacji tylko od poziomu ostrzeżeń – czytelny wynik testów.
        a.UseSetting("Logging:LogLevel:Default", "Warning");
        a.UseSetting("Logging:LogLevel:Microsoft.EntityFrameworkCore", "None");
    }

    protected override async ValueTask SetupAsync()
    {
        await CreateUserAsync(UserRole.Admin, AdminEmail);
    }

    protected override async ValueTask TearDownAsync()
    {
        await _db.DisposeAsync();
    }

    // ---------------------------------------------------------------- dane testowe

    public async Task<T> WithDbAsync<T>(Func<AppDbContext, Task<T>> action)
    {
        using var scope = Services.CreateScope();
        return await action(scope.ServiceProvider.GetRequiredService<AppDbContext>());
    }

    public Task WithDbAsync(Func<AppDbContext, Task> action) =>
        WithDbAsync(async db =>
        {
            await action(db);
            return true;
        });

    public static string UniqueEmail(string prefix = "kursant") => $"{prefix}.{Guid.NewGuid():N}@firma.pl";

    public Task<User> CreateUserAsync(UserRole role, string? email = null, params int[] courseIds) =>
        WithDbAsync(async db =>
        {
            var user = new User
            {
                Email = email ?? UniqueEmail(),
                FirstName = "Test",
                LastName = "Użytkownik",
                Role = role,
                MustChangePassword = false,
            };
            new PasswordService().SetPassword(user, Password);
            db.Users.Add(user);
            await db.SaveChangesAsync();

            foreach (var courseId in courseIds)
                db.CourseAssignments.Add(new CourseAssignment { UserId = user.Id, CourseId = courseId });
            await db.SaveChangesAsync();
            return user;
        });

    /// <summary>
    /// Opublikowany kurs z modułami i pytaniami jednokrotnego wyboru (pierwsza odpowiedź poprawna).
    /// Opcjonalnie dodatkowe pytanie wielokrotnego wyboru (2 poprawne z 3).
    /// </summary>
    public Task<Course> CreateCourseAsync(int questionCount = 5, int moduleCount = 1, int? timeLimitMinutes = null, bool withMultipleChoice = false) =>
        WithDbAsync(async db =>
        {
            var course = new Course
            {
                Title = $"Kurs testowy {Guid.NewGuid():N}",
                IsPublished = true,
                TimeLimitMinutes = timeLimitMinutes,
                ShuffleQuestions = false,
                ShuffleAnswers = false,
                Modules = Enumerable.Range(1, moduleCount)
                    .Select(i => new Module { Order = i, Title = $"Moduł {i}", ContentMarkdown = "Treść" }).ToList(),
                Questions = Enumerable.Range(1, questionCount).Select(i => new Question
                {
                    Order = i,
                    Text = $"Pytanie {i}",
                    Type = QuestionType.SingleChoice,
                    Options =
                    [
                        new AnswerOption { Order = 1, Text = "Poprawna", IsCorrect = true },
                        new AnswerOption { Order = 2, Text = "Błędna", IsCorrect = false },
                    ],
                }).ToList(),
            };
            if (withMultipleChoice)
            {
                course.Questions.Add(new Question
                {
                    Order = questionCount + 1,
                    Text = "Pytanie wielokrotnego wyboru",
                    Type = QuestionType.MultipleChoice,
                    Options =
                    [
                        new AnswerOption { Order = 1, Text = "A", IsCorrect = true },
                        new AnswerOption { Order = 2, Text = "B", IsCorrect = true },
                        new AnswerOption { Order = 3, Text = "C", IsCorrect = false },
                    ],
                });
            }
            db.Courses.Add(course);
            await db.SaveChangesAsync();
            return course;
        });

    // ---------------------------------------------------------------- klienci HTTP

    /// <summary>Klient z obsługą ciasteczek, zalogowany podanym kontem.</summary>
    public async Task<HttpClient> LoginAsync(string email, string password = Password)
    {
        var client = CreateClient(new ClientOptions { HandleCookies = true });
        var response = await client.PostAsJsonAsync("/api/auth/login", new { email, password });
        response.EnsureSuccessStatusCode();
        return client;
    }

    public Task<HttpClient> LoginAdminAsync() => LoginAsync(AdminEmail);

    public HttpClient AnonymousClient() => CreateClient(new ClientOptions { HandleCookies = true });
}
