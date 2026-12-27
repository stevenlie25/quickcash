import { validateTransaction, type TransactionErrors } from './transactionLogic'

export function calculateChange(price: unknown, received: unknown): number | null {
  if (typeof price !== 'number' || !Number.isSafeInteger(price) || price <= 0 ||
    typeof received !== 'number' || !Number.isSafeInteger(received) || received < 0) return null
  return received - price
}

export function appendTripleZero(value: number | null) {
  if (value === null) return { success: true as const, value: null }
  if (!Number.isSafeInteger(value) || value < 0 || value > Math.floor(Number.MAX_SAFE_INTEGER / 1000)) {
    return { success: false as const, error: 'Penambahan 000 ditolak karena nominal terlalu besar.' }
  }
  return { success: true as const, value: value * 1000 }
}

export function validateCashierInput(input: { transactionAmount: unknown; amountReceived: unknown; handedBy: unknown }) {
  const errors: TransactionErrors = {}
  if (input.transactionAmount == null || input.transactionAmount === '') errors.transactionAmount = 'Uang pembayaran (harga asli) wajib diisi.'
  else if (typeof input.transactionAmount !== 'number' || !Number.isSafeInteger(input.transactionAmount) || input.transactionAmount <= 0) errors.transactionAmount = 'Harga asli harus berupa bilangan bulat positif dalam batas aman.'
  if (Object.keys(errors).length) return { valid: false as const, errors }
  if (input.amountReceived == null || input.amountReceived === '') return { valid: false as const, errors: { amountReceived: 'Uang yang dibayarkan wajib diisi.' } }
  const change = calculateChange(input.transactionAmount, input.amountReceived)
  if (change === null) return { valid: false as const, errors: { amountReceived: 'Pembayaran harus berupa bilangan bulat dalam batas aman.' } }
  if (change < 0) return { valid: false as const, errors: { amountReceived: 'Uang yang dibayarkan masih kurang dari harga asli.' } }
  // Reuse the persisted-record validator; the meanings of all three stored amounts stay unchanged.
  return validateTransaction({ amountReceived: input.amountReceived, changeGiven: change, handedBy: input.handedBy })
}
