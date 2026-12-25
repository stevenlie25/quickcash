import { useSyncExternalStore } from 'react'
import { pwaClient } from './pwaClient'

export function usePwaState() {
  return useSyncExternalStore(pwaClient.subscribe, pwaClient.getSnapshot, pwaClient.getSnapshot)
}
