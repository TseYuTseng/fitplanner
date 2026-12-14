// 產生 PWA 圖示：深綠底、白色份數圓環（約 3/4 圈）。不需要任何套件。
// 用法：node make-icons.mjs   （輸出到同一個資料夾）
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const out = dirname(fileURLToPath(import.meta.url));

// oklch → sRGB（0–255）
function oklch(L, C, h) {
  const a = C * Math.cos((h * Math.PI) / 180), b = C * Math.sin((h * Math.PI) / 180);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ ** 3, m = m_ ** 3, s = s_ ** 3;
  const lin = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return lin.map((v) => {
    v = Math.min(1, Math.max(0, v));
    return Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055));
  });
}
const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');

const BG = oklch(0.43, 0.11, 150);      // --color-accent-deep
const TRACK = oklch(0.56, 0.1, 150);    // 圓環底軌
const ARC = oklch(0.99, 0.01, 150);     // --color-accent-ink

// 圓環幾何（以邊長 1 為單位），落在 maskable 安全區（中央 80%）內
const R = 0.25, W = 0.075, SWEEP = 0.75; // 半徑、粗細、已吃比例
const START = -Math.PI / 2;               // 從 12 點鐘開始，順時針

function shade(x, y) {
  const dx = x - 0.5, dy = y - 0.5, d = Math.hypot(dx, dy);
  if (Math.abs(d - R) > W / 2) return BG;
  let t = (Math.atan2(dy, dx) - START) / (2 * Math.PI);
  t = ((t % 1) + 1) % 1;
  // 弧的兩端做圓頭
  const capA = [0.5 + R * Math.cos(START), 0.5 + R * Math.sin(START)];
  const endAng = START + SWEEP * 2 * Math.PI;
  const capB = [0.5 + R * Math.cos(endAng), 0.5 + R * Math.sin(endAng)];
  const onArc = t <= SWEEP || Math.hypot(x - capA[0], y - capA[1]) <= W / 2 || Math.hypot(x - capB[0], y - capB[1]) <= W / 2;
  return onArc ? ARC : TRACK;
}
// 圓頭可能超出環外一點點，另外補畫
function pixel(x, y) {
  const dx = x - 0.5, dy = y - 0.5, d = Math.hypot(dx, dy);
  const endAng = START + SWEEP * 2 * Math.PI;
  for (const a of [START, endAng]) {
    if (Math.hypot(x - (0.5 + R * Math.cos(a)), y - (0.5 + R * Math.sin(a))) <= W / 2) return ARC;
  }
  return Math.abs(d - R) <= W / 2 ? shade(x, y) : BG;
}

function png(size) {
  const SS = 4, row = size * 3 + 1, raw = Buffer.alloc(row * size);
  for (let py = 0; py < size; py++) {
    raw[py * row] = 0;
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0;
      for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
        const c = pixel((px + (sx + 0.5) / SS) / size, (py + (sy + 0.5) / SS) / size);
        r += c[0]; g += c[1]; b += c[2];
      }
      const n = SS * SS, o = py * row + 1 + px * 3;
      raw[o] = Math.round(r / n); raw[o + 1] = Math.round(g / n); raw[o + 2] = Math.round(b / n);
    }
  }
  const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (buf) => { let c = 0xffffffff; for (const v of buf) c = crcTable[(c ^ v) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ]);
}

for (const [name, size] of [['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180]]) {
  writeFileSync(join(out, name), png(size));
}

// 分頁小圖示用 SVG（圓角，不需要 maskable 留白）
const a = START + SWEEP * 2 * Math.PI;
const p = (ang) => `${(32 + 22 * Math.cos(ang)).toFixed(2)} ${(32 + 22 * Math.sin(ang)).toFixed(2)}`;
writeFileSync(join(out, 'icon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<rect width="64" height="64" rx="14" fill="${hex(BG)}"/>
<circle cx="32" cy="32" r="22" fill="none" stroke="${hex(TRACK)}" stroke-width="7"/>
<path d="M${p(START)} A22 22 0 1 1 ${p(a)}" fill="none" stroke="${hex(ARC)}" stroke-width="7" stroke-linecap="round"/>
</svg>
`);

console.log('bg', hex(BG), 'track', hex(TRACK), 'arc', hex(ARC));
