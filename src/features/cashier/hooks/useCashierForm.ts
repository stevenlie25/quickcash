import { appendTripleZero, calculateChange, validateCashierInput } from '../utils/cashierInput'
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
  const [transactionAmount, setTransactionAmount] = useState<number | null>(null)
  const [handedBy, setHandedBy] = useState<CashHandoverPerson | null>(null)
  const [submitErrors, setSubmitErrors] = useState<TransactionErrors>({})
  const [operationErrors, setOperationErrors] = useState<TransactionErrors>({})
  const [isSaving, setIsSaving] = useState(false)
  const [saveFeedback, setSaveFeedback] = useState<SaveFeedback | null>(null)

  const [notes, setNotes] = useState('')
  const submitLock = useRef(false)
  useUpdateBlocker(amountReceived !== null || transactionAmount !== null || handedBy !== null || notes.length > 0 || isSaving)

  const errors: TransactionErrors = {
    transactionAmount: operationErrors.transactionAmount ?? submitErrors.transactionAmount,
    amountReceived:
      operationErrors.amountReceived ?? submitErrors.amountReceived,
    changeGiven:
      operationErrors.changeGiven ?? submitErrors.changeGiven,
    handedBy: submitErrors.handedBy,
  }

  const changeGiven = calculateChange(transactionAmount, amountReceived)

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

  function updatePrice(value: number | null) {
    if (submitLock.current) return
    setTransactionAmount(value)
    setSaveFeedback(null)
    setSubmitErrors((current) => ({ ...current, transactionAmount: undefined, amountReceived: undefined }))
    setOperationErrors((current) => ({ ...current, transactionAmount: undefined }))
  }

  function updateNotes(value: string) {
    if (submitLock.current) return
    setNotes(value)
    setSaveFeedback(null)
  }

  function appendZeros() {
    if (submitLock.current) return
    const result = appendTripleZero(transactionAmount)
    if (!result.success) {
      setOperationErrors((current) => ({ ...current, transactionAmount: result.error }))
      return
    }
    updatePrice(result.value)
  }

  function payExact() {
    if (submitLock.current || calculateChange(transactionAmount, transactionAmount) === null) return
    updatePayment(transactionAmount)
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

  function clearForm() {
    setAmountReceived(null)
    setTransactionAmount(null)
    setNotes('')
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

    const validation = validateCashierInput({
      amountReceived,
      transactionAmount,
      handedBy,
    })

    setSubmitErrors(validation.valid === false ? validation.errors : {})
    setOperationErrors({})

    if (validation.valid === false) return

    submitLock.current = true
    setIsSaving(true)

    try {
      const transaction = await repository.create({ ...validation.data, notes })

      clearForm()
      setSaveFeedback({
        type: 'success',
        message: 'Transaksi berhasil disimpan di perangkat ini.',
      })

      return transaction
    } catch (error) {
      if (error instanceof TransactionValidationError) {
        setSubmitErrors({ ...error.errors, transactionAmount: error.errors.changeGiven })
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
    updatePrice,
    appendZeros,
    payExact,
    notes,
    updateNotes,
    updateHandedBy,
    increasePayment,
    saveTransaction,
    resetForm,
  }
}
