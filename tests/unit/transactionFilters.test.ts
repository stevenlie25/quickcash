import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_TRANSACTION_FILTERS,
  type TransactionFilters,
} from '../../src/features/transactions/constants'
import { filterTransactions } from '../../src/features/transactions/utils/transactionFilters'
import type { Transaction } from '../../src/types/transaction'

const NOW = new Date(2026, 11, 24, 15)

function record(
  id: string,
  timestamp: number,
  changes: Partial<Transaction> = {},
): Transaction {
  const cancelled = changes.status === 'cancelled'

  return {
    id,
    handedBy: 'Papa',
    amountReceived: 300000,
    changeGiven: 26000,
    transactionAmount: 274000,
    createdAt: timestamp,
    updatedAt: cancelled ? timestamp + 1000 : timestamp,
    cancelledAt: cancelled ? timestamp + 1000 : null,
    status: 'completed',
    notes: null,
    ...changes,
  }
}

function selectIds(
  rows: Transaction[],
  changes: Partial<TransactionFilters> = {},
  query = '',
  now = NOW,
): string[] {
  const result = filterTransactions(
    rows,
    { ...DEFAULT_TRANSACTION_FILTERS, ...changes },
    query,
    now,
  )

  if (result.valid === false) {
    throw new Error(result.error)
  }

  return result.transactions.map((transaction) => transaction.id)
}

function expectDateBounds(
  changes: Partial<TransactionFilters>,
  start: Date,
  end: Date,
  now = NOW,
) {
  const rows = [
    record('before', start.getTime() - 1),
    record('start', start.getTime()),
    record('last', end.getTime() - 1),
    record('end', end.getTime()),
  ]

  expect(selectIds(rows, changes, '', now))
    .toEqual(['start', 'last'])
}

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('filterTransactions', () => {
  it('menampilkan semua record dan mempertahankan urutan input', () => {
    const rows = [
      record('newer', new Date(2026, 11, 24).getTime()),
      record('older', new Date(2026, 11, 23).getTime()),
    ]

    expect(selectIds(rows)).toEqual(['newer', 'older'])
  })

  it.each([
    ['today', new Date(2026, 11, 24), new Date(2026, 11, 25)],
    ['yesterday', new Date(2026, 11, 23), new Date(2026, 11, 24)],
    ['last7days', new Date(2026, 11, 18), new Date(2026, 11, 25)],
    ['thisMonth', new Date(2026, 11, 1), new Date(2027, 0, 1)],
    ['thisYear', new Date(2026, 0, 1), new Date(2027, 0, 1)],
  ] as const)(
    'memeriksa batas periode %s',
    (period, start, end) => {
      expectDateBounds({ period }, start, end)
    },
  )

  it.each([
    [
      '2026-12-24',
      '2026-12-24',
      new Date(2026, 11, 24),
      new Date(2026, 11, 25),
    ],
    [
      '2026-12-23',
      '2026-12-24',
      new Date(2026, 11, 23),
      new Date(2026, 11, 25),
    ],
    [
      '2025-12-31',
      '2026-01-01',
      new Date(2025, 11, 31),
      new Date(2026, 0, 2),
    ],
    [
      '2028-02-29',
      '2028-02-29',
      new Date(2028, 1, 29),
      new Date(2028, 2, 1),
    ],
  ] as const)(
    'mencakup seluruh tanggal %s sampai %s',
    (startDate, endDate, start, end) => {
      expectDateBounds(
        { period: 'custom', startDate, endDate },
        start,
        end,
      )
    },
  )

  it.each([
    {
      label: 'tanggal awal kosong',
      filters: {
        period: 'custom',
        startDate: '',
        endDate: '2026-12-24',
      },
    },
    {
      label: 'tanggal akhir kosong',
      filters: {
        period: 'custom',
        startDate: '2026-12-24',
        endDate: '',
      },
    },
    {
      label: 'tanggal 30 Februari',
      filters: {
        period: 'custom',
        startDate: '2026-02-30',
        endDate: '2026-03-01',
      },
    },
    {
      label: '29 Februari pada tahun bukan kabisat',
      filters: {
        period: 'custom',
        startDate: '2026-02-29',
        endDate: '2026-03-01',
      },
    },
    {
      label: 'format tanggal salah',
      filters: {
        period: 'custom',
        startDate: '2026/12/24',
        endDate: '2026-12-24',
      },
    },
    {
      label: 'tanggal akhir mendahului awal',
      filters: {
        period: 'custom',
        startDate: '2026-12-25',
        endDate: '2026-12-24',
      },
    },
    {
      label: 'jam 24:00',
      filters: { startTime: '24:00' },
    },
    {
      label: 'menit 60',
      filters: { endTime: '12:60' },
    },
    {
      label: 'jam awal dan akhir sama',
      filters: { startTime: '11:00', endTime: '11:00' },
    },
    {
      label: 'jam akhir mendahului awal',
      filters: { startTime: '12:00', endTime: '11:00' },
    },
  ] as const)('menolak $label', ({ filters }) => {
    const result = filterTransactions(
      [],
      { ...DEFAULT_TRANSACTION_FILTERS, ...filters },
      '',
      NOW,
    )

    expect(result).toMatchObject({
      valid: false,
      error: expect.stringMatching(/\S/),
    })
  })

  it.each([
    [10, 59, 59, 999, false],
    [11, 0, 0, 0, true],
    [11, 59, 59, 999, true],
    [12, 0, 0, 0, false],
    [12, 0, 0, 1, false],
  ] as const)(
    'memeriksa jam %s:%s:%s.%s, cocok: %s',
    (hour, minute, second, millisecond, matches) => {
      const timestamp = new Date(
        2026, 11, 24, hour, minute, second, millisecond,
      ).getTime()

      const ids = selectIds(
        [record('row', timestamp)],
        { startTime: '11:00', endTime: '12:00' },
      )

      expect(ids).toEqual(matches ? ['row'] : [])
    },
  )

  it('mengizinkan jam awal saja', () => {
    const rows = [
      record('before', new Date(2026, 11, 24, 10, 59, 59, 999).getTime()),
      record('start', new Date(2026, 11, 24, 11).getTime()),
      record('last', new Date(2026, 11, 24, 23, 59, 59, 999).getTime()),
    ]

    expect(selectIds(rows, { startTime: '11:00' }))
      .toEqual(['start', 'last'])
  })

  it('mengizinkan jam akhir saja', () => {
    const rows = [
      record('midnight', new Date(2026, 11, 24).getTime()),
      record('last', new Date(2026, 11, 24, 11, 59, 59, 999).getTime()),
      record('end', new Date(2026, 11, 24, 12).getTime()),
    ]

    expect(selectIds(rows, { endTime: '12:00' }))
      .toEqual(['midnight', 'last'])
  })

  it('menangani batas jam tengah malam', () => {
    const rows = [
      record('start', new Date(2026, 11, 24).getTime()),
      record('last', new Date(2026, 11, 24, 0, 0, 59, 999).getTime()),
      record('end', new Date(2026, 11, 24, 0, 1).getTime()),
    ]

    expect(selectIds(rows, {
      startTime: '00:00',
      endTime: '00:01',
    })).toEqual(['start', 'last'])
  })

  it('menggabungkan tanggal, jam, nama, status, dan pencarian', () => {
    const timestamp = new Date(2026, 11, 24, 11, 15).getTime()
    const cancelled = { handedBy: 'Mama', status: 'cancelled' } as const

    const rows = [
      record('wanted', timestamp, cancelled),
      record('wrong-status', timestamp, { handedBy: 'Mama' }),
      record('wrong-name', timestamp, { status: 'cancelled' }),
      record('wrong-time', new Date(2026, 11, 24, 12).getTime(), cancelled),
      record('wrong-date', new Date(2026, 11, 23, 11, 15).getTime(), cancelled),
      record('wrong-amount', timestamp, {
        ...cancelled,
        amountReceived: 500000,
        changeGiven: 0,
        transactionAmount: 500000,
      }),
    ]

    const filters: Partial<TransactionFilters> = {
      period: 'custom',
      startDate: '2026-12-24',
      endDate: '2026-12-24',
      startTime: '11:00',
      endTime: '12:00',
      handedBy: 'Mama',
      status: 'cancelled',
    }

    expect(selectIds(rows, filters, 'Rp300.000'))
      .toEqual(['wanted'])

    expect(selectIds(rows, filters))
      .toEqual(['wanted', 'wrong-amount'])

    expect(selectIds(
      rows,
      { ...filters, status: 'completed' },
      'Rp300.000',
    )).toEqual(['wrong-status'])
  })

  it('menyaring nama yang belum dicatat', () => {
    const rows = [
      record('legacy', NOW.getTime(), { handedBy: null }),
      record('named', NOW.getTime()),
    ]

    expect(selectIds(rows, { handedBy: 'unrecorded' }))
      .toEqual(['legacy'])
  })

  it.each([
    [2026, 3, 8],
    [2026, 11, 1],
  ])(
    'memeriksa batas hari saat perubahan DST %s-%s-%s',
    (year, month, day) => {
      vi.stubEnv('TZ', 'America/New_York')

      expect(
        new Intl.DateTimeFormat().resolvedOptions().timeZone,
      ).toBe('America/New_York')

      expectDateBounds(
        { period: 'today' },
        new Date(year, month - 1, day),
        new Date(year, month - 1, day + 1),
        new Date(year, month - 1, day, 12),
      )
    },
  )
})