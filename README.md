# Platforma szkoleń wdrożeniowych

Aplikacja internetowa, w której nowi pracownicy samodzielnie przechodzą kursy (organizacja pracy, BHP, RODO),
rozwiązują test i po zaliczeniu (≥ 80%) pobierają zaświadczenie PDF. Dział kadr zarządza kursami i użytkownikami
oraz widzi wyniki.

**Stos technologiczny:** ASP.NET Core 10 (FastEndpoints, EF Core, PostgreSQL) · React 19 + TypeScript
(React Router, TanStack Query, React Hook Form, Zod, shadcn/ui).

## Szybki start (środowisko deweloperskie)

Wymagania: .NET SDK 10, Node.js 22+, Docker.

```bash
# każde polecenie z katalogu głównego repozytorium, backend i frontend w osobnych terminalach
docker compose up -d                          # PostgreSQL na porcie 5433
cd backend/src/Onboarding.Api && dotnet run   # API: http://localhost:5080
cd frontend && npm install && npm run dev     # UI:  http://localhost:5173
```

Pierwsze logowanie: `admin@firma.pl` / `Admin123!` – system wymusi zmianę hasła.

## Konfiguracja i hasła

Wszystkie hasła zapisane w repozytorium to **wyłącznie wartości deweloperskie** dla lokalnej bazy w Dockerze:

| Miejsce | Zawartość |
|---|---|
| `docker-compose.yml` | domyślne dane bazy (`onboarding`/`onboarding`), nadpisywalne przez plik `.env` – wzór w `.env.example` |
| `backend/src/Onboarding.Api/appsettings.Development.json` | connection string do lokalnej bazy oraz hasło początkowego administratora |

`appsettings.Development.json` jest wczytywany tylko w środowisku `Development`. Poza nim aplikacja
**nie ma żadnych domyślnych haseł** i nie uruchomi się bez jawnej konfiguracji. W produkcji ustaw zmienne środowiskowe:

| Zmienna | Opis |
|---|---|
| `ConnectionStrings__Default` | connection string do PostgreSQL (wymagany) |
| `Bootstrap__AdminEmail`, `Bootstrap__AdminPassword` | opcjonalnie: konto pierwszego administratora, tworzone tylko gdy w bazie nie ma żadnego admina |

Plik `.env` jest ignorowany przez git – nie commituj prawdziwych haseł.

## Licencje

Wszystkie użyte biblioteki są darmowe. Zaświadczenia PDF generuje [QuestPDF](https://www.questpdf.com/)
na licencji Community (bezpłatna dla osób prywatnych, projektów edukacyjnych i firm z przychodem < 1 mln USD;
kod źródłowy jest jawny, ale licencja nie jest licencją OSI).
