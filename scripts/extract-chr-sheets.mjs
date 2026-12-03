/**
 * Extracts all CHR-ROM 8x8 tiles from public/roms/superc.nes into 16x16 tile PNG sheets
 * (upscaled 4x to 512x512, 32x32 per tile) + tile hash manifest for 1:1 HD Pack repainting.
 * Zero external dependencies (uses Node built-in zlib).
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROM_PATH = path.resolve('public/roms/superc.nes');
const OUT_DIR = path.resolve('public/hdpack/raw_chr');
fs.mkdirSync(OUT_DIR, { recursive: true });

const rom = fs.readFileSync(ROM_PATH);
if (rom[0] !== 0x4e || rom[1] !== 0x45 || rom[2] !== 0x53 || rom[3] !== 0x1a) {
  throw new Error('Invalid iNES ROM header');
}

const prgBanks = rom[4]; // 16KB units
const chrBanks = rom[5]; // 8KB units
const chrStart = 16 + prgBanks * 16384;
const chrSize = chrBanks * 8192;
const totalTiles = chrSize / 16; // 16 bytes per 8x8 2bpp NES tile
const pages = Math.ceil(totalTiles / 256); // 16x16 tiles per sheet

// Minimal CRC32 + PNG encoder for RGBA buffers
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  crcTable[n] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}
function encodePng(w, h, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc(h * (1 + w * 4));
  for (let y = 0; y < h; y++) {
    const rowOff = y * (1 + w * 4);
    raw[rowOff] = 0;
    rgba.copy(raw, rowOff + 1, y * w * 4, (y + 1) * w * 4);
  }
  const idat = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))]);
}

// Neutral high-contrast 4-level grayscale palette for clean 1:1 repainting reference
const PALETTE = [
  [0, 0, 0, 0],         // 0: transparent
  [85, 95, 115, 255],   // 1: dark
  [165, 175, 190, 255], // 2: mid
  [245, 248, 255, 255], // 3: highlight
];

const SCALE = 4;
const SHEET_W = 16 * 8 * SCALE; // 512
const SHEET_H = 16 * 8 * SCALE; // 512

const manifest = {
  rom: 'superc.nes',
  prgKB: prgBanks * 16,
  chrKB: chrBanks * 8,
  totalTiles,
  scale: SCALE,
  tilePx: 8 * SCALE,
  pages: [],
};

for (let page = 0; page < pages; page++) {
  const rgba = Buffer.alloc(SHEET_W * SHEET_H * 4);
  for (let t = 0; t < 256; t++) {
    const tileIndex = page * 256 + t;
    if (tileIndex >= totalTiles) break;
    const off = chrStart + tileIndex * 16;
    const col = t % 16;
    const row = Math.floor(t / 16);

    for (let y = 0; y < 8; y++) {
      const p0 = rom[off + y];
      const p1 = rom[off + y + 8];
      for (let x = 0; x < 8; x++) {
        const bit = 7 - x;
        const val = ((p0 >> bit) & 1) | (((p1 >> bit) & 1) << 1);
        const [r, g, b, a] = PALETTE[val];
        for (let sy = 0; sy < SCALE; sy++) {
          for (let sx = 0; sx < SCALE; sx++) {
            const px = (col * 8 + x) * SCALE + sx;
            const py = (row * 8 + y) * SCALE + sy;
            const dst = (py * SHEET_W + px) * 4;
            rgba[dst] = r;
            rgba[dst + 1] = g;
            rgba[dst + 2] = b;
            rgba[dst + 3] = a;
          }
        }
      }
    }
  }

  const fileName = `chr_page_${String(page).padStart(2, '0')}.png`;
  fs.writeFileSync(path.join(OUT_DIR, fileName), encodePng(SHEET_W, SHEET_H, rgba));
  manifest.pages.push({ page, file: fileName, firstTile: page * 256, tileCount: 256 });
}

fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));
console.log(`Extracted ${totalTiles} NES CHR tiles into ${pages} 4x HD guide sheets (512x512) -> ${OUT_DIR}`);
