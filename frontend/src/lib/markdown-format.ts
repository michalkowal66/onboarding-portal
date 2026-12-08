export type MarkdownAction = 'heading' | 'bold' | 'italic' | 'bulletList' | 'numberedList' | 'link' | 'table'

export type EditResult = { value: string; selectionStart: number; selectionEnd: number }

const TABLE_TEMPLATE = '| Kolumna 1 | Kolumna 2 |\n|---|---|\n| wartość | wartość |'

/**
 * Stosuje formatowanie Markdown do zaznaczenia w polu tekstowym.
 * Zwraca nową treść i zaznaczenie po zmianie (np. zaznaczony tekst zastępczy do nadpisania).
 */
export function applyMarkdown(value: string, start: number, end: number, action: MarkdownAction): EditResult {
  const selected = value.slice(start, end)

  switch (action) {
    case 'bold':
      return wrap(value, start, end, '**', selected || 'pogrubiony tekst')
    case 'italic':
      return wrap(value, start, end, '*', selected || 'kursywa')
    case 'heading':
      return prefixLines(value, start, end, () => '## ', 'Nagłówek sekcji')
    case 'bulletList':
      return prefixLines(value, start, end, () => '- ', 'element listy')
    case 'numberedList':
      return prefixLines(value, start, end, (i) => `${i + 1}. `, 'element listy')
    case 'link': {
      const text = selected || 'tekst odnośnika'
      const url = 'https://'
      const inserted = `[${text}](${url})`
      const urlStart = start + text.length + 3
      return { value: value.slice(0, start) + inserted + value.slice(end), selectionStart: urlStart, selectionEnd: urlStart + url.length }
    }
    case 'table': {
      // Tabela to osobny blok – trafia na koniec bieżącego wiersza, bez naruszania zaznaczenia
      // (np. nie wewnątrz właśnie pogrubionego tekstu).
      const lineEnd = value.indexOf('\n', end)
      start = end = lineEnd === -1 ? value.length : lineEnd
      const before = value.slice(0, start)
      const lead = before.length === 0 ? '' : before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n'
      const inserted = `${lead}${TABLE_TEMPLATE}\n`
      const firstCell = start + lead.length + 2
      return {
        value: before + inserted + value.slice(end),
        selectionStart: firstCell,
        selectionEnd: firstCell + 'Kolumna 1'.length,
      }
    }
  }
}

function wrap(value: string, start: number, end: number, marker: string, text: string): EditResult {
  const inserted = `${marker}${text}${marker}`
  const textStart = start + marker.length
  return {
    value: value.slice(0, start) + inserted + value.slice(end),
    selectionStart: textStart,
    selectionEnd: textStart + text.length,
  }
}

/** Dodaje prefiks na początku każdego zaznaczonego wiersza (lub wstawia wiersz z tekstem zastępczym). */
function prefixLines(value: string, start: number, end: number, prefix: (index: number) => string, placeholder: string): EditResult {
  if (start === end && (start === 0 || value[start - 1] === '\n') && (end === value.length || value[end] === '\n')) {
    const p = prefix(0)
    const inserted = p + placeholder
    return {
      value: value.slice(0, start) + inserted + value.slice(end),
      selectionStart: start + p.length,
      selectionEnd: start + inserted.length,
    }
  }

  const lineStart = value.lastIndexOf('\n', start - 1) + 1
  const lineEndIndex = value.indexOf('\n', end)
  const lineEnd = lineEndIndex === -1 ? value.length : lineEndIndex
  const lines = value.slice(lineStart, lineEnd).split('\n')
  const replaced = lines.map((line, i) => prefix(i) + line).join('\n')
  return {
    value: value.slice(0, lineStart) + replaced + value.slice(lineEnd),
    selectionStart: lineStart,
    selectionEnd: lineStart + replaced.length,
  }
}
