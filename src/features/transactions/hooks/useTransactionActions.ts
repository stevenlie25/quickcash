import { useRef, useState } from 'react'
import { useUpdateBlocker } from '../../../pwa/updateBlockers'
import {
  transactionRepository,
  TransactionNotEditableError,
  TransactionNotFoundError,
  TransactionValidationError,
} from '../../../database/repositories/transactionRepository'
import type { CashHandoverPerson, Transaction } from '../../../types/transaction'
import {
  calculateTransactionAmount,
  validateTransaction,
  type TransactionErrors,
} from '../../cashier/utils/transactionLogic'

interface EditDraft {
  amountReceived: number | null
  changeGiven: number | null
  handedBy: CashHandoverPerson | null
  notes: string
}

type ActionMode = 'edit' | 'cancel' | null

export function useTransactionActions(
  transaction: Transaction,
  onSuccess?: (message: string) => void,
  repository: Pick<typeof transactionRepository, 'update' | 'cancel'> =
    transactionRepository,
) {
  const [mode, setMode] = useState<ActionMode>(null)
  const [draft, setDraft] = useState<EditDraft>(() => ({
    amountReceived: transaction.amountReceived,
    changeGiven: transaction.changeGiven,
    handedBy: transaction.handedBy,
    notes: transaction.notes ?? '',
  }))
  const [errors, setErrors] = useState<TransactionErrors>({})
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const savingLock = useRef(false)
  useUpdateBlocker(mode !== null || isSaving)

  function startEdit() {
    if (savingLock.current || transaction.status === 'cancelled') return

    setDraft({
      amountReceived: transaction.amountReceived,
      changeGiven: transaction.changeGiven,
      handedBy: transaction.handedBy,
      notes: transaction.notes ?? '',
    })
    setErrors({})
    setErrorMessage(null)
    setMode('edit')
  }

  function startCancel() {
    if (savingLock.current || transaction.status === 'cancelled') return

    setErrors({})
    setErrorMessage(null)
    setMode('cancel')
  }

  function close() {
    if (savingLock.current) return

    setMode(null)
    setErrors({})
    setErrorMessage(null)
  }

  function updateDraft<Key extends keyof EditDraft>(
    field: Key,
    value: EditDraft[Key],
  ) {
    if (savingLock.current) return

    setDraft((current) => ({ ...current, [field]: value }))
    setErrorMessage(null)

    if (field !== 'notes') {
      setErrors((current) => ({ ...current, [field]: undefined }))
    }
  }

  async function persist(
    operation: () => Promise<Transaction>,
    successMessage: string,
    failureMessage: string,
  ) {
    savingLock.current = true
    setIsSaving(true)
    setErrorMessage(null)

    try {
      await operation()
    } catch (error) {
      if (error instanceof TransactionValidationError) {
        setErrors(error.errors)
      } else {
        setErrorMessage(
          error instanceof TransactionNotFoundError ||
            error instanceof TransactionNotEditableError
            ? error.message
            : failureMessage,
        )
      }

      return
    } finally {
      savingLock.current = false
      setIsSaving(false)
    }

    setMode(null)
    setErrors({})
    onSuccess?.(successMessage)
  }

  async function saveEdit() {
    if (savingLock.current || mode !== 'edit') return

    const validation = validateTransaction(draft)
    setErrorMessage(null)

    if (validation.valid === false) {
      setErrors(validation.errors)
      return
    }

    setErrors({})

    await persist(
      () => repository.update(transaction.id, {
        ...validation.data,
        notes: draft.notes,
      }),
      'Perubahan transaksi berhasil disimpan.',
      'Perubahan belum tersimpan. Silakan coba lagi.',
    )
  }

  async function confirmCancel() {
    if (savingLock.current || mode !== 'cancel') return

    await persist(
      () => repository.cancel(transaction.id),
      'Transaksi berhasil dibatalkan.',
      'Transaksi belum dibatalkan. Silakan coba lagi.',
    )
  }

  return {
    mode,
    draft,
    errors,
    errorMessage,
    isSaving,
    transactionAmount: calculateTransactionAmount(
      draft.amountReceived,
      draft.changeGiven,
    ),
    startEdit,
    startCancel,
    close,
    updateDraft,
    saveEdit,
    confirmCancel,
  }
}
