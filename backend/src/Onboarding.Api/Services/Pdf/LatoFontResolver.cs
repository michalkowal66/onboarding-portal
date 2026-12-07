using System.Reflection;
using PdfSharp.Fonts;

namespace Onboarding.Api.Services.Pdf;

/// <summary>
/// Dostarcza PDFsharp font Lato osadzony w aplikacji (Assets/Fonts, licencja SIL OFL 1.1).
/// Nie korzystamy z fontów systemowych – PDF wygląda tak samo na Windows i w kontenerze Linux,
/// a Lato zawiera wszystkie polskie znaki diakrytyczne.
/// </summary>
public sealed class LatoFontResolver : IFontResolver
{
    public const string FamilyName = "Lato";

    private const string Regular = "Lato-Regular";
    private const string Bold = "Lato-Bold";
    private const string Italic = "Lato-Italic";

    private static readonly Lock ConfigureLock = new();

    /// <summary>Rejestruje resolver w PDFsharp (jednorazowo, bezpiecznie przy wielu wątkach).</summary>
    public static void EnsureRegistered()
    {
        lock (ConfigureLock)
        {
            if (GlobalFontSettings.FontResolver is LatoFontResolver) return;
            GlobalFontSettings.FontResolver = new LatoFontResolver();
        }
    }

    public FontResolverInfo? ResolveTypeface(string familyName, bool isBold, bool isItalic)
    {
        if (!familyName.Equals(FamilyName, StringComparison.OrdinalIgnoreCase)) return null;

        return (isBold, isItalic) switch
        {
            (true, false) => new FontResolverInfo(Bold),
            (false, true) => new FontResolverInfo(Italic),
            (true, true) => new FontResolverInfo(Bold, mustSimulateBold: false, mustSimulateItalic: true),
            _ => new FontResolverInfo(Regular),
        };
    }

    public byte[]? GetFont(string faceName) => ReadFontFile(faceName);

    /// <summary>Zawartość pliku TTF (zasób osadzony).</summary>
    public static byte[] ReadFontFile(string faceName)
    {
        var resource = $"Onboarding.Api.Fonts.{faceName}.ttf";
        using var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream(resource)
            ?? throw new InvalidOperationException($"Brak osadzonego fontu {resource}.");
        using var buffer = new MemoryStream();
        stream.CopyTo(buffer);
        return buffer.ToArray();
    }

    public static IReadOnlyList<string> FaceNames => [Regular, Bold, Italic];
}
