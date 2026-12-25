import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { describe, expect, it, vi } from 'vitest'
import { manifest } from '../../build/pwa.ts'

function worker(options: { base?: string; failInstall?: boolean } = {}) {
  const base = options.base ?? '/'
  const origin = 'https://quickcash.test'
  const prefix = `quickcash-pwa:${base}:`
  const assets = [`${base}index.html`, `${base}assets/app.js`, `${base}assets/Settings.js`, `${base}manifest.webmanifest`]
  const storage = new Map<string, Map<string, Response>>()
  const normalize = (key: string | { url: string }) => new URL(typeof key === 'string' ? key : key.url, origin).pathname
  const caches = {
    keys: async () => [...storage.keys()],
    delete: vi.fn(async (name: string) => storage.delete(name)),
    open: async (name: string) => {
      if (!storage.has(name)) storage.set(name, new Map())
      const entries = storage.get(name)!
      return {
        addAll: async (requests: { url: string; cache: string }[]) => {
          if (options.failInstall) throw new Error('offline')
          for (const request of requests) {
            expect(request.cache).toBe('reload')
            entries.set(normalize(request), new Response(normalize(request)))
          }
        },
        match: async (key: string) => entries.get(normalize(key))?.clone(),
      }
    },
  }
  const callbacks: Record<string, (event: unknown) => void> = {}
  const clients: { id: string; url: string }[] = []
  const self = {
    registration: { scope: origin + base },
    clients: { claim: vi.fn(async () => {}), matchAll: async () => clients },
    skipWaiting: vi.fn(async () => {}),
    addEventListener: (type: string, callback: (event: unknown) => void) => { callbacks[type] = callback },
  }
  const fetch = vi.fn(async () => new Response('network'))
  const context = { self, caches, fetch, URL, Request: class extends Request {
    constructor(input: string, init?: RequestInit) { super(new URL(input, origin), init) }
  } }
  Object.defineProperty(context, 'indexedDB', { get() { throw new Error('SW must not access IndexedDB') } })
  const template = readFileSync(new URL('../../build/service-worker.js', import.meta.url), 'utf8')
  runInNewContext(template.replace('__QUICKCASH_PWA_BUILD__', JSON.stringify({ version: 'v2', assets })), context)
  async function emit(type: string, extra: Record<string, unknown> = {}) {
    const pending: Promise<unknown>[] = []
    let response: Promise<Response> | undefined
    callbacks[type]({ ...extra, waitUntil: (promise: Promise<unknown>) => pending.push(promise), respondWith: (promise: Promise<Response>) => { response = promise } })
    await Promise.all(pending)
    return response
  }
  const fetchRequest = (path: string, mode = 'cors', method = 'GET') => emit('fetch', {
    request: { url: new URL(path, origin).href, method, mode },
  })
  return { prefix, assets, storage, caches, self, clients, fetch, emit, fetchRequest }
}

describe('PWA manifest and icons', () => {
  it.each(['/', '/quickcash/'])('uses the configured scope %s for every icon and launch URL', (base) => {
    const data = manifest(base)
    expect(data).toMatchObject({ id: base, start_url: base, scope: base, display: 'standalone', lang: 'id', theme_color: '#15803d' })
    expect(data.icons.every((icon) => icon.src.startsWith(base))).toBe(true)
    expect(data.icons.find((icon) => icon.purpose === 'maskable')?.sizes).toBe('512x512')
  })
  it.each([['icon-192', 192], ['icon-512', 512], ['maskable-512', 512], ['apple-touch-icon', 180]])('provides real PNG artwork %s', (name, size) => {
    const image = readFileSync(new URL(`../../public/icons/${name}.png`, import.meta.url))
    expect(image.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')
    expect(image.readUInt32BE(16)).toBe(size)
    expect(image.readUInt32BE(20)).toBe(size)
  })
})

describe('native service worker', () => {
  it('precaches the complete asset list without activating an update automatically', async () => {
    const app = worker()
    await app.emit('install')
    expect([...app.storage.get(app.prefix + 'v2')!.keys()]).toEqual(app.assets)
    expect(app.self.skipWaiting).not.toHaveBeenCalled()
  })
  it('rolls back an incomplete install and preserves the previous cache', async () => {
    const app = worker({ failInstall: true })
    app.storage.set(app.prefix + 'v1', new Map())
    await expect(app.emit('install')).rejects.toThrow('offline')
    expect(app.storage.has(app.prefix + 'v2')).toBe(false)
    expect(app.storage.has(app.prefix + 'v1')).toBe(true)
  })
  it.each(['/', '/quickcash/'])('serves offline navigation and lazy chunks under %s', async (base) => {
    const app = worker({ base })
    await app.emit('install')
    expect(await (await app.fetchRequest(`${base}?from=home`, 'navigate'))?.text()).toBe(`${base}index.html`)
    expect(await (await app.fetchRequest(`${base}assets/Settings.js`))?.text()).toBe(`${base}assets/Settings.js`)
    expect(app.fetch).not.toHaveBeenCalled()
  })
  it('allows activation only on an explicit update message', async () => {
    const app = worker()
    await app.emit('message', { data: { type: 'SKIP_WAITING' } })
    expect(app.self.skipWaiting).toHaveBeenCalledOnce()
  })
  it('reports readiness only when every build asset remains cached', async () => {
    const app = worker()
    await app.emit('install')
    const postMessage = vi.fn()
    await app.emit('message', { data: { type: 'GET_STATUS' }, ports: [{ postMessage }] })
    expect(postMessage).toHaveBeenLastCalledWith({ version: 'v2', ready: true })
    app.storage.get(app.prefix + 'v2')!.delete('/assets/Settings.js')
    await app.emit('message', { data: { type: 'GET_STATUS' }, ports: [{ postMessage }] })
    expect(postMessage).toHaveBeenLastCalledWith({ version: 'v2', ready: false })
  })
  it('preserves old lazy chunks while another tab still runs the old build', async () => {
    const app = worker()
    await app.emit('install')
    app.storage.set(app.prefix + 'v0', new Map([['/assets/old.js', new Response('old chunk')]]))
    app.storage.set(app.prefix + 'v1', new Map())
    app.clients.push({ id: 'old-tab', url: 'https://quickcash.test/#/statistik' })
    await app.emit('message', { data: { type: 'CLIENT_READY', version: 'v0' }, source: { id: 'old-tab' } })
    expect(await (await app.fetchRequest('/assets/old.js'))?.text()).toBe('old chunk')
    expect(app.storage.has(app.prefix + 'v0')).toBe(true)
  })
  it('repairs missing application assets without modifying stored transaction data', async () => {
    const app = worker()
    await app.emit('install')
    app.storage.get(app.prefix + 'v2')!.delete('/assets/Settings.js')
    const postMessage = vi.fn()
    await app.emit('message', { data: { type: 'REPAIR_CACHE' }, ports: [{ postMessage }] })
    expect(postMessage).toHaveBeenLastCalledWith({ version: 'v2', ready: true })
    expect(app.storage.get(app.prefix + 'v2')!.has('/assets/Settings.js')).toBe(true)
  })
  it('keeps caches while tab versions are unknown, then cleans only unused app caches', async () => {
    const app = worker()
    await app.emit('install')
    for (const name of [app.prefix + 'v0', app.prefix + 'v1', 'other-app']) app.storage.set(name, new Map())
    app.clients.push({ id: 'tab', url: 'https://quickcash.test/' })
    await app.emit('activate')
    expect(app.storage.has(app.prefix + 'v0')).toBe(true)
    await app.emit('message', { data: { type: 'CLIENT_READY', version: 'v2' }, source: { id: 'tab' } })
    expect(app.storage.has(app.prefix + 'v0')).toBe(false)
    expect(app.storage.has(app.prefix + 'v1')).toBe(true)
    expect(app.storage.has(app.prefix + 'v2')).toBe(true)
    expect(app.storage.has('other-app')).toBe(true)
  })
  it.each([
    ['https://cdn.test/script.js', 'cors', 'GET'], ['/backup.json', 'cors', 'GET'],
    ['/api/transactions', 'cors', 'POST'],
  ])('leaves non-build request %s to the browser', async (path, mode, method) => {
    const app = worker()
    expect(await app.fetchRequest(path, mode, method)).toBeUndefined()
  })
  it('does not intercept another application outside its configured subpath', async () => {
    const app = worker({ base: '/quickcash/' })
    expect(await app.fetchRequest('/other/', 'navigate')).toBeUndefined()
  })
})
