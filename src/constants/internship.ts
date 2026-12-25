import { localDate, parseLocalDate, type LocalDayBounds } from '../utils/date'

export const INTERNSHIP_START = '2026-12-25'
export const INTERNSHIP_END = '2027-02-05'
export const INTERNSHIP_LABEL = '25 Desember 2026 - 5 Februari 2027'

export const INTERNSHIP_PERIODS = [
  { value: 'december', label: 'Desember 2026', startDate: INTERNSHIP_START, endDate: '2026-12-31' },
  { value: 'january', label: 'Januari 2027', startDate: '2027-01-01', endDate: '2027-01-31' },
  { value: 'february', label: 'Februari 2027', startDate: '2027-02-01', endDate: INTERNSHIP_END },
  { value: 'all', label: 'Selama magang', startDate: INTERNSHIP_START, endDate: INTERNSHIP_END },
] as const

export type InternshipPeriod = (typeof INTERNSHIP_PERIODS)[number]['value']

export function getInternshipPeriodBounds(period: InternshipPeriod): LocalDayBounds {
  const option = INTERNSHIP_PERIODS.find((item) => item.value === period)
  const start = option && parseLocalDate(option.startDate)
  const last = option && parseLocalDate(option.endDate)
  if (!start || !last) throw new RangeError('Periode magang tidak valid.')

  return {
    start: start.getTime(),
    end: localDate(last.getFullYear(), last.getMonth(), last.getDate() + 1).getTime(),
  }
}

export function getInternshipBounds(): LocalDayBounds {
  return getInternshipPeriodBounds('all')
}
