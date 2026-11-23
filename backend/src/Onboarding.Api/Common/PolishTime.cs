namespace Onboarding.Api.Common;

/// <summary>Czas polski (Europe/Warsaw) – w bazie daty są w UTC, a w dokumentach i eksportach pokazujemy czas lokalny.</summary>
public static class PolishTime
{
    public static readonly TimeZoneInfo Zone = Resolve();

    public static DateTime FromUtc(DateTime utc) =>
        TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(utc, DateTimeKind.Utc), Zone);

    private static TimeZoneInfo Resolve()
    {
        foreach (var id in new[] { "Europe/Warsaw", "Central European Standard Time" })
        {
            if (TimeZoneInfo.TryFindSystemTimeZoneById(id, out var tz)) return tz;
        }
        return TimeZoneInfo.Utc;
    }
}
