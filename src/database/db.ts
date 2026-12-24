import { Dexie, type Table } from 'dexie'
import type { Transaction } from '../types/transaction'

export class QuickCashDatabase extends Dexie {
  declare transactions: Table<Transaction, string>

  constructor(databaseName = 'QuickCash') {
    super(databaseName)

    this.version(1).stores({
      transactions: 'id, createdAt, status, handedBy',
    })
  }
}

export const db = new QuickCashDatabase()