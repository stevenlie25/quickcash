import type { Transaction } from '../../../types/transaction'
import { getInternshipBounds, getInternshipPeriodBounds } from '../../../constants/internship'
import { getDeviceTimeZone, getLocalDayBounds, localDate, type LocalDayBounds } from '../../../utils/date'
import { calculateDailySummary, DailySummaryError } from '../../cashier/utils/dailySummary'
import type { StatisticsFilters } from '../constants'

type RangeResult =
  | ({
      valid: true
      hasStarted: boolean
      reportStart: number
      reportEnd: number
    } & LocalDayBounds)
  | { valid: false; error: string }

export function getStatisticsRange(filters: StatisticsFilters, now: Date): RangeResult {
  if (Number.isNaN(now.getTime())) {
    return { valid: false, error: 'Waktu perangkat tidak valid.' }
  }
  try {
    const report = getInternshipPeriodBounds(filters.period)
    const today = getLocalDayBounds(now)
    return {
      valid: true,
      hasStarted: today.end > report.start,
      reportStart: report.start,
      reportEnd: report.end,
      start: report.start,
      end: Math.max(report.start, Math.min(report.end, today.end)),
    }
  } catch {
    return { valid: false, error: 'Periode magang tidak valid.' }
  }
}

export interface SalesBucket {
  start: number
  end: number
  label: string
  fullLabel: string
  totalSales: number
  transactionCount: number
}

export function calculateStatistics(
  transactions: readonly Transaction[],
  range: LocalDayBounds,
  timeZone = getDeviceTimeZone(),
) {
  const internship = getInternshipBounds()
  if (range.start < internship.start || range.end > internship.end) {
    throw new DailySummaryError('Rentang statistik harus berada dalam masa magang.')
  }
  const totals = calculateDailySummary(transactions, range)
  const shortDate = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone })
  const longDate = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone })
  const series: SalesBucket[] = []
  let cursor = range.start

  while (cursor < range.end) {
    const date = new Date(cursor)
    const end = Math.min(
      localDate(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime(),
      range.end,
    )
    series.push({
      start: cursor, end,
      label: shortDate.format(date),
      fullLabel: longDate.format(date),
      totalSales: 0, transactionCount: 0,
    })
    cursor = end
  }

  for (const transaction of transactions) {
    if (transaction.status !== 'completed' ||
      transaction.createdAt < range.start || transaction.createdAt >= range.end) continue
    const bucket = series.find((item) =>
      transaction.createdAt >= item.start && transaction.createdAt < item.end,
    )
    if (bucket) {
      bucket.totalSales += transaction.transactionAmount
      bucket.transactionCount += 1
    }
  }
  return { ...totals, series }
}

export type TransactionStatistics = ReturnType<typeof calculateStatistics>