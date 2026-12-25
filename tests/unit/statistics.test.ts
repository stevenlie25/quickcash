import { afterEach, describe, expect, it, vi } from 'vitest'
import { getInternshipBounds, getInternshipPeriodBounds, INTERNSHIP_PERIODS } from '../../src/constants/internship'
import { getDefaultStatisticsFilters, type StatisticsFilters } from '../../src/features/statistics/constants'
import { calculateStatistics, getStatisticsRange } from '../../src/features/statistics/utils/statistics'
import { DailySummaryError } from '../../src/features/cashier/utils/dailySummary'
import type { Transaction } from '../../src/types/transaction'

const now = new Date(2027, 1, 10, 12)

function range(period: StatisticsFilters['period'] = 'all', date = now) {
  const result = getStatisticsRange({ period }, date)
  if (!result.valid) throw new Error(result.error)
  return result
}

function record(changes: Partial<Transaction> = {}): Transaction {
  return {
    id: 'first', amountReceived: 300000, changeGiven: 26000, transactionAmount: 274000,
    handedBy: 'Papa', status: 'completed',
    createdAt: new Date(2026, 11, 25, 12).getTime(),
    updatedAt: now.getTime(), cancelledAt: null, notes: null, ...changes,
  }
}

afterEach(() => vi.unstubAllEnvs())

describe('periode magang', () => {
  it('menyediakan tiga bulan kalender dan seluruh masa magang', () => {
    expect(INTERNSHIP_PERIODS.map((item) => item.label))
      .toEqual(['Desember 2026', 'Januari 2027', 'Februari 2027', 'Selama magang'])
  })

  it.each([
    ['december', new Date(2026, 11, 25), new Date(2027, 0, 1), 7],
    ['january', new Date(2027, 0, 1), new Date(2027, 1, 1), 31],
    ['february', new Date(2027, 1, 1), new Date(2027, 1, 6), 5],
    ['all', new Date(2026, 11, 25), new Date(2027, 1, 6), 43],
  ] as const)('membatasi %s dengan %s sampai %s dan %s tanggal', (period, start, end, days) => {
    expect(getInternshipPeriodBounds(period)).toEqual({ start: start.getTime(), end: end.getTime() })
    const result = range(period)
    expect(result).toMatchObject({
      start: start.getTime(), end: end.getTime(),
      reportStart: start.getTime(), reportEnd: end.getTime(), hasStarted: true,
    })
    expect(calculateStatistics([], result).series).toHaveLength(days)
  })

  it.each([
    [new Date(2026, 11, 24), 'december'],
    [new Date(2026, 11, 25), 'december'],
    [new Date(2026, 11, 31, 23), 'december'],
    [new Date(2027, 0, 1), 'january'],
    [new Date(2027, 0, 31, 23), 'january'],
    [new Date(2027, 1, 1), 'february'],
    [new Date(2027, 1, 5, 23), 'february'],
    [new Date(2027, 1, 6), 'all'],
    [new Date(2028, 0, 1), 'all'],
  ] as const)('memilih periode awal yang sesuai pada %s', (date, period) => {
    expect(getDefaultStatisticsFilters(date)).toEqual({ period })
  })

  it('menandai Januari yang belum dimulai tanpa membuat tanggal nol', () => {
    const result = range('january', new Date(2026, 11, 25))
    expect(result.hasStarted).toBe(false)
    expect(result.start).toBe(result.end)
  })

  it('menandai seluruh masa magang belum dimulai sebelum 25 Desember', () => {
    expect(range('all', new Date(2026, 11, 24, 23, 59)).hasStarted).toBe(false)
  })

  it('hanya membentuk tanggal sampai hari ini pada periode aktif', () => {
    const result = range('january', new Date(2027, 0, 10, 15))
    expect(result.end).toBe(new Date(2027, 0, 11).getTime())
    expect(result.reportEnd).toBe(new Date(2027, 1, 1).getTime())
    expect(calculateStatistics([], result).series).toHaveLength(10)
  })

  it('hanya membentuk 25 Desember pada hari pertama', () => {
    expect(calculateStatistics([], range('all', new Date(2026, 11, 25))).series)
      .toHaveLength(1)
  })

  it('menghentikan grafik pada 5 Februari meskipun dibuka setelah magang', () => {
    const series = calculateStatistics([], range()).series
    expect(series).toHaveLength(43)
    expect(series[0].fullLabel).toBe('25 Desember 2026')
    expect(series.at(-1)?.fullLabel).toBe('5 Februari 2027')
  })

  it('menolak waktu perangkat tidak valid', () => {
    expect(getStatisticsRange({ period: 'all' }, new Date(Number.NaN)).valid).toBe(false)
  })

  it('menolak periode lama atau tidak dikenal', () => {
    expect(getStatisticsRange({ period: 'thisYear' } as unknown as StatisticsFilters, now).valid).toBe(false)
  })
})

describe('statistik sederhana', () => {
  it('menghasilkan hanya empat indikator serta grafik harian', () => {
    const result = calculateStatistics([
      record(),
      record({ id: 'second', amountReceived: 250000, changeGiven: 15000, transactionAmount: 235000 }),
    ], range())
    expect(Object.keys(result).sort()).toEqual([
      'series', 'totalChange', 'totalReceived', 'totalSales', 'transactionCount',
    ])
    expect(result).toMatchObject({
      transactionCount: 2, totalReceived: 550000, totalChange: 41000, totalSales: 509000,
    })
  })

  it('menghasilkan empat indikator nol bila belum ada transaksi', () => {
    const result = calculateStatistics([], range())
    expect(result).toMatchObject({
      transactionCount: 0, totalReceived: 0, totalChange: 0, totalSales: 0,
    })
    expect(result.series.every((item) => item.totalSales === 0 && item.transactionCount === 0)).toBe(true)
  })

  it('mengecualikan transaksi batal dari indikator dan semua batang grafik', () => {
    const result = calculateStatistics([
      record(), record({ id: 'cancelled', status: 'cancelled', cancelledAt: now.getTime() }),
    ], range())
    expect(result.transactionCount).toBe(1)
    expect(result.totalSales).toBe(274000)
    expect(result.series.reduce((sum, item) => sum + item.totalSales, 0)).toBe(274000)
    expect(result.series.reduce((sum, item) => sum + item.transactionCount, 0)).toBe(1)
  })

  it.each([
    [new Date(2026, 11, 24, 23, 59, 59, 999), 0],
    [new Date(2026, 11, 25), 1],
    [new Date(2027, 1, 5, 23, 59, 59, 999), 1],
    [new Date(2027, 1, 6), 0],
  ] as const)('memeriksa batas magang pada %s', (date, expected) => {
    expect(calculateStatistics([record({ createdAt: date.getTime() })], range()).transactionCount)
      .toBe(expected)
  })

  it('tidak memasukkan timestamp tanggal mendatang pada periode aktif', () => {
    const result = calculateStatistics([
      record({ createdAt: new Date(2027, 0, 11).getTime() }),
    ], range('january', new Date(2027, 0, 10)))
    expect(result.transactionCount).toBe(0)
  })

  it('menggunakan createdAt meskipun updatedAt masuk masa magang', () => {
    expect(calculateStatistics([
      record({ createdAt: new Date(2026, 11, 24).getTime() }),
    ], range()).transactionCount).toBe(0)
  })

  it('menerima uang pas serta nama legacy', () => {
    expect(calculateStatistics([
      record({ changeGiven: 0, transactionAmount: 300000, handedBy: null }),
    ], range()).totalSales).toBe(300000)
  })

  it('tetap tepat pada batas integer aman', () => {
    expect(calculateStatistics([
      record({ amountReceived: Number.MAX_SAFE_INTEGER, changeGiven: 0, transactionAmount: Number.MAX_SAFE_INTEGER }),
    ], range()).totalSales).toBe(Number.MAX_SAFE_INTEGER)
  })

  it('menolak total yang melebihi batas aman', () => {
    expect(() => calculateStatistics([
      record({ amountReceived: Number.MAX_SAFE_INTEGER, changeGiven: 0, transactionAmount: Number.MAX_SAFE_INTEGER }),
      record({ id: 'second', amountReceived: 1, changeGiven: 0, transactionAmount: 1 }),
    ], range())).toThrow(DailySummaryError)
  })

  it('menolak nominal tidak konsisten', () => {
    expect(() => calculateStatistics([record({ transactionAmount: 1 })], range()))
      .toThrow(DailySummaryError)
  })

  it('menolak rentang di luar masa magang', () => {
    expect(() => calculateStatistics([], {
      start: new Date(2026, 11, 24).getTime(), end: new Date(2027, 1, 6).getTime(),
    })).toThrow('Rentang statistik harus berada dalam masa magang.')
  })

  it('menjaga tanggal kosong dan mengurutkan grafik harian tanpa mengubah record', () => {
    const rows = [record({ createdAt: new Date(2027, 0, 2).getTime() }), record()]
    const before = structuredClone(rows)
    const result = calculateStatistics(rows, range())
    expect(result.series[0].totalSales).toBe(274000)
    expect(result.series[1].totalSales).toBe(0)
    expect(result.series[8].totalSales).toBe(274000)
    expect(rows).toEqual(before)
  })

  it.each(['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura', 'America/New_York'])(
    'menggunakan tanggal lokal dan 43 tanggal pada %s', (zone) => {
      vi.stubEnv('TZ', zone)
      const bounds = getInternshipBounds()
      const rows = [
        record({ createdAt: bounds.start - 1 }),
        record({ id: 'start', createdAt: bounds.start }),
        record({ id: 'last', createdAt: bounds.end - 1 }),
        record({ id: 'end', createdAt: bounds.end }),
      ]
      const result = calculateStatistics(rows, bounds)
      expect(result.series).toHaveLength(43)
      expect(result.transactionCount).toBe(2)
      expect(result.series[0].transactionCount).toBe(1)
      expect(result.series.at(-1)?.transactionCount).toBe(1)
    },
  )
})