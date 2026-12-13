/**
 * Zero-dependency 1200x630 PNG Social Share Image Generator (F@milyTree)
 * Runs automatically on `prebuild` so /og-image.png is always present for Open Graph / Twitter cards.
 */
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const WIDTH = 1200;
const HEIGHT = 630;
const OUT_PATH = path.resolve(__dirname, '../public/og-image.png');

// Skip regeneration if file already exists with non-zero size
if (fs.existsSync(OUT_PATH) && fs.statSync(OUT_PATH).size > 1000) {
  process.exit(0);
}

// CRC-32 table for valid PNG chunk encoding
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

// Allocate RGBA raw scanlines (1 filter byte + WIDTH * 4 bytes per row)
const stride = 1 + WIDTH * 4;
const raw = Buffer.alloc(stride * HEIGHT);

function blendPixel(x, y, r, g, b, alpha) {
  if (x < 0 || x >= WIDTH || y < 0 || y >= HEIGHT || alpha <= 0) return;
  const idx = y * stride + 1 + x * 4;
  const inv = 1 - alpha;
  raw[idx] = Math.min(255, Math.round(raw[idx] * inv + r * alpha));
  raw[idx + 1] = Math.min(255, Math.round(raw[idx + 1] * inv + g * alpha));
  raw[idx + 2] = Math.min(255, Math.round(raw[idx + 2] * inv + b * alpha));
  raw[idx + 3] = 255;
}

function drawRoundedRect(x0, y0, w, h, rad, r, g, b, alpha = 1) {
  for (let y = Math.max(0, y0); y < Math.min(HEIGHT, y0 + h); y++) {
    for (let x = Math.max(0, x0); x < Math.min(WIDTH, x0 + w); x++) {
      const dx = Math.max(x0 + rad - x, 0, x - (x0 + w - rad - 1));
      const dy = Math.max(y0 + rad - y, 0, y - (y0 + h - rad - 1));
      if (dx * dx + dy * dy <= rad * rad) {
        blendPixel(x, y, r, g, b, alpha);
      }
    }
  }
}

function drawCircle(cx, cy, rad, r, g, b, alpha = 1) {
  const xMin = Math.max(0, Math.floor(cx - rad));
  const xMax = Math.min(WIDTH - 1, Math.ceil(cx + rad));
  const yMin = Math.max(0, Math.floor(cy - rad));
  const yMax = Math.min(HEIGHT - 1, Math.ceil(cy + rad));
  for (let y = yMin; y <= yMax; y++) {
    for (let x = xMin; x <= xMax; x++) {
      const dist2 = (x - cx) * (x - cx) + (y - cy) * (y - cy);
      if (dist2 <= rad * rad) {
        blendPixel(x, y, r, g, b, alpha);
      }
    }
  }
}

// 1. Background gradient + celestial emerald/amber radial glows
for (let y = 0; y < HEIGHT; y++) {
  const rowOffset = y * stride;
  raw[rowOffset] = 0; // filter type 0
  const ty = y / HEIGHT;
  for (let x = 0; x < WIDTH; x++) {
    const tx = x / WIDTH;
    let r = 8 + tx * 8 + ty * 6;
    let g = 14 + tx * 22 + ty * 14;
    let b = 26 + tx * 18 + (1 - ty) * 14;

    // Subtle emerald canopy aura top-right
    const d1 = Math.hypot(x - 900, y - 160);
    if (d1 < 420) {
      const w = (1 - d1 / 420) * 0.35;
      r += 16 * w;
      g += 185 * w;
      b += 129 * w;
    }

    // Subtle warm amber gold aura bottom-left
    const d2 = Math.hypot(x - 280, y - 480);
    if (d2 < 380) {
      const w = (1 - d2 / 380) * 0.25;
      r += 245 * w;
      g += 158 * w;
      b += 11 * w;
    }

    // Dot grid texture
    if (x % 36 === 0 && y % 36 === 0) {
      r += 25;
      g += 35;
      b += 45;
    }

    const idx = rowOffset + 1 + x * 4;
    raw[idx] = Math.min(255, Math.round(r));
    raw[idx + 1] = Math.min(255, Math.round(g));
    raw[idx + 2] = Math.min(255, Math.round(b));
    raw[idx + 3] = 255;
  }
}

// 2. Stylized Interactive Couple Tree Graphic (centerpiece)
// Top Couple Card
drawRoundedRect(350, 140, 500, 110, 22, 22, 34, 54, 0.92);
drawRoundedRect(350, 140, 245, 7, 4, 59, 130, 246, 0.95);
drawRoundedRect(605, 140, 245, 7, 4, 244, 63, 94, 0.95);
drawCircle(410, 198, 28, 79, 70, 229, 0.85);
drawCircle(660, 198, 28, 236, 72, 153, 0.85);
// Union Heart Badge
drawCircle(600, 195, 22, 245, 158, 11, 1);
drawCircle(600, 195, 13, 255, 251, 235, 1);

// Tree Connector Lines
drawRoundedRect(597, 250, 6, 74, 3, 245, 158, 11, 0.9);
drawRoundedRect(340, 320, 520, 6, 3, 245, 158, 11, 0.9);
drawRoundedRect(340, 320, 6, 62, 3, 245, 158, 11, 0.9);
drawRoundedRect(597, 320, 6, 62, 3, 245, 158, 11, 0.9);
drawRoundedRect(854, 320, 6, 62, 3, 245, 158, 11, 0.9);

// Gen 2 Branch Cards
drawRoundedRect(210, 382, 260, 100, 20, 20, 32, 50, 0.92);
drawRoundedRect(210, 382, 260, 6, 3, 16, 185, 129, 0.95);
drawCircle(264, 434, 22, 16, 185, 129, 0.85);

drawRoundedRect(495, 382, 210, 100, 20, 20, 32, 50, 0.92);
drawRoundedRect(495, 382, 210, 6, 3, 245, 158, 11, 0.95);
drawCircle(548, 434, 22, 245, 158, 11, 0.85);

drawRoundedRect(730, 382, 260, 100, 20, 20, 32, 50, 0.92);
drawRoundedRect(730, 382, 260, 6, 3, 99, 102, 241, 0.95);
drawCircle(784, 434, 22, 99, 102, 241, 0.85);

// 3. Encode PNG
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(WIDTH, 0);
ihdr.writeUInt32BE(HEIGHT, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 6; // RGBA
ihdr[10] = 0;
ihdr[11] = 0;
ihdr[12] = 0;

const idatData = zlib.deflateSync(raw, { level: 6 });
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  makeChunk('IHDR', ihdr),
  makeChunk('IDAT', idatData),
  makeChunk('IEND', Buffer.alloc(0)),
]);

fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
fs.writeFileSync(OUT_PATH, png);
console.log(`Generated ${OUT_PATH} (${WIDTH}x${HEIGHT}, ${png.length} bytes)`);
