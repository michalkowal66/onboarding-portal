import type { CourseSettings } from '@/api/courses'
import type { CourseSettingsValues } from '@/lib/schemas/courses'

export const defaultCourseSettings: CourseSettingsValues = {
  title: '',
  description: '',
  passThresholdPercent: 80,
  hasTimeLimit: false,
  timeLimitMinutes: 20,
  shuffleQuestions: true,
  shuffleAnswers: true,
}

export const toCourseSettingsValues = (c: CourseSettings): CourseSettingsValues => ({
  title: c.title,
  description: c.description,
  passThresholdPercent: c.passThresholdPercent,
  hasTimeLimit: c.timeLimitMinutes !== null,
  timeLimitMinutes: c.timeLimitMinutes ?? 20,
  shuffleQuestions: c.shuffleQuestions,
  shuffleAnswers: c.shuffleAnswers,
})

export const toCourseSettingsInput = ({ hasTimeLimit, timeLimitMinutes, ...rest }: CourseSettingsValues) => ({
  ...rest,
  timeLimitMinutes: hasTimeLimit ? timeLimitMinutes : null,
})

export const courseSettingsFieldNames = ['title', 'description', 'passThresholdPercent', 'timeLimitMinutes', 'shuffleQuestions', 'shuffleAnswers'] as const
