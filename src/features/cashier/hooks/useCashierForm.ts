import { useState } from 'react'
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

export function useCashierForm() {
  const [amountReceived, setAmountReceived] = useState<number | null>(null)
  const [changeGiven, setChangeGiven] = useState<number | null>(null)
  const [handedBy, setHandedBy] = useState<CashHandoverPerson | null>(null)
  const [submitErrors, setSubmitErrors] = useState<TransactionErrors>({})
  const [operationErrors, setOperationErrors] = useState<TransactionErrors>({})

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
    setAmountReceived(value)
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
    setChangeGiven(value)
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
    setHandedBy(value)
    setSubmitErrors((current) => ({
      ...current,
      handedBy: undefined,
    }))
  }

  function increasePayment() {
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

  function validateForSubmit() {
    const result = validateTransaction({
      amountReceived,
      changeGiven,
      handedBy,
    })

    setSubmitErrors(result.valid === false ? result.errors : {})
    setOperationErrors({})

    return result
  }

  function resetForm() {
    setAmountReceived(null)
    setChangeGiven(null)
    setHandedBy(null)
    setSubmitErrors({})
    setOperationErrors({})
  }

  return {
    amountReceived,
    changeGiven,
    handedBy,
    transactionAmount,
    errors,
    updatePayment,
    updateChange,
    updateHandedBy,
    increasePayment,
    increaseChange,
    validateForSubmit,
    resetForm,
  }
}
