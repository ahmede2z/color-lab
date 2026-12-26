/** Why a backup was made. */
export const backupReasons = ['manual', 'before-update', 'before-restore'] as const
export type BackupReason = (typeof backupReasons)[number]

export type Backup = { name: string; createdAt: string; reason: BackupReason; formatVersion: number; files: number; bytes: number }

/** Backups are newest first. `damaged` names the folders that are not readable backups. */
export type BackupList = { backups: Backup[]; damaged: string[]; folder: string }
