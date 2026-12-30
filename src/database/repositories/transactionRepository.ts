import type { Transaction } from '../../types/transaction'
import { isActiveHandoverPerson } from '../../types/transaction'
import {
  validateTransaction,
  type TransactionErrors,
} from '../../features/cashier/utils/transactionLogic'
import { db, type QuickCashDatabase } from '../db'

export interface CreateTransactionInput {
  amountReceived: unknown
  changeGiven: unknown
  handedBy: unknown
  notes?: unknown
}

export class TransactionValidationError extends Error {
  readonly errors: TransactionErrors

  constructor(errors: TransactionErrors) {
    super(
      errors.amountReceived ??
        errors.changeGiven ??
        errors.handedBy ??
        'Data transaksi tidak valid.',
    )

    this.name = 'TransactionValidationError'
    this.errors = errors
  }
}

export class TransactionNotFoundError extends Error {
  constructor() {
    super('Transaksi tidak ditemukan.')
    this.name = 'TransactionNotFoundError'
  }
}

export class TransactionNotEditableError extends Error {
  constructor() {
    super('Transaksi yang dibatalkan tidak dapat diubah.')
    this.name = 'TransactionNotEditableError'
  }
}

function prepareInput(input: CreateTransactionInput) {
  const validation = validateTransaction(input)

  if (validation.valid === false) {
    throw new TransactionValidationError(validation.errors)
  }

  if (input.notes != null && typeof input.notes !== 'string') {
    throw new Error('Catatan harus berupa teks.')
  }

  const notes =
    input.notes === undefined
      ? undefined
      : typeof input.notes === 'string'
        ? input.notes.trim() || null
        : null

  return {
    data: validation.data,
    notes,
  }
}

export function createTransactionRepository(
  database: QuickCashDatabase = db,
) {
  async function create(
    input: CreateTransactionInput,
  ): Promise<Transaction> {
    const prepared = prepareInput(input)
    if (!isActiveHandoverPerson(prepared.data.handedBy)) {
      throw new TransactionValidationError({ handedBy: 'Pilih nama aktif untuk transaksi baru.' })
    }
    const timestamp = Date.now()

    const transaction: Transaction = {
      id: globalThis.crypto.randomUUID(),
      ...prepared.data,
      createdAt: timestamp,
      updatedAt: timestamp,
      cancelledAt: null,
      status: 'completed',
      notes: prepared.notes ?? null,
    }

    await database.transactions.add(transaction)

    return transaction
  }

  async function getById(
    id: string,
  ): Promise<Transaction | undefined> {
    return database.transactions.get(id)
  }

  async function getAll(): Promise<Transaction[]> {
    return database.transactions
      .orderBy('createdAt')
      .reverse()
      .toArray()
  }

  async function getByDateRange(
    start: number,
    end: number,
  ): Promise<Transaction[]> {
    if (
      !Number.isSafeInteger(start) ||
      !Number.isSafeInteger(end) ||
      end <= start
    ) {
      throw new RangeError('Rentang waktu transaksi tidak valid.')
    }

    return database.transactions
      .where('createdAt')
      .between(start, end, true, false)
      .toArray()
  }

  async function update(
    id: string,
    input: CreateTransactionInput,
  ): Promise<Transaction> {
    const prepared = prepareInput(input)

    return database.transaction(
      'rw',
      database.transactions,
      async () => {
        const existing = await database.transactions.get(id)

        if (!existing) {
          throw new TransactionNotFoundError()
        }

        if (existing.status === 'cancelled') {
          throw new TransactionNotEditableError()
        }

        const updated: Transaction = {
          ...existing,
          ...prepared.data,
          updatedAt: Date.now(),
          notes:
            prepared.notes === undefined
              ? existing.notes
              : prepared.notes,
        }

        await database.transactions.put(updated)

        return updated
      },
    )
  }

  async function cancel(id: string): Promise<Transaction> {
    return database.transaction(
      'rw',
      database.transactions,
      async () => {
        const existing = await database.transactions.get(id)

        if (!existing) {
          throw new TransactionNotFoundError()
        }

        if (existing.status === 'cancelled') {
          return existing
        }

        const timestamp = Date.now()

        const cancelled: Transaction = {
          ...existing,
          status: 'cancelled',
          cancelledAt: timestamp,
          updatedAt: timestamp,
        }

        await database.transactions.put(cancelled)

        return cancelled
      },
    )
  }

  return {
    create,
    getById,
    getAll,
    getByDateRange,
    update,
    cancel,
  }
}

export const transactionRepository =
  createTransactionRepository()
