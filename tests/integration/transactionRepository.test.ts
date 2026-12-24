import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { QuickCashDatabase } from '../../src/database/db'
import {
  createTransactionRepository,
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
})