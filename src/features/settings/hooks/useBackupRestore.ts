import { useRef, useState } from 'react'
import { useUpdateBlocker } from '../../../pwa/updateBlockers'
import {
  backupRepository, RestorePreviewChangedError, type RestoreSummary,
} from '../../../database/repositories/backupRepository'
import { BackupValidationError, parseBackup, type ParsedBackup } from '../utils/backupFormat'
import { downloadBackup, readBackupFile } from '../utils/backupFiles'

interface RestorePreview {
  filename: string
  parsed: ParsedBackup
  summary: RestoreSummary
}

export function useBackupRestore(repository = backupRepository) {
  const [operation, setOperation] = useState<'backup' | 'read' | 'restore' | null>(null)
  const [preview, setPreview] = useState<RestorePreview | null>(null)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const busyLock = useRef(false)
  useUpdateBlocker(operation !== null || preview !== null)

  function failure(error: unknown, fallback: string) {
    setFeedback({ type: 'error', message: error instanceof BackupValidationError ? error.message : fallback })
  }

  async function exportBackup() {
    if (busyLock.current) return
    busyLock.current = true
    setOperation('backup')
    setFeedback(null)
    try {
      const backup = await repository.exportBackup()
      downloadBackup(backup.filename, backup.content)
      setFeedback({
        type: 'success',
        message: `File backup ${backup.transactionCount} transaksi siap diunduh. Pastikan file tersimpan di Unduhan atau Files.`,
      })
    } catch (error) {
      failure(error, 'Backup belum dapat dibuat atau diunduh. Silakan coba lagi.')
    } finally {
      busyLock.current = false
      setOperation(null)
    }
  }

  async function selectFile(file: File) {
    if (busyLock.current) return
    busyLock.current = true
    setOperation('read')
    setPreview(null)
    setFeedback(null)
    try {
      const parsed = parseBackup(await readBackupFile(file))
      const summary = await repository.previewRestore(parsed.data)
      setPreview({ filename: file.name, parsed, summary })
    } catch (error) {
      failure(error, 'Backup belum dapat diperiksa. Silakan pilih file kembali.')
    } finally {
      busyLock.current = false
      setOperation(null)
    }
  }

  function cancelPreview() {
    if (busyLock.current) return
    setPreview(null)
    setFeedback(null)
  }

  async function confirmRestore() {
    if (busyLock.current || !preview || preview.summary.newCount === 0) return
    busyLock.current = true
    setOperation('restore')
    setFeedback(null)
    try {
      const result = await repository.restoreBackup(preview.parsed.data, preview.summary)
      setPreview(null)
      setFeedback({
        type: 'success',
        message: `Restore selesai. ${result.newCount} transaksi ditambahkan; ${result.duplicateCount} duplikat dan ${result.conflictCount} konflik dilewati.`,
      })
    } catch (error) {
      if (error instanceof RestorePreviewChangedError) {
        setPreview({ ...preview, summary: error.summary })
        setFeedback({ type: 'error', message: error.message })
      } else {
        failure(error, 'Restore belum berhasil. Data perangkat tetap utuh; silakan coba lagi.')
      }
    } finally {
      busyLock.current = false
      setOperation(null)
    }
  }

  return { operation, preview, feedback, exportBackup, selectFile, cancelPreview, confirmRestore }
}
