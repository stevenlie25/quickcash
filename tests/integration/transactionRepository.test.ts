import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { QuickCashDatabase } from '../../src/database/db'
import {
  createTransactionRepository,
  TransactionNotEditableError,
  TransactionNotFoundError,
  TransactionValidationError,
} from '../../src/database/repositories/transactionRepository'

const validInput = {
  amountReceived: 300000,
  changeGiven: 26000,
  handedBy: 'Papa',
}

describe('transactionRepository', () => {
  let database: QuickCashDatabase
  let repository: ReturnType<typeof createTransactionRepository>

  beforeEach(() => {
    database = new QuickCashDatabase(
      `QuickCash-test-${globalThis.crypto.randomUUID()}`,
    )
    repository = createTransactionRepository(database)
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    await database.delete()
  })

  it('menyimpan transaksi lengkap dan dapat membacanya kembali', async () => {
    const timestamp = 1700000000000
    vi.spyOn(Date, 'now').mockReturnValue(timestamp)

    const transaction = await repository.create(validInput)

    expect(transaction.id).toEqual(expect.stringMatching(/\S/))
    expect(transaction).toMatchObject({
      amountReceived: 300000,
      changeGiven: 26000,
      transactionAmount: 274000,
      handedBy: 'Papa',
      createdAt: timestamp,
      updatedAt: timestamp,
      cancelledAt: null,
      status: 'completed',
      notes: null,
    })

    expect(await repository.getById(transaction.id)).toEqual(transaction)
    expect(await database.transactions.count()).toBe(1)
  })

  it('mempertahankan data setelah koneksi database dibuka ulang', async () => {
    const transaction = await repository.create(validInput)
    const databaseName = database.name

    database.close()

    database = new QuickCashDatabase(databaseName)
    repository = createTransactionRepository(database)
    await database.open()

    expect(await repository.getById(transaction.id)).toEqual(transaction)
  })

  it('mengembalikan undefined untuk ID yang tidak ditemukan', async () => {
    expect(
      await repository.getById('id-yang-tidak-ada'),
    ).toBeUndefined()
  })

  it('mengurutkan transaksi dari timestamp terbaru', async () => {
    const clock = vi.spyOn(Date, 'now')

    clock.mockReturnValue(1700000000000)
    const first = await repository.create(validInput)

    clock.mockReturnValue(1700000001000)
    const second = await repository.create({
      ...validInput,
      handedBy: 'Mama',
    })

    expect(await repository.getAll()).toEqual([second, first])
  })

  it('memberikan ID berbeda meskipun timestamp sama', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(1700000000000)

    const first = await repository.create(validInput)
    const second = await repository.create(validInput)

    expect(first.createdAt).toBe(second.createdAt)
    expect(first.id).not.toBe(second.id)
    expect(await database.transactions.count()).toBe(2)
  })

  it.each([
    {
      label: 'pembayaran nol',
      patch: { amountReceived: 0 },
    },
    {
      label: 'kembalian sama dengan pembayaran',
      patch: { changeGiven: 300000 },
    },
    {
      label: 'nama kosong',
      patch: { handedBy: null },
    },
  ])('menolak $label tanpa menyimpan record', async ({ patch }) => {
    await expect(
      repository.create({
        ...validInput,
        ...patch,
      }),
    ).rejects.toBeInstanceOf(TransactionValidationError)

    expect(await database.transactions.count()).toBe(0)
  })

  it('menolak catatan selain teks tanpa menyimpan record', async () => {
    await expect(
      repository.create({
        ...validInput,
        notes: 123,
      }),
    ).rejects.toBeInstanceOf(Error)

    expect(await database.transactions.count()).toBe(0)
  })

  it('meneruskan kegagalan database tanpa membuat record', async () => {
    const storageError = new Error('Simulasi kegagalan penyimpanan')

    vi.spyOn(database.transactions, 'add')
      .mockRejectedValueOnce(storageError)

    await expect(
      repository.create(validInput),
    ).rejects.toBe(storageError)

    expect(await database.transactions.count()).toBe(0)
  })

  it('menolak ID duplikat dan mempertahankan record sebelumnya', async () => {
    const fixedId = '00000000-0000-4000-8000-000000000001'

    vi.spyOn(globalThis.crypto, 'randomUUID').mockReturnValue(fixedId)

    const original = await repository.create(validInput)

    await expect(
      repository.create({
        amountReceived: 500000,
        changeGiven: 0,
        handedBy: 'Mama',
      }),
    ).rejects.toMatchObject({
      name: 'ConstraintError',
    })

    expect(await repository.getById(fixedId)).toEqual(original)
    expect(await database.transactions.count()).toBe(1)
  })

  it('menyimpan catatan setelah menghapus spasi di tepinya', async () => {
    const transaction = await repository.create({
      ...validInput,
      notes: '  Transaksi percobaan  ',
    })

    expect(transaction.notes).toBe('Transaksi percobaan')

    const saved = await repository.getById(transaction.id)
    expect(saved?.notes).toBe('Transaksi percobaan')
  })

  describe('getByDateRange', () => {
    it('mengambil awal inklusif dan akhir eksklusif dari index createdAt', async () => {
      const clock = vi.spyOn(Date, 'now')
      clock.mockReturnValue(999)
      await repository.create(validInput)
      clock.mockReturnValue(1000)
      const first = await repository.create(validInput)
      clock.mockReturnValue(1999)
      const last = await repository.create(validInput)
      clock.mockReturnValue(2000)
      await repository.create(validInput)

      expect(await repository.getByDateRange(1000, 2000))
        .toEqual([first, last])
    })

    it('mengembalikan daftar kosong bila tidak ada transaksi pada rentang', async () => {
      expect(await repository.getByDateRange(1000, 2000)).toEqual([])
    })

    it('mengembalikan semua status agar perhitungan dapat mengecualikan pembatalan', async () => {
      vi.spyOn(Date, 'now').mockReturnValue(1000)
      const original = await repository.create(validInput)
      const cancelled = await repository.cancel(original.id)
      expect(await repository.getByDateRange(1000, 2000)).toEqual([cancelled])
    })

    it.each([
      [1000, 1000],
      [2000, 1000],
      [Number.NaN, 2000],
      [1000, Number.POSITIVE_INFINITY],
      [1000.5, 2000],
    ])('menolak rentang tidak valid %s sampai %s', async (start, end) => {
      await expect(repository.getByDateRange(start, end)).rejects.toBeInstanceOf(RangeError)
      expect(await database.transactions.count()).toBe(0)
    })
  })

  describe('update', () => {
    it('menyimpan hasil edit dan mempertahankan ID serta waktu awal', async () => {
      const clock = vi.spyOn(Date, 'now')
      clock.mockReturnValue(1700000000000)

      const original = await repository.create({
        ...validInput,
        notes: 'Catatan awal',
      })

      clock.mockReturnValue(1700000060000)

      const updated = await repository.update(original.id, {
        amountReceived: 500000,
        changeGiven: 20000,
        handedBy: 'Mama',
        notes: '  Catatan baru  ',
      })

      expect(updated).toEqual({
        ...original,
        amountReceived: 500000,
        changeGiven: 20000,
        transactionAmount: 480000,
        handedBy: 'Mama',
        notes: 'Catatan baru',
        updatedAt: 1700000060000,
      })

      expect(await repository.getById(original.id)).toEqual(updated)
      expect(await database.transactions.count()).toBe(1)
    })

    it('mempertahankan catatan lama jika catatan tidak dikirim', async () => {
      const original = await repository.create({
        ...validInput,
        notes: 'Catatan tetap',
      })

      const updated = await repository.update(original.id, {
        ...validInput,
        handedBy: 'Risna',
      })

      expect(updated.notes).toBe('Catatan tetap')
      expect(updated.handedBy).toBe('Risna')
      expect(await repository.getById(original.id)).toEqual(updated)
    })

    it.each([
      { label: 'null', notes: null },
      { label: 'teks kosong', notes: '' },
      { label: 'hanya spasi', notes: '   ' },
    ])('menghapus catatan ketika diisi $label', async ({ notes }) => {
      const original = await repository.create({
        ...validInput,
        notes: 'Catatan awal',
      })

      const updated = await repository.update(original.id, {
        ...validInput,
        notes,
      })

      expect(updated.notes).toBeNull()
      expect(await repository.getById(original.id)).toEqual(updated)
    })

    it.each([
      {
        label: 'pembayaran nol',
        patch: { amountReceived: 0 },
        expectedError: TransactionValidationError,
      },
      {
        label: 'kembalian sama dengan pembayaran',
        patch: { changeGiven: 300000 },
        expectedError: TransactionValidationError,
      },
      {
        label: 'nama kosong',
        patch: { handedBy: null },
        expectedError: TransactionValidationError,
      },
      {
        label: 'catatan selain teks',
        patch: { notes: 123 },
        expectedError: Error,
      },
    ])(
      'menolak edit dengan $label dan mempertahankan record',
      async ({ patch, expectedError }) => {
        const original = await repository.create({
          ...validInput,
          notes: 'Jangan berubah',
        })

        await expect(
          repository.update(original.id, {
            ...validInput,
            ...patch,
          }),
        ).rejects.toBeInstanceOf(expectedError)

        expect(await repository.getById(original.id)).toEqual(original)
        expect(await database.transactions.count()).toBe(1)
      },
    )

    it('menolak edit transaksi yang sudah dibatalkan', async () => {
      const original = await repository.create(validInput)
      const cancelled = await repository.cancel(original.id)

      await expect(
        repository.update(original.id, {
          amountReceived: 500000,
          changeGiven: 0,
          handedBy: 'Mama',
        }),
      ).rejects.toBeInstanceOf(TransactionNotEditableError)

      expect(await repository.getById(original.id)).toEqual(cancelled)
    })
  })

  describe('cancel', () => {
    it('menandai pembatalan tanpa menghapus isi transaksi', async () => {
      const clock = vi.spyOn(Date, 'now')
      clock.mockReturnValue(1700000000000)

      const original = await repository.create({
        ...validInput,
        notes: 'Tetap tersimpan',
      })

      clock.mockReturnValue(1700000060000)

      const cancelled = await repository.cancel(original.id)

      expect(cancelled).toEqual({
        ...original,
        status: 'cancelled',
        cancelledAt: 1700000060000,
        updatedAt: 1700000060000,
      })

      expect(await repository.getById(original.id)).toEqual(cancelled)
      expect(await repository.getAll()).toEqual([cancelled])
      expect(await database.transactions.count()).toBe(1)
    })

    it('mempertahankan waktu pembatalan pertama saat dibatalkan lagi', async () => {
      const clock = vi.spyOn(Date, 'now')
      clock.mockReturnValue(1700000000000)

      const original = await repository.create(validInput)

      clock.mockReturnValue(1700000060000)
      const firstCancellation = await repository.cancel(original.id)

      clock.mockReturnValue(1700000120000)
      const secondCancellation = await repository.cancel(original.id)

      expect(secondCancellation).toEqual(firstCancellation)
      expect(await repository.getById(original.id)).toEqual(
        firstCancellation,
      )
      expect(await database.transactions.count()).toBe(1)
    })
  })

  describe('keamanan perubahan data', () => {
    it.each(['update', 'cancel'] as const)(
      'menolak %s untuk ID yang tidak ditemukan',
      async (operation) => {
        const original = await repository.create(validInput)

        const result =
          operation === 'update'
            ? repository.update('id-tidak-ada', validInput)
            : repository.cancel('id-tidak-ada')

        await expect(result).rejects.toBeInstanceOf(
          TransactionNotFoundError,
        )

        expect(await repository.getAll()).toEqual([original])
      },
    )

    it.each(['update', 'cancel'] as const)(
      'mempertahankan record ketika penulisan %s gagal',
      async (operation) => {
        const original = await repository.create(validInput)
        const storageError = new Error('Simulasi gagal menulis')

        vi.spyOn(database.transactions, 'put')
          .mockRejectedValueOnce(storageError)

        const result =
          operation === 'update'
            ? repository.update(original.id, {
                amountReceived: 500000,
                changeGiven: 0,
                handedBy: 'Mama',
              })
            : repository.cancel(original.id)

        await expect(result).rejects.toBe(storageError)

        expect(await repository.getById(original.id)).toEqual(original)
        expect(await database.transactions.count()).toBe(1)
      },
    )

    it.each(['update', 'cancel'] as const)(
      'melakukan rollback %s jika transaksi database dibatalkan',
      async (operation) => {
        const original = await repository.create(validInput)
        const abortError = new Error('Simulasi pembatalan transaksi DB')

        const result = database.transaction(
          'rw',
          database.transactions,
          async () => {
            if (operation === 'update') {
              await repository.update(original.id, {
                amountReceived: 500000,
                changeGiven: 0,
                handedBy: 'Mama',
              })
            } else {
              await repository.cancel(original.id)
            }

            // Pastikan ada perubahan sebelum transaksi dibatalkan.
            const changed = await database.transactions.get(original.id)
            expect(changed).not.toEqual(original)

            throw abortError
          },
        )

        await expect(result).rejects.toBe(abortError)

        expect(await repository.getById(original.id)).toEqual(original)
        expect(await database.transactions.count()).toBe(1)
      },
    )

    it('tetap dibatalkan saat edit dan pembatalan berjalan bersamaan', async () => {
      const original = await repository.create(validInput)

      const [editResult, cancelResult] = await Promise.allSettled([
        repository.update(original.id, {
          amountReceived: 500000,
          changeGiven: 20000,
          handedBy: 'Mama',
        }),
        repository.cancel(original.id),
      ])

      expect(cancelResult.status).toBe('fulfilled')

      if (editResult.status === 'rejected') {
        expect(editResult.reason).toBeInstanceOf(
          TransactionNotEditableError,
        )
      }

      const saved = await repository.getById(original.id)

      expect(saved).toMatchObject({
        id: original.id,
        createdAt: original.createdAt,
        status: 'cancelled',
        ...(editResult.status === 'fulfilled'
          ? {
              amountReceived: 500000,
              changeGiven: 20000,
              transactionAmount: 480000,
              handedBy: 'Mama',
            }
          : {
              amountReceived: original.amountReceived,
              changeGiven: original.changeGiven,
              transactionAmount: original.transactionAmount,
              handedBy: original.handedBy,
            }),
      })

      expect(saved?.cancelledAt).toEqual(expect.any(Number))
      expect(saved?.updatedAt).toBe(saved?.cancelledAt)

      if (cancelResult.status === 'fulfilled') {
        expect(saved).toEqual(cancelResult.value)
      }

      expect(await database.transactions.count()).toBe(1)
    })
  })
})
