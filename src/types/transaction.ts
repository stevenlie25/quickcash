export const CASH_HANDOVER_PEOPLE = [
  'Papa',
  'Mama',
  'Isma',
  'Aulia',
  'Abdul',
  'Siwa',
  'Risna',
  'Stev',
] as const

export type CashHandoverPerson =
  (typeof CASH_HANDOVER_PEOPLE)[number]

export interface Transaction {
  id: string
  handedBy: CashHandoverPerson | null
  amountReceived: number
  changeGiven: number
  transactionAmount: number
  createdAt: number
  updatedAt: number
  cancelledAt: number | null
  status: 'completed' | 'cancelled'
  notes: string | null
}