import type { Transaction } from '../../src/types/transaction'
import type { BackupDocument } from '../../src/features/settings/utils/backupFormat'

// Data sintetis khusus pengujian; tidak berisi catatan toko pengguna.
export function makeTransaction(changes: Partial<Transaction> = {}): Transaction {
  const time = new Date(2026, 11, 25, 12).getTime()
  return {
    id: '00000000-0000-4000-8000-000000000101',
    amountReceived: 300000, changeGiven: 26000, transactionAmount: 274000,
    handedBy: 'Papa', createdAt: time, updatedAt: time,
    cancelledAt: null, status: 'completed', notes: null, ...changes,
  }
}

export function makeBackup(transactions: Transaction[] = [makeTransaction()]): BackupDocument {
  return {
    appName: 'QuickCash', backupVersion: 2, exportedAt: '2026-12-25T12:00:00.000Z',
    transactions, settings: [], transactionLogs: [],
  }
}
