using System.Net.Http.Json;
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
        var report = (await admin.GetFromJsonAsync<CourseReportDto>($"/api/admin/reports/courses/{course.Id}", ApiFixture.Json))!;
        LearnerReportRowDto Row(LearnerSession l) => report.Learners.Single(r => r.UserId == l.User.Id);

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
}
