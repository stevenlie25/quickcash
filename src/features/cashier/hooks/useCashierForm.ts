import { useRef, useState } from 'react'
import { useUpdateBlocker } from '../../../pwa/updateBlockers'
import { transactionRepository, TransactionValidationError } from '../../../database/repositories/transactionRepository'
import { isActiveHandoverPerson, type CashHandoverPerson } from '../../../types/transaction'
import { PAYMENT_INCREMENT } from '../constants'
import { addAmount, type TransactionErrors } from '../utils/transactionLogic'
import { appendTripleZero } from '../utils/cashierInput'
import { calculateModeResult, convertCashierMode, validateModeAmounts, type CashierMode } from '../utils/cashierModes'

export function useCashierForm(repository: Pick<typeof transactionRepository, 'create'> = transactionRepository) {
  const [mode, setMode] = useState<CashierMode>('payment')
  const [modeAmount, setModeAmount] = useState<number | null>(null)
  const [amountReceived, setAmountReceived] = useState<number | null>(null)
  const [handedBy, setHandedBy] = useState<CashHandoverPerson | null>(null)
  const [notes, setNotes] = useState('')
  const [errors, setErrors] = useState<TransactionErrors>({})
  const [isSaving, setIsSaving] = useState(false)
  const [saveFeedback, setSaveFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const [pendingMode, setPendingMode] = useState<CashierMode | null>(null)
  const [nameDialog, setNameDialog] = useState(false)
  const [candidatePerson, setCandidatePerson] = useState<CashHandoverPerson | null>(null)
  const submitLock = useRef(false)
  const mutable = () => !submitLock.current && !pendingMode && !nameDialog
  const result = calculateModeResult(mode, modeAmount, amountReceived)
  const transactionAmount = mode === 'payment' ? modeAmount : result !== null && result > 0 ? result : null
  const changeGiven = mode === 'change' ? modeAmount : result
  useUpdateBlocker(modeAmount !== null || amountReceived !== null || handedBy !== null || notes.length > 0 || isSaving || nameDialog || pendingMode !== null)

  function updatePayment(value: number | null) {
    if (!mutable()) return
    setAmountReceived(value)
    setSaveFeedback(null)
    setErrors((current) => ({ ...current, amountReceived: undefined, changeGiven: mode === 'change' ? undefined : current.changeGiven }))
  }
  function updateModeAmount(value: number | null) {
    if (!mutable()) return
    setModeAmount(value)
    setSaveFeedback(null)
    setErrors((current) => ({ ...current, transactionAmount: undefined, changeGiven: undefined, amountReceived: undefined }))
  }
  function updatePrice(value: number | null) { if (mode === 'payment') updateModeAmount(value) }
  function updateChange(value: number | null) { if (mode === 'change') updateModeAmount(value) }
  function updateHandedBy(value: CashHandoverPerson) {
    if (!mutable()) return
    setHandedBy(value)
    setSaveFeedback(null)
    setErrors((current) => ({ ...current, handedBy: undefined }))
  }
  function updateNotes(value: string) { if (mutable()) { setNotes(value); setSaveFeedback(null) } }
  function shortcut(value: ReturnType<typeof addAmount>, field: 'amountReceived' | 'changeGiven') {
    if (!value.success) { setErrors((current) => ({ ...current, [field]: value.error })); return }
    if (field === 'amountReceived') updatePayment(value.value)
    else updateChange(value.value)
  }
  function increasePayment() { if (mutable()) shortcut(addAmount(amountReceived, PAYMENT_INCREMENT), 'amountReceived') }
  function increaseChange(increment: number) { if (mutable() && mode === 'change') shortcut(addAmount(modeAmount, increment), 'changeGiven') }
  function appendZeros() {
    if (!mutable()) return
    const value = appendTripleZero(modeAmount)
    if (!value.success) { setErrors((current) => ({ ...current, [mode === 'payment' ? 'transactionAmount' : 'changeGiven']: value.error })); return }
    updateModeAmount(value.value)
  }
  function payExact() {
    if (mode === 'payment' && typeof modeAmount === 'number' && Number.isSafeInteger(modeAmount) && modeAmount > 0) updatePayment(modeAmount)
  }
  function applyMode(target: CashierMode, value: number | null) {
    setMode(target)
    setModeAmount(value)
    setPendingMode(null)
    setErrors({})
    setSaveFeedback(null)
  }
  function requestMode(target: CashierMode) {
    if (!mutable() || target === mode) return
    const conversion = convertCashierMode(mode, target, modeAmount, amountReceived)
    if (conversion.needsConfirmation) setPendingMode(target)
    else applyMode(target, conversion.value)
  }
  function confirmMode() { if (!submitLock.current && pendingMode && !nameDialog) applyMode(pendingMode, null) }
  function cancelMode() { if (!submitLock.current) setPendingMode(null) }
  function clearForm() {
    setModeAmount(null); setAmountReceived(null); setHandedBy(null); setNotes('')
    setErrors({}); setNameDialog(false); setCandidatePerson(null); setPendingMode(null)
  }
  function resetForm() { if (mutable()) { clearForm(); setSaveFeedback(null) } }
  function closeNameDialog() { if (!submitLock.current) { setNameDialog(false); setCandidatePerson(null) } }
  function chooseCandidate(value: CashHandoverPerson) {
    if (nameDialog && !submitLock.current && isActiveHandoverPerson(value)) setCandidatePerson(value)
  }

  async function persist(person: CashHandoverPerson | null) {
    if (submitLock.current) return
    const validation = validateModeAmounts(mode, modeAmount, amountReceived)
    setSaveFeedback(null)
    if (!validation.valid) { setErrors(validation.errors); return }
    if (!isActiveHandoverPerson(person)) {
      setErrors({ handedBy: person == null ? 'Pilih yang menyerahkan uang.' : 'Nama yang dipilih tidak dikenali.' })
      return
    }
    setErrors({})
    setHandedBy(person)
    submitLock.current = true
    setIsSaving(true)
    try {
      const transaction = await repository.create({ ...validation.data, handedBy: person, notes })
      clearForm()
      setSaveFeedback({ type: 'success', message: 'Transaksi berhasil disimpan di perangkat ini.' })
      return transaction
    } catch (error) {
      if (error instanceof TransactionValidationError) setErrors(error.errors)
      setSaveFeedback({ type: 'error', message: 'Transaksi belum tersimpan. Isian tetap ada; silakan coba lagi.' })
    } finally {
      submitLock.current = false
      setIsSaving(false)
    }
  }
  async function saveTransaction() {
    if (!mutable()) return
    const validation = validateModeAmounts(mode, modeAmount, amountReceived)
    setSaveFeedback(null)
    if (!validation.valid) { setErrors(validation.errors); return }
    if (handedBy === null) {
      setErrors({}); setCandidatePerson(null); setNameDialog(true)
      return
    }
    return persist(handedBy)
  }
  async function confirmName() {
    if (!nameDialog || submitLock.current || !isActiveHandoverPerson(candidatePerson)) return
    return persist(candidatePerson)
  }

  return {
    mode, modeAmount, amountReceived, transactionAmount, changeGiven, result, handedBy, notes,
    errors, isSaving, saveFeedback, nameDialog, candidatePerson, pendingMode,
    updatePayment, updatePrice, updateChange, updateModeAmount, updateHandedBy, updateNotes,
    increasePayment, increaseChange, appendZeros, payExact, requestMode, confirmMode, cancelMode,
    closeNameDialog, chooseCandidate, confirmName, saveTransaction, resetForm,
  }
}
