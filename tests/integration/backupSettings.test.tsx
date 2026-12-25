// @vitest-environment jsdom

import 'fake-indexeddb/auto'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../src/App'
import { db } from '../../src/database/db'
import { backupRepository, type RestoreSummary } from '../../src/database/repositories/backupRepository'
import DailySummaryCard from '../../src/features/cashier/components/DailySummaryCard'
import SettingsPage from '../../src/features/settings/SettingsPage'
import { readBackupFile } from '../../src/features/settings/utils/backupFiles'
import { MAX_BACKUP_BYTES, parseBackup } from '../../src/features/settings/utils/backupFormat'
import { makeBackup, makeTransaction } from '../fixtures/backup'

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 25, 12))
  await db.open()
})

afterEach(async () => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  window.history.replaceState({}, '', '/')
  await db.delete()
})

function renderSettings() {
  return render(<SettingsPage />, { reactStrictMode: true })
}

function choose(value: unknown, filename = 'QuickCash_Backup.json') {
  const text = typeof value === 'string' ? value : JSON.stringify(value)
  const file = new File([text], filename, { type: 'application/json' })
  fireEvent.change(screen.getByLabelText('Pilih file backup JSON'), { target: { files: [file] } })
}

function expectCount(label: string, value: number) {
  const term = screen.getByText(label, { selector: 'dt' })
  expect(term.parentElement?.querySelector('dd')?.textContent).toBe(String(value))
}

function setupDownloads() {
  const blobs: Blob[] = []
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL(value: Blob | MediaSource) {
      blobs.push(value as Blob)
      return 'blob:quickcash-backup'
    }
    static revokeObjectURL = vi.fn()
  })
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  return { blobs, click }
}

describe('Pengaturan backup dan restore', () => {
  it('mengunduh JSON lengkap tanpa mengubah transaksi perangkat', async () => {
    const time = makeTransaction().createdAt
    const records = [
      makeTransaction(),
      makeTransaction({ id: 'cancelled', status: 'cancelled', cancelledAt: time + 1, updatedAt: time + 1 }),
      makeTransaction({ id: 'outside', createdAt: time - 86400000, updatedAt: time - 86400000 }),
    ]
    await db.transactions.bulkAdd(records)
    const { blobs, click } = setupDownloads()
    renderSettings()
    fireEvent.click(screen.getByRole('button', { name: 'Unduh backup JSON' }))
    await screen.findByText(/File backup 3 transaksi siap diunduh/)
    expect(click).toHaveBeenCalledTimes(1)
    const parsed = parseBackup(await readBackupFile(new File([blobs[0]], 'download.json')))
    expect(parsed.data.transactions).toEqual(expect.arrayContaining(records))
    expect(parsed.data.transactions).toHaveLength(3)
    expect(await db.transactions.count()).toBe(3)
  })

  it('hanya menulis data setelah pratinjau dikonfirmasi', async () => {
    renderSettings()
    choose(makeBackup())
    await screen.findByRole('heading', { name: 'Pratinjau restore' })
    expectCount('Akan ditambahkan', 1)
    expect(await db.transactions.count()).toBe(0)
    fireEvent.click(screen.getByRole('button', { name: 'Konfirmasi restore' }))
    await screen.findByText(/Restore selesai. 1 transaksi ditambahkan/)
    expect(await db.transactions.get(makeTransaction().id)).toEqual(makeTransaction())
    expect(screen.queryByRole('heading', { name: 'Pratinjau restore' })).toBeNull()
  })

  it('menampilkan duplikat dan konflik lalu mempertahankan catatan lokal', async () => {
    const time = makeTransaction().createdAt
    const duplicate = makeTransaction()
    const localConflict = makeTransaction({ id: 'conflict', status: 'cancelled', cancelledAt: time + 1, updatedAt: time + 1 })
    await db.transactions.bulkAdd([duplicate, localConflict])
    const backup = makeBackup([duplicate, makeTransaction({ id: 'conflict' }), makeTransaction({ id: 'new' })])
    renderSettings()
    choose(backup)
    await screen.findByRole('heading', { name: 'Pratinjau restore' })
    expectCount('Akan ditambahkan', 1)
    expectCount('Duplikat dilewati', 1)
    expectCount('Konflik dilewati', 1)
    fireEvent.click(screen.getByRole('button', { name: 'Konfirmasi restore' }))
    await screen.findByText(/Restore selesai. 1 transaksi ditambahkan; 1 duplikat dan 1 konflik dilewati/)
    expect(await db.transactions.get('conflict')).toEqual(localConflict)
    expect(await db.transactions.count()).toBe(3)
    choose(backup)
    await screen.findByRole('heading', { name: 'Pratinjau restore' })
    expectCount('Akan ditambahkan', 0)
    expect(screen.getByRole('button', { name: 'Konfirmasi restore' }).matches(':disabled')).toBe(true)
    expect(await db.transactions.count()).toBe(3)
  })

  it('membatalkan pratinjau tanpa menulis dan dapat memilih file yang sama kembali', async () => {
    renderSettings()
    choose(makeBackup())
    await screen.findByRole('heading', { name: 'Pratinjau restore' })
    fireEvent.click(screen.getByRole('button', { name: 'Batal' }))
    expect(await db.transactions.count()).toBe(0)
    expect(screen.queryByRole('button', { name: 'Konfirmasi restore' })).toBeNull()
    choose(makeBackup())
    await screen.findByRole('heading', { name: 'Pratinjau restore' })
    expectCount('Akan ditambahkan', 1)
  })

  it('menghapus pratinjau lama ketika file berikutnya rusak', async () => {
    const local = makeTransaction({ id: 'local' })
    await db.transactions.add(local)
    renderSettings()
    choose(makeBackup())
    await screen.findByRole('heading', { name: 'Pratinjau restore' })
    choose('{broken json', 'rusak.json')
    expect((await screen.findByRole('alert')).textContent).toContain('File JSON rusak')
    expect(screen.queryByRole('button', { name: 'Konfirmasi restore' })).toBeNull()
    expect(await db.transactions.toArray()).toEqual([local])
  })

  it('mempertahankan data dan pratinjau saat gagal lalu dapat mencoba kembali', async () => {
    const restore = vi.spyOn(backupRepository, 'restoreBackup').mockRejectedValueOnce(new Error('Penyimpanan penuh'))
    renderSettings()
    choose(makeBackup())
    await screen.findByRole('heading', { name: 'Pratinjau restore' })
    fireEvent.click(screen.getByRole('button', { name: 'Konfirmasi restore' }))
    expect((await screen.findByRole('alert')).textContent).toContain('Data perangkat tetap utuh')
    expect(await db.transactions.count()).toBe(0)
    expect(screen.getByRole('heading', { name: 'Pratinjau restore' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Konfirmasi restore' }))
    await screen.findByText(/Restore selesai. 1 transaksi ditambahkan/)
    expect(restore).toHaveBeenCalledTimes(2)
    expect(await db.transactions.count()).toBe(1)
  })

  it('mengunci semua kontrol selama restore dan mengabaikan klik berulang', async () => {
    const persistRestore = backupRepository.restoreBackup
    let resolveRestore!: (summary: RestoreSummary) => void
    const restore = vi.spyOn(backupRepository, 'restoreBackup').mockReturnValueOnce(
      new Promise((resolve) => { resolveRestore = resolve }),
    )
    const backup = makeBackup()
    renderSettings()
    choose(backup)
    await screen.findByRole('heading', { name: 'Pratinjau restore' })
    const confirm = screen.getByRole('button', { name: 'Konfirmasi restore' })
    fireEvent.click(confirm)
    fireEvent.click(confirm)
    expect(restore).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Batal' }).matches(':disabled')).toBe(true)
    expect(screen.getByRole('button', { name: 'Unduh backup JSON' }).matches(':disabled')).toBe(true)
    expect(screen.getByLabelText('Pilih file backup JSON').matches(':disabled')).toBe(true)
    await act(async () => {
      const summary = await backupRepository.previewRestore(backup)
      resolveRestore(await persistRestore(backup, summary))
    })
    await screen.findByText(/Restore selesai. 1 transaksi ditambahkan/)
    expect(await db.transactions.count()).toBe(1)
  })

  it('meminta konfirmasi ulang jika data lokal berubah setelah pratinjau', async () => {
    const backup = makeBackup([makeTransaction(), makeTransaction({ id: 'second' })])
    renderSettings()
    choose(backup)
    await screen.findByRole('heading', { name: 'Pratinjau restore' })
    expectCount('Akan ditambahkan', 2)
    await db.transactions.add(backup.transactions[0])
    fireEvent.click(screen.getByRole('button', { name: 'Konfirmasi restore' }))
    expect((await screen.findByRole('alert')).textContent).toContain('Data perangkat berubah')
    expectCount('Akan ditambahkan', 1)
    expectCount('Duplikat dilewati', 1)
    expect(await db.transactions.get('second')).toBeUndefined()
    fireEvent.click(screen.getByRole('button', { name: 'Konfirmasi restore' }))
    await screen.findByText(/Restore selesai. 1 transaksi ditambahkan/)
    expect(await db.transactions.count()).toBe(2)
  })

  it('menolak file terlalu besar tanpa mengubah database', async () => {
    renderSettings()
    const file = new File([' '.repeat(MAX_BACKUP_BYTES + 1)], 'large.json')
    fireEvent.change(screen.getByLabelText('Pilih file backup JSON'), { target: { files: [file] } })
    expect((await screen.findByRole('alert')).textContent).toContain('maksimal 10 MB')
    expect(await db.transactions.count()).toBe(0)
  })

  it('memperbarui ringkasan Kasir setelah restore berhasil', async () => {
    render(<><SettingsPage /><DailySummaryCard /></>)
    await waitFor(() => expectCount('Transaksi', 0))
    choose(makeBackup())
    await screen.findByRole('heading', { name: 'Pratinjau restore' })
    fireEvent.click(screen.getByRole('button', { name: 'Konfirmasi restore' }))
    await screen.findByText(/Restore selesai. 1 transaksi ditambahkan/)
    await waitFor(() => expectCount('Transaksi', 1))
  })

  it('memulihkan nama legacy tanpa menebak nama', async () => {
    const legacy = { ...makeTransaction() } as Record<string, unknown>
    delete legacy.handedBy
    renderSettings()
    choose({ ...makeBackup(), backupVersion: 1, transactions: [legacy] })
    await screen.findByText(/Backup versi 1:/)
    fireEvent.click(screen.getByRole('button', { name: 'Konfirmasi restore' }))
    await screen.findByText(/Restore selesai. 1 transaksi ditambahkan/)
    expect((await db.transactions.toArray())[0].handedBy).toBeNull()
    expect((await db.transactions.toArray())[0].createdAt).toBe(makeTransaction().createdAt)
  })

  it('menampilkan backup kosong tanpa menyediakan penambahan data', async () => {
    renderSettings()
    choose(makeBackup([]))
    await screen.findByRole('heading', { name: 'Pratinjau restore' })
    expectCount('Total dalam file', 0)
    expect(screen.getByRole('button', { name: 'Konfirmasi restore' }).matches(':disabled')).toBe(true)
    expect(screen.getByText('Tidak ada transaksi baru untuk ditambahkan.')).toBeTruthy()
  })

  it('menampilkan kegagalan backup dan mengizinkan percobaan ulang', async () => {
    setupDownloads()
    vi.spyOn(backupRepository, 'exportBackup').mockRejectedValueOnce(new Error('Gagal baca'))
    renderSettings()
    fireEvent.click(screen.getByRole('button', { name: 'Unduh backup JSON' }))
    expect((await screen.findByRole('alert')).textContent).toContain('Backup belum dapat dibuat')
    fireEvent.click(screen.getByRole('button', { name: 'Unduh backup JSON' }))
    await screen.findByText(/File backup 0 transaksi siap diunduh/)
  })

  it('dapat dibuka melalui ikon Pengaturan aplikasi', async () => {
    render(<App />)
    fireEvent.click(screen.getByRole('link', { name: 'Pengaturan' }))
    await screen.findByRole('heading', { name: 'Pengaturan', level: 1 })
    expect(screen.getByRole('button', { name: 'Unduh backup JSON' })).toBeTruthy()
  })
})
