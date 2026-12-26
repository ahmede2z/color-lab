import type { Backup, BackupList } from '../../shared/backups.ts'
import type { CollectionName, DeletedList, DocumentData, RecordData, RecordList, Stored } from '../../shared/records.ts'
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

const send = <T>(method: string, url: string, body?: unknown) =>
  request<T>(url, body === undefined
    ? { method }
    : { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })

export const listRecords = <K extends CollectionName>(name: K) =>
  request<RecordList<RecordData[K]>>(`/api/${name}`)
export const getRecord = <K extends CollectionName>(name: K, id: string) =>
  request<Stored<RecordData[K]>>(`/api/${name}/${encodeURIComponent(id)}`)
export const listVersions = (id: string) =>
  request<RecordList<RecordData['recipes']>>(`/api/recipes/${encodeURIComponent(id)}/versions`)
export const createRecord = <K extends CollectionName>(name: K, data: RecordData[K]) =>
  send<Stored<RecordData[K]>>('POST', `/api/${name}`, data)
export const updateRecord = <K extends CollectionName>(name: K, id: string, revision: number, data: RecordData[K]) =>
  send<Stored<RecordData[K]>>('PUT', `/api/${name}/${id}`, { revision, data })
export const deleteRecord = (name: CollectionName, id: string) => send('DELETE', `/api/${name}/${id}`)
export const listDeleted = () => request<DeletedList>('/api/deleted')
export const restoreRecord = (name: CollectionName, id: string) => send('POST', `/api/deleted/${name}/${id}/restore`)

export const listBackups = () => request<BackupList>('/api/backups')
export const createBackup = () => send<Backup>('POST', '/api/backups')
export const restoreBackup = (name: string) => send('POST', `/api/backups/${encodeURIComponent(name)}/restore`)
export const exportAddress = '/api/export'

const fileHeaders = (file: File) => ({
  'content-type': 'application/octet-stream',
  // Headers cannot carry Arabic letters, so the name is encoded.
  'x-file-name': encodeURIComponent(file.name),
})
export const uploadDocument = (file: File) =>
  request<Stored<DocumentData>>('/api/documents', { method: 'POST', headers: fileHeaders(file), body: file })
export const replaceFile = (id: string, revision: number, file: File) =>
  request<Stored<DocumentData>>(`/api/documents/${id}/files`, {
    method: 'POST', headers: { ...fileHeaders(file), 'x-revision': String(revision) }, body: file,
  })
export const fileAddress = (id: string, number: number) => `/api/documents/${id}/files/${number}`
