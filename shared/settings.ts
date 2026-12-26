import { z } from 'zod'

export const languageSchema = z.enum(['ar', 'en'])
export type Language = z.infer<typeof languageSchema>

export const settingsSchema = z.object({
  formatVersion: z.literal(1),
  revision: z.number().int().nonnegative(),
  language: languageSchema,
})
export type Settings = z.infer<typeof settingsSchema>

export const settingsChangeSchema = settingsSchema.pick({ revision: true, language: true })
export type SettingsChange = z.infer<typeof settingsChangeSchema>

export type SettingsResponse = {
  settings: Settings
  damagedFile: string | null
  dataDir: string
}

export const defaultSettings: Settings = { formatVersion: 1, revision: 0, language: 'ar' }
