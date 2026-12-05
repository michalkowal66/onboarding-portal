using System.Net.Http.Json;
using System.Text.Json;
using Onboarding.Api.Domain;
using Onboarding.Api.Features.Attempts;
using Onboarding.Api.Features.Learning;

namespace Onboarding.Api.Tests.Integration;

/// <summary>Kursant z przypisanym kursem – skróty do typowych kroków procesu.</summary>
public sealed class LearnerSession(User user, Course course, HttpClient client)
{
    public User User { get; } = user;
    public Course Course { get; } = course;
    public HttpClient Client { get; } = client;

    public static async Task<LearnerSession> CreateAsync(ApiFixture app, Course course)
    {
        var user = await app.CreateUserAsync(UserRole.Learner, null, course.Id);
        return new LearnerSession(user, course, await app.LoginAsync(user.Email));
    }

    public async Task CompleteAllModulesAsync()
    {
        foreach (var module in Course.Modules.OrderBy(m => m.Order))
            (await Client.PostAsync($"/api/my/modules/{module.Id}/complete", null)).EnsureSuccessStatusCode();
    }

    public async Task<Guid> StartAttemptAsync()
    {
        var response = await Client.PostAsync($"/api/my/courses/{Course.Id}/attempts", null);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<StartAttemptResponse>(ApiFixture.Json))!.AttemptId;
    }

    /// <summary>Wysyła test: pierwsze <paramref name="correctCount"/> pytań jednokrotnego wyboru poprawnie, reszta błędnie.</summary>
    public async Task<(HttpResponseMessage Response, AttemptDto? Attempt)> SubmitAsync(Guid attemptId, int correctCount, bool timedOut = false)
    {
        var answers = Course.Questions
            .Where(q => q.Type == QuestionType.SingleChoice)
            .OrderBy(q => q.Order)
            .Select((q, i) => new SubmittedAnswer(q.Id, [q.Options.Single(o => o.IsCorrect == i < correctCount).Id]))
            .ToList();
        return await SubmitAnswersAsync(attemptId, answers, timedOut);
    }

    public async Task<(HttpResponseMessage Response, AttemptDto? Attempt)> SubmitAnswersAsync(
        Guid attemptId, List<SubmittedAnswer> answers, bool timedOut = false)
    {
        var response = await Client.PostAsJsonAsync($"/api/my/attempts/{attemptId}/submit", new { answers, timedOut });
        var attempt = response.IsSuccessStatusCode ? await response.Content.ReadFromJsonAsync<AttemptDto>(ApiFixture.Json) : null;
        return (response, attempt);
    }

    /// <summary>Pełny proces: materiał → test → wynik.</summary>
    public async Task<AttemptDto> PassThroughCourseAsync(int correctCount)
    {
        await CompleteAllModulesAsync();
        var (response, attempt) = await SubmitAsync(await StartAttemptAsync(), correctCount);
        response.EnsureSuccessStatusCode();
        return attempt!;
    }

    public async Task<List<AttemptHistoryItemDto>> HistoryAsync() =>
        (await Client.GetFromJsonAsync<List<AttemptHistoryItemDto>>("/api/my/attempts", ApiFixture.Json))!;

    public Task<MyCourseDto?> MyCourseAsync() =>
        Client.GetFromJsonAsync<List<MyCourseDto>>("/api/my/courses", ApiFixture.Json)
            .ContinueWith(t => t.Result!.SingleOrDefault(c => c.Id == Course.Id));

    public static async Task<JsonElement> ReadJsonAsync(HttpResponseMessage response) =>
        JsonDocument.Parse(await response.Content.ReadAsStringAsync()).RootElement;
}
