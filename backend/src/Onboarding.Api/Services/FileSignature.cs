namespace Onboarding.Api.Services;

/// <summary>
/// Rozpoznaje typ pliku po sygnaturze (pierwszych bajtach), a nie po nagłówku od klienta.
/// Dozwolone są tylko obrazy rastrowe i PDF – SVG/HTML odrzucamy, bo mogą zawierać skrypty.
/// </summary>
public static class FileSignature
{
    private static readonly (string ContentType, byte[] Magic, int Offset)[] Signatures =
    [
        ("application/pdf", "%PDF-"u8.ToArray(), 0),
        ("image/png", [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A], 0),
        ("image/jpeg", [0xFF, 0xD8, 0xFF], 0),
        ("image/gif", "GIF8"u8.ToArray(), 0),
        ("image/webp", "WEBP"u8.ToArray(), 8), // RIFF....WEBP
    ];

    public const string AllowedTypesDescription = "PDF, PNG, JPG, GIF lub WebP";

    public static string? Detect(ReadOnlySpan<byte> header)
    {
        foreach (var (contentType, magic, offset) in Signatures)
        {
            if (header.Length >= offset + magic.Length && header.Slice(offset, magic.Length).SequenceEqual(magic))
            {
                if (contentType == "image/webp" && !header[..4].SequenceEqual("RIFF"u8)) continue;
                return contentType;
            }
        }
        return null;
    }
}
