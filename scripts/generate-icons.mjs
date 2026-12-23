import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const outDir = path.resolve(process.cwd(), 'public', 'icons');
fs.mkdirSync(outDir, { recursive: true });

// CRC32 table for valid PNG chunks
const crcTable = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[i] = c >>> 0;
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = crcTable[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // filter none
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([signature, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

function clamp(v, min = 0, max = 255) {
  return Math.max(min, Math.min(max, Math.round(v)));
}

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function pointInShield(nx, ny, scale) {
  // Normalized coords centered at (0.5, 0.5)
  const x = (nx - 0.5) / scale;
  const y = (ny - 0.5) / scale;
  if (y < -0.30 || y > 0.34) return false;
  if (y <= 0.02) {
    // Upper gently sloped sides + curved top peak
    const topEdge = -0.30 + Math.abs(x) * 0.38;
    return Math.abs(x) <= 0.25 && y >= topEdge;
  }
  // Tapered bottom shield curve
  const t = (y - 0.02) / 0.32;
  const maxWidth = 0.25 * Math.sqrt(Math.max(0, 1 - t * t));
  return Math.abs(x) <= maxWidth;
}

function renderIcon(size, maskable = false) {
  const buf = Buffer.alloc(size * size * 4);
  const shieldScale = maskable ? 0.78 : 0.96;
  const cornerRadius = maskable ? 0 : size * 0.22;

  // Checkmark segments in normalized coords
  const ax = 0.5 - 0.11 * shieldScale;
  const ay = 0.5 + 0.02 * shieldScale;
  const bx = 0.5 - 0.03 * shieldScale;
  const by = 0.5 + 0.10 * shieldScale;
  const cx = 0.5 + 0.125 * shieldScale;
  const cy = 0.5 - 0.075 * shieldScale;
  const checkRadius = 0.028 * shieldScale;

  // Emerald status dot
  const dotX = 0.5 + 0.195 * shieldScale;
  const dotY = 0.5 - 0.215 * shieldScale;
  const dotR = 0.048 * shieldScale;
  const dotRingR = 0.068 * shieldScale;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const nx = (x + 0.5) / size;
      const ny = (y + 0.5) / size;

      // Rounded rect alpha
      let alpha = 1;
      if (cornerRadius > 0) {
        const dx = Math.max(cornerRadius - x - 0.5, 0, x + 0.5 - (size - cornerRadius));
        const dy = Math.max(cornerRadius - y - 0.5, 0, y + 0.5 - (size - cornerRadius));
        const d = Math.hypot(dx, dy);
        if (d > cornerRadius) {
          buf[idx + 3] = 0;
          continue;
        }
        if (d > cornerRadius - 1) {
          alpha = Math.max(0, cornerRadius - d);
        }
      }

      // Base slate gradient (#0F172A -> #1E293B)
      const g = (nx + ny) * 0.5;
      let r = 15 + g * 15;
      let gr = 23 + g * 18;
      let b = 42 + g * 17;

      // Subtle radar ring
      const distCenter = Math.hypot(nx - 0.5, ny - 0.5);
      const ringTarget = maskable ? 0.29 : 0.345;
      if (Math.abs(distCenter - ringTarget) < 0.007) {
        r = r * 0.65 + 51 * 0.35;
        gr = gr * 0.65 + 65 * 0.35;
        b = b * 0.65 + 85 * 0.35;
      }

      // Shield body gradient (#3B82F6 -> #1D4ED8)
      if (pointInShield(nx, ny, shieldScale)) {
        const sg = (nx + ny) * 0.5;
        r = 59 * (1 - sg) + 29 * sg;
        gr = 130 * (1 - sg) + 78 * sg;
        b = 246 * (1 - sg) + 216 * sg;

        // Inner subtle dark shade for depth
        if (pointInShield(nx, ny, shieldScale * 0.80)) {
          r = r * 0.84 + 15 * 0.16;
          gr = gr * 0.84 + 23 * 0.16;
          b = b * 0.84 + 42 * 0.16;
        }
      }

      // Checkmark
      const d1 = distToSegment(nx, ny, ax, ay, bx, by);
      const d2 = distToSegment(nx, ny, bx, by, cx, cy);
      const dc = Math.min(d1, d2);
      if (dc <= checkRadius + 0.006) {
        const t = dc <= checkRadius ? 1 : Math.max(0, 1 - (dc - checkRadius) / 0.006);
        r = r * (1 - t) + 255 * t;
        gr = gr * (1 - t) + 255 * t;
        b = b * (1 - t) + 255 * t;
      }

      // Status emerald dot with dark cutout ring
      const dd = Math.hypot(nx - dotX, ny - dotY);
      if (dd <= dotRingR) {
        if (dd <= dotR) {
          r = 16;
          gr = 185;
          b = 129;
        } else {
          r = 15;
          gr = 23;
          b = 42;
        }
      }

      buf[idx] = clamp(r);
      buf[idx + 1] = clamp(gr);
      buf[idx + 2] = clamp(b);
      buf[idx + 3] = clamp(alpha * 255);
    }
  }

  return encodePng(size, size, buf);
}

const targets = [
  { file: 'icon-192.png', size: 192, maskable: false },
  { file: 'icon-512.png', size: 512, maskable: false },
  { file: 'icon-512-maskable.png', size: 512, maskable: true },
];

for (const t of targets) {
  const png = renderIcon(t.size, t.maskable);
  const fullPath = path.join(outDir, t.file);
  fs.writeFileSync(fullPath, png);
  console.log(`Generated ${t.file} (${png.length} bytes)`);
}
