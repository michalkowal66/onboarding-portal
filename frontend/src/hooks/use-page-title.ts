import { useEffect } from 'react'

const APP_NAME = 'Platforma szkoleń'

/** Tytuł karty przeglądarki – ułatwia orientację przy wielu otwartych kartach i w historii. */
export function usePageTitle(title: string | undefined) {
  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : APP_NAME
  }, [title])
}
