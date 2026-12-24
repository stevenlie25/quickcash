import { describe, expect, it } from 'vitest'
import { matchesTransactionSearch } from '../../src/features/transactions/utils/transactionSearch'
import type { Transaction } from '../../src/types/transaction'

const transaction: Transaction = {
  id: 'bfc9c30d-6a9e-4b95-8137-601c7747e834',
  handedBy: 'Papa',
  amountReceived: 300000,
  changeGiven: 26000,
  transactionAmount: 274000,
  createdAt: 1700000000000,
  updatedAt: 1700000000000,
  cancelledAt: null,
  status: 'completed',
  notes: 'Pembelian sore',
}

describe('matchesTransactionSearch', () => {
  it.each([
    '',
    '   ',
    'papa',
    'PAPA',
    '  Papa  ',
    'bfc9c30d',
    '7747e834',
    'PEMBELIAN',
    'sore',
    '300000',
    '300.000',
    'Rp300.000',
    'Rp 300.000',
    '000300000',
    '26000',
    '26.000',
    'Rp26.000',
    '274000',
    '274.000',
    'Rp274.000',
  ])('menemukan transaksi dengan pencarian "%s"', (query) => {
    expect(matchesTransactionSearch(transaction, query)).toBe(true)
  })

  it.each([
    'Mama',
    'id-tidak-ada',
    'pagi',
    '300',
    '300.00',
    '300,000',
    'Rp300.001',
    '-300000',
    '300000.5',
  ])('tidak menemukan transaksi dengan pencarian "%s"', (query) => {
    expect(matchesTransactionSearch(transaction, query)).toBe(false)
  })

  it('menangani nama dan catatan yang belum tersedia', () => {
    const legacyTransaction: Transaction = {
      ...transaction,
      handedBy: null,
      notes: null,
    }

    expect(
      matchesTransactionSearch(legacyTransaction, 'papa'),
    ).toBe(false)

    expect(
      matchesTransactionSearch(legacyTransaction, 'bfc9c30d'),
    ).toBe(true)
  })

  it('menemukan kembalian nol', () => {
    const exactPayment: Transaction = {
      ...transaction,
      changeGiven: 0,
      transactionAmount: 300000,
    }

    expect(
      matchesTransactionSearch(exactPayment, 'Rp0'),
    ).toBe(true)
  })

  it('mencocokkan angka besar tanpa pembulatan', () => {
    const largeTransaction: Transaction = {
      ...transaction,
      amountReceived: Number.MAX_SAFE_INTEGER,
      changeGiven: 0,
      transactionAmount: Number.MAX_SAFE_INTEGER,
    }

    expect(
      matchesTransactionSearch(
        largeTransaction,
        'Rp9.007.199.254.740.991',
      ),
    ).toBe(true)

    expect(
      matchesTransactionSearch(
        largeTransaction,
        'Rp9.007.199.254.740.992',
      ),
    ).toBe(false)
  })

  it('tetap dapat menemukan transaksi yang dibatalkan', () => {
    const cancelledTransaction: Transaction = {
      ...transaction,
      status: 'cancelled',
      cancelledAt: 1700000001000,
      updatedAt: 1700000001000,
    }

    expect(
      matchesTransactionSearch(cancelledTransaction, 'papa'),
    ).toBe(true)
  })
})