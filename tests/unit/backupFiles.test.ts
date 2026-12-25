// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest'
import { downloadBackup, readBackupFile } from '../../src/features/settings/utils/backupFiles'
import { MAX_BACKUP_BYTES } from '../../src/features/settings/utils/backupFormat'

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('backupFiles', () => {
  it('membaca file UTF-8 sebagai teks tanpa mengubah isinya', async () => {
    const text = '{"catatan":"Tunai – café"}'
    expect(await readBackupFile(new File([text], 'backup.json', { type: 'application/json' }))).toBe(text)
  })

  it('menolak file terlalu besar sebelum FileReader membaca isinya', async () => {
    const reader = vi.spyOn(FileReader.prototype, 'readAsText')
    await expect(readBackupFile(new File(['x'.repeat(MAX_BACKUP_BYTES + 1)], 'large.json')))
      .rejects.toThrow('maksimal 10 MB')
    expect(reader).not.toHaveBeenCalled()
  })

  it('meneruskan kegagalan baca sebagai pesan yang dapat ditampilkan', async () => {
    vi.spyOn(FileReader.prototype, 'readAsText').mockImplementation(function (this: FileReader) {
      this.dispatchEvent(new ProgressEvent('error'))
    })
    await expect(readBackupFile(new File(['{}'], 'backup.json'))).rejects.toThrow('File tidak dapat dibaca')
  })

  it('menangani pembacaan file yang dibatalkan', async () => {
    vi.spyOn(FileReader.prototype, 'readAsText').mockImplementation(function (this: FileReader) {
      this.dispatchEvent(new ProgressEvent('abort'))
    })
    await expect(readBackupFile(new File(['{}'], 'backup.json'))).rejects.toThrow('dibatalkan')
  })

  it('menyiapkan unduhan JSON dan melepas link serta URL sementara', () => {
    vi.useFakeTimers()
    const create = vi.fn(() => 'blob:backup-test')
    const revoke = vi.fn()
    vi.stubGlobal('URL', class extends URL {
      static createObjectURL = create
      static revokeObjectURL = revoke
    })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toBe('backup.json')
      expect(this.href).toBe('blob:backup-test')
      expect(document.body.contains(this)).toBe(true)
    })
    downloadBackup('backup.json', '{"appName":"QuickCash"}')
    expect(click).toHaveBeenCalledTimes(1)
    expect(create.mock.calls[0]).toBeDefined()
    expect(document.querySelector('a[download]')).toBeNull()
    expect(revoke).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1000)
    expect(revoke).toHaveBeenCalledWith('blob:backup-test')
  })

  it('tetap membersihkan link dan URL jika browser menolak unduhan', () => {
    vi.useFakeTimers()
    const revoke = vi.fn()
    vi.stubGlobal('URL', class extends URL {
      static createObjectURL = vi.fn(() => 'blob:failed-download')
      static revokeObjectURL = revoke
    })
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => { throw new Error('Unduhan ditolak') })
    expect(() => downloadBackup('backup.json', '{}')).toThrow('Unduhan ditolak')
    expect(document.querySelector('a[download]')).toBeNull()
    vi.advanceTimersByTime(1000)
    expect(revoke).toHaveBeenCalledWith('blob:failed-download')
  })
})
