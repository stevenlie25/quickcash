export function getDeviceTimeZone(): string {
  return new Intl.DateTimeFormat().resolvedOptions().timeZone
}

export interface LocalDayBounds {
  start: number
  end: number
}

export function localDate(year: number, month: number, day: number): Date {
  const date = new Date(0)
  date.setHours(0, 0, 0, 0)
  date.setFullYear(year, month, day)
  return date
}

export function parseLocalDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2]) - 1
  const day = Number(match[3])
  const date = localDate(year, month, day)

  return date.getFullYear() === year &&
    date.getMonth() === month && date.getDate() === day
    ? date
    : null
}

export function getLocalDayBounds(date: Date): LocalDayBounds {
  if (Number.isNaN(date.getTime())) {
    throw new RangeError('Tanggal tidak valid.')
  }

  const start = new Date(date.getTime())
  start.setHours(0, 0, 0, 0)

  const end = new Date(start.getTime())
  end.setDate(end.getDate() + 1)

  if (
    !Number.isSafeInteger(start.getTime()) ||
    !Number.isSafeInteger(end.getTime())
  ) {
    throw new RangeError('Tanggal berada di luar batas yang didukung.')
  }

  return { start: start.getTime(), end: end.getTime() }
}

export function formatDateTime(
  timestamp: number,
  timeZone = getDeviceTimeZone(),
): string {
  const date = new Date(timestamp)

  if (
    !Number.isSafeInteger(timestamp) ||
    Number.isNaN(date.getTime())
  ) {
    return 'Waktu tidak valid'
  }

  const dateText = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone,
  }).format(date)

  const timeText = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
    timeZone,
  })
    .formatToParts(date)
    .filter((part) =>
      ['hour', 'minute', 'second'].includes(part.type),
    )
    .map((part) => part.value)
    .join(':')

  return `${dateText} · ${timeText}`
}
