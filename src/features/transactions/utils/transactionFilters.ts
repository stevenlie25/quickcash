import {
  CASH_HANDOVER_PEOPLE,
  type Transaction,
} from '../../../types/transaction'
import type {
  TransactionFilters,
  TransactionPeriod,
} from '../constants'
import { matchesTransactionSearch } from './transactionSearch'

type DateRangeResult =
  | { valid: true; start: number; end: number }
  | { valid: false; error: string }

export type TransactionFilterResult =
  | { valid: true; transactions: Transaction[] }
  | { valid: false; error: string }

function localDate(year: number, month: number, day: number): Date {
  const date = new Date(0)
  date.setHours(0, 0, 0, 0)
  date.setFullYear(year, month, day)
  return date
}

function parseLocalDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)

  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2]) - 1
  const day = Number(match[3])
  const date = localDate(year, month, day)

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month ||
    date.getDate() !== day
  ) {
    return null
  }

  return date
}

function parseTime(value: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value)

  if (!match) return null

  return Number(match[1]) * 60 + Number(match[2])
}

function getDateRange(
  filters: TransactionFilters,
  now: Date,
): DateRangeResult {
  if (filters.period === 'all') {
    return {
      valid: true,
      start: Number.NEGATIVE_INFINITY,
      end: Number.POSITIVE_INFINITY,
    }
  }

  if (filters.period === 'custom') {
    const first = parseLocalDate(filters.startDate)
    const last = parseLocalDate(filters.endDate)

    if (first === null) {
      return { valid: false, error: 'Isi tanggal awal yang valid.' }
    }

    if (last === null) {
      return { valid: false, error: 'Isi tanggal akhir yang valid.' }
    }

    if (last.getTime() < first.getTime()) {
      return {
        valid: false,
        error: 'Tanggal akhir harus sama atau setelah tanggal awal.',
      }
    }

    return {
      valid: true,
      start: first.getTime(),
      end: localDate(
        last.getFullYear(),
        last.getMonth(),
        last.getDate() + 1,
      ).getTime(),
    }
  }

  if (Number.isNaN(now.getTime())) {
    return { valid: false, error: 'Waktu perangkat tidak valid.' }
  }

  const year = now.getFullYear()
  const month = now.getMonth()
  const day = now.getDate()

  const ranges: Record<
    Exclude<TransactionPeriod, 'all' | 'custom'>,
    [Date, Date]
  > = {
    today: [
      localDate(year, month, day),
      localDate(year, month, day + 1),
    ],
    yesterday: [
      localDate(year, month, day - 1),
      localDate(year, month, day),
    ],
    last7days: [
      localDate(year, month, day - 6),
      localDate(year, month, day + 1),
    ],
    thisMonth: [
      localDate(year, month, 1),
      localDate(year, month + 1, 1),
    ],
    thisYear: [
      localDate(year, 0, 1),
      localDate(year + 1, 0, 1),
    ],
  }

  if (!Object.hasOwn(ranges, filters.period)) {
    return { valid: false, error: 'Periode tidak dikenali.' }
  }

  const [start, end] = ranges[filters.period]

  return {
    valid: true,
    start: start.getTime(),
    end: end.getTime(),
  }
}

export function filterTransactions(
  transactions: readonly Transaction[],
  filters: TransactionFilters,
  query = '',
  now = new Date(),
): TransactionFilterResult {
  const dateRange = getDateRange(filters, now)

  if (dateRange.valid === false) return dateRange

  const startMinute =
    filters.startTime === '' ? 0 : parseTime(filters.startTime)
  const endMinute =
    filters.endTime === '' ? 1440 : parseTime(filters.endTime)

  if (startMinute === null || endMinute === null) {
    return {
      valid: false,
      error: 'Gunakan format jam HH:mm yang valid.',
    }
  }

  if (startMinute >= endMinute) {
    return {
      valid: false,
      error: 'Jam akhir harus setelah jam awal pada hari yang sama.',
    }
  }

  if (
    filters.handedBy !== 'all' &&
    filters.handedBy !== 'unrecorded' &&
    !CASH_HANDOVER_PEOPLE.some((person) => person === filters.handedBy)
  ) {
    return { valid: false, error: 'Filter nama tidak dikenali.' }
  }

  if (
    filters.status !== 'all' &&
    filters.status !== 'completed' &&
    filters.status !== 'cancelled'
  ) {
    return { valid: false, error: 'Filter status tidak dikenali.' }
  }

  const matching = transactions.filter((transaction) => {
    const date = new Date(transaction.createdAt)

    if (
      !Number.isSafeInteger(transaction.createdAt) ||
      Number.isNaN(date.getTime())
    ) {
      return false
    }

    const minute = date.getHours() * 60 + date.getMinutes()

    const matchesPerson =
      filters.handedBy === 'all' ||
      (filters.handedBy === 'unrecorded'
        ? transaction.handedBy === null
        : transaction.handedBy === filters.handedBy)

    return (
      transaction.createdAt >= dateRange.start &&
      transaction.createdAt < dateRange.end &&
      minute >= startMinute &&
      minute < endMinute &&
      matchesPerson &&
      (filters.status === 'all' || transaction.status === filters.status) &&
      matchesTransactionSearch(transaction, query)
    )
  })

  return { valid: true, transactions: matching }
}