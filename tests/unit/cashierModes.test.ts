import { describe, expect, it } from 'vitest'
import { calculateModeResult, convertCashierMode, validateModeAmounts, type CashierMode } from '../../src/features/cashier/utils/cashierModes'
import { ACTIVE_HANDOVER_PEOPLE, CASH_HANDOVER_PEOPLE, isActiveHandoverPerson } from '../../src/types/transaction'

describe('two input modes', () => {
  it.each([
    ['payment', 274000, 300000, 274000, 26000], ['change', 26000, 300000, 274000, 26000],
    ['payment', 235000, 250000, 235000, 15000], ['change', 15000, 250000, 235000, 15000],
    ['payment', 500000, 500000, 500000, 0], ['change', 0, 500000, 500000, 0],
    ['payment', 1, Number.MAX_SAFE_INTEGER, 1, Number.MAX_SAFE_INTEGER - 1],
    ['change', Number.MAX_SAFE_INTEGER - 1, Number.MAX_SAFE_INTEGER, 1, Number.MAX_SAFE_INTEGER - 1],
  ] as const)('normalizes %s %s/%s without changing stored meanings', (mode, value, paid, price, change) => {
    expect(validateModeAmounts(mode, value, paid)).toEqual({ valid: true, data: { transactionAmount: price, amountReceived: paid, changeGiven: change } })
  })
  it.each(['payment', 'change'] as const)('rejects bad numeric values in %s', (mode) => {
    for (const invalid of [null, undefined, '', '26000', -1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
      expect(validateModeAmounts(mode, invalid, 300000).valid).toBe(false)
      expect(validateModeAmounts(mode, 26000, invalid).valid).toBe(false)
      expect(calculateModeResult(mode, invalid, 300000)).toBeNull()
    }
    expect(validateModeAmounts(mode, 26000, 0).valid).toBe(false)
  })
  it.each([['payment', 0, 300000], ['payment', 274000, 250000], ['change', 300000, 300000], ['change', 300001, 300000]] as const)('rejects invalid relationship %s/%s/%s', (mode, value, received) => {
    expect(validateModeAmounts(mode, value, received).valid).toBe(false)
  })
  it('can display shortage without treating it as valid', () => {
    expect(calculateModeResult('payment', 274000, 250000)).toBe(-24000)
    expect(calculateModeResult('change', 300001, 300000)).toBe(-1)
  })
  it('round trips a transaction between modes, including zero change', () => {
    expect(convertCashierMode('payment', 'change', 274000, 300000)).toEqual({ needsConfirmation: false, value: 26000 })
    expect(convertCashierMode('change', 'payment', 26000, 300000)).toEqual({ needsConfirmation: false, value: 274000 })
    expect(convertCashierMode('change', 'payment', 0, 300000)).toEqual({ needsConfirmation: false, value: 300000 })
  })
  it.each(['payment', 'change'] as CashierMode[])('asks before dropping an entered %s amount, but not a blank one', (mode) => {
    const target = mode === 'payment' ? 'change' : 'payment'
    expect(convertCashierMode(mode, target, null, 300000)).toEqual({ needsConfirmation: false, value: null })
    expect(convertCashierMode(mode, target, 26000, null)).toEqual({ needsConfirmation: true })
    expect(convertCashierMode(mode, target, 300001, 300000)).toEqual({ needsConfirmation: true })
  })
  it('keeps active order separate from archived names', () => {
    expect([...ACTIVE_HANDOVER_PEOPLE]).toEqual(['Isma', 'Papa', 'Mama', 'Stev', 'Siwa', 'Risna', 'Sidul', 'Aulia'])
    expect(CASH_HANDOVER_PEOPLE).toContain('Abdul')
    expect(isActiveHandoverPerson('Abdul')).toBe(false)
    expect(isActiveHandoverPerson('Sidul')).toBe(true)
  })
})
