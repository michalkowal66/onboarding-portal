import { ChevronDownIcon } from 'lucide-react'
import { Markdown } from '@/components/Markdown'

const examples: { label: string; syntax: string }[] = [
  { label: 'Nagłówek sekcji', syntax: '## Zasady ewakuacji' },
  { label: 'Pogrubienie', syntax: 'To jest **ważne**.' },
  { label: 'Kursywa', syntax: 'To jest *wyróżnienie*.' },
  { label: 'Lista punktowana', syntax: '- pierwszy punkt\n- drugi punkt' },
  { label: 'Lista numerowana', syntax: '1. pierwszy krok\n2. drugi krok' },
  { label: 'Odnośnik', syntax: '[Strona UODO](https://uodo.gov.pl)' },
  { label: 'Tabela', syntax: '| Kategoria | Przykład |\n|---|---|\n| zwykłe | adres |' },
  { label: 'Nowy akapit', syntax: 'Pierwszy akapit.\n\nDrugi akapit (pusta linia między nimi).' },
]

/** Rozwijana ściąga: co wpisać w treści modułu i jak to zobaczy kursant. */
export function MarkdownCheatSheet() {
  return (
    <details className="group rounded-lg border text-sm">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 font-medium select-none">
        Jak formatować treść? Ściąga składni
        <ChevronDownIcon className="size-4 transition-transform group-open:rotate-180" />
      </summary>
      <div className="space-y-2 border-t p-3">
        <p className="text-muted-foreground">
          Treść zapisuje się w formacie Markdown. Zamiast wpisywać znaczniki ręcznie, możesz użyć przycisków nad polem albo
          wstawić obraz lub PDF z panelu „Załączniki”. Zakładka „Podgląd” pokazuje, jak zobaczy to kursant.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="py-1.5 pr-3 font-medium">Element</th>
                <th className="py-1.5 pr-3 font-medium">Co wpisać</th>
                <th className="py-1.5 font-medium">Efekt</th>
              </tr>
            </thead>
            <tbody>
              {examples.map((e) => (
                <tr key={e.label} className="border-b align-top last:border-0">
                  <td className="py-2 pr-3 whitespace-nowrap">{e.label}</td>
                  <td className="py-2 pr-3">
                    <pre className="rounded bg-muted px-2 py-1 font-mono text-xs whitespace-pre-wrap">{e.syntax}</pre>
                  </td>
                  <td className="py-2">
                    <Markdown content={e.syntax} className="prose-sm [&>*:first-child]:mt-0 [&>*:last-child]:mb-0" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </details>
  )
}
