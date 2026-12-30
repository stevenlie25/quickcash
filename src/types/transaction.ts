export const ACTIVE_HANDOVER_PEOPLE = ['Isma', 'Papa', 'Mama', 'Stev', 'Siwa', 'Risna', 'Sidul', 'Aulia'] as const
// Accepted stored/backup names include the retired name without renaming historical records.
export const CASH_HANDOVER_PEOPLE = [...ACTIVE_HANDOVER_PEOPLE, 'Abdul'] as const

export function isActiveHandoverPerson(value: unknown): value is (typeof ACTIVE_HANDOVER_PEOPLE)[number] {
  return ACTIVE_HANDOVER_PEOPLE.some((person) => person === value)
}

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
