using System.Net;
using System.Net.Http.Json;
using Onboarding.Api.Domain;

namespace Onboarding.Api.Tests.Integration;

/// <summary>Uprawnienia sprawdzane po stronie serwera (nie tylko ukryte przyciski w interfejsie).</summary>
public class AuthorizationTests(ApiFixture app)
{
    [Fact]
    public async Task Learner_cannot_read_another_learners_attempt_or_certificate()
    {
        var course = await app.CreateCourseAsync(questionCount: 5);
        var owner = await LearnerSession.CreateAsync(app, course);
        var other = await LearnerSession.CreateAsync(app, course);
        var attempt = await owner.PassThroughCourseAsync(correctCount: 5);

        Assert.Equal(HttpStatusCode.NotFound, (await other.Client.GetAsync($"/api/my/attempts/{attempt.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await other.Client.GetAsync($"/api/attempts/{attempt.Id}/certificate")).StatusCode);
        Assert.Empty(await other.HistoryAsync());
    }

    [Theory]
    [InlineData("/api/admin/users")]
    [InlineData("/api/admin/courses")]
    [InlineData("/api/admin/reports/courses")]
    [InlineData("/api/admin/reports/courses.csv")]
    public async Task Learner_cannot_call_admin_endpoints(string url)
    {
        var learner = await LearnerSession.CreateAsync(app, await app.CreateCourseAsync());

        Assert.Equal(HttpStatusCode.Forbidden, (await learner.Client.GetAsync(url)).StatusCode);
    }

    [Theory]
    [InlineData("/api/auth/me")]
    [InlineData("/api/my/courses")]
    [InlineData("/api/admin/users")]
    public async Task Anonymous_requests_are_rejected(string url)
    {
        Assert.Equal(HttpStatusCode.Unauthorized, (await app.AnonymousClient().GetAsync(url)).StatusCode);
    }

    [Fact]
    public async Task Learner_does_not_see_unassigned_or_unpublished_courses()
    {
        var assigned = await app.CreateCourseAsync();
        var notAssigned = await app.CreateCourseAsync();
        var learner = await LearnerSession.CreateAsync(app, assigned);

        Assert.Equal(HttpStatusCode.NotFound, (await learner.Client.GetAsync($"/api/my/courses/{notAssigned.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await learner.Client.PostAsync($"/api/my/courses/{notAssigned.Id}/attempts", null)).StatusCode);

        await app.WithDbAsync(async db =>
        {
            (await db.Courses.FindAsync(assigned.Id))!.IsPublished = false;
            await db.SaveChangesAsync();
        });
        Assert.Equal(HttpStatusCode.NotFound, (await learner.Client.GetAsync($"/api/my/courses/{assigned.Id}")).StatusCode);
    }

    [Fact]
    public async Task Modules_must_be_completed_in_order_and_test_requires_all_modules()
    {
        var course = await app.CreateCourseAsync(moduleCount: 2);
        var learner = await LearnerSession.CreateAsync(app, course);
        var second = course.Modules.Single(m => m.Order == 2);

        Assert.Equal(HttpStatusCode.Forbidden, (await learner.Client.GetAsync($"/api/my/modules/{second.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await learner.Client.PostAsync($"/api/my/modules/{second.Id}/complete", null)).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await learner.Client.PostAsync($"/api/my/courses/{course.Id}/attempts", null)).StatusCode);
    }

    [Fact]
    public async Task Attempt_payload_does_not_expose_correct_answers()
    {
        var learner = await LearnerSession.CreateAsync(app, await app.CreateCourseAsync(questionCount: 3, withMultipleChoice: true));
        await learner.CompleteAllModulesAsync();
        var attemptId = await learner.StartAttemptAsync();

        var json = await LearnerSession.ReadJsonAsync(await learner.Client.GetAsync($"/api/my/attempts/{attemptId}"));

        foreach (var question in json.GetProperty("questions").EnumerateArray())
        {
            Assert.Equal(System.Text.Json.JsonValueKind.Null, question.GetProperty("isCorrect").ValueKind);
            foreach (var option in question.GetProperty("options").EnumerateArray())
                Assert.False(option.TryGetProperty("isCorrect", out _), "Opcja odpowiedzi nie może ujawniać poprawności.");
        }
        Assert.Equal(System.Text.Json.JsonValueKind.Null, json.GetProperty("result").ValueKind);
    }

    [Fact]
    public async Task Deactivated_user_loses_access_immediately()
    {
        var learner = await LearnerSession.CreateAsync(app, await app.CreateCourseAsync());
        Assert.Equal(HttpStatusCode.OK, (await learner.Client.GetAsync("/api/my/courses")).StatusCode);

        await app.WithDbAsync(async db =>
        {
            (await db.Users.FindAsync(learner.User.Id))!.IsActive = false;
            await db.SaveChangesAsync();
        });

        Assert.Equal(HttpStatusCode.Unauthorized, (await learner.Client.GetAsync("/api/my/courses")).StatusCode);
    }

    [Fact]
    public async Task Temporary_password_must_be_changed_before_using_the_api()
    {
        var user = await app.CreateUserAsync(UserRole.Learner);
        await app.WithDbAsync(async db =>
        {
            (await db.Users.FindAsync(user.Id))!.MustChangePassword = true;
            await db.SaveChangesAsync();
        });
        var client = await app.LoginAsync(user.Email);

        Assert.Equal(HttpStatusCode.Forbidden, (await client.GetAsync("/api/my/courses")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/auth/me")).StatusCode);

        var change = await client.PostAsJsonAsync("/api/auth/change-password",
            new { currentPassword = ApiFixture.Password, newPassword = "NoweHaslo123" });
        Assert.Equal(HttpStatusCode.OK, change.StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/my/courses")).StatusCode);
    }
}
