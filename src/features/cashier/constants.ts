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

export const CHANGE_INCREMENTS = [
  { label: '+5 rb', value: 5000 },
  { label: '+10 rb', value: 10000 },
  { label: '+20 rb', value: 20000 },
  { label: '+50 rb', value: 50000 },
] as const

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