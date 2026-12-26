import type { Settings, SettingsChange, SettingsResponse } from '../../shared/settings.ts'

export class ApiError extends Error {
  readonly code: string
  constructor(code: string) {
    super(`ColorLab request failed: ${code}`)
    this.code = code
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init)
  const body = await response.json()
  if (!response.ok) throw new ApiError(body.error)
  return body
}

export const getSettings = () => request<SettingsResponse>('/api/settings')

export const putSettings = (change: SettingsChange) =>
  request<Settings>('/api/settings', {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(change),
  })
