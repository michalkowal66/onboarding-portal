import { useSearchParams } from 'react-router'

/**
 * Parametry listy (wyszukiwanie, filtry, strona) przechowywane w adresie URL – odświeżenie strony
 * i przycisk „wstecz” zachowują widok. Zmiana filtra wraca na pierwszą stronę.
 */
export function useListParams<K extends string>(keys: readonly K[]) {
  const [params, setParams] = useSearchParams()
  const page = Math.max(1, Number(params.get('strona')) || 1)
  const values = Object.fromEntries(keys.map((k) => [k, params.get(k) ?? ''])) as Record<K, string>

  const update = (changes: Partial<Record<K | 'strona', string | number>>) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (!('strona' in changes)) next.delete('strona')
        for (const [key, value] of Object.entries(changes)) {
          if (value === '' || value === undefined || (key === 'strona' && value === 1)) next.delete(key)
          else next.set(key, String(value))
        }
        return next
      },
      { replace: true },
    )
  }

  return { page, values, setPage: (p: number) => update({ strona: p } as Partial<Record<K | 'strona', number>>), update }
}
