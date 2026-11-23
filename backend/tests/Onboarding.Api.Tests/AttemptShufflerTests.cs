using Onboarding.Api.Services;

namespace Onboarding.Api.Tests;

public class AttemptShufflerTests
{
    private static readonly int[] Ids = Enumerable.Range(1, 30).ToArray();

    [Fact]
    public void Without_shuffle_keeps_original_order()
    {
        Assert.Equal(Ids, AttemptShuffler.Order(Ids, shuffle: false, new Random(1)));
    }

    [Fact]
    public void Shuffle_returns_permutation_of_the_same_ids()
    {
        var result = AttemptShuffler.Order(Ids, shuffle: true, new Random(42));

        Assert.Equal(Ids.Length, result.Length);
        Assert.Equal(Ids.Order(), result.Order());
    }

    [Fact]
    public void Shuffle_changes_order()
    {
        var result = AttemptShuffler.Order(Ids, shuffle: true, new Random(42));

        Assert.NotEqual(Ids, result);
    }

    [Fact]
    public void Same_seed_gives_same_order()
    {
        Assert.Equal(
            AttemptShuffler.Order(Ids, shuffle: true, new Random(7)),
            AttemptShuffler.Order(Ids, shuffle: true, new Random(7)));
    }

    [Fact]
    public void Every_position_is_reachable()
    {
        // Prosty test rozkładu: przy wielu losowaniach pierwszy element trafia na każdą pozycję.
        var random = new Random(123);
        var positions = new HashSet<int>();
        for (var i = 0; i < 2000; i++)
            positions.Add(Array.IndexOf(AttemptShuffler.Order([1, 2, 3, 4, 5], shuffle: true, random), 1));

        Assert.Equal([0, 1, 2, 3, 4], positions.Order());
    }

    [Fact]
    public void Handles_empty_and_single_element()
    {
        Assert.Empty(AttemptShuffler.Order([], shuffle: true, new Random(1)));
        Assert.Equal([5], AttemptShuffler.Order([5], shuffle: true, new Random(1)));
    }
}
