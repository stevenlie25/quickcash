import {
  CASH_HANDOVER_PEOPLE,
  type Transaction,
} from '../../../types/transaction'
import { AMOUNT_RANGE_OPTIONS, type TransactionFilters } from '../constants'
import { getInternshipBounds, INTERNSHIP_LABEL } from '../../../constants/internship'
import { matchesTransactionSearch } from './transactionSearch'
import { localDate, parseLocalDate } from '../../../utils/date'

type DateRangeResult =
  | { valid: true; start: number; end: number }
  | { valid: false; error: string }

export type TransactionFilterResult =
  | { valid: true; transactions: Transaction[] }
  | { valid: false; error: string }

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
      ...getInternshipBounds(),
    }
  }

  if (filters.period === 'date') {
    const selected = parseLocalDate(filters.date)
    if (!selected) return { valid: false, error: 'Pilih tanggal yang valid.' }
    const internship = getInternshipBounds()
    if (selected.getTime() < internship.start || selected.getTime() >= internship.end) {
      return { valid: false, error: `Pilih tanggal dalam masa magang: ${INTERNSHIP_LABEL}.` }
    }
    return {
      valid: true,
      start: selected.getTime(),
      end: localDate(selected.getFullYear(), selected.getMonth(), selected.getDate() + 1).getTime(),
    }
  }

  if (Number.isNaN(now.getTime())) {
    return { valid: false, error: 'Waktu perangkat tidak valid.' }
  }

  const year = now.getFullYear()
  const month = now.getMonth()
  const day = now.getDate()

  const ranges = {
    today: [
      localDate(year, month, day),
      localDate(year, month, day + 1),
    ],
    yesterday: [
      localDate(year, month, day - 1),
      localDate(year, month, day),
    ],
  } as const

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
  const internship = getInternshipBounds()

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

  const amountRange = AMOUNT_RANGE_OPTIONS.find(
    (option) => option.value === filters.amountRange,
  )
  if (!amountRange) {
    return { valid: false, error: 'Filter nominal tidak dikenali.' }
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
      transaction.createdAt >= internship.start &&
      transaction.createdAt < internship.end &&
      minute >= startMinute &&
      minute < endMinute &&
      matchesPerson &&
      (amountRange.value === 'all' ||
        (transaction.transactionAmount >= amountRange.min &&
          transaction.transactionAmount < amountRange.max)) &&
      (filters.status === 'all' || transaction.status === filters.status) &&
      matchesTransactionSearch(transaction, query)
    )
  })

  return { valid: true, transactions: matching }
}
