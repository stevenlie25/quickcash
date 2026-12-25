import type { Transaction } from '../../../types/transaction'
import type { LocalDayBounds } from '../../../utils/date'

export interface DailySummary {
  transactionCount: number
  totalReceived: number
  totalChange: number
  totalSales: number
}

export class DailySummaryError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'DailySummaryError'
  }
}

function addSafely(total: number, amount: number): number {
  if (amount > Number.MAX_SAFE_INTEGER - total) {
    throw new DailySummaryError(
      'Total harian melebihi batas nominal yang dapat dihitung dengan tepat.',
    )
  }

  return total + amount
}

export function calculateDailySummary(
  transactions: readonly Transaction[],
  day: LocalDayBounds,
): DailySummary {
  if (
    !Number.isSafeInteger(day.start) ||
    !Number.isSafeInteger(day.end) ||
    day.end <= day.start
  ) {
    throw new DailySummaryError('Rentang tanggal ringkasan tidak valid.')
  }

  const summary: DailySummary = {
    transactionCount: 0,
    totalReceived: 0,
    totalChange: 0,
    totalSales: 0,
  }

  for (const transaction of transactions) {
    if (transaction.status !== 'completed') continue

    if (!Number.isSafeInteger(transaction.createdAt)) {
      throw new DailySummaryError('Ada waktu transaksi yang tidak valid.')
    }

    if (
      transaction.createdAt < day.start ||
      transaction.createdAt >= day.end
    ) {
      continue
    }

    const { amountReceived, changeGiven, transactionAmount } = transaction

    if (
      !Number.isSafeInteger(amountReceived) ||
      amountReceived <= 0 ||
      !Number.isSafeInteger(changeGiven) ||
      changeGiven < 0 ||
      changeGiven >= amountReceived ||
      transactionAmount !== amountReceived - changeGiven
    ) {
      throw new DailySummaryError('Ada nominal transaksi yang tidak valid.')
    }

    summary.totalReceived = addSafely(summary.totalReceived, amountReceived)
    summary.totalChange = addSafely(summary.totalChange, changeGiven)
    summary.totalSales = addSafely(summary.totalSales, transactionAmount)
    summary.transactionCount += 1
  }

  return summary
}
