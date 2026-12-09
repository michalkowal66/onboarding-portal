using System.Net;
using System.Net.Http.Json;
using Onboarding.Api.Common;
using Onboarding.Api.Domain;
using Onboarding.Api.Features.Courses;
using Onboarding.Api.Features.Users;
using Onboarding.Api.Features.Reports;
using Onboarding.Api.Services;

namespace Onboarding.Api.Tests.Integration;

/// <summary>Raport dla administratora: kto zaliczył, kto jeszcze nie, średnie wyniki.</summary>
public class ReportTests(ApiFixture app)
{
    [Fact]
    public async Task Course_report_shows_who_passed_who_did_not_and_averages()
    {
        var course = await app.CreateCourseAsync(questionCount: 5);
        var passed = await LearnerSession.CreateAsync(app, course);
        var failed = await LearnerSession.CreateAsync(app, course);
        var started = await LearnerSession.CreateAsync(app, course);
        var idle = await LearnerSession.CreateAsync(app, course);

        await passed.PassThroughCourseAsync(correctCount: 5);   // 100%
        await failed.PassThroughCourseAsync(correctCount: 2);   // 40%
        await started.CompleteAllModulesAsync();
        await started.StartAttemptAsync();                       // test rozpoczęty, niewysłany

        var admin = await app.LoginAdminAsync();
        var report = (await admin.GetFromJsonAsync<CourseReportPageDto>($"/api/admin/reports/courses/{course.Id}", ApiFixture.Json))!;
        LearnerReportRowDto Row(LearnerSession l) => report.Learners.Items.Single(r => r.UserId == l.User.Id);

        Assert.Equal(4, report.Summary.AssignedCount);
        Assert.Equal(1, report.Summary.PassedCount);
        Assert.Equal(1, report.Summary.FailedCount);
        Assert.Equal(1, report.Summary.InProgressCount);
        Assert.Equal(1, report.Summary.NotStartedCount);
        Assert.Equal(25, report.Summary.PassRatePercent);
        Assert.Equal(70m, report.Summary.AverageScorePercent);

        Assert.Equal(CourseStatus.Passed, Row(passed).Status);
        Assert.NotNull(Row(passed).PassedAttemptId);
        Assert.Equal(CourseStatus.Failed, Row(failed).Status);
        Assert.NotNull(Row(started).OpenAttemptStartedAt);
        Assert.Null(Row(idle).OpenAttemptStartedAt);
        Assert.Equal(CourseStatus.NotStarted, Row(idle).Status);
    }

    [Fact]
    public async Task Course_report_supports_search_filter_and_paging()
    {
        var course = await app.CreateCourseAsync(questionCount: 5);
        var learners = new List<LearnerSession>();
        for (var i = 0; i < 5; i++) learners.Add(await LearnerSession.CreateAsync(app, course));
        await learners[0].PassThroughCourseAsync(correctCount: 5);
        var admin = await app.LoginAdminAsync();

        async Task<CourseReportPageDto> Get(string query) =>
            (await admin.GetFromJsonAsync<CourseReportPageDto>($"/api/admin/reports/courses/{course.Id}?{query}", ApiFixture.Json))!;

        // stronicowanie – podsumowanie zawsze ze wszystkich osób
        var page1 = await Get("page=1&pageSize=2");
        var page3 = await Get("page=3&pageSize=2");
        Assert.Equal((2, 5, 3), (page1.Learners.Items.Count, page1.Learners.TotalCount, page1.Learners.TotalPages));
        Assert.Single(page3.Learners.Items);
        Assert.Equal(5, page3.Summary.AssignedCount);
        Assert.Empty(page1.Learners.Items.Select(r => r.UserId).Intersect(page3.Learners.Items.Select(r => r.UserId)));

        // wyszukiwanie po e-mailu (unikalny fragment)
        var email = learners[3].User.Email;
        var byEmail = await Get($"search={Uri.EscapeDataString(email[..20].ToUpperInvariant())}");
        Assert.Equal(learners[3].User.Id, Assert.Single(byEmail.Learners.Items).UserId);

        // filtr statusu
        Assert.Equal(learners[0].User.Id, Assert.Single((await Get("filter=Passed")).Learners.Items).UserId);
        Assert.Equal(4, (await Get("filter=Pending")).Learners.TotalCount);
        await learners[1].CompleteAllModulesAsync(); // czeka na test – liczony jako „w trakcie”
        Assert.Equal(learners[1].User.Id, Assert.Single((await Get("filter=Active")).Learners.Items).UserId);
        Assert.Equal(1, (await Get("filter=Active")).Summary.InProgressCount);

        // nieprawidłowe stronicowanie
        Assert.Equal(HttpStatusCode.BadRequest, (await admin.GetAsync($"/api/admin/reports/courses/{course.Id}?pageSize=1000")).StatusCode);
    }

    [Fact]
    public async Task Users_list_is_paged_and_searchable()
    {
        var marker = Guid.NewGuid().ToString("N")[..8];
        for (var i = 0; i < 3; i++)
            await app.CreateUserAsync(UserRole.Learner, $"stronicowanie.{marker}.{i}@firma.pl");
        var admin = await app.LoginAdminAsync();

        var page = (await admin.GetFromJsonAsync<PagedResult<UserDto>>($"/api/admin/users?search={marker}&pageSize=2", ApiFixture.Json))!;
        var last = (await admin.GetFromJsonAsync<PagedResult<UserDto>>($"/api/admin/users?search={marker}&pageSize=2&page=2", ApiFixture.Json))!;
        var literalPercent = (await admin.GetFromJsonAsync<PagedResult<UserDto>>("/api/admin/users?search=%25", ApiFixture.Json))!;

        Assert.Equal((2, 3, 2), (page.Items.Count, page.TotalCount, page.TotalPages));
        Assert.Single(last.Items);
        Assert.Equal(0, literalPercent.TotalCount); // „%” szukany dosłownie, nie jako wzorzec
    }

    [Fact]
    public async Task Course_lookup_searches_by_title_with_limit()
    {
        var course = await app.CreateCourseAsync();
        var admin = await app.LoginAdminAsync();
        var fragment = course.Title[^10..];

        var found = (await admin.GetFromJsonAsync<List<CourseOptionDto>>($"/api/admin/courses/lookup?search={fragment}", ApiFixture.Json))!;
        var limited = (await admin.GetFromJsonAsync<List<CourseOptionDto>>("/api/admin/courses/lookup?limit=1", ApiFixture.Json))!;

        Assert.Equal(course.Id, Assert.Single(found).Id);
        Assert.Single(limited);
    }

    /// <summary>
    /// Scenariusz zgłoszony przy odbiorze: kursant oblewa test, administrator wypisuje go z kursu.
    /// Historia podejść musi pozostać widoczna w raporcie kursu, a sumy muszą się zgadzać.
    /// </summary>
    [Fact]
    public async Task Unassigned_learner_with_attempts_stays_in_course_report()
    {
        var course = await app.CreateCourseAsync(questionCount: 5);
        var stays = await LearnerSession.CreateAsync(app, course);
        var leaves = await LearnerSession.CreateAsync(app, course);
        await stays.PassThroughCourseAsync(correctCount: 5);   // 100%
        await leaves.PassThroughCourseAsync(correctCount: 1);  // 20% – niezaliczony
        var admin = await app.LoginAdminAsync();

        (await admin.PutAsJsonAsync($"/api/admin/users/{leaves.User.Id}/assignments", new { courseIds = Array.Empty<int>() }))
            .EnsureSuccessStatusCode();

        async Task<CourseReportPageDto> Get(string query = "") =>
            (await admin.GetFromJsonAsync<CourseReportPageDto>($"/api/admin/reports/courses/{course.Id}?{query}", ApiFixture.Json))!;
        var report = await Get();
        var former = report.Learners.Items.Single(r => r.UserId == leaves.User.Id);

        // wiersz osoby wypisanej pozostaje, z historią
        Assert.False(former.IsAssigned);
        Assert.Null(former.AssignedAt);
        Assert.Equal(1, former.AttemptCount);
        Assert.Equal(CourseStatus.Failed, former.Status);

        // suma podejść w tabeli = podejścia łącznie w podsumowaniu
        Assert.Equal(report.Summary.AttemptCount, report.Learners.Items.Sum(r => r.AttemptCount));
        Assert.Equal((1, 1), (report.Summary.FormerLearnerCount, report.Summary.FormerAttemptCount));
        Assert.Equal(60m, report.Summary.AverageScorePercent); // (100 + 20) / 2 – wszystkie podejścia

        // statusy i zdawalność – tylko osoby przypisane
        Assert.Equal((1, 1, 0, 100), (report.Summary.AssignedCount, report.Summary.PassedCount, report.Summary.FailedCount, report.Summary.PassRatePercent));
        Assert.Empty((await Get("filter=Failed")).Learners.Items);
        Assert.Equal(leaves.User.Id, Assert.Single((await Get("filter=Former")).Learners.Items).UserId);

        // CSV zawiera osobę wypisaną z oznaczeniem
        var csv = await admin.GetStringAsync($"/api/admin/reports/courses/{course.Id}.csv");
        Assert.Contains("nie (wypisany z kursu)", csv);
    }
}
