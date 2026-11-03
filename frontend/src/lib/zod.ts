import { z } from 'zod'

// Domyślne komunikaty walidacji po polsku.
z.config(z.locales.pl())

export { z }
