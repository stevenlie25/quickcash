import { afterEach, describe, expect, it, vi } from 'vitest'
import { getInternshipBounds } from '../../src/constants/internship'
import { AMOUNT_RANGE_OPTIONS, DEFAULT_TRANSACTION_FILTERS, type TransactionFilters } from '../../src/features/transactions/constants'
import { filterTransactions } from '../../src/features/transactions/utils/transactionFilters'
import type { Transaction } from '../../src/types/transaction'

const NOW = new Date(2027, 0, 2, 15)

function record(id: string, createdAt: number, changes: Partial<Transaction> = {}): Transaction {
  return {
    id, createdAt, updatedAt: createdAt, amountReceived: 300000, changeGiven: 26000,
    transactionAmount: 274000, handedBy: 'Papa', status: 'completed', cancelledAt: null,
    notes: null, ...changes,
  }
}

function selectIds(
  rows: Transaction[], changes: Partial<TransactionFilters> = {}, query = '', now = NOW,
) {
  const result = filterTransactions(rows, { ...DEFAULT_TRANSACTION_FILTERS, ...changes }, query, now)
  if (!result.valid) throw new Error(result.error)
  return result.transactions.map((transaction) => transaction.id)
}

afterEach(() => vi.unstubAllEnvs())

describe('filter nominal transaksi', () => {
  const amounts = [1, 99999, 100000, 100001, 249999, 250000, 250001,
    499999, 500000, 500001, 999999, 1000000, 1000001, 2000000]
  const rows = amounts.map((amount) => record(String(amount), NOW.getTime(), {
    amountReceived: amount + 50000, changeGiven: 50000, transactionAmount: amount,
  }))

  it.each([
    ['all', amounts],
    ['under-100k', [1, 99999]],
    ['100k-250k', [100000, 100001, 249999]],
    ['250k-500k', [250000, 250001, 499999]],
    ['500k-1m', [500000, 500001, 999999]],
    ['1m-and-up', [1000000, 1000001, 2000000]],
  ] as const)('menerapkan rentang %s berdasarkan harga asli', (amountRange, expected) => {
    expect(selectIds(rows, { amountRange })).toEqual(expected.map(String))
  })

  it('mencakup setiap batas tepat satu kali tanpa mengubah record', () => {
    const snapshot = structuredClone(rows)
    const selected = AMOUNT_RANGE_OPTIONS.filter((option) => option.value !== 'all')
      .flatMap((option) => selectIds(rows, { amountRange: option.value }))
    expect(selected).toEqual(amounts.map(String))
    expect(new Set(selected).size).toBe(amounts.length)
    expect(rows).toEqual(snapshot)
  })

  it('menggabungkan nominal, tanggal, jam, nama, status, dan pencarian dengan AND', () => {
    const matching = record('wanted', NOW.getTime(), {
      notes: 'Pesanan toko', status: 'cancelled',
    })
    const candidates = [matching,
      { ...matching, id: 'other-day', createdAt: new Date(2027, 0, 1, 15).getTime() },
      { ...matching, id: 'other-time', createdAt: new Date(2027, 0, 2, 16).getTime() },
      { ...matching, id: 'other-person', handedBy: 'Mama' as const },
      { ...matching, id: 'other-status', status: 'completed' as const },
      { ...matching, id: 'other-query', notes: null },
      { ...matching, id: 'other-amount', transactionAmount: 500000, amountReceived: 526000 },
    ]
    expect(selectIds(candidates, {
      period: 'date', date: '2027-01-02', startTime: '15:00', endTime: '16:00',
      handedBy: 'Papa', status: 'cancelled', amountRange: '250k-500k',
    }, 'Pesanan')).toEqual(['wanted'])
  })

  it('menolak rentang nominal tidak dikenal', () => {
    expect(filterTransactions([], {
      ...DEFAULT_TRANSACTION_FILTERS,
      amountRange: 'invalid' as TransactionFilters['amountRange'],
    }, '', NOW)).toEqual({ valid: false, error: 'Filter nominal tidak dikenali.' })
  })
})

describe('filterTransactions untuk masa magang', () => {
  it('secara bawaan hanya menampilkan hari ini', () => {
    expect(DEFAULT_TRANSACTION_FILTERS.period).toBe('today')
    expect(selectIds([
      record('yesterday', new Date(2027, 0, 1, 12).getTime()),
      record('today', NOW.getTime()),
    ])).toEqual(['today'])
  })

  it('Selama magang hanya mencakup 25 Desember sampai akhir 5 Februari tanpa mengubah urutan', () => {
    const bounds = getInternshipBounds()
    const rows = [
      record('last', bounds.end - 1),
      record('before', bounds.start - 1),
      record('first', bounds.start),
      record('after', bounds.end),
    ]
    expect(selectIds(rows, { period: 'all' })).toEqual(['last', 'first'])
    expect(rows).toHaveLength(4)
  })

  it.each([
    ['today', new Date(2027, 0, 2), new Date(2027, 0, 3)],
    ['yesterday', new Date(2027, 0, 1), new Date(2027, 0, 2)],
  ] as const)('memeriksa batas %s', (period, start, end) => {
    expect(selectIds([
      record('before', start.getTime() - 1), record('first', start.getTime()),
      record('last', end.getTime() - 1), record('after', end.getTime()),
    ], { period })).toEqual(['first', 'last'])
  })

  it.each([
    ['2026-12-25', new Date(2026, 11, 25), new Date(2026, 11, 26)],
    ['2026-12-31', new Date(2026, 11, 31), new Date(2027, 0, 1)],
    ['2027-01-01', new Date(2027, 0, 1), new Date(2027, 0, 2)],
    ['2027-02-05', new Date(2027, 1, 5), new Date(2027, 1, 6)],
  ] as const)('mencakup seluruh tanggal pilihan %s', (date, start, end) => {
    expect(selectIds([
      record('before', start.getTime() - 1), record('first', start.getTime()),
      record('last', end.getTime() - 1), record('after', end.getTime()),
    ], { period: 'date', date })).toEqual(['first', 'last'])
  })

  it('hari ini di luar masa magang kosong, sementara catatan magang tetap dapat ditinjau', () => {
    const rows = [record('during', NOW.getTime()), record('after', new Date(2027, 1, 6, 12).getTime())]
    expect(selectIds(rows, {}, '', new Date(2027, 1, 6, 12))).toEqual([])
    expect(selectIds(rows, { period: 'all' }, '', new Date(2027, 1, 6, 12))).toEqual(['during'])
    expect(rows).toHaveLength(2)
  })

  it.each(['', '2026-12-24', '2027-02-06', '2027-02-29', '2027-02-30', '02/01/2027'])(
    'menolak tanggal pilihan tidak valid atau di luar magang %s', (date) => {
      expect(filterTransactions([], { ...DEFAULT_TRANSACTION_FILTERS, period: 'date', date }, '', NOW).valid)
        .toBe(false)
    },
  )

  it.each([
    { startTime: '24:00' }, { endTime: '12:60' },
    { startTime: '11:00', endTime: '11:00' },
    { startTime: '12:00', endTime: '11:00' },
  ])('menolak rentang jam %j', (patch) => {
    expect(filterTransactions([], { ...DEFAULT_TRANSACTION_FILTERS, ...patch }, '', NOW).valid)
      .toBe(false)
  })

  it.each([
    [10, 59, 59, 999, false], [11, 0, 0, 0, true],
    [11, 59, 59, 999, true], [12, 0, 0, 0, false], [12, 0, 0, 1, false],
  ] as const)('memeriksa jam %s:%s:%s.%s, cocok %s', (hour, minute, second, ms, expected) => {
    const rows = [record('row', new Date(2027, 0, 2, hour, minute, second, ms).getTime())]
    expect(selectIds(rows, { startTime: '11:00', endTime: '12:00' }))
      .toEqual(expected ? ['row'] : [])
  })

  it('mendukung jam awal saja', () => {
    expect(selectIds([
      record('before', new Date(2027, 0, 2, 10, 59).getTime()),
      record('first', new Date(2027, 0, 2, 11).getTime()),
      record('last', new Date(2027, 0, 2, 23, 59, 59, 999).getTime()),
    ], { startTime: '11:00' })).toEqual(['first', 'last'])
  })

  it('mendukung jam akhir saja', () => {
    expect(selectIds([
      record('midnight', new Date(2027, 0, 2).getTime()),
      record('last', new Date(2027, 0, 2, 11, 59, 59, 999).getTime()),
      record('end', new Date(2027, 0, 2, 12).getTime()),
    ], { endTime: '12:00' })).toEqual(['midnight', 'last'])
  })

  it('menangani batas tengah malam', () => {
    expect(selectIds([
      record('first', new Date(2027, 0, 2).getTime()),
      record('last', new Date(2027, 0, 2, 0, 0, 59, 999).getTime()),
      record('end', new Date(2027, 0, 2, 0, 1).getTime()),
    ], { startTime: '00:00', endTime: '00:01' })).toEqual(['first', 'last'])
  })

  it('menggabungkan tanggal, jam, nama, status, dan nominal pencarian', () => {
    const timestamp = new Date(2027, 0, 2, 11, 15).getTime()
    const cancelled = { handedBy: 'Mama', status: 'cancelled' } as const
    const rows = [
      record('wanted', timestamp, cancelled),
      record('wrong-status', timestamp, { handedBy: 'Mama' }),
      record('wrong-name', timestamp, { status: 'cancelled' }),
      record('wrong-time', new Date(2027, 0, 2, 12).getTime(), cancelled),
      record('wrong-date', new Date(2027, 0, 1, 11, 15).getTime(), cancelled),
      record('wrong-amount', timestamp, {
        ...cancelled, amountReceived: 500000, changeGiven: 0, transactionAmount: 500000,
      }),
    ]
    const filters: Partial<TransactionFilters> = {
      period: 'date', date: '2027-01-02', startTime: '11:00', endTime: '12:00',
      handedBy: 'Mama', status: 'cancelled',
    }
    expect(selectIds(rows, filters, 'Rp300.000')).toEqual(['wanted'])
    expect(selectIds(rows, filters)).toEqual(['wanted', 'wrong-amount'])
    expect(selectIds(rows, { ...filters, status: 'completed' }, 'Rp300.000')).toEqual(['wrong-status'])
  })

  it('menemukan nama yang belum dicatat', () => {
    expect(selectIds([
      record('legacy', NOW.getTime(), { handedBy: null }), record('named', NOW.getTime()),
    ], { handedBy: 'unrecorded' })).toEqual(['legacy'])
  })

  it.each(['Asia/Jakarta', 'Asia/Makassar', 'America/New_York'])(
    'mengikuti tanggal lokal pada zona %s', (zone) => {
      vi.stubEnv('TZ', zone)
      const bounds = getInternshipBounds()
      expect(selectIds([
        record('first', bounds.start), record('last', bounds.end - 1),
        record('outside', bounds.end),
      ], { period: 'all' })).toEqual(['first', 'last'])
    },
  )
})
