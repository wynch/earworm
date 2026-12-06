// Draws the app icons (the worm on a dark tile) as PNG files, with no dependencies.
// Run: node tools/icons.mjs
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'icons');
const BG = [12, 14, 26], CORAL = [255, 107, 94], AMBER = [255, 181, 71];

// The worm, in the 64 x 40 box of the logo: three cubic curves, a head and an eye.
const CURVES = [[[6, 30], [12, 30], [12, 12], [19, 12]], [[19, 12], [26, 12], [26, 30], [33, 30]], [[33, 30], [40, 30], [40, 12], [47, 12]]];
const body = [];
for (const [a, b, c, d] of CURVES) for (let i = 0; i <= 40; i++) {
  const t = i / 40, u = 1 - t;
  body.push([u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]);
}
function distToBody(x, y) {
  let best = Infinity;
  for (let i = 1; i < body.length; i++) {
    const [ax, ay] = body[i - 1], [bx, by] = body[i], dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    const d = Math.hypot(x - ax - t * dx, y - ay - t * dy);
    if (d < best) best = d;
  }
  return best;
}
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// size: pixels. fill: how much of the tile the worm's box takes. round: corner radius as a share of the size (0 = square, full bleed).
function draw(size, fill, round) {
  const SS = 3, px = new Uint8Array(size * size * 4), scale = size * fill / 64, ox = (size - 64 * scale) / 2 + 2.5 * scale, oy = (size - 40 * scale) / 2 + scale, r = round * size;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let cr = 0, cg = 0, cb = 0, ca = 0;
    for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
      const fx = x + (sx + 0.5) / SS, fy = y + (sy + 0.5) / SS;
      const qx = Math.max(r - fx, fx - (size - r), 0), qy = Math.max(r - fy, fy - (size - r), 0);
      if (r > 0 && qx * qx + qy * qy > r * r) continue;                    // outside the rounded tile
      const wx = (fx - ox) / scale, wy = (fy - oy) / scale;
      let col = BG;
      if (Math.hypot(wx - 52, wy - 9.5) <= 2.2) col = BG;                  // the eye
      else if (Math.hypot(wx - 50, wy - 11) <= 7.5 || distToBody(wx, wy) <= 4.5) col = mix(CORAL, AMBER, Math.max(0, Math.min(1, (wx - 4) / 52)));
      cr += col[0]; cg += col[1]; cb += col[2]; ca += 255;
    }
    const n = SS * SS, i = (y * size + x) * 4, k = ca / 255 || 1;
    px[i] = Math.round(cr / k); px[i + 1] = Math.round(cg / k); px[i + 2] = Math.round(cb / k); px[i + 3] = Math.round(ca / n);
  }
  return px;
}

const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
function crc(buf) { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function chunk(type, data) {
  const head = Buffer.alloc(8), tail = Buffer.alloc(4);
  head.writeUInt32BE(data.length, 0); head.write(type, 4, 'latin1');
  tail.writeUInt32BE(crc(Buffer.concat([head.subarray(4), data])), 0);
  return Buffer.concat([head, data, tail]);
}
function png(size, px) {
  const ihdr = Buffer.alloc(13), raw = Buffer.alloc(size * (size * 4 + 1));
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6;            // 8 bits, RGBA
  for (let y = 0; y < size; y++) Buffer.from(px.buffer, y * size * 4, size * 4).copy(raw, y * (size * 4 + 1) + 1);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

mkdirSync(OUT, { recursive: true });
const FILES = [['icon-192.png', 192, 0.74, 0.22], ['icon-512.png', 512, 0.74, 0.22], ['icon-maskable-512.png', 512, 0.56, 0], ['apple-touch-icon.png', 180, 0.72, 0]];
for (const [name, size, fill, round] of FILES) { writeFileSync(join(OUT, name), png(size, draw(size, fill, round))); console.log('icons/' + name); }
writeFileSync(join(OUT, 'icon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#ff6b5e"/><stop offset="1" stop-color="#ffb547"/></linearGradient></defs>
<rect width="512" height="512" rx="112" fill="#0c0e1a"/>
<g transform="translate(75 137.6) scale(5.92)">
<path d="M6 30c6 0 6-18 13-18s7 18 14 18 7-18 14-18" fill="none" stroke="url(#g)" stroke-width="9" stroke-linecap="round"/>
<circle cx="50" cy="11" r="7.5" fill="#ffb547"/><circle cx="52" cy="9.5" r="2.2" fill="#0c0e1a"/>
</g>
</svg>
`);
console.log('icons/icon.svg');
