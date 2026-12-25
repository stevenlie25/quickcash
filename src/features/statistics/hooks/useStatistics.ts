import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { transactionRepository } from '../../../database/repositories/transactionRepository'
import { useLocalDay } from '../../../hooks/useLocalDay'
import { DailySummaryError } from '../../cashier/utils/dailySummary'
import type { StatisticsFilters } from '../constants'
import { calculateStatistics, getStatisticsRange, type TransactionStatistics } from '../utils/statistics'

type Result =
  | { status: 'ready'; statistics: TransactionStatistics }
  | { status: 'not-started' }
  | { status: 'error'; message: string }

export function useStatistics(
  filters: StatisticsFilters,
  repository: Pick<typeof transactionRepository, 'getByDateRange'> = transactionRepository,
) {
  const day = useLocalDay()
  const range = getStatisticsRange(filters, new Date(day.start))
  const start = range.valid ? range.start : null
  const end = range.valid ? range.end : null
  const rangeError = range.valid ? null : range.error
  const hasStarted = range.valid && range.hasStarted
  const [retryKey, setRetryKey] = useState(0)
  const requestKey = `${start}:${end}:${day.timeZone}:${hasStarted}:${rangeError}:${retryKey}`

  const query = useLiveQuery(async (): Promise<{ key: string; result: Result }> => {
    if (start === null || end === null) {
      return { key: requestKey, result: { status: 'error', message: rangeError ?? 'Periode tidak valid.' } }
    }
    if (!hasStarted) return { key: requestKey, result: { status: 'not-started' } }
    try {
      const rows = await repository.getByDateRange(start, end)
      return {
        key: requestKey,
        result: {
          status: 'ready',
          statistics: calculateStatistics(rows, { start, end }, day.timeZone),
        },
      }
    } catch (error) {
      return {
        key: requestKey,
        result: {
          status: 'error',
          message: error instanceof DailySummaryError
            ? error.message.replace('Total harian', 'Total periode')
            : 'Statistik belum dapat dibaca. Silakan coba lagi.',
        },
      }
    }
  }, [repository, start, end, hasStarted, rangeError, day.timeZone, requestKey])

  return {
    day,
    range,
    result: query?.key === requestKey ? query.result : undefined,
    retry: () => setRetryKey((current) => current + 1),
  }
}
