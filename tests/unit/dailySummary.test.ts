import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  calculateDailySummary,
  DailySummaryError,
} from '../../src/features/cashier/utils/dailySummary'
import type { Transaction } from '../../src/types/transaction'
import { getLocalDayBounds } from '../../src/utils/date'

const today = new Date(2026, 11, 25, 12)
const day = getLocalDayBounds(today)

function record(changes: Partial<Transaction> = {}): Transaction {
  return {
    id: 'test-transaction',
    amountReceived: 300000,
    changeGiven: 26000,
    transactionAmount: 274000,
    handedBy: 'Papa',
    createdAt: today.getTime(),
    updatedAt: today.getTime(),
    status: 'completed',
    cancelledAt: null,
    notes: null,
    ...changes,
  }
}

const zero = {
  transactionCount: 0,
  totalReceived: 0,
  totalChange: 0,
  totalSales: 0,
}

afterEach(() => vi.unstubAllEnvs())

describe('calculateDailySummary', () => {
  it('menghasilkan seluruh indikator nol ketika data kosong', () => {
    expect(calculateDailySummary([], day)).toEqual(zero)
  })

  it('menjumlah pembayaran, kembalian, dan penjualan beberapa transaksi', () => {
    const rows = [
      record(),
      record({
        id: 'second',
        amountReceived: 250000,
        changeGiven: 15000,
        transactionAmount: 235000,
        handedBy: 'Mama',
      }),
    ]

    expect(calculateDailySummary(rows, day)).toEqual({
      transactionCount: 2,
      totalReceived: 550000,
      totalChange: 41000,
      totalSales: 509000,
    })
  })

  it('menerima uang pas dan nama legacy yang belum dicatat', () => {
    expect(calculateDailySummary([
      record({ changeGiven: 0, transactionAmount: 300000, handedBy: null }),
    ], day)).toEqual({
      transactionCount: 1,
      totalReceived: 300000,
      totalChange: 0,
      totalSales: 300000,
    })
  })

  it('mengabaikan seluruh nominal dan jumlah transaksi yang dibatalkan', () => {
    expect(calculateDailySummary([
      record({ status: 'cancelled', cancelledAt: today.getTime() }),
    ], day)).toEqual(zero)
  })

  it('mengecualikan transaksi batal saat bercampur transaksi selesai', () => {
    expect(calculateDailySummary([
      record(),
      record({ id: 'cancelled', status: 'cancelled', cancelledAt: today.getTime() }),
    ], day)).toEqual({
      transactionCount: 1,
      totalReceived: 300000,
      totalChange: 26000,
      totalSales: 274000,
    })
  })

  it.each([
    ['sebelum awal hari', day.start - 1, 0],
    ['tepat awal hari', day.start, 1],
    ['milidetik terakhir hari ini', day.end - 1, 1],
    ['tepat awal hari berikutnya', day.end, 0],
  ] as const)('memeriksa batas %s', (_label, createdAt, count) => {
    expect(calculateDailySummary([record({ createdAt })], day).transactionCount)
      .toBe(count)
  })

  it('mengelompokkan transaksi menurut createdAt meskipun diedit hari ini', () => {
    expect(calculateDailySummary([
      record({ createdAt: day.start - 1, updatedAt: today.getTime() }),
    ], day)).toEqual(zero)
  })

  it('mempertahankan data dan urutan transaksi sumber', () => {
    const rows = [record({ id: 'b' }), record({ id: 'a' })]
    const before = structuredClone(rows)
    calculateDailySummary(rows, day)
    expect(rows).toEqual(before)
  })

  it('menghitung tepat sampai batas integer aman', () => {
    expect(calculateDailySummary([
      record({
        amountReceived: Number.MAX_SAFE_INTEGER - 1,
        changeGiven: 0,
        transactionAmount: Number.MAX_SAFE_INTEGER - 1,
      }),
      record({ id: 'second', amountReceived: 1, changeGiven: 0, transactionAmount: 1 }),
    ], day)).toEqual({
      transactionCount: 2,
      totalReceived: Number.MAX_SAFE_INTEGER,
      totalChange: 0,
      totalSales: Number.MAX_SAFE_INTEGER,
    })
  })

  it('menolak total yang melampaui integer aman tanpa mengubah record', () => {
    const rows = [
      record({
        amountReceived: Number.MAX_SAFE_INTEGER,
        changeGiven: Number.MAX_SAFE_INTEGER - 1,
        transactionAmount: 1,
      }),
      record({ id: 'second', amountReceived: 1, changeGiven: 0, transactionAmount: 1 }),
    ]
    const before = structuredClone(rows)
    expect(() => calculateDailySummary(rows, day))
      .toThrow('Total harian melebihi batas nominal yang dapat dihitung dengan tepat.')
    expect(rows).toEqual(before)
  })

  it.each([
    { amountReceived: 0 },
    { amountReceived: -1 },
    { amountReceived: Number.MAX_SAFE_INTEGER + 1 },
    { changeGiven: -1 },
    { changeGiven: 0.5 },
    { changeGiven: 300000 },
    { transactionAmount: 1 },
    { transactionAmount: Number.NaN },
  ])('menolak nominal atau harga asli yang rusak: %j', (changes) => {
    expect(() => calculateDailySummary([record(changes)], day))
      .toThrow(DailySummaryError)
  })

  it.each([Number.NaN, Number.POSITIVE_INFINITY, 100.5])(
    'menolak timestamp tidak valid %s',
    (createdAt) => {
      expect(() => calculateDailySummary([record({ createdAt })], day))
        .toThrow('Ada waktu transaksi yang tidak valid.')
    },
  )

  it.each([
    { start: 1000, end: 1000 },
    { start: 1001, end: 1000 },
    { start: Number.NaN, end: 1000 },
    { start: 0, end: Number.POSITIVE_INFINITY },
    { start: 0.5, end: 1000 },
  ])('menolak rentang ringkasan tidak valid %j', (range) => {
    expect(() => calculateDailySummary([], range)).toThrow(DailySummaryError)
  })
})

describe('getLocalDayBounds', () => {
  it('menggunakan awal hari lokal dan awal hari kalender berikutnya', () => {
    const result = getLocalDayBounds(today)
    expect(result).toEqual({
      start: new Date(2026, 11, 25).getTime(),
      end: new Date(2026, 11, 26).getTime(),
    })
    expect(today.getHours()).toBe(12)
  })

  it.each([
    [new Date(2026, 11, 31, 23), new Date(2027, 0, 1)],
    [new Date(2028, 1, 28, 12), new Date(2028, 1, 29)],
    [new Date(2028, 1, 29, 12), new Date(2028, 2, 1)],
  ])('menangani pergantian kalender dari %s', (date, next) => {
    expect(getLocalDayBounds(date).end).toBe(next.getTime())
  })

  it('menolak tanggal yang tidak valid', () => {
    expect(() => getLocalDayBounds(new Date(Number.NaN))).toThrow(RangeError)
  })

  it.each([
    ['Asia/Jakarta', 7],
    ['Asia/Makassar', 8],
    ['Asia/Jayapura', 9],
  ] as const)('mengikuti zona perangkat %s', (zone, offset) => {
    vi.stubEnv('TZ', zone)
    const result = getLocalDayBounds(new Date('2026-12-25T10:00:00Z'))
    expect(result.start).toBe(Date.UTC(2026, 11, 25) - offset * 3600000)
    expect(result.end).toBe(Date.UTC(2026, 11, 26) - offset * 3600000)
  })

  it.each([
    [2, 8, 23],
    [10, 1, 25],
  ])('mencakup hari DST bulan %s tanggal %s selama %s jam', (month, date, hours) => {
    vi.stubEnv('TZ', 'America/New_York')
    const bounds = getLocalDayBounds(new Date(2026, month, date, 12))
    expect(bounds.end - bounds.start).toBe(hours * 3600000)

    const rows = [
      record({ id: 'before', createdAt: bounds.start - 1 }),
      record({ id: 'first', createdAt: bounds.start }),
      record({ id: 'last', createdAt: bounds.end - 1 }),
      record({ id: 'after', createdAt: bounds.end }),
    ]
    expect(calculateDailySummary(rows, bounds).transactionCount).toBe(2)
  })
})
