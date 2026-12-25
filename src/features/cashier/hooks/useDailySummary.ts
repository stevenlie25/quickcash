import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { transactionRepository } from '../../../database/repositories/transactionRepository'
import { useLocalDay } from '../../../hooks/useLocalDay'
import {
  calculateDailySummary,
  DailySummaryError,
  type DailySummary,
} from '../utils/dailySummary'

type SummaryResult =
  | { status: 'ready'; summary: DailySummary }
  | { status: 'error'; message: string }

interface SummaryQueryResult {
  key: string
  result: SummaryResult
}

export function useDailySummary(
  repository: Pick<typeof transactionRepository, 'getByDateRange'> =
    transactionRepository,
) {
  const day = useLocalDay()
  const [retryKey, setRetryKey] = useState(0)
  const requestKey = `${day.start}:${day.end}:${day.timeZone}:${retryKey}`

  const query = useLiveQuery(async (): Promise<SummaryQueryResult> => {
    try {
      const transactions = await repository.getByDateRange(day.start, day.end)
      return {
        key: requestKey,
        result: {
          status: 'ready',
          summary: calculateDailySummary(transactions, {
            start: day.start,
            end: day.end,
          }),
        },
      }
    } catch (error) {
      return {
        key: requestKey,
        result: {
          status: 'error',
          message: error instanceof DailySummaryError
            ? error.message
            : 'Ringkasan hari ini belum dapat dibaca. Silakan coba lagi.',
        },
      }
    }
  }, [repository, day.start, day.end, requestKey])

  return {
    day,
    // Jangan tampilkan total hari sebelumnya selagi query hari baru berjalan.
    result: query?.key === requestKey ? query.result : undefined,
    retry: () => setRetryKey((current) => current + 1),
  }
}
