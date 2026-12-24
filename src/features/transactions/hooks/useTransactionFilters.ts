import { useState } from 'react'
import type { Transaction } from '../../../types/transaction'
import {
  DEFAULT_TRANSACTION_FILTERS,
  type TransactionFilters,
} from '../constants'
import { filterTransactions } from '../utils/transactionFilters'

export function useTransactionFilters(
  transactions: readonly Transaction[],
) {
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
  )

  const hasActiveFilters =
    appliedFilters.period !== 'all' ||
    appliedFilters.startTime !== '' ||
    appliedFilters.endTime !== '' ||
    appliedFilters.handedBy !== 'all' ||
    appliedFilters.status !== 'all'

  function updateDraftFilters(value: TransactionFilters) {
    setDraftFilters(value)
    setFilterError(null)
  }

  function applyFilters() {
    const validation = filterTransactions([], draftFilters)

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
    resetFilters()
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