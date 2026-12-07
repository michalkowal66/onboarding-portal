# Platforma szkoleń wdrożeniowych

Aplikacja internetowa, w której nowi pracownicy samodzielnie przechodzą kursy (organizacja pracy, BHP, RODO),
rozwiązują test i po zaliczeniu pobierają zaświadczenie PDF. Dział kadr zarządza kursami i kontami, przypisuje
szkolenia i widzi, kto co zaliczył – zamiast stacjonarnych szkoleń i papierowych list obecności.

Projekt realizowany w ramach przedmiotu *Projekt Biznesowy* – Zlecenie 8.

![Moje kursy – widok kursanta](docs/img/k02-moje-kursy.png)

## Szybki start

```bash
docker compose up -d --build      # → http://localhost:8080
```

| Konto | Hasło | Rola |
|---|---|---|
| `admin@firma.pl` | `Admin123!` | administrator (dział kadr) |
| `jan.kowalski@firma.pl`, `anna.nowak@firma.pl`, `piotr.wisniewski@firma.pl` | `Kursant123!` | kursanci |

Przy pierwszym uruchomieniu aplikacja tworzy schemat bazy i wczytuje dane testowe: 3 kursy z 9 modułami,
30 pytań, przykładowych kursantów i historię podejść. Uruchomienie bez Dockera, konfiguracja i wdrożenie
produkcyjne: **[docs/instalacja.md](docs/instalacja.md)**.

## Dokumentacja

| Dokument | Zawartość |
|---|---|
| [docs/instalacja.md](docs/instalacja.md) | instalacja (Docker i środowisko deweloperskie), konfiguracja, rozwiązywanie problemów |
| [docs/podrecznik-uzytkownika.md](docs/podrecznik-uzytkownika.md) | opis ekranów kursanta i administratora ze zrzutami |
| [db/README.md](db/README.md) | skrypty bazy danych (schemat + dane testowe), konta testowe |
| `http://localhost:5080/swagger` | dokumentacja API (tylko w środowisku deweloperskim) |

## Funkcje

**Wymagania podstawowe**

- logowanie, role administrator i kursant, wymuszona zmiana hasła tymczasowego,
- kursy z modułami (Markdown, obrazy, PDF) i pytaniami jednokrotnego i wielokrotnego wyboru,
- przypisywanie kursów pracownikom (także od razu przy zakładaniu konta),
- przechodzenie materiału moduł po module i test końcowy,
- automatyczne sprawdzanie testu – wynik w %, przy wielokrotnym wyborze tylko komplet poprawnych odpowiedzi,
  próg liczony od wszystkich pytań,
- zaświadczenie PDF (imię, nazwisko, kurs, data) – **wyłącznie przy wyniku ≥ 80%**, sprawdzane na serwerze,
- pełna historia podejść (data, wynik).

**Wymagania rozszerzone**

- losowa kolejność pytań i odpowiedzi (zapamiętywana w podejściu),
- limit czasu na test egzekwowany przez serwer, z licznikiem i automatycznym wysłaniem,
- raporty dla administratora: kto zaliczył, kto jeszcze nie, średnie wyniki, eksport CSV,
- pasek postępu w kursie.

## Architektura

```
repo/
├── backend/
│   ├── src/Onboarding.Api/       ASP.NET Core 10 + FastEndpoints
│   │   ├── Domain/               encje (User, Course, Module, Question, TestAttempt…)
│   │   ├── Data/                 EF Core: DbContext, konfiguracje, migracje
│   │   ├── Features/             endpointy pogrupowane funkcjonalnie (Auth, Users, Courses, Modules,
│   │   │                         Questions, Assignments, Learning, Attempts, Certificates, Reports…)
│   │   ├── Services/             logika domenowa: ScoringService, AttemptShuffler, CertificateDocument…
│   │   └── Common/               autoryzacja, walidacja, czas polski
│   └── tests/Onboarding.Api.Tests/   testy jednostkowe i integracyjne (API + PostgreSQL w kontenerze)
├── frontend/                     React 19 + TypeScript (Vite)
│   └── src/
│       ├── api/                  klient HTTP i hooki TanStack Query
│       ├── features/             ekrany: auth, admin (kursy, użytkownicy, raporty), learner (kursy, test)
│       ├── components/           layout, pola formularzy, komponenty shadcn/ui
│       └── lib/                  schematy Zod, formatowanie, odmiana liczebników
├── db/                           skrypty SQL: schema.sql, seed.sql, install.sql
├── docs/                         instrukcja instalacji i podręcznik użytkownika
├── Dockerfile                    obraz: frontend budowany do wwwroot backendu
└── docker-compose.yml            PostgreSQL 17 + aplikacja
```

| Warstwa | Technologie |
|---|---|
| Backend | .NET 10 (LTS), ASP.NET Core, FastEndpoints, FluentValidation, EF Core 10 + Npgsql, PDFsharp |
| Baza danych | PostgreSQL 17 |
| Frontend | React 19, TypeScript, Vite, React Router 7, TanStack Query, React Hook Form, Zod 4, shadcn/ui (Tailwind CSS 4) |
| Testy | xUnit v3, FastEndpoints.Testing (WebApplicationFactory), Testcontainers (PostgreSQL) |

Najważniejsze decyzje projektowe:

- **Wynik liczy serwer.** API nie wysyła kursantowi informacji, które odpowiedzi są poprawne. Próg zaliczenia
  porównywany jest w arytmetyce całkowitej (`poprawne × 100 ≥ próg × wszystkie`), bez błędów zaokrągleń.
- **Uprawnienia sprawdza serwer.** Kursant ma dostęp wyłącznie do swoich kursów, podejść i zaświadczeń –
  próba odczytu cudzego zasobu kończy się 404, a zaświadczenia dla niezaliczonego testu – 403.
- **Próg 80% jest nieprzekraczalny.** Kurs może wymagać wyższego wyniku, ale nie niższego – pilnuje tego walidacja
  formularza, walidacja API, ograniczenie `CHECK` w bazie, a endpoint zaświadczenia dodatkowo sprawdza bezwzględne
  minimum 80% niezależnie od zapisanych danych.
- **Historia jest nienaruszalna.** Pytania użyte w podejściach są wersjonowane (archiwizacja zamiast edycji),
  a próg zaliczenia zapisywany jest w podejściu w chwili startu.
- Sesja oparta na ciasteczku HttpOnly (SameSite=Strict); hasła haszowane PBKDF2.

## Testy

```bash
cd backend && dotnet test      # wymaga działającego Dockera (testy integracyjne uruchamiają PostgreSQL w kontenerze)
```

- **jednostkowe** – liczenie wyniku (komplet odpowiedzi, próg 80% w arytmetyce całkowitej), losowanie kolejności,
  eksport CSV, generowanie PDF z polskimi znakami;
- **integracyjne** (aplikacja + PostgreSQL) – oba kryteria odbioru (brak zaświadczenia poniżej 80%, historia
  wszystkich podejść), uprawnienia (cudze podejścia → 404, kursant w panelu admina → 403), limit czasu, podwójne
  wysłanie, walidacja pytań, wersjonowanie pytań z historią;
- **zgodność `db/schema.sql` z migracjami** – test nie przejdzie, jeśli po dodaniu migracji nie zaktualizowano skryptu.

## Konfiguracja i hasła

Wszystkie hasła zapisane w repozytorium to **wyłącznie wartości deweloperskie i demonstracyjne**:

| Miejsce | Zawartość |
|---|---|
| `docker-compose.yml` | domyślne dane bazy (`onboarding`/`onboarding`), nadpisywalne przez plik `.env` – wzór w `.env.example` |
| `backend/src/Onboarding.Api/appsettings.Development.json` | connection string do lokalnej bazy oraz hasło początkowego administratora |
| `db/seed.sql` | konta demonstracyjne ze znanymi hasłami (skróty PBKDF2) |

`appsettings.Development.json` jest wczytywany tylko w środowisku `Development`. Poza nim aplikacja
**nie ma żadnych domyślnych haseł** i nie uruchomi się bez jawnej konfiguracji (`ConnectionStrings__Default`).
Dane testowe wczytują się do pustej bazy w środowisku `Development` oraz w Docker Compose
(`SEED_DEMO_DATA`, domyślnie `true` na potrzeby prezentacji) – przy wdrożeniu produkcyjnym ustaw `SEED_DEMO_DATA=false`
(szczegóły w [docs/instalacja.md](docs/instalacja.md#uruchomienie-produkcyjne-bez-danych-testowych)).

Plik `.env` jest ignorowany przez git – nie commituj prawdziwych haseł.

## Licencje

Wszystkie użyte biblioteki i narzędzia są darmowe i mają otwarty kod źródłowy (licencje MIT, Apache 2.0, BSD,
PostgreSQL). Zaświadczenia PDF generuje [PDFsharp](https://www.pdfsharp.com/) w wersji **6.2.4 – ostatniej na
licencji MIT** (od wersji 6.5 biblioteka jest objęta licencją AGPL-3.0, dlatego wersja jest przypięta). Font Lato
osadzony w zaświadczeniach jest udostępniany na licencji SIL Open Font License 1.1
(`backend/src/Onboarding.Api/Assets/Fonts/OFL.txt`).
