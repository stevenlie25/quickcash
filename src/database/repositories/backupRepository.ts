import { db, type QuickCashDatabase } from '../db'
import { getInternshipBounds } from '../../constants/internship'
import type { Transaction } from '../../types/transaction'
import {
  serializeBackup, TRANSACTION_FIELDS, validateBackup,
  type BackupDocument,
} from '../../features/settings/utils/backupFormat'

export interface RestoreSummary {
  totalCount: number
  newCount: number
  duplicateCount: number
  conflictCount: number
  completedCount: number
  cancelledCount: number
  outsidePeriodCount: number
}

export class RestorePreviewChangedError extends Error {
  readonly summary: RestoreSummary
  constructor(summary: RestoreSummary) {
    super('Data perangkat berubah. Periksa ringkasan terbaru lalu konfirmasi kembali.')
    this.name = 'RestorePreviewChangedError'
    this.summary = summary
  }
}

function planRestore(incoming: readonly Transaction[], existing: (Transaction | undefined)[]) {
  const bounds = getInternshipBounds()
  const additions: Transaction[] = []
  const summary: RestoreSummary = {
    totalCount: incoming.length, newCount: 0, duplicateCount: 0, conflictCount: 0,
    completedCount: 0, cancelledCount: 0, outsidePeriodCount: 0,
  }
  incoming.forEach((record, index) => {
    const local = existing[index]
    if (!local) additions.push(record)
    else if (TRANSACTION_FIELDS.every((field) => local[field] === record[field])) summary.duplicateCount += 1
    else summary.conflictCount += 1
    if (record.status === 'completed') summary.completedCount += 1
    else summary.cancelledCount += 1
    if (record.createdAt < bounds.start || record.createdAt >= bounds.end) summary.outsidePeriodCount += 1
  })
  summary.newCount = additions.length
  return { summary, additions }
}

function sameSummary(first: RestoreSummary, second: RestoreSummary) {
  return (Object.keys(first) as (keyof RestoreSummary)[]).every((key) => first[key] === second[key])
}

export function createBackupRepository(database: QuickCashDatabase = db) {
  async function exportBackup() {
    const records = await database.transactions.toArray()
    const date = new Date()
    const localDate = [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'),
      String(date.getDate()).padStart(2, '0')].join('-')
    return {
      filename: `QuickCash_Backup_${localDate}.json`,
      content: serializeBackup(records, date.toISOString()),
      transactionCount: records.length,
    }
  }

  async function previewRestore(input: unknown): Promise<RestoreSummary> {
    const { data } = validateBackup(input)
    const local = await database.transactions.bulkGet(data.transactions.map((record) => record.id))
    return planRestore(data.transactions, local).summary
  }

  async function restoreBackup(input: BackupDocument, expected: RestoreSummary) {
    // Validasi ulang sebelum membuka transaksi tulis, meskipun UI sudah melakukan preview.
    const { data } = validateBackup(input)
    return database.transaction('rw', database.transactions, async () => {
      const local = await database.transactions.bulkGet(data.transactions.map((record) => record.id))
      const plan = planRestore(data.transactions, local)
      if (!sameSummary(plan.summary, expected)) throw new RestorePreviewChangedError(plan.summary)
      if (plan.additions.length > 0) await database.transactions.bulkAdd(plan.additions)
      return plan.summary
    })
  }

  return { exportBackup, previewRestore, restoreBackup }
}

export const backupRepository = createBackupRepository()
