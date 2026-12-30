import type { TransactionErrors } from './transactionLogic'

export type CashierMode = 'payment' | 'change'
interface Amounts { transactionAmount: number; amountReceived: number; changeGiven: number }
type AmountValidation = { valid: true; data: Amounts } | { valid: false; errors: TransactionErrors }
const safe = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0

export function calculateModeResult(mode: CashierMode, value: unknown, received: unknown): number | null {
  if (!safe(value) || !safe(received) || (mode === 'payment' && value === 0) || (mode === 'change' && received === 0)) return null
  return received - value
}

export function validateModeAmounts(mode: CashierMode, value: unknown, received: unknown): AmountValidation {
  const field = mode === 'payment' ? 'transactionAmount' : 'changeGiven'
  const label = mode === 'payment' ? 'Uang pembayaran (harga asli)' : 'Uang kembalian'
  if (value == null || value === '') return { valid: false, errors: { [field]: `${label} wajib diisi.` } }
  if (!safe(value) || (mode === 'payment' && value === 0)) return { valid: false, errors: { [field]: `${label} harus berupa bilangan bulat ${mode === 'payment' ? 'positif' : 'minimal nol'} dalam batas aman.` } }
  if (received == null || received === '') return { valid: false, errors: { amountReceived: 'Uang yang dibayarkan wajib diisi.' } }
  if (!safe(received) || received === 0) return { valid: false, errors: { amountReceived: 'Pembayaran harus berupa bilangan bulat positif dalam batas aman.' } }
  if (mode === 'payment' && received < value) return { valid: false, errors: { amountReceived: 'Uang yang dibayarkan masih kurang dari harga asli.' } }
  if (mode === 'change' && received <= value) return { valid: false, errors: { changeGiven: 'Kembalian harus lebih kecil dari uang yang dibayarkan.' } }
  return { valid: true, data: { amountReceived: received, transactionAmount: mode === 'payment' ? value : received - value, changeGiven: mode === 'change' ? value : received - value } }
}

export function convertCashierMode(from: CashierMode, to: CashierMode, value: number | null, received: number | null) {
  if (from === to || value === null) return { needsConfirmation: false as const, value }
  const result = validateModeAmounts(from, value, received)
  if (!result.valid) return { needsConfirmation: true as const }
  return { needsConfirmation: false as const, value: to === 'payment' ? result.data.transactionAmount : result.data.changeGiven }
}
