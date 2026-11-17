using Onboarding.Api.Services;

namespace Onboarding.Api.Tests;

public class ScoringServiceTests
{
    private static QuestionKey Q(int id, params int[] correct) => new(id, correct.ToHashSet());

    private static Dictionary<int, IReadOnlyCollection<int>> Answers(params (int Question, int[] Selected)[] answers) =>
        answers.ToDictionary(a => a.Question, a => (IReadOnlyCollection<int>)a.Selected);

    /// <summary>Test z <paramref name="total"/> pytaniami jednokrotnego wyboru, z czego <paramref name="correct"/> poprawnie.</summary>
    private static ScoreResult ScoreSingleChoice(int correct, int total, int threshold = 80)
    {
        var questions = Enumerable.Range(1, total).Select(i => Q(i, i * 10)).ToList();
        var answers = Enumerable.Range(1, total)
            .ToDictionary(i => i, i => (IReadOnlyCollection<int>)[i <= correct ? i * 10 : i * 10 + 1]);
        return ScoringService.Score(questions, answers, threshold);
    }

    [Fact]
    public void SingleChoice_correct_answer_counts()
    {
        var result = ScoringService.Score([Q(1, 11)], Answers((1, [11])), 80);

        Assert.Equal(1, result.CorrectCount);
        Assert.Equal(100m, result.ScorePercent);
        Assert.True(result.Passed);
    }

    [Fact]
    public void MultipleChoice_requires_complete_set_no_partial_credit()
    {
        var questions = new[] { Q(1, 11, 12, 13) };

        Assert.False(ScoringService.Score(questions, Answers((1, [11, 12])), 80).QuestionResults[1]);
        Assert.False(ScoringService.Score(questions, Answers((1, [11])), 80).QuestionResults[1]);
        Assert.True(ScoringService.Score(questions, Answers((1, [13, 11, 12])), 80).QuestionResults[1]);
    }

    [Fact]
    public void MultipleChoice_extra_wrong_option_fails_question()
    {
        var result = ScoringService.Score([Q(1, 11, 12)], Answers((1, [11, 12, 14])), 80);

        Assert.False(result.QuestionResults[1]);
        Assert.Equal(0, result.CorrectCount);
    }

    [Fact]
    public void Duplicate_selected_ids_do_not_change_result()
    {
        var result = ScoringService.Score([Q(1, 11, 12)], Answers((1, [11, 12, 12])), 80);

        Assert.True(result.QuestionResults[1]);
    }

    [Fact]
    public void Unanswered_questions_count_towards_total()
    {
        var questions = new[] { Q(1, 11), Q(2, 21), Q(3, 31), Q(4, 41), Q(5, 51) };
        var result = ScoringService.Score(questions, Answers((1, [11]), (2, [21]), (3, [31]), (4, [41])), 80);

        Assert.Equal(4, result.CorrectCount);
        Assert.Equal(5, result.TotalCount);
        Assert.Equal(80m, result.ScorePercent);
        Assert.True(result.Passed);
        Assert.False(result.QuestionResults[5]);
    }

    [Fact]
    public void Empty_selection_is_incorrect()
    {
        var result = ScoringService.Score([Q(1, 11)], Answers((1, [])), 80);

        Assert.False(result.QuestionResults[1]);
    }

    [Fact]
    public void Exactly_80_percent_passes()
    {
        var result = ScoreSingleChoice(correct: 24, total: 30);

        Assert.Equal(80m, result.ScorePercent);
        Assert.True(result.Passed);
    }

    [Fact]
    public void Just_below_80_percent_fails()
    {
        // 23/29 = 79,31% – nie zalicza, mimo że do 80% brakuje ułamka.
        var result = ScoreSingleChoice(correct: 23, total: 29);

        Assert.Equal(79.31m, result.ScorePercent);
        Assert.False(result.Passed);
    }

    [Theory]
    [InlineData(4, 5, true)]   // 80%
    [InlineData(3, 4, false)]  // 75%
    [InlineData(8, 10, true)]  // 80%
    [InlineData(7, 9, false)]  // 77,78%
    [InlineData(5, 6, true)]   // 83,33%
    [InlineData(0, 3, false)]
    [InlineData(3, 3, true)]
    public void Threshold_uses_exact_integer_comparison(int correct, int total, bool expectedPassed)
    {
        Assert.Equal(expectedPassed, ScoreSingleChoice(correct, total).Passed);
    }

    [Fact]
    public void Percent_is_rounded_to_two_decimals_for_display()
    {
        Assert.Equal(66.67m, ScoreSingleChoice(correct: 2, total: 3).ScorePercent);
        Assert.Equal(33.33m, ScoreSingleChoice(correct: 1, total: 3).ScorePercent);
    }

    [Fact]
    public void Custom_threshold_is_respected()
    {
        Assert.True(ScoreSingleChoice(correct: 3, total: 5, threshold: 60).Passed);
        Assert.False(ScoreSingleChoice(correct: 3, total: 5, threshold: 61).Passed);
    }

    [Fact]
    public void Test_without_questions_never_passes()
    {
        var result = ScoringService.Score([], Answers(), 80);

        Assert.Equal(0, result.TotalCount);
        Assert.False(result.Passed);
    }

    [Fact]
    public void Question_without_correct_options_is_never_correct()
    {
        // Ochrona przed błędnymi danymi – walidacja i tak wymaga co najmniej jednej poprawnej odpowiedzi.
        Assert.False(ScoringService.IsCorrect(new HashSet<int>(), []));
    }

    [Fact]
    public void Answers_for_unknown_questions_are_ignored()
    {
        var result = ScoringService.Score([Q(1, 11)], Answers((1, [11]), (999, [1])), 80);

        Assert.Equal(1, result.TotalCount);
        Assert.Equal(1, result.CorrectCount);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(101)]
    public void Invalid_threshold_throws(int threshold)
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => ScoringService.Score([Q(1, 11)], Answers(), threshold));
    }
}
