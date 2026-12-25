import type {
  CashHandoverPerson,
  Transaction,
} from '../../types/transaction'

export const PERIOD_OPTIONS = [
  { value: 'today', label: 'Hari ini' },
  { value: 'yesterday', label: 'Kemarin' },
  { value: 'date', label: 'Pilih tanggal' },
  { value: 'all', label: 'Selama magang' },
] as const

export type TransactionPeriod =
  (typeof PERIOD_OPTIONS)[number]['value']

export const AMOUNT_RANGE_OPTIONS = [
  { value: 'all', label: 'Semua nominal', min: 0, max: Infinity },
  { value: 'under-100k', label: 'Di bawah Rp100 ribu', min: 0, max: 100000 },
  { value: '100k-250k', label: 'Rp100–250 ribu', min: 100000, max: 250000 },
  { value: '250k-500k', label: 'Rp250–500 ribu', min: 250000, max: 500000 },
  { value: '500k-1m', label: 'Rp500 ribu–<1 juta', min: 500000, max: 1000000 },
  { value: '1m-and-up', label: 'Rp1 juta ke atas', min: 1000000, max: Infinity },
] as const

export interface TransactionFilters {
  period: TransactionPeriod
  date: string
  startTime: string
  endTime: string
  handedBy: CashHandoverPerson | 'all' | 'unrecorded'
  status: Transaction['status'] | 'all'
  amountRange: (typeof AMOUNT_RANGE_OPTIONS)[number]['value']
}

export const DEFAULT_TRANSACTION_FILTERS: TransactionFilters = {
  period: 'today',
  date: '',
  startTime: '',
  endTime: '',
  handedBy: 'all',
  status: 'all',
  amountRange: 'all',
}
