import { describe, expect, it } from 'vitest'
import {
  BackupValidationError, MAX_BACKUP_BYTES, parseBackup, serializeBackup, validateBackup,
} from '../../src/features/settings/utils/backupFormat'
import { makeBackup, makeTransaction } from '../fixtures/backup'

describe('format backup JSON', () => {
  it('melakukan round-trip seluruh field tanpa mengubah ID, catatan, atau timestamp', () => {
    const record = makeTransaction({ notes: '  Catatan\n"Indonesia" <teks>  ', handedBy: 'Isma' })
    const before = structuredClone(record)
    const content = serializeBackup([record], '2026-12-25T19:00:00+07:00')
    const parsed = parseBackup(content)
    expect(parsed.data.transactions).toEqual([record])
    expect(parsed.data.backupVersion).toBe(2)
    expect(parsed.data.exportedAt).toBe('2026-12-25T19:00:00+07:00')
    expect(record).toEqual(before)
  })

  it('menerima backup kosong', () => {
    expect(parseBackup(serializeBackup([])).data.transactions).toEqual([])
  })

  it('menerima UTF-8 BOM pada file', () => {
    expect(parseBackup('\uFEFF' + JSON.stringify(makeBackup())).data.transactions).toHaveLength(1)
  })

  it('memigrasikan nama yang belum ada pada versi 1 menjadi null', () => {
    const legacy = { ...makeTransaction() } as Record<string, unknown>
    delete legacy.handedBy
    const result = validateBackup({ ...makeBackup(), backupVersion: 1, transactions: [legacy] })
    expect(result.sourceVersion).toBe(1)
    expect(result.data.backupVersion).toBe(2)
    expect(result.data.transactions[0]).toEqual({ ...makeTransaction(), handedBy: null })
  })

  it('mempertahankan nama legacy null saat diekspor lagi ke versi 2', () => {
    expect(parseBackup(serializeBackup([makeTransaction({ handedBy: null })]))
      .data.transactions[0].handedBy).toBeNull()
  })

  it('mempertahankan transaksi batal serta data di luar masa magang', () => {
    const time = new Date(2026, 11, 24).getTime()
    const record = makeTransaction({
      createdAt: time, updatedAt: time + 1000, cancelledAt: time + 1000, status: 'cancelled',
    })
    expect(parseBackup(serializeBackup([record])).data.transactions).toEqual([record])
  })

  it.each([1, 2])('menerima format versi %s dengan array metadata kosong atau belum tersedia', (version) => {
    const value = { ...makeBackup(), backupVersion: version } as Record<string, unknown>
    delete value.settings
    delete value.transactionLogs
    expect(validateBackup(value).data).toMatchObject({ settings: [], transactionLogs: [] })
  })

  it.each(['', '{', 'undefined', '<html>error</html>'])('menolak JSON rusak %s', (text) => {
    expect(() => parseBackup(text)).toThrow(BackupValidationError)
  })

  it.each([
    null, [], 123,
    { ...makeBackup(), appName: 'OtherApp' },
    { ...makeBackup(), backupVersion: 3 },
    { ...makeBackup(), backupVersion: '2' },
    { ...makeBackup(), exportedAt: 'bukan tanggal' },
    { ...makeBackup(), exportedAt: '2026-02-30T12:00:00.000Z' },
    { ...makeBackup(), exportedAt: '2026-12-25T24:00:00.000Z' },
    { ...makeBackup(), transactions: {} },
    { ...makeBackup(), settings: [{}] },
    { ...makeBackup(), transactionLogs: [{}] },
    { ...makeBackup(), settings: null },
    { ...makeBackup(), futureTable: [] },
  ])('menolak identitas, versi, atau struktur tidak valid: %j', (value) => {
    expect(() => validateBackup(value)).toThrow(BackupValidationError)
  })

  it.each([
    { id: '' }, { id: 123 }, { handedBy: 'Nama lain' },
    { amountReceived: 0 }, { amountReceived: '300000' },
    { amountReceived: -1 }, { amountReceived: 100.5 },
    { amountReceived: Number.MAX_SAFE_INTEGER + 1 },
    { changeGiven: -1 }, { changeGiven: 0.5 }, { changeGiven: 300000 },
    { transactionAmount: 1 }, { notes: 123 }, { status: 'pending' },
    { createdAt: null }, { createdAt: Number.NaN }, { createdAt: 100.5 },
    { createdAt: Number.MAX_SAFE_INTEGER }, { updatedAt: 0 },
    { status: 'completed', cancelledAt: makeTransaction().createdAt },
    { status: 'cancelled', cancelledAt: null },
    { status: 'cancelled', cancelledAt: makeTransaction().createdAt - 1 },
    { status: 'cancelled', cancelledAt: makeTransaction().updatedAt + 1 },
    { unknownField: 'future data' },
  ])('menolak record tidak valid: %j', (changes) => {
    expect(() => validateBackup({ ...makeBackup(), transactions: [{ ...makeTransaction(), ...changes }] }))
      .toThrow(BackupValidationError)
  })

  it('menolak nama yang hilang pada versi 2 tanpa menebak nama', () => {
    const record = { ...makeTransaction() } as Record<string, unknown>
    delete record.handedBy
    expect(() => validateBackup({ ...makeBackup(), transactions: [record] }))
      .toThrow('nama tidak dikenali')
  })

  it('menolak record non-objek', () => {
    expect(() => validateBackup({ ...makeBackup(), transactions: [null] })).toThrow(BackupValidationError)
  })

  it('menolak ID yang muncul dua kali dalam satu file', () => {
    expect(() => validateBackup(makeBackup([makeTransaction(), makeTransaction()])))
      .toThrow('ID transaksi duplikat')
  })

  it('menerima uang pas dan batas integer aman per record', () => {
    const record = makeTransaction({ amountReceived: Number.MAX_SAFE_INTEGER, changeGiven: 0,
      transactionAmount: Number.MAX_SAFE_INTEGER })
    expect(validateBackup(makeBackup([record])).data.transactions).toEqual([record])
  })

  it('menolak file melebihi batas ukuran sebelum JSON diproses', () => {
    expect(() => parseBackup(' '.repeat(MAX_BACKUP_BYTES + 1))).toThrow('maksimal 10 MB')
  })
})
