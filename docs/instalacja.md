# Instrukcja instalacji i uruchomienia

Dostępne są dwa sposoby uruchomienia:

| Sposób | Dla kogo | Wymagania |
|---|---|---|
| [A. Docker – cała aplikacja](#a-docker--cała-aplikacja) | odbiór, prezentacja, serwer | Docker z Docker Compose |
| [B. Środowisko deweloperskie](#b-środowisko-deweloperskie) | rozwój kodu | Docker (baza), .NET SDK 10, Node.js 22+ |

W obu przypadkach aplikacja przy starcie sama tworzy schemat bazy (migracje) i – jeżeli jest to włączone –
wczytuje dane testowe do pustej bazy.

---

## A. Docker – cała aplikacja

```bash
git clone <adres-repozytorium> platforma-szkolen
cd platforma-szkolen
docker compose up -d --build
```

Po zbudowaniu obrazu (pierwszy raz kilka minut) aplikacja działa pod adresem **http://localhost:8080**.

Konta testowe (dane z `db/seed.sql`):

| E-mail | Hasło | Rola |
|---|---|---|
| `admin@firma.pl` | `Admin123!` | administrator |
| `jan.kowalski@firma.pl` | `Kursant123!` | kursant (kurs zaliczony, kolejne w trakcie) |
| `anna.nowak@firma.pl` | `Kursant123!` | kursant (test niezaliczony) |
| `piotr.wisniewski@firma.pl` | `Kursant123!` | kursant (nic nie rozpoczął) |

Przydatne polecenia:

```bash
docker compose ps                 # stan kontenerów
docker compose logs -f app        # logi aplikacji
docker compose down               # zatrzymanie (dane zostają w wolumenie)
docker compose down -v            # zatrzymanie i USUNIĘCIE bazy – przy kolejnym starcie wczytają się dane testowe
```

### Konfiguracja

Ustawienia zmienia się w pliku `.env` w katalogu głównym (wzór: `.env.example`):

```bash
cp .env.example .env
```

| Zmienna | Domyślnie | Opis |
|---|---|---|
| `APP_PORT` | `8080` | port aplikacji na komputerze |
| `POSTGRES_PORT` | `5433` | port bazy na komputerze (dostęp np. z DBeaver/psql) |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | `onboarding` | nazwa bazy i dane logowania |
| `SEED_DEMO_DATA` | `true` | wczytanie danych testowych do **pustej** bazy |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | puste | konto pierwszego administratora, tworzone gdy w bazie nie ma żadnego admina |

### Uruchomienie produkcyjne (bez danych testowych)

1. Utwórz `.env` z silnym hasłem bazy oraz `SEED_DEMO_DATA=false`, `ADMIN_EMAIL=...`, `ADMIN_PASSWORD=...`.
2. `docker compose up -d --build`
3. Zaloguj się jako administrator – system wymusi zmianę hasła. Następnie usuń `ADMIN_PASSWORD` z `.env`.
4. Udostępniaj aplikację przez reverse proxy z **HTTPS** (np. nginx, Caddy, Traefik) – aplikacja w kontenerze
   nasłuchuje po HTTP na porcie 8080. Port bazy (`POSTGRES_PORT`) nie powinien być dostępny z internetu.

Klucze szyfrujące ciasteczka sesji są przechowywane w wolumenie `dpkeys`, więc restart kontenera nie wylogowuje
użytkowników.

---

## B. Środowisko deweloperskie

Wymagania: **.NET SDK 10**, **Node.js 22+** (z npm), **Docker** (dla bazy PostgreSQL).

```bash
# 1. Baza danych (PostgreSQL 17 na porcie 5433)
docker compose up -d db

# 2. Backend – API na http://localhost:5080 (Swagger: http://localhost:5080/swagger)
cd backend/src/Onboarding.Api
dotnet run

# 3. Frontend – w osobnym terminalu, UI na http://localhost:5173
cd frontend
npm install
npm run dev
```

Serwer Vite przekierowuje żądania `/api` do backendu, więc aplikację otwiera się pod adresem **http://localhost:5173**.
Konfiguracja deweloperska (connection string, wczytywanie danych testowych) jest w
`backend/src/Onboarding.Api/appsettings.Development.json`.

### Testy i kontrola jakości

```bash
cd backend && dotnet test          # testy jednostkowe i integracyjne backendu (ok. 20 s)
cd frontend && npm run lint        # analiza statyczna frontendu
cd frontend && npm run build       # kompilacja TypeScript + build produkcyjny (do backend/.../wwwroot)
```

Testy integracyjne uruchamiają aplikację w pamięci na prawdziwym PostgreSQL w kontenerze (Testcontainers),
dlatego **wymagają działającego Dockera**. Każde uruchomienie dostaje własną, tymczasową bazę – baza deweloperska
nie jest używana. Plik `backend/global.json` włącza nową platformę testową .NET (Microsoft.Testing.Platform),
wymaganą przez xUnit v3 w `dotnet test` na .NET 10.

### Migracje bazy danych

```bash
cd backend
dotnet tool install --global dotnet-ef            # jednorazowo
dotnet ef migrations add NazwaZmiany -p src/Onboarding.Api -o Data/Migrations
cd .. && ./db/generate-schema.sh                  # aktualizacja skryptu db/schema.sql
```

Test `SchemaScriptTests` w `dotnet test` przypomni o aktualizacji `db/schema.sql`, jeśli zostanie pominięta.

---

## Ręczna instalacja bazy ze skryptów SQL

Skrypty w katalogu [`db/`](../db/README.md) pozwalają przygotować bazę bez uruchamiania aplikacji
(np. na istniejącym serwerze PostgreSQL 15+):

```bash
cd db
psql -h <host> -p <port> -U <użytkownik> -d <baza> -f install.sql   # schema.sql + seed.sql
```

Aplikacja uruchomiona na tak przygotowanej bazie rozpozna zastosowane migracje i nie będzie ich powtarzać.

---

## Rozwiązywanie problemów

| Objaw | Przyczyna i rozwiązanie |
|---|---|
| `port is already allocated` przy `docker compose up` | Port 8080 lub 5433 jest zajęty – zmień `APP_PORT` / `POSTGRES_PORT` w `.env`. |
| Aplikacja kończy działanie z komunikatem „Brak konfiguracji bazy danych” | Poza środowiskiem Development trzeba podać `ConnectionStrings__Default` (w Dockerze ustawia go `docker-compose.yml`). |
| Brak danych testowych | Dane wczytują się tylko do **pustej** bazy. Wyczyść bazę: `docker compose down -v`, a potem `docker compose up -d`. |
| `dotnet run` nie łączy się z bazą | Sprawdź, czy działa kontener bazy: `docker compose ps`; port w `appsettings.Development.json` musi zgadzać się z `POSTGRES_PORT`. |
| W logu przy pierwszym starcie widać błąd zapytania o `__EFMigrationsHistory` | To normalne przy pustej bazie – EF Core sprawdza historię migracji, zanim utworzy tabelę. Kolejne wpisy w logu potwierdzają zastosowanie migracji. |
| Po zmianie kodu frontendu kontener pokazuje starą wersję | Przebuduj obraz: `docker compose up -d --build`. |
| `dotnet test` kończy się błędem połączenia z Dockerem | Testy integracyjne wymagają uruchomionego Dockera (Docker Desktop). |
| `dotnet test`: „Testing with VSTest target is no longer supported” | Uruchamiaj testy z katalogu `backend/` (tam jest `global.json` włączający Microsoft.Testing.Platform). |
