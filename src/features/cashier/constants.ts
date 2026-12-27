export const PAYMENT_PRESETS = [
  { label: '100 rb', value: 100000 },
  { label: '200 rb', value: 200000 },
  { label: '300 rb', value: 300000 },
  { label: '400 rb', value: 400000 },
  { label: '500 rb', value: 500000 },
  { label: '600 rb', value: 600000 },
  { label: '700 rb', value: 700000 },
  { label: '800 rb', value: 800000 },
  { label: '900 rb', value: 900000 },
  { label: '1 juta', value: 1000000 },
] as const

export const PAYMENT_INCREMENT = 50000


export {
  CASH_HANDOVER_PEOPLE,
  type CashHandoverPerson,
} from '../../types/transaction'