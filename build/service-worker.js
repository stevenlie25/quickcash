/* Build replaces this token with the complete local asset list. No user data is cached here. */
const BUILD = __QUICKCASH_PWA_BUILD__
const scope = new URL(self.registration.scope)
const prefix = `quickcash-pwa:${scope.pathname}:`
const cacheName = prefix + BUILD.version
const shell = `${scope.pathname}index.html`
const assetPaths = new Set(BUILD.assets)
const clientVersions = new Map()

async function cleanOldCaches() {
  const clients = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true }))
    .filter((client) => client.url.startsWith(self.registration.scope))
  // An old tab can still request a lazy chunk. Unknown tabs make cleanup conservative.
  if (clients.some((client) => !clientVersions.has(client.id))) return
  const names = (await caches.keys()).filter((name) => name.startsWith(prefix))
  const previous = names.filter((name) => name !== cacheName).at(-1)
  const retained = new Set([cacheName, previous, ...clients.map((client) => prefix + clientVersions.get(client.id))])
  await Promise.all(names.filter((name) => !retained.has(name)).map((name) => caches.delete(name)))
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(cacheName)
      await cache.addAll(BUILD.assets.map((asset) => new Request(asset, { cache: 'reload' })))
    } catch (error) {
      await caches.delete(cacheName)
      throw error
    }
  })())
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    await self.clients.claim()
    await cleanOldCaches()
  })())
})

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') event.waitUntil(self.skipWaiting())
  if (event.data?.type === 'CLIENT_READY' && event.source?.id) {
    clientVersions.set(event.source.id, event.data.version)
    event.waitUntil(cleanOldCaches())
  }
  if (['GET_STATUS', 'REPAIR_CACHE'].includes(event.data?.type) && event.ports[0]) {
    event.waitUntil((async () => {
      try {
        const cache = await caches.open(cacheName)
        let entries = await Promise.all(BUILD.assets.map((asset) => cache.match(asset)))
        if (event.data.type === 'REPAIR_CACHE') {
          const missing = BUILD.assets.filter((_, index) => !entries[index])
          await cache.addAll(missing.map((asset) => new Request(asset, { cache: 'reload' })))
          entries = await Promise.all(BUILD.assets.map((asset) => cache.match(asset)))
        }
        event.ports[0].postMessage({ version: BUILD.version, ready: entries.every(Boolean) })
      } catch {
        event.ports[0].postMessage({ version: BUILD.version, ready: false })
      }
    })())
  }
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return
  const navigation = request.mode === 'navigate'
  // Only versioned build assets are intercepted, never JSON backup files or API requests.
  if (!navigation && !assetPaths.has(url.pathname) && !url.pathname.startsWith(`${scope.pathname}assets/`)) return
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    const key = navigation ? shell : url.pathname
    const current = await cache.match(key)
    if (current) return current
    if (!navigation) {
      const names = (await caches.keys()).filter((name) => name.startsWith(prefix)).reverse()
      for (const name of names) {
        const old = await (await caches.open(name)).match(key)
        if (old) return old
      }
    }
    return fetch(request)
  })())
})
