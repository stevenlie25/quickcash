import {
  getInternshipPeriodBounds,
  INTERNSHIP_PERIODS,
  type InternshipPeriod,
} from '../../constants/internship'

export const STATISTICS_PERIODS = INTERNSHIP_PERIODS

export interface StatisticsFilters {
  period: InternshipPeriod
}

export function getDefaultStatisticsFilters(now = new Date()): StatisticsFilters {
  const timestamp = now.getTime()
  for (const option of INTERNSHIP_PERIODS) {
    if (option.value === 'all') continue
    const bounds = getInternshipPeriodBounds(option.value)
    if (timestamp < bounds.end) return { period: option.value }
  }
  return { period: 'all' }
}
