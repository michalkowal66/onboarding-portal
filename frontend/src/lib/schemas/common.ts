import { z } from '@/lib/zod'

export const MIN_PASSWORD_LENGTH = 8

/** Te same reguły co po stronie serwera (ValidationRules.StrongPassword). */
export const passwordSchema = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `Hasło musi mieć co najmniej ${MIN_PASSWORD_LENGTH} znaków.`)
  .max(128, 'Hasło może mieć maksymalnie 128 znaków.')
  .regex(/\p{L}/u, 'Hasło musi zawierać co najmniej jedną literę.')
  .regex(/[0-9]/, 'Hasło musi zawierać co najmniej jedną cyfrę.')

export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Adres e-mail jest wymagany.')
  .max(256)
  .pipe(z.email('Podaj poprawny adres e-mail.'))

export const personNameSchema = (label: string) =>
  z.string().trim().min(1, `${label} jest wymagane.`).max(100, `${label} może mieć maksymalnie 100 znaków.`)
