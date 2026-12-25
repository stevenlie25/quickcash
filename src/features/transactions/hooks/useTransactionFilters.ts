import { useState } from 'react'
import { useLocalDay } from '../../../hooks/useLocalDay'
import type { Transaction } from '../../../types/transaction'
import {
  DEFAULT_TRANSACTION_FILTERS,
  type TransactionFilters,
} from '../constants'
import { filterTransactions } from '../utils/transactionFilters'

export function useTransactionFilters(
  transactions: readonly Transaction[],
) {
  const day = useLocalDay()
  const [searchQuery, setSearchQuery] = useState('')
  const [draftFilters, setDraftFilters] = useState<TransactionFilters>(
    () => ({ ...DEFAULT_TRANSACTION_FILTERS }),
  )
  const [appliedFilters, setAppliedFilters] = useState<TransactionFilters>(
    () => ({ ...DEFAULT_TRANSACTION_FILTERS }),
  )
  const [filterError, setFilterError] = useState<string | null>(null)

  const filtered = filterTransactions(
    transactions,
    appliedFilters,
    searchQuery,
    new Date(day.start),
  )

  const hasActiveFilters =
    appliedFilters.period !== DEFAULT_TRANSACTION_FILTERS.period ||
    appliedFilters.startTime !== '' ||
    appliedFilters.endTime !== '' ||
    appliedFilters.handedBy !== 'all' ||
    appliedFilters.status !== 'all' ||
    appliedFilters.amountRange !== 'all'

  function updateDraftFilters(value: TransactionFilters) {
    setDraftFilters(value)
    setFilterError(null)
  }

  function applyFilters() {
    const validation = filterTransactions([], draftFilters, '', new Date(day.start))

    if (validation.valid === false) {
      setFilterError(validation.error)
      return
    }

    setAppliedFilters({ ...draftFilters })
    setFilterError(null)
  }

  function resetFilters() {
    setDraftFilters({ ...DEFAULT_TRANSACTION_FILTERS })
    setAppliedFilters({ ...DEFAULT_TRANSACTION_FILTERS })
    setFilterError(null)
  }

  function clearAll() {
    setSearchQuery('')
    setDraftFilters({ ...DEFAULT_TRANSACTION_FILTERS, period: 'all' })
    setAppliedFilters({ ...DEFAULT_TRANSACTION_FILTERS, period: 'all' })
    setFilterError(null)
  }

  return {
    searchQuery,
    setSearchQuery,
    draftFilters,
    updateDraftFilters,
    filterError,
    hasActiveFilters,
    filtered,
    applyFilters,
    resetFilters,
    clearAll,
  }
}
