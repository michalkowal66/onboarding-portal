import { useMemo, useState } from 'react'
import { type CourseOption, useCourseLookup } from '@/api/courses'
import { Badge } from '@/components/ui/badge'
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  useComboboxAnchor,
} from '@/components/ui/combobox'
import { useDebouncedValue } from '@/hooks/use-debounced-value'

type Props = {
  value: CourseOption[]
  onChange: (value: CourseOption[]) => void
  id?: string
  invalid?: boolean
}

/**
 * Wybór wielu kursów z wyszukiwaniem po stronie serwera. Wybrane kursy są pokazywane jako znaczniki,
 * a podpowiedzi ograniczone do kilku wyników – działa tak samo przy kilku i przy tysiącach kursów.
 */
export function CoursePicker({ value, onChange, id, invalid }: Props) {
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search.trim(), 250)
  const lookup = useCourseLookup(debouncedSearch)
  const anchor = useComboboxAnchor()

  // Wybrane kursy muszą być znane komponentowi także wtedy, gdy nie ma ich w bieżących wynikach.
  const items = useMemo(() => {
    const results = lookup.data ?? []
    return [...results, ...value.filter((v) => !results.some((r) => r.id === v.id))]
  }, [lookup.data, value])

  return (
    <Combobox
      multiple
      items={items}
      filteredItems={lookup.data ?? []}
      filter={null}
      value={value}
      onValueChange={(next) => {
        onChange(next as CourseOption[])
        setSearch('')
      }}
      onInputValueChange={(next, details) => {
        if (details.reason !== 'item-press') setSearch(next)
      }}
      itemToStringLabel={(course: CourseOption) => course.title}
      isItemEqualToValue={(a: CourseOption, b: CourseOption) => a.id === b.id}
    >
      <ComboboxChips ref={anchor} className="w-full">
        {value.map((course) => (
          <ComboboxChip key={course.id}>{course.title}</ComboboxChip>
        ))}
        <ComboboxChipsInput
          id={id}
          aria-invalid={invalid}
          placeholder={value.length === 0 ? 'Wpisz nazwę kursu…' : 'Dodaj kolejny…'}
        />
      </ComboboxChips>
      <ComboboxContent anchor={anchor}>
        <ComboboxEmpty>{lookup.isFetching ? 'Wyszukiwanie…' : 'Brak kursów o takiej nazwie.'}</ComboboxEmpty>
        <ComboboxList>
          {(course: CourseOption) => (
            <ComboboxItem key={course.id} value={course}>
              <span className="flex-1 truncate">{course.title}</span>
              {!course.isPublished && (
                <Badge variant="outline" title="Kursant zobaczy kurs dopiero po publikacji">
                  Szkic
                </Badge>
              )}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}
