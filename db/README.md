# Skrypty bazy danych

| Plik | Zawartość |
|---|---|
| `schema.sql` | Schemat bazy (tabele, klucze, indeksy, ograniczenia) wygenerowany z migracji EF Core. Idempotentny. |
| `seed.sql` | Dane testowe: 4 konta, 3 kursy z 9 modułami, 30 pytań, przypisania, postęp i przykładowe podejścia. Tylko dla pustej bazy. |
| `install.sql` | Uruchamia oba skrypty po kolei. |

## Instalacja ręczna (psql)

```bash
cd db
psql -h localhost -p 5433 -U onboarding -d onboarding -f install.sql
```

Z kontenera Docker z `docker-compose.yml`:

```bash
docker exec -i onboarding-db psql -U onboarding -d onboarding -v ON_ERROR_STOP=1 < db/schema.sql
docker exec -i onboarding-db psql -U onboarding -d onboarding -v ON_ERROR_STOP=1 < db/seed.sql
```

Instalacja ręczna nie jest konieczna – aplikacja przy starcie sama stosuje migracje (`Database:MigrateOnStartup`),
a w środowisku Development wczytuje `seed.sql` do pustej bazy (`Database:SeedDemoData`).

## Konta testowe

| E-mail | Hasło | Rola | Stan |
|---|---|---|---|
| `admin@firma.pl` | `Admin123!` | administrator | – |
| `jan.kowalski@firma.pl` | `Kursant123!` | kursant | kurs „Podstawy organizacji pracy” zaliczony (70% → 90%), BHP w trakcie |
| `anna.nowak@firma.pl` | `Kursant123!` | kursant | RODO – test niezaliczony (60%), może podejść ponownie |
| `piotr.wisniewski@firma.pl` | `Kursant123!` | kursant | nowy pracownik, 3 przypisane kursy |

Hasła są wyłącznie demonstracyjne – przed wdrożeniem produkcyjnym usuń te konta lub zmień hasła.

## Treść pytań

Pytania w `seed.sql` są przykładowe. Docelową treść (30 pytań) dostarcza Zleceniodawca – wystarczy podmienić
sekcje „Pytania” w `seed.sql`. Reguły: co najmniej 2 odpowiedzi, co najmniej 1 poprawna, a przy typie
`SingleChoice` dokładnie jedna poprawna.

## Ponowne wygenerowanie `schema.sql` (po dodaniu migracji)

```bash
./db/generate-schema.sh   # z katalogu głównego repozytorium (Git Bash / Linux / macOS)
```
