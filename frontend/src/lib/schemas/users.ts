import { z } from '@/lib/zod'
import { emailSchema, passwordSchema, personNameSchema } from './common'

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Adres e-mail jest wymagany.'),
  password: z.string().min(1, 'Hasło jest wymagane.'),
})
export type LoginValues = z.infer<typeof loginSchema>

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Podaj obecne hasło.'),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Hasła nie są identyczne.',
  })
  .refine((v) => v.newPassword !== v.currentPassword, {
    path: ['newPassword'],
    message: 'Nowe hasło musi różnić się od obecnego.',
  })
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>

const userBaseSchema = z.object({
  email: emailSchema,
  firstName: personNameSchema('Imię'),
  lastName: personNameSchema('Nazwisko'),
  role: z.enum(['Admin', 'Learner']),
})

export const createUserSchema = userBaseSchema.extend({
  password: passwordSchema,
  courses: z.array(z.object({ id: z.number(), title: z.string(), isPublished: z.boolean() })),
})
export type CreateUserValues = z.infer<typeof createUserSchema>

export const updateUserSchema = userBaseSchema.extend({ isActive: z.boolean() })
export type UpdateUserValues = z.infer<typeof updateUserSchema>

export const resetPasswordSchema = z.object({ newPassword: passwordSchema })
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>
