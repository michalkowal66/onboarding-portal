import { z } from 'zod'
import { pl } from 'zod/locales'

// Domyślne komunikaty walidacji po polsku (import tylko polskiego tłumaczenia, nie wszystkich języków).
z.config(pl())

export { z }
