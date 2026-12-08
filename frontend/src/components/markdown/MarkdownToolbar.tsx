import { BoldIcon, Heading2Icon, ItalicIcon, LinkIcon, ListIcon, ListOrderedIcon, type LucideIcon, TableIcon } from 'lucide-react'
import type { RefObject } from 'react'
import { Button } from '@/components/ui/button'
import { applyMarkdown, type MarkdownAction } from '@/lib/markdown-format'

const actions: { action: MarkdownAction; label: string; icon: LucideIcon }[] = [
  { action: 'heading', label: 'Nagłówek sekcji', icon: Heading2Icon },
  { action: 'bold', label: 'Pogrubienie', icon: BoldIcon },
  { action: 'italic', label: 'Kursywa', icon: ItalicIcon },
  { action: 'bulletList', label: 'Lista punktowana', icon: ListIcon },
  { action: 'numberedList', label: 'Lista numerowana', icon: ListOrderedIcon },
  { action: 'link', label: 'Odnośnik', icon: LinkIcon },
  { action: 'table', label: 'Tabela', icon: TableIcon },
]

type Props = {
  textareaRef: RefObject<HTMLTextAreaElement | null>
  /** Wywoływane z nową treścią pola po zastosowaniu formatowania. */
  onChange: (value: string) => void
}

/** Przyciski wstawiające zapis Markdown w miejscu kursora lub wokół zaznaczonego tekstu. */
export function MarkdownToolbar({ textareaRef, onChange }: Props) {
  const apply = (action: MarkdownAction) => {
    const el = textareaRef.current
    if (!el) return
    const result = applyMarkdown(el.value, el.selectionStart, el.selectionEnd, action)
    onChange(result.value)
    // Po aktualizacji treści przywracamy fokus i zaznaczamy tekst zastępczy do nadpisania.
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(result.selectionStart, result.selectionEnd)
    })
  }

  return (
    <div role="toolbar" aria-label="Formatowanie treści" className="flex flex-wrap gap-1 rounded-lg border bg-muted/30 p-1">
      {actions.map(({ action, label, icon: Icon }) => (
        <Button
          key={action}
          type="button"
          variant="ghost"
          size="icon-sm"
          title={label}
          aria-label={label}
          onMouseDown={(e) => e.preventDefault()} // nie odbieramy fokusu i zaznaczenia polu tekstowemu
          onClick={() => apply(action)}
        >
          <Icon />
        </Button>
      ))}
    </div>
  )
}
