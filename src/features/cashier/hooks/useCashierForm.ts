import { useRef, useState } from 'react'
import { useUpdateBlocker } from '../../../pwa/updateBlockers'
import {
  transactionRepository,
  TransactionValidationError,
} from '../../../database/repositories/transactionRepository'
import {
  PAYMENT_INCREMENT,
  type CashHandoverPerson,
} from '../constants'
import {
  addAmount,
  calculateTransactionAmount,
  validateTransaction,
  type TransactionErrors,
} from '../utils/transactionLogic'

interface SaveFeedback {
  type: 'success' | 'error'
  message: string
}

export function useCashierForm(
  repository: Pick<typeof transactionRepository, 'create'> =
    transactionRepository,
) {
  const [amountReceived, setAmountReceived] = useState<number | null>(null)
  const [changeGiven, setChangeGiven] = useState<number | null>(null)
  const [handedBy, setHandedBy] = useState<CashHandoverPerson | null>(null)
  const [submitErrors, setSubmitErrors] = useState<TransactionErrors>({})
  const [operationErrors, setOperationErrors] = useState<TransactionErrors>({})
  const [isSaving, setIsSaving] = useState(false)
  const [saveFeedback, setSaveFeedback] = useState<SaveFeedback | null>(null)

  const submitLock = useRef(false)
  useUpdateBlocker(amountReceived !== null || changeGiven !== null || handedBy !== null || isSaving)

  const errors: TransactionErrors = {
    amountReceived:
      operationErrors.amountReceived ?? submitErrors.amountReceived,
    changeGiven:
      operationErrors.changeGiven ?? submitErrors.changeGiven,
    handedBy: submitErrors.handedBy,
  }

  const transactionAmount = calculateTransactionAmount(
    amountReceived,
    changeGiven,
  )

  function updatePayment(value: number | null) {
    if (submitLock.current) return

    setAmountReceived(value)
    setSaveFeedback(null)
    setSubmitErrors((current) => ({
      ...current,
      amountReceived: undefined,
      changeGiven: undefined,
    }))
    setOperationErrors((current) => ({
      ...current,
      amountReceived: undefined,
    }))
  }

  function updateChange(value: number | null) {
    if (submitLock.current) return

    setChangeGiven(value)
    setSaveFeedback(null)
    setSubmitErrors((current) => ({
      ...current,
      changeGiven: undefined,
    }))
    setOperationErrors((current) => ({
      ...current,
      changeGiven: undefined,
    }))
  }

  function updateHandedBy(value: CashHandoverPerson) {
    if (submitLock.current) return

    setHandedBy(value)
    setSaveFeedback(null)
    setSubmitErrors((current) => ({
      ...current,
      handedBy: undefined,
    }))
  }

  function increasePayment() {
    if (submitLock.current) return

    setSaveFeedback(null)
    const result = addAmount(amountReceived, PAYMENT_INCREMENT)

    if (result.success === false) {
      setOperationErrors((current) => ({
        ...current,
        amountReceived: result.error,
      }))
      return
    }

    updatePayment(result.value)
  }

  function increaseChange(increment: number) {
    if (submitLock.current) return

    setSaveFeedback(null)
    const result = addAmount(changeGiven, increment)

    if (result.success === false) {
      setOperationErrors((current) => ({
        ...current,
        changeGiven: result.error,
      }))
      return
    }

    updateChange(result.value)
  }

  function clearForm() {
    setAmountReceived(null)
    setChangeGiven(null)
    setHandedBy(null)
    setSubmitErrors({})
    setOperationErrors({})
  }

  function resetForm() {
    if (submitLock.current) return

    clearForm()
    setSaveFeedback(null)
  }

  async function saveTransaction() {
    if (submitLock.current) return

    setSaveFeedback(null)

    const validation = validateTransaction({
      amountReceived,
      changeGiven,
      handedBy,
    })

    setSubmitErrors(validation.valid === false ? validation.errors : {})
    setOperationErrors({})

    if (validation.valid === false) return

    submitLock.current = true
    setIsSaving(true)

    try {
      const transaction = await repository.create(validation.data)

      clearForm()
      setSaveFeedback({
        type: 'success',
        message: 'Transaksi berhasil disimpan di perangkat ini.',
      })

      return transaction
    } catch (error) {
      if (error instanceof TransactionValidationError) {
        setSubmitErrors(error.errors)
      } else {
        setSaveFeedback({
          type: 'error',
          message: 'Transaksi belum tersimpan. Isian tetap ada; silakan coba lagi.',
        })
      }
    } finally {
      submitLock.current = false
      setIsSaving(false)
    }
  }

  return {
    amountReceived,
    changeGiven,
    handedBy,
    transactionAmount,
    errors,
    isSaving,
    saveFeedback,
    updatePayment,
    updateChange,
    updateHandedBy,
    increasePayment,
    increaseChange,
    saveTransaction,
    resetForm,
  }
}
