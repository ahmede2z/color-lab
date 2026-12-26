import path from 'node:path'
import { defaultSettings, settingsSchema, type Settings, type SettingsChange } from '../shared/settings.ts'
import { DamagedFileError, readJson, writeJsonAtomic } from './files.ts'

export class ConflictError extends Error {
  constructor() {
    super('The record was changed somewhere else')
  }
}

export class SettingsStore {
  readonly #file: string
  #queue: Promise<unknown> = Promise.resolve()

  constructor(dataDir: string) {
    this.#file = path.join(dataDir, 'settings.json')
  }

  async #load(): Promise<Settings> {
    return (await readJson(this.#file, settingsSchema)) ?? defaultSettings
  }

  async read(): Promise<{ settings: Settings; damagedFile: string | null }> {
    try {
      return { settings: await this.#load(), damagedFile: null }
    } catch (error) {
      if (!(error instanceof DamagedFileError)) throw error
      return { settings: defaultSettings, damagedFile: error.fileName }
    }
  }

  update(change: SettingsChange): Promise<Settings> {
    const result = this.#queue.then(async () => {
      const current = await this.#load()
      if (current.revision !== change.revision) throw new ConflictError()
      const next: Settings = { ...current, language: change.language, revision: current.revision + 1 }
      await writeJsonAtomic(this.#file, next)
      return next
    })
    this.#queue = result.catch(() => {})
    return result
  }
}
