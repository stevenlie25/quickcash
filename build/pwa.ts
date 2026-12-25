import { randomUUID } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import type { Plugin } from 'vite'

export function manifest(base: string) {
  return {
    id: base, name: 'QuickCash', short_name: 'QuickCash', lang: 'id',
    description: 'Catatan transaksi tunai harian.', start_url: base, scope: base,
    display: 'standalone', orientation: 'portrait',
    theme_color: '#15803d', background_color: '#f8fafc',
    icons: [
      { src: `${base}icons/icon-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: `${base}icons/icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: `${base}icons/maskable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}

export function quickCashPwa(): Plugin {
  const version = randomUUID()
  let base = '/'
  let root = ''
  let publicDir = ''
  return {
    name: 'quickcash-pwa', enforce: 'post',
    config: () => ({ define: { __QUICKCASH_BUILD_ID__: JSON.stringify(version) } }),
    configResolved(config) {
      base = config.base
      root = config.root
      publicDir = config.publicDir
      if (!base.startsWith('/') || !base.endsWith('/')) {
        throw new Error('PWA membutuhkan base berupa path absolut, misalnya / atau /quickcash/.')
      }
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        if (request.url?.split('?')[0] !== `${base}manifest.webmanifest`) return next()
        response.setHeader('Content-Type', 'application/manifest+json')
        response.end(JSON.stringify(manifest(base)))
      })
    },
    generateBundle(_, bundle) {
      const staticFiles = readdirSync(publicDir, { recursive: true, withFileTypes: true })
        .filter((file) => file.isFile() && /\.(png|svg|ico|woff2?)$/i.test(file.name))
        .map((file) => relative(publicDir, join(file.parentPath, file.name)).replaceAll('\\', '/'))
      const assets = [...new Set([
        ...Object.keys(bundle).filter((file) => /\.(html|js|css|png|svg|woff2?)$/.test(file)),
        ...staticFiles, 'manifest.webmanifest',
      ])].sort().map((file) => `${base}${file}`)
      this.emitFile({ type: 'asset', fileName: 'manifest.webmanifest', source: JSON.stringify(manifest(base), null, 2) })
      const template = readFileSync(join(root, 'build/service-worker.js'), 'utf8')
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: template.replace('__QUICKCASH_PWA_BUILD__', JSON.stringify({ version, assets })) })
    },
  }
}
