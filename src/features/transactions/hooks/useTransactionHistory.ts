import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { transactionRepository } from '../../../database/repositories/transactionRepository'
import type { Transaction } from '../../../types/transaction'

type HistoryQueryResult =
  | {
      status: 'ready'
      transactions: Transaction[]
    }
  | {
      status: 'error'
      message: string
    }

export function useTransactionHistory(
  repository: Pick<typeof transactionRepository, 'getAll'> =
    transactionRepository,
) {
  const [retryKey, setRetryKey] = useState(0)

  const history = useLiveQuery(
    async (): Promise<HistoryQueryResult> => {
      try {
        const transactions = await repository.getAll()

        return {
          status: 'ready',
          transactions,
        }
      } catch {
        return {
          status: 'error',
          message: 'Riwayat belum dapat dibaca. Silakan coba lagi.',
        }
      }
    },
    [repository, retryKey],
  )

  function retry() {
    setRetryKey((current) => current + 1)
  }

  return {
    history,
    retry,
  }
}