// Reproducible local artwork: a white wallet on QuickCash green. No external assets.
import { mkdirSync, writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'

const publicDir = fileURLToPath(new URL('../public/', import.meta.url))
mkdirSync(`${publicDir}icons`, { recursive: true })
const crcTable = Array.from({ length: 256 }, (_, value) => {
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
  return value >>> 0
})
function chunk(type, data) {
  const bytes = Buffer.concat([Buffer.from(type), data])
  let crc = 0xffffffff
  for (const byte of bytes) crc = crcTable[(crc ^ byte) & 255] ^ (crc >>> 8)
  const header = Buffer.alloc(4)
  header.writeUInt32BE(data.length)
  const trailer = Buffer.alloc(4)
  trailer.writeUInt32BE((crc ^ 0xffffffff) >>> 0)
  return Buffer.concat([header, bytes, trailer])
}
function line(x, y, ax, ay, bx, by) {
  const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)))
  return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)) < 1.6
}
function roundedRect(x, y, cx, cy, width, height, radius) {
  const dx = Math.abs(x - cx) - width / 2 + radius
  const dy = Math.abs(y - cy) - height / 2 + radius
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - radius
}
function wallet(x, y) {
  return Math.abs(roundedRect(x, y, 32, 36, 38, 28, 5)) < 1.6
    || Math.abs(roundedRect(x, y, 44, 36, 16, 11, 3)) < 1.6
    || Math.hypot(x - 42, y - 36) < 1.7
    || line(x, y, 17, 22, 17, 15) || line(x, y, 17, 15, 46, 15) || line(x, y, 46, 15, 46, 22)
}
function png(size, scale) {
  const rows = Buffer.alloc((size * 4 + 1) * size)
  for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
    let coverage = 0
    for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) {
      const x = ((px + (sx + 0.5) / 3) / size * 64 - 32) / scale + 32
      const y = ((py + (sy + 0.5) / 3) / size * 64 - 32) / scale + 32
      if (wallet(x, y)) coverage++
    }
    const alpha = coverage / 9
    const offset = py * (size * 4 + 1) + 1 + px * 4
    rows[offset] = Math.round(21 + (255 - 21) * alpha)
    rows[offset + 1] = Math.round(128 + (255 - 128) * alpha)
    rows[offset + 2] = Math.round(61 + (255 - 61) * alpha)
    rows[offset + 3] = 255
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))])
}
for (const [name, size, scale] of [['icon-192', 192, 1], ['icon-512', 512, 1], ['maskable-512', 512, 0.8], ['apple-touch-icon', 180, 1]]) {
  writeFileSync(`${publicDir}icons/${name}.png`, png(size, scale))
}
writeFileSync(`${publicDir}favicon.svg`, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#15803d"/><g fill="none" stroke="#fff" stroke-width="3.2" stroke-linejoin="round"><rect x="13" y="22" width="38" height="28" rx="5"/><path d="M17 22v-7h29v7"/><rect x="36" y="30.5" width="16" height="11" rx="3"/></g><circle cx="42" cy="36" r="1.7" fill="#fff"/></svg>\n')
console.log('QuickCash: 4 PNG icons and favicon.svg generated.')
