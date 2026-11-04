import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { toast } from 'sonner'
import { ApiError } from '@/api/client'

/**
 * Przenosi błędy walidacji z API na pola formularza.
 * Błędy ogólne (bez pola) i inne wyjątki pokazujemy jako toast.
 */
export function applyApiErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
) {
  if (!(error instanceof ApiError)) {
    toast.error('Nie udało się połączyć z serwerem.')
    return
  }

  let assigned = false
  for (const [name, messages] of Object.entries(error.fieldErrors)) {
    if ((fields as readonly string[]).includes(name)) {
      setError(name as Path<T>, { type: 'server', message: messages[0] })
      assigned = true
    }
  }
  if (!assigned) toast.error(error.message)
}

/** Losowe hasło tymczasowe spełniające reguły (litery + cyfry). */
export function generateTemporaryPassword(length = 10): string {
  const letters = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ'
  const digits = '23456789'
  const all = letters + digits
  const randomInt = (max: number) => crypto.getRandomValues(new Uint32Array(1))[0] % max
  const pick = (set: string) => set[randomInt(set.length)]

  const chars = [pick(letters), pick(digits), ...Array.from({ length: length - 2 }, () => pick(all))]
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars.join('')
}
