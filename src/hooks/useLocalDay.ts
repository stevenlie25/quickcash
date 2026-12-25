import { useEffect, useState } from 'react'
import { getDeviceTimeZone, getLocalDayBounds } from '../utils/date'

function readLocalDay() {
  return {
    ...getLocalDayBounds(new Date()),
    timeZone: getDeviceTimeZone(),
  }
}

export function useLocalDay() {
  const [day, setDay] = useState(readLocalDay)

  useEffect(() => {
    let timer: ReturnType<typeof window.setTimeout>

    function schedule(end: number) {
      // Periksa jam perangkat setiap menit, atau tepat saat hari berganti.
      const delay = Math.max(1, Math.min(end - Date.now(), 60000))
      timer = window.setTimeout(refresh, delay)
    }

    function refresh() {
      window.clearTimeout(timer)
      const next = readLocalDay()
      setDay((current) =>
        current.start === next.start &&
        current.end === next.end &&
        current.timeZone === next.timeZone
          ? current
          : next,
      )
      schedule(next.end)
    }

    function handleVisibilityChange() {
      if (document.visibilityState === 'visible') refresh()
    }

    schedule(readLocalDay().end)
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [])

  return day
}
