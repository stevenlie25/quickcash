import { CASH_HANDOVER_PEOPLE, type Transaction } from '../../../types/transaction'
import { calculateTransactionAmount } from '../../cashier/utils/transactionLogic'

export const MAX_BACKUP_BYTES = 10 * 1024 * 1024

export const TRANSACTION_FIELDS = [
  'id', 'handedBy', 'amountReceived', 'changeGiven', 'transactionAmount',
  'createdAt', 'updatedAt', 'cancelledAt', 'status', 'notes',
] as const satisfies readonly (keyof Transaction)[]

export interface BackupDocument {
  appName: 'QuickCash'
  backupVersion: 2
  exportedAt: string
  transactions: Transaction[]
  settings: []
  transactionLogs: []
}

export interface ParsedBackup {
  data: BackupDocument
  sourceVersion: 1 | 2
}

export class BackupValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BackupValidationError'
  }
}

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function timestamp(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) &&
    !Number.isNaN(new Date(value).getTime())
}

function validExportDate(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?(?:Z|[+-](\d{2}):(\d{2}))$/.exec(value)
  if (!match || Number.isNaN(Date.parse(value))) return false
  const year = Number(match[1])
  const month = Number(match[2]) - 1
  const day = Number(match[3])
  const date = new Date(0)
  date.setUTCFullYear(year, month, day)
  return date.getUTCFullYear() === year && date.getUTCMonth() === month &&
    date.getUTCDate() === day && Number(match[4]) < 24 &&
    Number(match[5]) < 60 && Number(match[6]) < 60 &&
    (match[7] === undefined || (Number(match[7]) < 24 && Number(match[8]) < 60))
}

function validateRecord(value: unknown, index: number, version: 1 | 2): Transaction {
  function fail(detail: string): never {
    throw new BackupValidationError(`Transaksi ke-${index + 1}: ${detail}`)
  }
  if (!object(value)) return fail('format record tidak valid.')
  if (Object.keys(value).some((key) => !TRANSACTION_FIELDS.some((field) => field === key))) {
    return fail('memiliki field yang belum didukung.')
  }
  if (typeof value.id !== 'string' || value.id.trim() === '') return fail('ID wajib berupa teks.')
  const amount = calculateTransactionAmount(value.amountReceived, value.changeGiven)
  if (amount === null || value.transactionAmount !== amount) {
    return fail('nominal atau harga asli tidak valid.')
  }
  let handedBy = value.handedBy
  if (version === 1 && !Object.hasOwn(value, 'handedBy')) handedBy = null
  if (handedBy !== null && !CASH_HANDOVER_PEOPLE.some((person) => person === handedBy)) {
    return fail('nama tidak dikenali.')
  }
  if (!timestamp(value.createdAt) || !timestamp(value.updatedAt) || value.updatedAt < value.createdAt) {
    return fail('waktu pencatatan atau perubahan tidak valid.')
  }
  if (value.status !== 'completed' && value.status !== 'cancelled') return fail('status tidak valid.')
  if (value.status === 'completed' && value.cancelledAt !== null) {
    return fail('transaksi selesai harus memiliki cancelledAt null.')
  }
  if (value.status === 'cancelled' &&
    (!timestamp(value.cancelledAt) || value.cancelledAt < value.createdAt ||
      value.cancelledAt > value.updatedAt)) {
    return fail('waktu pembatalan tidak valid.')
  }
  if (value.notes !== null && typeof value.notes !== 'string') return fail('catatan harus teks atau null.')

  // Salin hanya field model; jangan mengubah ID, nominal, catatan, atau timestamp.
  return {
    id: value.id,
    amountReceived: value.amountReceived as number,
    changeGiven: value.changeGiven as number,
    transactionAmount: amount,
    handedBy: handedBy as Transaction['handedBy'],
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
    cancelledAt: value.cancelledAt as number | null,
    status: value.status,
    notes: value.notes,
  }
}

export function validateBackup(value: unknown): ParsedBackup {
  if (!object(value) || value.appName !== 'QuickCash') {
    throw new BackupValidationError('File bukan backup QuickCash yang valid.')
  }
  if (value.backupVersion !== 1 && value.backupVersion !== 2) {
    throw new BackupValidationError('Versi backup belum didukung. Gunakan versi 1 atau 2.')
  }
  if (!validExportDate(value.exportedAt)) throw new BackupValidationError('Waktu backup tidak valid.')
  if (!Array.isArray(value.transactions)) throw new BackupValidationError('Daftar transaksi tidak valid.')
  if (Object.keys(value).some((key) =>
    !['appName', 'backupVersion', 'exportedAt', 'transactions', 'settings', 'transactionLogs'].includes(key),
  )) {
    throw new BackupValidationError('Backup memiliki bagian yang belum didukung.')
  }
  for (const key of ['settings', 'transactionLogs'] as const) {
    if (Object.hasOwn(value, key) && (!Array.isArray(value[key]) || value[key].length > 0)) {
      throw new BackupValidationError('Backup berisi pengaturan atau audit log yang belum didukung.')
    }
  }

  const ids = new Set<string>()
  const version = value.backupVersion
  const transactions = value.transactions.map((row, index) => {
    const record = validateRecord(row, index, version)
    if (ids.has(record.id)) throw new BackupValidationError(`ID transaksi duplikat di file: ${record.id}`)
    ids.add(record.id)
    return record
  })
  return {
    sourceVersion: version,
    data: {
      appName: 'QuickCash', backupVersion: 2, exportedAt: value.exportedAt,
      transactions, settings: [], transactionLogs: [],
    },
  }
}

export function parseBackup(text: string): ParsedBackup {
  if (new TextEncoder().encode(text).byteLength > MAX_BACKUP_BYTES) {
    throw new BackupValidationError('Ukuran backup maksimal 10 MB.')
  }
  let value: unknown
  try {
    value = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    throw new BackupValidationError('File JSON rusak atau tidak dapat dibaca.')
  }
  return validateBackup(value)
}

export function serializeBackup(transactions: readonly Transaction[], exportedAt = new Date().toISOString()) {
  const parsed = validateBackup({
    appName: 'QuickCash', backupVersion: 2, exportedAt, transactions,
    settings: [], transactionLogs: [],
  })
  const content = JSON.stringify(parsed.data, null, 2)
  if (new TextEncoder().encode(content).byteLength > MAX_BACKUP_BYTES) {
    throw new BackupValidationError('Ukuran backup melebihi batas 10 MB yang didukung.')
  }
  return content
}
