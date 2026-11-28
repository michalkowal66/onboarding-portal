-- Pełna instalacja bazy: schemat + dane testowe.
-- Uruchom z katalogu db/:  psql -h localhost -p 5433 -U onboarding -d onboarding -f install.sql
\set ON_ERROR_STOP on
\ir schema.sql
\ir seed.sql
