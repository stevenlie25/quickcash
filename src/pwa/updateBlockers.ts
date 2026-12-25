import { useEffect, useSyncExternalStore } from 'react'

const blockers = new Set<symbol>()
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((listener) => listener())

export function blockAppUpdate() {
  const token = Symbol()
  blockers.add(token)
  notify()
  return () => { blockers.delete(token); notify() }
}

export const isUpdateBlocked = () => blockers.size > 0

export function useUpdateBlocked() {
  return useSyncExternalStore((listener) => {
    listeners.add(listener)
    return () => { listeners.delete(listener) }
  }, isUpdateBlocked, () => false)
}

export function useUpdateBlocker(blocked: boolean) {
  useEffect(() => {
    if (blocked) return blockAppUpdate()
  }, [blocked])
}
