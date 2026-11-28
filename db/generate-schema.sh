#!/usr/bin/env bash
# Generuje db/schema.sql z migracji EF Core (bez znacznika BOM, z nagłówkiem).
# Użycie (z katalogu głównego repozytorium): ./db/generate-schema.sh
set -euo pipefail
cd "$(dirname "$0")/.."

tmp="$(mktemp)"
dotnet ef migrations script --idempotent -p backend/src/Onboarding.Api -o "$tmp"

{
  printf -- '-- =====================================================================================\n'
  printf -- '-- Platforma szkoleń wdrożeniowych – schemat bazy danych (PostgreSQL 15+)\n--\n'
  printf -- '-- Plik GENEROWANY z migracji EF Core – nie edytuj ręcznie. Ponowne wygenerowanie: ./db/generate-schema.sh\n'
  printf -- '-- Skrypt jest idempotentny: pomija migracje już zapisane w tabeli __EFMigrationsHistory.\n'
  printf -- '-- =====================================================================================\n\n'
  sed '1s/^\xEF\xBB\xBF//' "$tmp"
} > db/schema.sql
rm -f "$tmp"
echo "Zapisano db/schema.sql"
