import { describe, expect, it } from 'vitest'
import {
  addAmount,
  calculateTransactionAmount,
  validateTransaction,
} from '../../src/features/cashier/utils/transactionLogic'

const validInput = {
  amountReceived: 300000,
  changeGiven: 26000,
  handedBy: 'Papa',
}

describe('calculateTransactionAmount', () => {
  it.each([
    [300000, 26000, 274000],
    [250000, 15000, 235000],
    [500000, 0, 500000],
    [Number.MAX_SAFE_INTEGER, 0, Number.MAX_SAFE_INTEGER],
  ])(
    'pembayaran %s dikurangi kembalian %s menghasilkan %s',
    (payment, change, expected) => {
      expect(calculateTransactionAmount(payment, change)).toBe(expected)
    },
  )

  it.each([
    [null, 0],
    [100000, null],
    [0, 0],
    [-1, 0],
    [100000, -1],
    [100.5, 0],
    [100000, 0.5],
    ['100000', 0],
    [Number.NaN, 0],
    [Number.POSITIVE_INFINITY, 0],
    [Number.MAX_SAFE_INTEGER + 1, 0],
    [100000, 100000],
    [100000, 100001],
  ] as const)(
    'menolak pembayaran %s dan kembalian %s',
    (payment, change) => {
      expect(calculateTransactionAmount(payment, change)).toBeNull()
    },
  )
})

describe('addAmount', () => {
  it.each([
    [null, 50000, 50000],
    [200000, 50000, 250000],
    [250000, 50000, 300000],
    [null, 5000, 5000],
    [1000, 20000, 21000],
    [21000, 5000, 26000],
    [Number.MAX_SAFE_INTEGER - 1, 1, Number.MAX_SAFE_INTEGER],
  ] as const)(
    'nominal %s ditambah %s menghasilkan %s',
    (currentValue, increment, expected) => {
      expect(addAmount(currentValue, increment)).toEqual({
        success: true,
        value: expected,
      })
    },
  )

  it('mendukung penambahan kembalian berulang dari input kosong', () => {
    let currentValue: number | null = null

    for (const increment of [20000, 20000, 5000]) {
      const result = addAmount(currentValue, increment)

      expect(result.success).toBe(true)

      if (result.success === true) {
        currentValue = result.value
      }
    }

    expect(currentValue).toBe(45000)
  })

  it.each([
    [-1, 5000],
    [0.5, 5000],
    [Number.NaN, 5000],
    [100000, 0],
    [100000, -1],
    [100000, 0.5],
    [0, Number.POSITIVE_INFINITY],
    [Number.MAX_SAFE_INTEGER, 1],
    [Number.MAX_SAFE_INTEGER - 49999, 50000],
  ])(
    'menolak nominal %s dengan tambahan %s',
    (currentValue, increment) => {
      expect(addAmount(currentValue, increment)).toMatchObject({
        success: false,
        error: expect.stringMatching(/\S/),
      })
    },
  )
})

describe('validateTransaction', () => {
  it('menerima transaksi valid dan menghitung harga asli', () => {
    expect(validateTransaction(validInput)).toEqual({
      valid: true,
      data: {
        amountReceived: 300000,
        changeGiven: 26000,
        handedBy: 'Papa',
        transactionAmount: 274000,
      },
    })
  })

  it('menerima kembalian nol sebagai uang pas', () => {
    expect(
      validateTransaction({
        ...validInput,
        changeGiven: 0,
      }),
    ).toEqual({
      valid: true,
      data: {
        amountReceived: 300000,
        changeGiven: 0,
        handedBy: 'Papa',
        transactionAmount: 300000,
      },
    })
  })

  it.each([
    'Papa',
    'Mama',
    'Isma',
    'Aulia',
    'Abdul',
    'Siwa',
    'Risna',
    'Stev',
  ])('menerima nama %s', (person) => {
    expect(
      validateTransaction({
        ...validInput,
        handedBy: person,
      }),
    ).toMatchObject({
      valid: true,
      data: { handedBy: person },
    })
  })

  it.each([
    ['amountReceived', null],
    ['amountReceived', undefined],
    ['amountReceived', ''],
    ['amountReceived', 0],
    ['amountReceived', -1],
    ['amountReceived', 100.5],
    ['amountReceived', '300000'],
    ['amountReceived', Number.NaN],
    ['amountReceived', Number.POSITIVE_INFINITY],
    ['amountReceived', Number.MAX_SAFE_INTEGER + 1],
    ['changeGiven', null],
    ['changeGiven', undefined],
    ['changeGiven', ''],
    ['changeGiven', -1],
    ['changeGiven', 0.5],
    ['changeGiven', '26000'],
    ['changeGiven', Number.NaN],
    ['changeGiven', Number.POSITIVE_INFINITY],
    ['changeGiven', Number.MAX_SAFE_INTEGER + 1],
    ['changeGiven', 300000],
    ['changeGiven', 300001],
    ['handedBy', null],
    ['handedBy', undefined],
    ['handedBy', ''],
    ['handedBy', 'Nama lain'],
    ['handedBy', 123],
  ] as const)(
    'menolak field %s dengan nilai %s',
    (field, value) => {
      const result = validateTransaction({
        ...validInput,
        [field]: value,
      })

      expect(result.valid).toBe(false)

      if (result.valid === false) {
        expect(result.errors).toHaveProperty(
          field,
          expect.stringMatching(/\S/),
        )
      }
    },
  )
})