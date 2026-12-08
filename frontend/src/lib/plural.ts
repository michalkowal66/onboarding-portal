const rules = new Intl.PluralRules('pl-PL')

/** Formy: [1, 2–4, 5+], np. ['pytanie', 'pytania', 'pytań']. */
export type PluralForms = readonly [one: string, few: string, many: string]

export const forms = {
  question: ['pytanie', 'pytania', 'pytań'],
  module: ['moduł', 'moduły', 'modułów'],
  attachment: ['załącznik', 'załączniki', 'załączników'],
  attempt: ['podejście', 'podejścia', 'podejść'],
  person: ['osoba', 'osoby', 'osób'],
  user: ['użytkownik', 'użytkowników', 'użytkowników'],
  result: ['wynik', 'wyniki', 'wyników'],
} as const satisfies Record<string, PluralForms>

/** „1 pytanie”, „3 pytania”, „5 pytań”. */
export function plural(count: number, [one, few, many]: PluralForms): string {
  const category = rules.select(count)
  const word = category === 'one' ? one : category === 'few' ? few : many
  return `${count} ${word}`
}
