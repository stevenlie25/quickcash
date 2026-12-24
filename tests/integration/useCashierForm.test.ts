// @vitest-environment jsdom

import 'fake-indexeddb/auto'
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  TransactionValidationError,
  type createTransactionRepository,
} from '../../src/database/repositories/transactionRepository'
import { useCashierForm } from '../../src/features/cashier/hooks/useCashierForm'
import type { Transaction } from '../../src/types/transaction'

type Repository = ReturnType<typeof createTransactionRepository>
type CashierForm = ReturnType<typeof useCashierForm>

const savedTransaction: Transaction = {
  id: '00000000-0000-4000-8000-000000000001',
  amountReceived: 300000,
  changeGiven: 26000,
  transactionAmount: 274000,
  handedBy: 'Papa',
  createdAt: 1700000000000,
  updatedAt: 1700000000000,
  cancelledAt: null,
  status: 'completed',
  notes: null,
}

function setupForm() {
  const repository = {
    create: vi.fn<Repository['create']>()
      .mockResolvedValue(savedTransaction),
    getById: vi.fn<Repository['getById']>()
      .mockResolvedValue(undefined),
    getAll: vi.fn<Repository['getAll']>()
      .mockResolvedValue([]),
  }

  const { result } = renderHook(
    () => useCashierForm(repository),
    { reactStrictMode: true },
  )

  return { result, repository }
}

function fillValidForm(form: CashierForm) {
  act(() => {
    form.updatePayment(300000)
    form.updateChange(26000)
    form.updateHandedBy('Papa')
  })
}

function deferredSave() {
  let resolve!: (transaction: Transaction) => void

  const promise = new Promise<Transaction>((resolvePromise) => {
    resolve = resolvePromise
  })

  return { promise, resolve }
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('useCashierForm', () => {
  it('menampilkan pesan wajib isi hanya saat mencoba menyimpan', async () => {
    const { result, repository } = setupForm()

    expect(result.current.errors.amountReceived).toBeUndefined()
    expect(result.current.errors.changeGiven).toBeUndefined()
    expect(result.current.errors.handedBy).toBeUndefined()

    await act(async () => {
      await result.current.saveTransaction()
    })

    expect(result.current.errors.amountReceived)
      .toEqual(expect.any(String))

    act(() => {
      result.current.updatePayment(300000)
    })

    expect(result.current.errors.amountReceived).toBeUndefined()
    expect(result.current.errors.changeGiven).toBeUndefined()

    await act(async () => {
      await result.current.saveTransaction()
    })

    expect(result.current.errors.changeGiven)
      .toEqual(expect.any(String))

    act(() => {
      result.current.updateChange(0)
    })

    expect(result.current.errors.changeGiven).toBeUndefined()
    expect(result.current.errors.handedBy).toBeUndefined()

    await act(async () => {
      await result.current.saveTransaction()
    })

    expect(result.current.errors.handedBy)
      .toEqual(expect.any(String))

    act(() => {
      result.current.updateHandedBy('Papa')
    })

    expect(result.current.errors.handedBy).toBeUndefined()
    expect(repository.create).not.toHaveBeenCalled()
  })

  it.each([300000, 300001])(
    'menolak kembalian %s tanpa memanggil penyimpanan',
    async (change) => {
      const { result, repository } = setupForm()
      fillValidForm(result.current)

      act(() => {
        result.current.updateChange(change)
      })

      await act(async () => {
        await result.current.saveTransaction()
      })

      expect(repository.create).not.toHaveBeenCalled()
      expect(result.current.errors.changeGiven)
        .toEqual(expect.any(String))
      expect(result.current.amountReceived).toBe(300000)
      expect(result.current.changeGiven).toBe(change)
      expect(result.current.isSaving).toBe(false)
    },
  )

  it('mempertahankan dan mengunci input sampai penyimpanan berhasil', async () => {
    const { result, repository } = setupForm()
    const pending = deferredSave()

    repository.create.mockReturnValueOnce(pending.promise)
    fillValidForm(result.current)

    let saving = Promise.resolve<Transaction | undefined>(undefined)

    act(() => {
      saving = result.current.saveTransaction()
    })

    expect(result.current.isSaving).toBe(true)
    expect(result.current.saveFeedback).toBeNull()
    expect(result.current.amountReceived).toBe(300000)
    expect(result.current.changeGiven).toBe(26000)
    expect(result.current.handedBy).toBe('Papa')

    act(() => {
      result.current.updatePayment(100000)
      result.current.updateChange(0)
      result.current.updateHandedBy('Mama')
      result.current.increasePayment()
      result.current.increaseChange(5000)
      result.current.resetForm()
    })

    expect(result.current.amountReceived).toBe(300000)
    expect(result.current.changeGiven).toBe(26000)
    expect(result.current.handedBy).toBe('Papa')

    await act(async () => {
      pending.resolve(savedTransaction)
      await saving
    })

    expect(repository.create).toHaveBeenCalledTimes(1)
    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        amountReceived: 300000,
        changeGiven: 26000,
        handedBy: 'Papa',
      }),
    )

    expect(result.current.isSaving).toBe(false)
    expect(result.current.amountReceived).toBeNull()
    expect(result.current.changeGiven).toBeNull()
    expect(result.current.handedBy).toBeNull()
    expect(result.current.saveFeedback?.type).toBe('success')
  })

  it('mengabaikan permintaan simpan berulang selama proses berlangsung', async () => {
    const { result, repository } = setupForm()
    const pending = deferredSave()

    repository.create.mockReturnValueOnce(pending.promise)
    fillValidForm(result.current)

    let requests: Array<Promise<Transaction | undefined>> = []

    act(() => {
      requests = [
        result.current.saveTransaction(),
        result.current.saveTransaction(),
        result.current.saveTransaction(),
      ]
    })

    expect(repository.create).toHaveBeenCalledTimes(1)
    expect(result.current.isSaving).toBe(true)

    await act(async () => {
      pending.resolve(savedTransaction)
      await Promise.all(requests)
    })

    expect(repository.create).toHaveBeenCalledTimes(1)
    expect(result.current.isSaving).toBe(false)
  })

  it('mempertahankan input saat gagal dan mengizinkan mencoba kembali', async () => {
    const { result, repository } = setupForm()

    repository.create
      .mockRejectedValueOnce(new Error('Simulasi gagal simpan'))
      .mockResolvedValueOnce(savedTransaction)

    fillValidForm(result.current)

    await act(async () => {
      await result.current.saveTransaction()
    })

    expect(result.current.isSaving).toBe(false)
    expect(result.current.amountReceived).toBe(300000)
    expect(result.current.changeGiven).toBe(26000)
    expect(result.current.handedBy).toBe('Papa')
    expect(result.current.saveFeedback?.type).toBe('error')

    await act(async () => {
      await result.current.saveTransaction()
    })

    expect(repository.create).toHaveBeenCalledTimes(2)
    expect(result.current.isSaving).toBe(false)
    expect(result.current.amountReceived).toBeNull()
    expect(result.current.changeGiven).toBeNull()
    expect(result.current.handedBy).toBeNull()
    expect(result.current.saveFeedback?.type).toBe('success')
  })

  it('menampilkan penolakan validasi repository tanpa mengosongkan input', async () => {
    const { result, repository } = setupForm()

    repository.create.mockRejectedValueOnce(
      new TransactionValidationError({
        handedBy: 'Nama tidak valid.',
      }),
    )

    fillValidForm(result.current)

    await act(async () => {
      await result.current.saveTransaction()
    })

    expect(result.current.errors.handedBy)
      .toEqual(expect.any(String))
    expect(result.current.amountReceived).toBe(300000)
    expect(result.current.changeGiven).toBe(26000)
    expect(result.current.handedBy).toBe('Papa')
    expect(result.current.isSaving).toBe(false)
  })
})