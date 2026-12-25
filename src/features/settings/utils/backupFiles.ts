import { BackupValidationError, MAX_BACKUP_BYTES } from './backupFormat'

export function readBackupFile(file: File): Promise<string> {
  if (file.size > MAX_BACKUP_BYTES) {
    return Promise.reject(new BackupValidationError('Ukuran backup maksimal 10 MB.'))
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result)
      else reject(new BackupValidationError('File tidak dapat dibaca sebagai teks.'))
    }
    reader.onerror = () => reject(new BackupValidationError('File tidak dapat dibaca. Silakan pilih kembali.'))
    reader.onabort = () => reject(new BackupValidationError('Pembacaan file dibatalkan.'))
    reader.readAsText(file, 'UTF-8')
  })
}

export function downloadBackup(filename: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'application/json;charset=utf-8' }))
  const revoke = URL.revokeObjectURL.bind(URL)
  const link = document.createElement('a')
  try {
    link.href = url
    link.download = filename
    document.body.append(link)
    link.click()
  } finally {
    link.remove()
    // Beri browser waktu memulai unduhan sebelum melepas URL sementara.
    window.setTimeout(() => revoke(url), 1000)
  }
}
