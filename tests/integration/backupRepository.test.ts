import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { QuickCashDatabase } from '../../src/database/db'
import { createBackupRepository, RestorePreviewChangedError } from '../../src/database/repositories/backupRepository'
import { parseBackup, type BackupDocument } from '../../src/features/settings/utils/backupFormat'
import { makeBackup, makeTransaction } from '../fixtures/backup'

let database: QuickCashDatabase
let repository: ReturnType<typeof createBackupRepository>

beforeEach(() => {
  database = new QuickCashDatabase(`QuickCash-backup-test-${globalThis.crypto.randomUUID()}`)
  repository = createBackupRepository(database)
})

afterEach(async () => {
  vi.restoreAllMocks()
  vi.useRealTimers()
  await database.delete()
})

describe('backupRepository', () => {
  it('mengekspor semua status dan tanggal tanpa mengubah database', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 25, 12))
    const time = makeTransaction().createdAt
    const records = [
      makeTransaction(),
      makeTransaction({ id: 'cancelled', status: 'cancelled', cancelledAt: time + 1000, updatedAt: time + 1000 }),
      makeTransaction({ id: 'outside', createdAt: time - 86400000, updatedAt: time - 86400000 }),
    ]
    await database.transactions.bulkAdd(records)
    const file = await repository.exportBackup()
    expect(file.filename).toBe('QuickCash_Backup_2026-12-25.json')
    expect(file.transactionCount).toBe(3)
    expect(parseBackup(file.content).data.transactions).toEqual(expect.arrayContaining(records))
    expect(await database.transactions.count()).toBe(3)
  })

  it('mengekspor database kosong sebagai backup valid', async () => {
    const file = await repository.exportBackup()
    expect(parseBackup(file.content).data.transactions).toEqual([])
  })

  it('menghitung pratinjau tanpa menulis data', async () => {
    const summary = await repository.previewRestore(makeBackup())
    expect(summary).toMatchObject({ totalCount: 1, newCount: 1, duplicateCount: 0, conflictCount: 0 })
    expect(await database.transactions.count()).toBe(0)
  })

  it('menambahkan transaksi sambil mempertahankan semua field dan record lokal lain', async () => {
    const local = makeTransaction({ id: 'local-only' })
    const incoming = makeTransaction()
    await database.transactions.add(local)
    const backup = makeBackup([incoming])
    const preview = await repository.previewRestore(backup)
    const result = await repository.restoreBackup(backup, preview)
    expect(result.newCount).toBe(1)
    expect(await database.transactions.get(local.id)).toEqual(local)
    expect(await database.transactions.get(incoming.id)).toEqual(incoming)
  })

  it('tidak menggandakan ID saat backup yang sama dipulihkan kembali', async () => {
    const backup = makeBackup()
    await repository.restoreBackup(backup, await repository.previewRestore(backup))
    const preview = await repository.previewRestore(backup)
    expect(preview).toMatchObject({ newCount: 0, duplicateCount: 1, conflictCount: 0 })
    await repository.restoreBackup(backup, preview)
    expect(await database.transactions.count()).toBe(1)
  })

  it('melewati konflik serta tidak mengaktifkan kembali transaksi lokal yang dibatalkan', async () => {
    const incoming = makeTransaction()
    const local = makeTransaction({ status: 'cancelled', cancelledAt: incoming.createdAt + 1000,
      updatedAt: incoming.createdAt + 1000 })
    await database.transactions.add(local)
    const backup = makeBackup([incoming, makeTransaction({ id: 'new' })])
    const preview = await repository.previewRestore(backup)
    expect(preview).toMatchObject({ newCount: 1, conflictCount: 1, duplicateCount: 0 })
    await repository.restoreBackup(backup, preview)
    expect(await database.transactions.get(local.id)).toEqual(local)
    expect(await database.transactions.count()).toBe(2)
  })

  it('memulihkan status batal, data legacy, dan tanggal di luar magang tanpa penyesuaian waktu', async () => {
    const time = new Date(2026, 11, 24).getTime()
    const record = makeTransaction({ createdAt: time, updatedAt: time + 1, cancelledAt: time + 1,
      status: 'cancelled', handedBy: null })
    const backup = makeBackup([record])
    const preview = await repository.previewRestore(backup)
    expect(preview).toMatchObject({ cancelledCount: 1, completedCount: 0, outsidePeriodCount: 1 })
    await repository.restoreBackup(backup, preview)
    expect(await database.transactions.get(record.id)).toEqual(record)
  })

  it('mendukung migrasi nama versi 1 saat di-preview', async () => {
    const legacy = { ...makeTransaction() } as Record<string, unknown>
    delete legacy.handedBy
    const parsed = parseBackup(JSON.stringify({ ...makeBackup(), backupVersion: 1, transactions: [legacy] }))
    const preview = await repository.previewRestore(parsed.data)
    await repository.restoreBackup(parsed.data, preview)
    expect((await database.transactions.toArray())[0].handedBy).toBeNull()
  })

  it('menolak backup tidak valid sebelum menulis apa pun', async () => {
    const local = makeTransaction({ id: 'local' })
    await database.transactions.add(local)
    const backup = { ...makeBackup(), transactions: [makeTransaction(), { ...makeTransaction({ id: 'bad' }), transactionAmount: 1 }] }
    await expect(repository.restoreBackup(backup, {
      totalCount: 2, newCount: 2, duplicateCount: 0, conflictCount: 0,
      completedCount: 2, cancelledCount: 0, outsidePeriodCount: 0,
    })).rejects.toThrow('nominal atau harga asli')
    expect(await database.transactions.toArray()).toEqual([local])
  })

  it('menghentikan restore jika data berubah setelah pratinjau', async () => {
    const backup = makeBackup([makeTransaction(), makeTransaction({ id: 'new-second' })])
    const preview = await repository.previewRestore(backup)
    await database.transactions.add(backup.transactions[0])
    await expect(repository.restoreBackup(backup, preview)).rejects.toBeInstanceOf(RestorePreviewChangedError)
    expect(await database.transactions.get('new-second')).toBeUndefined()
    const refreshed = await repository.previewRestore(backup)
    await repository.restoreBackup(backup, refreshed)
    expect(await database.transactions.count()).toBe(2)
  })

  it('melakukan rollback jika bulkAdd gagal setelah sebagian record ditulis', async () => {
    const local = makeTransaction({ id: 'local' })
    await database.transactions.add(local)
    const backup = makeBackup([makeTransaction(), makeTransaction({ id: 'second' })])
    const preview = await repository.previewRestore(backup)
    // Hook error pada record kedua menyebabkan operasi pertama juga dibatalkan.
    database.transactions.hook('creating', (_key, record) => {
      if (record.id === 'second') throw new Error('Simulasi kegagalan tulis')
    })
    await expect(repository.restoreBackup(backup, preview)).rejects.toThrow()
    expect(await database.transactions.toArray()).toEqual([local])
  })

  it('meneruskan kegagalan baca atau tulis tanpa mengubah record', async () => {
    const local = makeTransaction({ id: 'local' })
    await database.transactions.add(local)
    const backup = makeBackup()
    const preview = await repository.previewRestore(backup)
    const error = new Error('Simulasi penyimpanan penuh')
    vi.spyOn(database.transactions, 'bulkAdd').mockRejectedValueOnce(error)
    await expect(repository.restoreBackup(backup, preview)).rejects.toBe(error)
    expect(await database.transactions.toArray()).toEqual([local])
  })

  it('mengembalikan seluruh penambahan ketika transaksi database gagal setelah restore', async () => {
    const local = makeTransaction({ id: 'local' })
    await database.transactions.add(local)
    const backup = makeBackup([makeTransaction(), makeTransaction({ id: 'second' })])
    const preview = await repository.previewRestore(backup)
    const failure = new Error('Simulasi kegagalan setelah penulisan')
    await expect(database.transaction('rw', database.transactions, async () => {
      await repository.restoreBackup(backup, preview)
      expect(await database.transactions.count()).toBe(3)
      throw failure
    })).rejects.toBe(failure)
    expect(await database.transactions.toArray()).toEqual([local])
  })

  it('mengembalikan kegagalan ekspor jika database tidak dapat dibaca', async () => {
    const error = new Error('Simulasi gagal baca')
    vi.spyOn(database.transactions, 'toArray').mockRejectedValueOnce(error)
    await expect(repository.exportBackup()).rejects.toBe(error)
  })

  it('menolak penambahan bagian data yang belum didukung tanpa mengabaikannya', async () => {
    const value = { ...makeBackup(), settings: [{ key: 'future' }] } as unknown as BackupDocument
    await expect(repository.previewRestore(value)).rejects.toThrow('belum didukung')
    expect(await database.transactions.count()).toBe(0)
  })

  it('menjaga data konsisten untuk dua restore bersamaan dengan pratinjau yang sama', async () => {
    const backup = makeBackup()
    const preview = await repository.previewRestore(backup)
    const results = await Promise.allSettled([
      repository.restoreBackup(backup, preview), repository.restoreBackup(backup, preview),
    ])
    expect(results.filter((item) => item.status === 'fulfilled')).toHaveLength(1)
    const rejected = results.find((item) => item.status === 'rejected')
    expect(rejected?.reason).toBeInstanceOf(RestorePreviewChangedError)
    expect(await database.transactions.count()).toBe(1)
  })
})
