import type {
  CashHandoverPerson,
  Transaction,
} from '../../types/transaction'

export const PERIOD_OPTIONS = [
  { value: 'all', label: 'Semua tanggal' },
  { value: 'today', label: 'Hari ini' },
  { value: 'yesterday', label: 'Kemarin' },
  { value: 'last7days', label: '7 hari terakhir' },
  { value: 'thisMonth', label: 'Bulan ini' },
  { value: 'thisYear', label: 'Tahun ini' },
  { value: 'custom', label: 'Rentang tanggal' },
] as const

export type TransactionPeriod =
  (typeof PERIOD_OPTIONS)[number]['value']

export interface TransactionFilters {
  period: TransactionPeriod
  startDate: string
  endDate: string
  startTime: string
  endTime: string
  handedBy: CashHandoverPerson | 'all' | 'unrecorded'
  status: Transaction['status'] | 'all'
}

export const DEFAULT_TRANSACTION_FILTERS: TransactionFilters = {
  period: 'all',
  startDate: '',
  endDate: '',
  startTime: '',
  endTime: '',
  handedBy: 'all',
  status: 'all',
}