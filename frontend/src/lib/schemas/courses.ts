import { z } from '@/lib/zod'

export const MAX_TIME_LIMIT_MINUTES = 600
/** Minimalny próg zaliczenia z karty zlecenia – kurs może wymagać więcej, ale nie mniej. */
export const MIN_PASS_THRESHOLD_PERCENT = 80
export const MIN_OPTIONS = 2
export const MAX_OPTIONS = 10

/** Odpowiada CourseRules po stronie serwera. */
export const courseSettingsSchema = z
  .object({
    title: z.string().trim().min(1, 'Nazwa kursu jest wymagana.').max(200, 'Nazwa kursu może mieć maksymalnie 200 znaków.'),
    description: z.string().trim().max(2000, 'Opis może mieć maksymalnie 2000 znaków.'),
    passThresholdPercent: z
      .number('Podaj liczbę.')
      .int('Podaj liczbę całkowitą.')
      .min(MIN_PASS_THRESHOLD_PERCENT, `Próg zaliczenia musi mieścić się w zakresie ${MIN_PASS_THRESHOLD_PERCENT}–100%.`)
      .max(100, `Próg zaliczenia musi mieścić się w zakresie ${MIN_PASS_THRESHOLD_PERCENT}–100%.`),
    hasTimeLimit: z.boolean(),
    timeLimitMinutes: z.number('Podaj liczbę.').int('Podaj liczbę całkowitą.').nullable(),
    shuffleQuestions: z.boolean(),
    shuffleAnswers: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (!v.hasTimeLimit) return
    if (v.timeLimitMinutes === null || v.timeLimitMinutes < 1 || v.timeLimitMinutes > MAX_TIME_LIMIT_MINUTES) {
      ctx.addIssue({
        code: 'custom',
        path: ['timeLimitMinutes'],
        message: `Limit czasu musi mieścić się w zakresie 1–${MAX_TIME_LIMIT_MINUTES} minut.`,
      })
    }
  })
export type CourseSettingsValues = z.infer<typeof courseSettingsSchema>

export const moduleSchema = z.object({
  title: z.string().trim().min(1, 'Tytuł modułu jest wymagany.').max(200, 'Tytuł może mieć maksymalnie 200 znaków.'),
  contentMarkdown: z.string().max(100_000, 'Treść modułu jest zbyt długa.'),
})
export type ModuleValues = z.infer<typeof moduleSchema>

/** Odpowiada QuestionRules po stronie serwera. */
export const questionSchema = z
  .object({
    text: z.string().trim().min(1, 'Treść pytania jest wymagana.').max(1000, 'Treść pytania może mieć maksymalnie 1000 znaków.'),
    type: z.enum(['SingleChoice', 'MultipleChoice']),
    options: z
      .array(
        z.object({
          text: z.string().trim().min(1, 'Treść odpowiedzi jest wymagana.').max(500, 'Odpowiedź może mieć maksymalnie 500 znaków.'),
          isCorrect: z.boolean(),
        }),
      )
      .min(MIN_OPTIONS, `Pytanie musi mieć co najmniej ${MIN_OPTIONS} odpowiedzi.`)
      .max(MAX_OPTIONS, `Pytanie może mieć maksymalnie ${MAX_OPTIONS} odpowiedzi.`),
  })
  .superRefine((v, ctx) => {
    const correct = v.options.filter((o) => o.isCorrect).length
    if (correct === 0) {
      ctx.addIssue({ code: 'custom', path: ['options'], message: 'Zaznacz co najmniej jedną poprawną odpowiedź.' })
    } else if (v.type === 'SingleChoice' && correct !== 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['options'],
        message: 'Pytanie jednokrotnego wyboru musi mieć dokładnie jedną poprawną odpowiedź.',
      })
    }
    const texts = v.options.map((o) => o.text.trim().toLowerCase()).filter(Boolean)
    if (new Set(texts).size !== texts.length) {
      ctx.addIssue({ code: 'custom', path: ['options'], message: 'Odpowiedzi nie mogą się powtarzać.' })
    }
  })
export type QuestionValues = z.infer<typeof questionSchema>
