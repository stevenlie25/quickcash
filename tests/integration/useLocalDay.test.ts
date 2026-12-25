// @vitest-environment jsdom

import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useLocalDay } from '../../src/hooks/useLocalDay'
import { getLocalDayBounds } from '../../src/utils/date'

beforeEach(() => {
  vi.stubEnv('TZ', 'Asia/Jakarta')
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 24, 23, 59, 59))
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('useLocalDay', () => {
  it('berpindah tepat tengah malam tanpa reload halaman', () => {
    const { result } = renderHook(useLocalDay, { reactStrictMode: true })
    expect(result.current.start).toBe(new Date(2026, 11, 24).getTime())

    act(() => vi.advanceTimersByTime(999))
    expect(result.current.start).toBe(new Date(2026, 11, 24).getTime())

    act(() => vi.advanceTimersByTime(1))
    expect(result.current).toEqual({
      ...getLocalDayBounds(new Date(2026, 11, 25)),
      timeZone: 'Asia/Jakarta',
    })
  })

  it('menyesuaikan tanggal ketika aplikasi kembali mendapat fokus', () => {
    const { result } = renderHook(useLocalDay)
    vi.setSystemTime(new Date(2026, 11, 27, 10))

    act(() => window.dispatchEvent(new Event('focus')))

    expect(result.current.start).toBe(new Date(2026, 11, 27).getTime())
  })

  it('menyesuaikan tanggal saat tab kembali terlihat', () => {
    const visibility = vi.spyOn(document, 'visibilityState', 'get')
      .mockReturnValue('hidden')
    const { result } = renderHook(useLocalDay)
    vi.setSystemTime(new Date(2026, 11, 25, 10))

    act(() => document.dispatchEvent(new Event('visibilitychange')))
    expect(result.current.start).toBe(new Date(2026, 11, 24).getTime())

    visibility.mockReturnValue('visible')
    act(() => document.dispatchEvent(new Event('visibilitychange')))
    expect(result.current.start).toBe(new Date(2026, 11, 25).getTime())
  })

  it('mengecek kembali jam perangkat paling lambat dalam satu menit', () => {
    vi.setSystemTime(new Date(2026, 11, 24, 12))
    const { result } = renderHook(useLocalDay)
    vi.setSystemTime(new Date(2026, 11, 28, 12))

    act(() => vi.advanceTimersByTime(60000))

    expect(result.current.start).toBe(new Date(2026, 11, 28).getTime())
  })

  it('mengikuti perubahan zona waktu ketika perangkat kembali aktif', () => {
    const { result } = renderHook(useLocalDay)
    vi.stubEnv('TZ', 'America/New_York')

    act(() => window.dispatchEvent(new Event('focus')))

    expect(result.current.timeZone).toBe('America/New_York')
    expect(result.current).toMatchObject(getLocalDayBounds(new Date()))
  })

  it('membersihkan timer saat komponen dilepas, termasuk dalam StrictMode', () => {
    const { unmount } = renderHook(useLocalDay, { reactStrictMode: true })
    expect(vi.getTimerCount()).toBe(1)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
