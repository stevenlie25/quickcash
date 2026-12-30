// Production E2E with an isolated browser profile and synthetic transactions only.
// Requires locally installed Chrome/Edge; no browser downloads and no user profile access.
import { build } from 'vite'
import { createServer } from 'node:http'
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const root = fileURLToPath(new URL('../', import.meta.url))
process.env.NODE_ENV = 'production'
const browserPath = process.env.QUICKCASH_BROWSER || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium',
].find(existsSync)
if (!browserPath) throw new Error('Chrome/Edge tidak ditemukan. Isi environment variable QUICKCASH_BROWSER dengan path browser.')
mkdirSync(join(root, 'node_modules/.tmp'), { recursive: true })
const workspace = mkdtempSync(join(root, 'node_modules/.tmp/quickcash-pwa-check-'))
const base = '/quickcash/'
const firstDir = join(workspace, 'first')
const secondDir = join(workspace, 'second')
let activeDir = firstDir
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
async function until(test, label, timeout = 20000) {
  const deadline = Date.now() + timeout
  let lastError
  while (Date.now() < deadline) {
    try { const result = await test(); if (result) return result } catch (error) { lastError = error }
    await pause(100)
  }
  throw new Error(`Timeout: ${label}${lastError ? ` (${lastError.message})` : ''}`)
}
async function connect(url) {
  const ws = new WebSocket(url)
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject })
  let id = 0
  const pending = new Map()
  ws.onmessage = ({ data }) => {
    const message = JSON.parse(data)
    if (message.method === 'Runtime.exceptionThrown') console.error('Browser exception:', message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text)
    if (message.method === 'ServiceWorker.workerErrorReported') console.error('Worker error:', message.params.errorMessage)
    if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') console.error('Browser console:', message.params.args.map(arg => arg.value || arg.description).join(' '))
    const call = pending.get(message.id)
    if (!call) return
    pending.delete(message.id)
    clearTimeout(call.timer)
    if (message.error) call.reject(new Error(message.error.message))
    else call.resolve(message.result)
  }
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const requestId = ++id
    const timer = setTimeout(() => { pending.delete(requestId); reject(new Error(`CDP timeout: ${method}`)) }, 20000)
    pending.set(requestId, { resolve, reject, timer })
    ws.send(JSON.stringify({ id: requestId, method, params }))
  })
  const evaluate = async (expression) => {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true })
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text)
    return result.result.value
  }
  return { send, evaluate, close: () => ws.close() }
}
const server = createServer((request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname)
  if (!pathname.startsWith(base)) { response.writeHead(404); response.end(); return }
  const path = resolve(activeDir, pathname.slice(base.length) || 'index.html')
  if (!path.startsWith(resolve(activeDir) + sep) || !existsSync(path) || !statSync(path).isFile()) {
    console.error('Missing production asset:', pathname)
    response.writeHead(404); response.end(); return
  }
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png' }
  response.writeHead(200, { 'Content-Type': mime[extname(path)] || 'application/octet-stream', 'Cache-Control': 'no-store' })
  response.end(readFileSync(path))
})
let browserProcess
let diagnosticPage
const connections = []
try {
  await build({ root, mode: 'pages', logLevel: 'error', build: { outDir: firstDir, emptyOutDir: true } })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const url = `http://127.0.0.1:${server.address().port}${base}`
  browserProcess = spawn(browserPath, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run', '--no-default-browser-check',
    '--disable-features=StorageServiceOutOfProcess',
    '--remote-debugging-port=0', `--user-data-dir=${join(workspace, 'browser')}`, 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true })
  let browserError = ''
  browserProcess.stderr.on('data', (chunk) => { browserError = (browserError + chunk.toString()).slice(-4000) })
  browserProcess.on('error', (error) => { console.error(error.message) })
  const portFile = join(workspace, 'browser', 'DevToolsActivePort')
  await until(() => {
    if (browserProcess.exitCode !== null) throw new Error(`Browser exited ${browserProcess.exitCode}: ${browserError}`)
    return existsSync(portFile)
  }, 'headless browser startup')
  const debugPort = readFileSync(portFile, 'utf8').split('\n')[0].trim()
  const version = await (await fetch(`http://127.0.0.1:${debugPort}/json/version`)).json()
  const browser = await connect(version.webSocketDebuggerUrl)
  connections.push(browser)
  async function newPage() {
    const { targetId } = await browser.send('Target.createTarget', { url: 'about:blank' })
    const target = await until(async () => (await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json()).find((page) => page.id === targetId), 'new tab')
    const page = await connect(target.webSocketDebuggerUrl)
    connections.push(page)
    await page.send('Page.enable')
    await page.send('Runtime.enable')
    await page.send('ServiceWorker.enable')
    await page.send('Network.enable')
    await page.send('Emulation.setDeviceMetricsOverride', { width: 428, height: 926, deviceScaleFactor: 1, mobile: true })
    return page
  }
  const page = await newPage()
  diagnosticPage = page
  const text = (value) => `document.body.innerText.includes(${JSON.stringify(value)})`
  const waitText = (value, tab = page) => until(() => tab.evaluate(text(value)), value)
  const click = (label, tab = page) => tab.evaluate(`(() => { const button = [...document.querySelectorAll('button')].find(b => b.getClientRects().length && !b.matches(':disabled') && b.textContent.trim() === ${JSON.stringify(label)}); if (!button || button.disabled) throw Error('Button unavailable: ' + ${JSON.stringify(label)}); button.click(); })()`)
  const countRecords = (tab = page) => tab.evaluate(`new Promise((resolve, reject) => { const open = indexedDB.open('QuickCash'); open.onerror = () => reject(open.error); open.onsuccess = () => { const db = open.result; const request = db.transaction('transactions').objectStore('transactions').count(); request.onsuccess = () => { resolve(request.result); db.close(); }; request.onerror = () => reject(request.error); }; })`)
  const fillPrice = (value) => page.evaluate(`(() => { const input = document.querySelector('#transaction-amount'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, ${JSON.stringify(value)}); input.dispatchEvent(new Event('input', { bubbles: true })); })()`)
  const offline = (tab, value) => tab.send('Network.emulateNetworkConditions', { offline: value, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })

  await page.send('Page.navigate', { url })
  await waitText('QuickCash siap digunakan offline')
  const manifest = await page.evaluate(`fetch(document.querySelector('link[rel="manifest"]').href).then(r => r.json())`)
  assert.equal(manifest.scope, base)
  assert.equal(manifest.start_url, base)
  await click('Mengerti')
  await fillPrice('274'); await click('000'); await click('300 rb');
  assert.equal(await page.evaluate(`document.querySelector('#transaction-amount').value`), '274000');
  await click('Input kembalian');
  assert.equal(await page.evaluate(`document.querySelector('#change-given').value`), '26.000');
  await click('Input pembayaran');
  await click('Simpan transaksi'); await waitText('Siapa yang menyerahkan uang?');
  assert.equal(await page.evaluate(`!!document.activeElement.closest('dialog')`), true);
  const shot = await page.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(workspace, 'name-sheet.png'), Buffer.from(shot.data, 'base64'));
  console.log('Review screenshot: ' + join(workspace, 'name-sheet.png'));
  assert.equal(await countRecords(), 0); await click('Sidul');
  assert.equal(await countRecords(), 0); await click('Simpan transaksi')
  await until(async () => await countRecords() === 1, 'synthetic transaction saved')
  const readRecords = () => page.evaluate(`new Promise((resolve) => { const open = indexedDB.open('QuickCash'); open.onsuccess = () => { const db = open.result; const get = db.transaction('transactions').objectStore('transactions').getAll(); get.onsuccess = () => { resolve(get.result); db.close(); }; }; })`)
  console.log('PASS: production install, subpath manifest, and synthetic transaction save')

  await offline(page, true)
  await page.send('Page.reload')
  await waitText('Simpan transaksi')
  assert.equal(await countRecords(), 1)
  await click('Input kembalian');
  await page.evaluate(`(() => { const input = document.querySelector('#change-given'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, '26'); input.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await click('000'); await click('500 rb'); await click('Simpan transaksi'); await waitText('Siapa yang menyerahkan uang?');
  await click('Risna'); await click('Simpan transaksi')
  await until(async () => await countRecords() === 2, 'offline transaction saved')
  for (const [hash, heading] of [['#/statistik', 'Statistik'], ['#/pengaturan', 'Backup JSON'], ['#/riwayat', 'Cari transaksi']]) {
    await page.evaluate(`location.hash = ${JSON.stringify(hash)}`)
    await waitText(heading)
    assert.equal(await page.evaluate('document.documentElement.scrollWidth <= innerWidth'), true, `horizontal overflow at ${hash}`)
  }
  console.log('PASS: offline cold reload and all routes, including previously unopened lazy pages, at 428 x 926')

  await until(() => page.evaluate(`document.querySelectorAll('article').length === 2`), 'offline history records')
  await page.evaluate(`[...document.querySelectorAll('summary')].find(s => s.textContent.trim() === 'Detail transaksi').click()`)
  await click('Edit')
  await waitText('Edit transaksi')
  await click('Uang pas')
  await click('Simpan perubahan')
  await until(async () => (await readRecords()).some(record => record.handedBy === 'Risna' && record.changeGiven === 0), 'offline edit saved')
  await click('Batalkan')
  await click('Ya, batalkan')
  await until(async () => (await readRecords()).some(record => record.status === 'cancelled'), 'offline cancellation saved')
  await page.evaluate(`location.hash = '#/pengaturan'`)
  await waitText('Unduh backup JSON')
  const downloads = join(workspace, 'downloads')
  mkdirSync(downloads)
  await browser.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloads })
  await click('Unduh backup JSON')
  const filename = await until(() => readdirSync(downloads).find(name => name.endsWith('.json')), 'offline JSON download')
  const backup = JSON.parse(readFileSync(join(downloads, filename), 'utf8'))
  assert.equal(backup.transactions.length, 2)
  assert.equal(backup.transactions.some(record => record.status === 'cancelled'), true)
  const added = { ...backup.transactions.find(record => record.status === 'completed'), id: 'pwa-e2e-restored-record' }
  backup.transactions.push(added)
  const restoreFile = join(workspace, 'restore.json')
  writeFileSync(restoreFile, JSON.stringify(backup))
  const { root: dom } = await page.send('DOM.getDocument')
  const { nodeId } = await page.send('DOM.querySelector', { nodeId: dom.nodeId, selector: '#restore-file' })
  await page.send('DOM.setFileInputFiles', { nodeId, files: [restoreFile] })
  await waitText('Pratinjau restore')
  await click('Konfirmasi restore')
  await until(async () => await countRecords() === 3, 'offline restore completed')
  const original = await readRecords()
  console.log('PASS: offline save, edit, cancellation, actual JSON download, preview and merge restore')

  await offline(page, false)
  await page.evaluate(`location.hash = '#/'`)
  await waitText('Simpan transaksi')
  const oldTab = await newPage()
  await oldTab.send('Page.navigate', { url })
  await waitText('Simpan transaksi', oldTab)
  await click('200 rb', oldTab)
  await click('400 rb')
  await build({ root, mode: 'pages', logLevel: 'error', build: { outDir: secondDir, emptyOutDir: true } })
  activeDir = secondDir
  await page.evaluate(`navigator.serviceWorker.getRegistration().then(r => r.update())`)
  await waitText('Versi baru QuickCash tersedia')
  assert.equal(await page.evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Perbarui sekarang').disabled`), true)
  assert.equal(await page.evaluate(`document.querySelector('#amount-received').value`), '400.000')
  await fillPrice('400000'); await click('Simpan transaksi'); await waitText('Siapa yang menyerahkan uang?');
  assert.equal(await page.evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Perbarui sekarang').disabled`), true);
  await click('Batal');
  await click('Reset')
  await until(() => page.evaluate(`[...document.querySelectorAll('button')].some(b => b.textContent.trim() === 'Perbarui sekarang' && !b.disabled)`), 'unlocked update')
  const oldNavigation = await oldTab.evaluate('performance.timeOrigin')
  await click('Perbarui sekarang')
  await until(async () => await page.evaluate(`navigator.serviceWorker.getRegistration().then(r => !r.waiting)`) && await page.evaluate(`!document.body.innerText.includes('Memperbarui...')`), 'manual update completed')
  await waitText('Simpan transaksi')
  assert.equal(await countRecords(), 3)
  const after = await readRecords()
  assert.deepEqual(after, original)
  assert.equal(await oldTab.evaluate('performance.timeOrigin'), oldNavigation)
  assert.equal(await oldTab.evaluate(`document.querySelector('#amount-received').value`), '200.000')
  await offline(oldTab, true)
  await oldTab.evaluate(`location.hash = '#/pengaturan'`)
  await waitText('Backup JSON', oldTab)
  console.log('PASS: update waits for user, dirty input blocks reload, IndexedDB unchanged, old tab retains input and lazy routes')

  await offline(page, true)
  await page.send('Page.reload')
  await waitText('Simpan transaksi')
  assert.equal(await countRecords(), 3)
  console.log('PASS: updated build restarts offline with all original transactions')
  console.log('PWA E2E passed. Only a temporary isolated browser profile was used.')
} catch (error) {
  if (diagnosticPage) {
    try {
      await diagnosticPage.evaluate(`location.hash = '#/pengaturan'`)
      await pause(300)
      console.error('PWA diagnostics:', await diagnosticPage.evaluate(`(async () => ({ text: document.body.innerText, workers: (await navigator.serviceWorker.getRegistrations()).map(r => ({ scope: r.scope, active: r.active?.state, waiting: r.waiting?.state, installing: r.installing?.state })), caches: await caches.keys() }))()`))
    } catch { /* The page may already be closed. */ }
  }
  throw error
} finally {
  if (connections[0]) {
    try { await connections[0].send('Browser.close') } catch { /* Browser already closed. */ }
  }
  for (const connection of connections) connection.close()
  browserProcess?.kill()
  server.closeAllConnections()
  await new Promise((resolve) => server.close(resolve))
}
