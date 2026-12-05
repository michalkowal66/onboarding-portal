using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;

namespace Onboarding.Api.Tests.Integration;

/// <summary>Reguły podejścia do testu: limit czasu, podwójne wysłanie, walidacja odpowiedzi.</summary>
public class AttemptRulesTests(ApiFixture app)
{
    private Task ExpireAsync(Guid attemptId, TimeSpan ago) =>
        app.WithDbAsync(db => db.TestAttempts.Where(a => a.Id == attemptId)
            .ExecuteUpdateAsync(s => s.SetProperty(a => a.ExpiresAt, DateTime.UtcNow - ago)));

    /// <summary>Rozpoczyna test z limitem czasu i autozapisuje jedną poprawną odpowiedź.</summary>
    private async Task<(LearnerSession Learner, Guid AttemptId, Domain.Question Question)> StartTimedAttemptWithOneSavedAnswerAsync()
    {
        var course = await app.CreateCourseAsync(questionCount: 5, timeLimitMinutes: 10);
        var learner = await LearnerSession.CreateAsync(app, course);
        await learner.CompleteAllModulesAsync();
        var attemptId = await learner.StartAttemptAsync();

        var q = course.Questions.OrderBy(x => x.Order).First();
        (await learner.Client.PutAsJsonAsync($"/api/my/attempts/{attemptId}/answers/{q.Id}",
            new { selectedOptionIds = new[] { q.Options.Single(o => o.IsCorrect).Id } })).EnsureSuccessStatusCode();
        return (learner, attemptId, q);
    }

    [Fact]
    public async Task Submission_after_deadline_counts_only_answers_saved_before_it()
    {
        var (learner, attemptId, _) = await StartTimedAttemptWithOneSavedAnswerAsync();
        await ExpireAsync(attemptId, TimeSpan.FromMinutes(5)); // termin + tolerancja minęły

        // komplet poprawnych odpowiedzi wysłany po terminie nie zmienia wyniku
        var (response, attempt) = await learner.SubmitAsync(attemptId, correctCount: 5);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.True(attempt!.Result!.AutoSubmitted);
        Assert.Equal(1, attempt.Result.CorrectCount);
        Assert.Equal(attempt.ExpiresAt, attempt.SubmittedAt);
    }

    [Fact]
    public async Task Autosave_after_deadline_is_rejected_and_closes_the_attempt()
    {
        var (learner, attemptId, q) = await StartTimedAttemptWithOneSavedAnswerAsync();
        await ExpireAsync(attemptId, TimeSpan.FromMinutes(5));

        var lateSave = await learner.Client.PutAsJsonAsync($"/api/my/attempts/{attemptId}/answers/{q.Id}",
            new { selectedOptionIds = Array.Empty<int>() });
        var lateSubmit = await learner.SubmitAsync(attemptId, correctCount: 5);

        Assert.Equal(HttpStatusCode.Conflict, lateSave.StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, lateSubmit.Response.StatusCode);
        var saved = Assert.Single(await learner.HistoryAsync());
        Assert.True(saved.AutoSubmitted);
        Assert.Equal(1, saved.CorrectCount); // odpowiedź zapisana przed terminem
    }

    [Fact]
    public async Task Submission_within_grace_period_is_accepted()
    {
        var course = await app.CreateCourseAsync(questionCount: 5, timeLimitMinutes: 10);
        var learner = await LearnerSession.CreateAsync(app, course);
        await learner.CompleteAllModulesAsync();
        var attemptId = await learner.StartAttemptAsync();
        await ExpireAsync(attemptId, TimeSpan.FromSeconds(5));

        var (_, attempt) = await learner.SubmitAsync(attemptId, correctCount: 5, timedOut: true);

        Assert.Equal(100m, attempt!.Result!.ScorePercent);
        Assert.True(attempt.Result.AutoSubmitted);
    }

    [Fact]
    public async Task Expired_attempt_is_closed_when_reading_course_list()
    {
        var course = await app.CreateCourseAsync(questionCount: 5, timeLimitMinutes: 10);
        var learner = await LearnerSession.CreateAsync(app, course);
        await learner.CompleteAllModulesAsync();
        var attemptId = await learner.StartAttemptAsync();
        await ExpireAsync(attemptId, TimeSpan.FromHours(1));

        var myCourse = (await learner.MyCourseAsync())!;
        var history = await learner.HistoryAsync();

        Assert.Null(myCourse.OpenAttemptId);
        Assert.Equal(1, myCourse.AttemptCount);
        Assert.True(Assert.Single(history).AutoSubmitted);
    }

    [Fact]
    public async Task Attempt_cannot_be_submitted_twice()
    {
        var learner = await LearnerSession.CreateAsync(app, await app.CreateCourseAsync());
        await learner.CompleteAllModulesAsync();
        var attemptId = await learner.StartAttemptAsync();

        var first = await learner.SubmitAsync(attemptId, correctCount: 1);
        var second = await learner.SubmitAsync(attemptId, correctCount: 5);

        Assert.Equal(HttpStatusCode.OK, first.Response.StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, second.Response.StatusCode);
        Assert.Equal(20m, Assert.Single(await learner.HistoryAsync()).ScorePercent);
    }

    [Fact]
    public async Task Concurrent_submissions_are_recorded_once()
    {
        var learner = await LearnerSession.CreateAsync(app, await app.CreateCourseAsync());
        await learner.CompleteAllModulesAsync();
        var attemptId = await learner.StartAttemptAsync();

        var results = await Task.WhenAll(Enumerable.Range(0, 5).Select(_ => learner.SubmitAsync(attemptId, correctCount: 5)));

        Assert.Single(results, r => r.Response.StatusCode == HttpStatusCode.OK);
        Assert.Single(await learner.HistoryAsync());
    }

    [Fact]
    public async Task Starting_twice_resumes_the_open_attempt()
    {
        var learner = await LearnerSession.CreateAsync(app, await app.CreateCourseAsync());
        await learner.CompleteAllModulesAsync();

        Assert.Equal(await learner.StartAttemptAsync(), await learner.StartAttemptAsync());
    }

    [Fact]
    public async Task Answer_option_from_another_question_is_rejected()
    {
        var course = await app.CreateCourseAsync(questionCount: 2);
        var learner = await LearnerSession.CreateAsync(app, course);
        await learner.CompleteAllModulesAsync();
        var attemptId = await learner.StartAttemptAsync();
        var (q1, q2) = (course.Questions.First(), course.Questions.Last());

        var (response, _) = await learner.SubmitAnswersAsync(attemptId, [new(q1.Id, [q2.Options.First().Id])]);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }
}
