namespace Onboarding.Api.Services;

/// <summary>
/// Losowanie kolejności pytań i odpowiedzi (Fisher–Yates). Wynik zapisuje się w podejściu,
/// więc odświeżenie strony nie zmienia kolejności. Generator jest wstrzykiwany, żeby dało się to przetestować.
/// </summary>
public static class AttemptShuffler
{
    public static int[] Order(IEnumerable<int> ids, bool shuffle, Random random)
    {
        var result = ids.ToArray();
        if (!shuffle) return result;

        for (var i = result.Length - 1; i > 0; i--)
        {
            var j = random.Next(i + 1);
            (result[i], result[j]) = (result[j], result[i]);
        }
        return result;
    }
}
