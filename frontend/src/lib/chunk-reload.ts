const STORAGE_KEY = 'onboarding:chunk-reload-at'
const MIN_INTERVAL_MS = 10_000

/**
 * Po wdrożeniu nowej wersji pliki JS mają nowe nazwy (hash). Karta otwarta wcześniej prosi o nieistniejące już
 * pliki – wtedy przeładowujemy stronę, żeby pobrać aktualną wersję. Zabezpieczenie: najwyżej raz na 10 s
 * (gdy plik naprawdę nie istnieje, zamiast pętli przeładowań pokazujemy stronę błędu).
 */
export function reloadAfterChunkError(): boolean {
  const last = Number(sessionStorage.getItem(STORAGE_KEY) ?? 0)
  if (Date.now() - last < MIN_INTERVAL_MS) return false
  sessionStorage.setItem(STORAGE_KEY, String(Date.now()))
  window.location.reload()
  return true
}

/** Czy błąd oznacza nieudane załadowanie pliku JS strony (komunikaty różnią się między przeglądarkami). */
export function isChunkLoadError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error)
  return /dynamically imported module|Importing a module script failed/i.test(message)
}
