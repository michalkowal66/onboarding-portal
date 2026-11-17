namespace Onboarding.Api.Services;

/// <summary>Klucz odpowiedzi jednego pytania: zbiór identyfikatorów poprawnych odpowiedzi.</summary>
public record QuestionKey(int QuestionId, IReadOnlySet<int> CorrectOptionIds);

public record ScoreResult(int CorrectCount, int TotalCount, decimal ScorePercent, bool Passed, IReadOnlyDictionary<int, bool> QuestionResults);

/// <summary>
/// Liczenie wyniku testu – czysta funkcja, bez dostępu do bazy (w pełni testowalna).
/// Reguły z karty zlecenia:
/// <list type="bullet">
/// <item>pytanie jest zaliczone tylko wtedy, gdy zbiór zaznaczonych odpowiedzi jest identyczny
/// ze zbiorem poprawnych (brak punktów częściowych przy wielokrotnym wyborze);</item>
/// <item>wynik liczony jest od wszystkich pytań testu – pytanie bez odpowiedzi jest błędne;</item>
/// <item>próg porównywany jest w arytmetyce całkowitej (bez błędów zaokrągleń).</item>
/// </list>
/// </summary>
public static class ScoringService
{
    public static ScoreResult Score(
        IReadOnlyCollection<QuestionKey> questions,
        IReadOnlyDictionary<int, IReadOnlyCollection<int>> selectedByQuestion,
        int passThresholdPercent)
    {
        ArgumentOutOfRangeException.ThrowIfLessThan(passThresholdPercent, 1);
        ArgumentOutOfRangeException.ThrowIfGreaterThan(passThresholdPercent, 100);

        var results = new Dictionary<int, bool>(questions.Count);
        foreach (var question in questions)
        {
            var selected = selectedByQuestion.TryGetValue(question.QuestionId, out var s) ? s : [];
            results[question.QuestionId] = IsCorrect(question.CorrectOptionIds, selected);
        }

        var total = questions.Count;
        var correct = results.Values.Count(ok => ok);

        // correct / total >= threshold / 100  ⇔  correct * 100 >= threshold * total
        var passed = total > 0 && correct * 100 >= passThresholdPercent * total;
        var percent = total == 0 ? 0m : Math.Round(correct * 100m / total, 2, MidpointRounding.AwayFromZero);

        return new ScoreResult(correct, total, percent, passed, results);
    }

    public static bool IsCorrect(IReadOnlySet<int> correctOptionIds, IReadOnlyCollection<int> selectedOptionIds) =>
        correctOptionIds.Count > 0 && correctOptionIds.SetEquals(selectedOptionIds);
}
