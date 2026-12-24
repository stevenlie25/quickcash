import type { Transaction } from '../../types/transaction'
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

export function createTransactionRepository(
  database: QuickCashDatabase = db,
) {
  async function create(
    input: CreateTransactionInput,
  ): Promise<Transaction> {
    const validation = validateTransaction(input)

    if (validation.valid === false) {
      throw new TransactionValidationError(validation.errors)
    }

    if (input.notes != null && typeof input.notes !== 'string') {
      throw new Error('Catatan harus berupa teks.')
    }

    const notes =
      typeof input.notes === 'string'
        ? input.notes.trim() || null
        : null

    const timestamp = Date.now()

    const transaction: Transaction = {
      id: globalThis.crypto.randomUUID(),
      ...validation.data,
      createdAt: timestamp,
      updatedAt: timestamp,
      cancelledAt: null,
      status: 'completed',
      notes,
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

  return {
    create,
    getById,
    getAll,
  }
}

export const transactionRepository = createTransactionRepository()