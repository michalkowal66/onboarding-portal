using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Onboarding.Api.Domain;
using Onboarding.Api.Features.Attempts;
using Onboarding.Api.Services;

namespace Onboarding.Api.Tests.Integration;

/// <summary>Kryteria odbioru z karty zlecenia oraz reguły liczenia wyniku – sprawdzane przez HTTP na prawdziwej bazie.</summary>
public class AcceptanceCriteriaTests(ApiFixture app)
{
    [Fact]
    public async Task Certificate_cannot_be_generated_below_80_percent()
    {
        var learner = await LearnerSession.CreateAsync(app, await app.CreateCourseAsync(questionCount: 5));

        var attempt = await learner.PassThroughCourseAsync(correctCount: 3); // 60%
        var response = await learner.Client.GetAsync($"/api/attempts/{attempt.Id}/certificate");

        Assert.False(attempt.Result!.Passed);
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        Assert.NotEqual("application/pdf", response.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task Certificate_is_available_at_exactly_80_percent()
    {
        var learner = await LearnerSession.CreateAsync(app, await app.CreateCourseAsync(questionCount: 5));

        var attempt = await learner.PassThroughCourseAsync(correctCount: 4); // 80%
        var response = await learner.Client.GetAsync($"/api/attempts/{attempt.Id}/certificate");

        Assert.True(attempt.Result!.Passed);
        Assert.Equal(80m, attempt.Result.ScorePercent);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("application/pdf", response.Content.Headers.ContentType?.MediaType);
        Assert.Equal("%PDF-"u8.ToArray(), (await response.Content.ReadAsByteArrayAsync())[..5]);
    }

    [Fact]
    public async Task Admin_cannot_generate_certificate_for_failed_attempt_either()
    {
        var learner = await LearnerSession.CreateAsync(app, await app.CreateCourseAsync(questionCount: 5));
        var attempt = await learner.PassThroughCourseAsync(correctCount: 0);
        var admin = await app.LoginAdminAsync();

        var response = await admin.GetAsync($"/api/attempts/{attempt.Id}/certificate");

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Theory]
    [InlineData(79)]
    [InlineData(50)]
    [InlineData(1)]
    public async Task Course_pass_threshold_below_80_percent_is_rejected(int threshold)
    {
        var admin = await app.LoginAdminAsync();
        var settings = new { title = "Kurs", description = "", passThresholdPercent = threshold, timeLimitMinutes = (int?)null, shuffleQuestions = true, shuffleAnswers = true };
        var course = await app.CreateCourseAsync();

        var create = await admin.PostAsJsonAsync("/api/admin/courses", settings);
        var update = await admin.PutAsJsonAsync($"/api/admin/courses/{course.Id}", new
        {
            settings.title, settings.description, settings.passThresholdPercent, settings.timeLimitMinutes,
            settings.shuffleQuestions, settings.shuffleAnswers, isPublished = true,
        });

        Assert.Equal(HttpStatusCode.BadRequest, create.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, update.StatusCode);
        Assert.Contains("80–100%", await update.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Database_rejects_pass_threshold_below_80_percent()
    {
        var course = await app.CreateCourseAsync();

        var error = await Assert.ThrowsAsync<Microsoft.EntityFrameworkCore.DbUpdateException>(() => app.WithDbAsync(async db =>
        {
            (await db.Courses.FindAsync(course.Id))!.PassThresholdPercent = 60;
            await db.SaveChangesAsync();
        }));
        Assert.Contains("ck_courses_threshold", error.InnerException!.Message);
    }

    [Fact]
    public async Task Certificate_requires_80_percent_even_if_attempt_data_was_tampered_with()
    {
        var learner = await LearnerSession.CreateAsync(app, await app.CreateCourseAsync(questionCount: 5));
        var attempt = await learner.PassThroughCourseAsync(correctCount: 3); // 60%

        // obejście reguł z pominięciem API: podejście oznaczone jako zaliczone przy niższym progu
        await app.WithDbAsync(db => db.TestAttempts.Where(a => a.Id == attempt.Id)
            .ExecuteUpdateAsync(s => s.SetProperty(a => a.Passed, true).SetProperty(a => a.PassThresholdPercent, 50)));

        var response = await learner.Client.GetAsync($"/api/attempts/{attempt.Id}/certificate");

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Every_attempt_is_saved_in_history_with_date_and_score()
    {
        var learner = await LearnerSession.CreateAsync(app, await app.CreateCourseAsync(questionCount: 5));
        await learner.CompleteAllModulesAsync();

        var (_, first) = await learner.SubmitAsync(await learner.StartAttemptAsync(), correctCount: 2);  // 40%
        var (_, second) = await learner.SubmitAsync(await learner.StartAttemptAsync(), correctCount: 3); // 60%
        var (_, third) = await learner.SubmitAsync(await learner.StartAttemptAsync(), correctCount: 5);  // 100%

        var history = await learner.HistoryAsync();
        Assert.Equal(3, history.Count);
        Assert.Equal([third!.Id, second!.Id, first!.Id], history.Select(h => h.Id)); // od najnowszego
        Assert.Equal([100m, 60m, 40m], history.Select(h => h.ScorePercent));
        Assert.All(history, h => Assert.InRange(h.SubmittedAt, DateTime.UtcNow.AddMinutes(-5), DateTime.UtcNow.AddMinutes(1)));

        // administrator widzi tę samą historię
        var admin = await app.LoginAdminAsync();
        var adminView = await admin.GetFromJsonAsync<List<AttemptHistoryItemDto>>(
            $"/api/admin/users/{learner.User.Id}/attempts", ApiFixture.Json);
        Assert.Equal(history.Select(h => h.Id), adminView!.Select(h => h.Id));
    }

    [Fact]
    public async Task Multiple_choice_question_requires_the_complete_set_of_correct_answers()
    {
        var course = await app.CreateCourseAsync(questionCount: 0, withMultipleChoice: true);
        var question = course.Questions.Single();
        var correct = question.Options.Where(o => o.IsCorrect).Select(o => o.Id).ToList();
        var wrong = question.Options.Single(o => !o.IsCorrect).Id;
        var learner = await LearnerSession.CreateAsync(app, course);
        await learner.CompleteAllModulesAsync();

        async Task<decimal> Score(List<int> selected)
        {
            var (_, attempt) = await learner.SubmitAnswersAsync(await learner.StartAttemptAsync(), [new(question.Id, selected)]);
            return attempt!.Result!.ScorePercent;
        }

        Assert.Equal(0m, await Score([correct[0]]));                     // niepełny komplet
        Assert.Equal(0m, await Score([.. correct, wrong]));               // komplet + błędna
        Assert.Equal(100m, await Score(correct));                         // dokładnie komplet
    }

    [Fact]
    public async Task Unanswered_questions_count_as_wrong()
    {
        var course = await app.CreateCourseAsync(questionCount: 5);
        var learner = await LearnerSession.CreateAsync(app, course);
        await learner.CompleteAllModulesAsync();
        var q = course.Questions.OrderBy(x => x.Order).First();

        var (_, attempt) = await learner.SubmitAnswersAsync(await learner.StartAttemptAsync(),
            [new(q.Id, [q.Options.Single(o => o.IsCorrect).Id])]);

        Assert.Equal(1, attempt!.Result!.CorrectCount);
        Assert.Equal(5, attempt.Result.TotalCount);
        Assert.Equal(20m, attempt.Result.ScorePercent);
    }

    [Fact]
    public async Task Main_process_updates_progress_and_status()
    {
        var learner = await LearnerSession.CreateAsync(app, await app.CreateCourseAsync(questionCount: 5, moduleCount: 3));

        Assert.Equal(CourseStatus.NotStarted, (await learner.MyCourseAsync())!.Status);

        await learner.CompleteAllModulesAsync();
        var ready = (await learner.MyCourseAsync())!;
        Assert.Equal(CourseStatus.ReadyForTest, ready.Status);
        Assert.Equal(75, ready.ProgressPercent); // 3 moduły z 4 kroków

        await learner.SubmitAsync(await learner.StartAttemptAsync(), correctCount: 5);
        var passed = (await learner.MyCourseAsync())!;
        Assert.Equal(CourseStatus.Passed, passed.Status);
        Assert.Equal(100, passed.ProgressPercent);

        // po zaliczeniu nowe podejście nie jest możliwe
        var retry = await learner.Client.PostAsync($"/api/my/courses/{learner.Course.Id}/attempts", null);
        Assert.Equal(HttpStatusCode.Conflict, retry.StatusCode);
    }
}
