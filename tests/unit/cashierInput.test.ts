import { describe, expect, it } from 'vitest'
import { appendTripleZero, calculateChange, validateCashierInput } from '../../src/features/cashier/utils/cashierInput'

describe('price-first cashier logic', () => {
  it.each([[274000, 300000, 26000], [235000, 250000, 15000], [500000, 500000, 0], [274000, 250000, -24000]])('calculates price %s paid %s', (price, paid, change) => {
    expect(calculateChange(price, paid)).toBe(change)
    expect(validateCashierInput({ transactionAmount: price, amountReceived: paid, handedBy: 'Isma' }).valid).toBe(change >= 0)
  })
  it.each([null, undefined, '', '274000', 0, -1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])('rejects invalid price %s', (price) => {
    expect(calculateChange(price, 300000)).toBeNull()
    expect(validateCashierInput({ transactionAmount: price, amountReceived: 300000, handedBy: 'Papa' }).valid).toBe(false)
  })
  it.each([null, undefined, '', '300000', -1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])('rejects invalid received %s', (paid) => {
    expect(validateCashierInput({ transactionAmount: 274000, amountReceived: paid, handedBy: 'Papa' }).valid).toBe(false)
  })
  it.each([[3, 3000], [25, 25000], [274, 274000], [300, 300000], [1250, 1250000], [0, 0], [null, null]])('appends 000 to %s', (value, expected) => {
    expect(appendTripleZero(value)).toEqual({ success: true, value: expected })
  })
  it('supports repetition and rejects overflow before mutating a value', () => {
    expect(appendTripleZero(3000)).toEqual({ success: true, value: 3000000 })
    expect(appendTripleZero(Math.floor(Number.MAX_SAFE_INTEGER / 1000)).success).toBe(true)
    expect(appendTripleZero(Math.floor(Number.MAX_SAFE_INTEGER / 1000) + 1).success).toBe(false)
  })
  it('preserves persisted semantics and requires a selected known person', () => {
    const input = { transactionAmount: 274000, amountReceived: 300000, handedBy: 'Isma' }
    expect(validateCashierInput(input)).toEqual({ valid: true, data: { ...input, changeGiven: 26000 } })
    for (const handedBy of [null, '', 'Other', 1]) expect(validateCashierInput({ ...input, handedBy }).valid).toBe(false)
  })
})
