using System.Net;
using System.Net.Http.Json;

namespace Onboarding.Api.Tests.Integration;

/// <summary>Walidacja formularzy po stronie serwera (np. pytanie musi mieć co najmniej jedną poprawną odpowiedź).</summary>
public class AdminValidationTests(ApiFixture app)
{
    private static object Question(string type, params (string Text, bool Correct)[] options) => new
    {
        text = "Pytanie testowe",
        type,
        options = options.Select(o => new { text = o.Text, isCorrect = o.Correct }),
    };

    [Theory]
    [MemberData(nameof(InvalidQuestions))]
    public async Task Invalid_question_is_rejected(object question, string expectedMessage)
    {
        var course = await app.CreateCourseAsync();
        var admin = await app.LoginAdminAsync();

        var response = await admin.PostAsJsonAsync($"/api/admin/courses/{course.Id}/questions", question);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains(expectedMessage, await response.Content.ReadAsStringAsync());
    }

    public static TheoryData<object, string> InvalidQuestions => new()
    {
        { Question("MultipleChoice", ("A", false), ("B", false)), "co najmniej jedną poprawną" },
        { Question("SingleChoice", ("A", true), ("B", true)), "dokładnie jedną poprawną" },
        { Question("SingleChoice", ("A", true)), "co najmniej 2 odpowiedzi" },
        { Question("MultipleChoice", ("A", true), ("a ", false)), "nie mogą się powtarzać" },
    };

    [Fact]
    public async Task Valid_question_is_created()
    {
        var course = await app.CreateCourseAsync();
        var admin = await app.LoginAdminAsync();

        var response = await admin.PostAsJsonAsync($"/api/admin/courses/{course.Id}/questions",
            Question("MultipleChoice", ("A", true), ("B", true), ("C", false)));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Course_with_attempt_history_cannot_be_deleted()
    {
        var course = await app.CreateCourseAsync();
        var learner = await LearnerSession.CreateAsync(app, course);
        await learner.PassThroughCourseAsync(correctCount: 1);
        var admin = await app.LoginAdminAsync();

        var response = await admin.DeleteAsync($"/api/admin/courses/{course.Id}");

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task Editing_a_question_used_in_attempts_keeps_history_intact()
    {
        var course = await app.CreateCourseAsync(questionCount: 1);
        var learner = await LearnerSession.CreateAsync(app, course);
        var attempt = await learner.PassThroughCourseAsync(correctCount: 1);
        var admin = await app.LoginAdminAsync();
        var question = course.Questions.Single();

        var response = await admin.PutAsJsonAsync($"/api/admin/questions/{question.Id}",
            Question("SingleChoice", ("Nowa poprawna", true), ("Nowa błędna", false)));
        response.EnsureSuccessStatusCode();

        var replay = await learner.Client.GetFromJsonAsync<Features.Attempts.AttemptDto>($"/api/my/attempts/{attempt.Id}", ApiFixture.Json);
        Assert.Equal("Pytanie 1", Assert.Single(replay!.Questions).Text); // stara wersja pytania w historii
        Assert.Equal(100m, replay.Result!.ScorePercent);
    }
}
