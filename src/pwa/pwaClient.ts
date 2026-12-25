import { isUpdateBlocked } from './updateBlockers'

declare const __QUICKCASH_BUILD_ID__: string

export interface PwaState {
  status: 'development' | 'unsupported' | 'installing' | 'ready' | 'error'
  updateAvailable: boolean
  updating: boolean
  notice: boolean
  updateError: boolean
}

interface WorkerStatus { version: string; ready: boolean }

export function readWorkerStatus(worker: ServiceWorker, repair = false): Promise<WorkerStatus> {
  return new Promise((resolve, reject) => {
    const channel = new MessageChannel()
    const timer = setTimeout(() => {
      channel.port1.close()
      reject(new Error('Service worker belum merespons.'))
    }, 4000)
    channel.port1.onmessage = (event: MessageEvent<WorkerStatus>) => {
      clearTimeout(timer)
      channel.port1.close()
      resolve(event.data)
    }
    try {
      worker.postMessage({ type: repair ? 'REPAIR_CACHE' : 'GET_STATUS' }, [channel.port2])
    } catch (error) {
      clearTimeout(timer)
      channel.port1.close()
      reject(error)
    }
  })
}

interface PwaOptions {
  production: boolean
  version: string
  base: string
  getContainer: () => ServiceWorkerContainer | undefined
  reload: () => void
  readStatus?: typeof readWorkerStatus
}

export function createPwaClient(options: PwaOptions) {
  let state: PwaState = {
    status: options.production ? 'installing' : 'development',
    updateAvailable: false, updating: false, notice: false, updateError: false,
  }
  const listeners = new Set<() => void>()
  let registration: ServiceWorkerRegistration | undefined
  let container: ServiceWorkerContainer | undefined
  let started = false
  let reloadRequested = false
  let activeVersion: string | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  const cleanups: (() => void)[] = []
  const readStatus = options.readStatus ?? readWorkerStatus
  const patch = (value: Partial<PwaState>) => {
    state = { ...state, ...value }
    listeners.forEach((listener) => listener())
  }
  const listen = (target: EventTarget, type: string, callback: EventListener) => {
    target.addEventListener(type, callback)
    cleanups.push(() => target.removeEventListener(type, callback))
  }

  async function probe() {
    const worker = registration?.active
    if (!worker) return
    worker.postMessage({ type: 'CLIENT_READY', version: options.version })
    try {
      let result = await readStatus(worker)
      // CacheStorage can be evicted separately from IndexedDB. Repair local assets,
      // without reloading an open form, when a connection becomes available again.
      if (!result.ready && navigator.onLine) result = await readStatus(worker, true)
      if (!started) return
      activeVersion = result.version
      const firstReady = state.status !== 'ready' && result.ready
      patch({
        status: result.ready ? 'ready' : 'error',
        notice: state.notice || firstReady,
        updateAvailable: !!registration?.waiting || result.version !== options.version,
      })
    } catch {
      if (started) patch({ status: 'error', notice: false })
    }
  }

  function watchWorker(worker: ServiceWorker | null) {
    if (!worker) return
    listen(worker, 'statechange', () => {
      if (worker.state === 'installed' && registration?.waiting) patch({ updateAvailable: true })
      if (worker.state === 'activated') void probe()
      if (worker.state === 'redundant' && !registration?.active) patch({ status: 'error' })
    })
  }

  async function start() {
    if (started || !options.production) return
    container = options.getContainer()
    if (!container) { patch({ status: 'unsupported' }); return }
    started = true
    patch({ status: 'installing', updateError: false })
    listen(container, 'controllerchange', () => {
      if (reloadRequested) {
        reloadRequested = false
        clearTimeout(timer)
        // Another interaction may have started while activation was in progress.
        if (!isUpdateBlocked()) { options.reload(); return }
        patch({ updating: false, updateAvailable: true })
      }
      void probe()
    })
    try {
      registration = await container.register(`${options.base}sw.js`, {
        scope: options.base, updateViaCache: 'none',
      })
      if (!started) return
      listen(registration, 'updatefound', () => watchWorker(registration?.installing ?? null))
      watchWorker(registration.installing)
      if (registration.waiting) patch({ updateAvailable: true })
      await probe()
      const refresh = () => {
        void probe()
        if (navigator.onLine) void registration?.update().catch(() => {})
      }
      listen(window, 'online', refresh)
      listen(window, 'focus', refresh)
      listen(document, 'visibilitychange', () => {
        if (document.visibilityState === 'visible') refresh()
      })
    } catch {
      patch({ status: 'error' })
      dispose()
    }
  }

  function dispose() {
    started = false
    reloadRequested = false
    clearTimeout(timer)
    cleanups.splice(0).forEach((cleanup) => cleanup())
  }

  function update() {
    if (isUpdateBlocked() || state.updating || !state.updateAvailable) return
    if (!registration?.waiting) {
      if (activeVersion && activeVersion !== options.version) options.reload()
      return
    }
    patch({ updating: true, updateError: false })
    reloadRequested = true
    timer = setTimeout(() => {
      reloadRequested = false
      patch({ updating: false, updateError: true })
    }, 15000)
    registration.waiting.postMessage({ type: 'SKIP_WAITING' })
  }

  return {
    start, dispose, update,
    getSnapshot: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    dismiss: () => patch({ notice: false }),
  }
}

export const pwaClient = createPwaClient({
  production: import.meta.env.PROD,
  version: typeof __QUICKCASH_BUILD_ID__ === 'string' ? __QUICKCASH_BUILD_ID__ : 'development',
  base: import.meta.env.BASE_URL,
  getContainer: () => window.isSecureContext ? navigator.serviceWorker : undefined,
  reload: () => window.location.reload(),
})
