// Draws the app icon (red/blue diagonal with a white word card) as PNGs, no dependencies.
import { writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const RED = [208, 49, 45]
const BLUE = [59, 91, 219]

function crc32(buf) {
  let c, crc = 0xffffffff
  for (const b of buf) {
    c = (crc ^ b) & 0xff
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    crc = (crc >>> 8) ^ c
  }
  return (crc ^ 0xffffffff) >>> 0
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td))
  return Buffer.concat([len, td, crc])
}
function png(size, pixel) {
  const raw = Buffer.alloc(size * (size * 3 + 1))
  const S = 4 // supersampling
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0
      for (let sy = 0; sy < S; sy++) for (let sx = 0; sx < S; sx++) {
        const [pr, pg, pb] = pixel((x + (sx + 0.5) / S) / size, (y + (sy + 0.5) / S) / size)
        r += pr; g += pg; b += pb
      }
      const o = y * (size * 3 + 1) + 1 + x * 3
      raw[o] = r / S / S; raw[o + 1] = g / S / S; raw[o + 2] = b / S / S
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8; ihdr[9] = 2 // 8-bit RGB
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}
const inRoundRect = (x, y, x0, y0, x1, y1, r) => {
  const cx = Math.min(Math.max(x, x0 + r), x1 - r), cy = Math.min(Math.max(y, y0 + r), y1 - r)
  return x >= x0 && x <= x1 && y >= y0 && y <= y1 && (x - cx) ** 2 + (y - cy) ** 2 <= r * r
}
// Full-bleed square (iOS rounds the corners itself)
function pixel(x, y) {
  const bg = x + y < 1 ? RED : BLUE
  if (inRoundRect(x, y, 0.22, 0.24, 0.78, 0.76, 0.06)) {
    // three "text" lines on the card
    for (const [ly, lw, col] of [[0.36, 0.40, RED], [0.48, 0.32, BLUE], [0.60, 0.24, [173, 181, 189]]])
      if (inRoundRect(x, y, 0.30, ly - 0.025, 0.30 + lw, ly + 0.025, 0.025)) return col
    return [255, 255, 255]
  }
  return bg
}
for (const [size, name] of [[180, 'apple-touch-icon.png'], [192, 'icon-192.png'], [512, 'icon-512.png']])
  writeFileSync(new URL(`../public/${name}`, import.meta.url), png(size, pixel))

writeFileSync(new URL('../public/favicon.svg', import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<defs><clipPath id="c"><rect width="100" height="100" rx="22"/></clipPath></defs>
<g clip-path="url(#c)"><rect width="100" height="100" fill="rgb(${BLUE})"/><path d="M0 0H100L0 100Z" fill="rgb(${RED})"/></g>
<rect x="22" y="24" width="56" height="52" rx="6" fill="#fff"/>
<rect x="30" y="33.5" width="40" height="5" rx="2.5" fill="rgb(${RED})"/>
<rect x="30" y="45.5" width="32" height="5" rx="2.5" fill="rgb(${BLUE})"/>
<rect x="30" y="57.5" width="24" height="5" rx="2.5" fill="#adb5bd"/>
</svg>
`)
console.log('icons written')
