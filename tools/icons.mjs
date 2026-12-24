// Draws the app icons (the two leaves of the logo) as PNG files, with no image library.
// The shapes are those of brand/wifq-final/wifq-app-icon.svg.
import { writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
const chunk = (name, data) => { const b = Buffer.concat([Buffer.from(name), data]), n = Buffer.alloc(4), c = Buffer.alloc(4); n.writeUInt32BE(data.length); c.writeUInt32BE(crc32(b)); return Buffer.concat([n, b, c]); };
const BACK = [18, 84, 95], WHITE = [255, 255, 255], PINK = [245, 139, 163], F = 4;
// A box with its own radius at each corner: top left, top right, bottom right, bottom left.
const box = (l, t, r, b, [tl, tr, br, bl]) => (x, y) => {
  if (x < l || x > r || y < t || y > b) return false;
  const [cx, cy, q] = x < l + tl && y < t + tl ? [l + tl, t + tl, tl] : x > r - tr && y < t + tr ? [r - tr, t + tr, tr] : x > r - br && y > b - br ? [r - br, b - br, br] : x < l + bl && y > b - bl ? [l + bl, b - bl, bl] : [x, y, 1];
  return (x - cx) ** 2 + (y - cy) ** 2 <= q * q;
};
const front = box(110, 86, 228, 204, [59, 12, 59, 12]), gap = box(102, 78, 236, 212, [67, 0, 0, 0]), whole = box(28, 52, 146, 170, [12, 59, 0, 59]);
const back = (x, y) => whole(x, y) && !gap(x, y) && !(x > 94 && y > 162 && (x - 94) ** 2 + (y - 162) ** 2 > 64);
// The last one is for the iPhone app, which makes its other sizes from it.
for (const [size, file] of [...[180, 192, 512].map((n) => [n, `../public/icon-${n}.png`]), [1024, '../apps/ios/Wifq/Assets.xcassets/AppIcon.appiconset/icon.png']]) {
  const rows = [], at = (v) => v / size * 328 - 36;
  for (let y = 0; y < size; y++) { rows.push(0); for (let x = 0; x < size; x++) {
    const sum = [0, 0, 0];
    for (let i = 0; i < F * F; i++) { const u = at(x + (i % F + .5) / F), v = at(y + ((i / F | 0) + .5) / F), c = front(u, v) ? PINK : back(u, v) ? WHITE : BACK; for (let k = 0; k < 3; k++) sum[k] += c[k]; }
    rows.push(...sum.map((n) => Math.round(n / F / F)));
  } }
  const head = Buffer.alloc(13); head.writeUInt32BE(size); head.writeUInt32BE(size, 4); head.set([8, 2], 8);
  writeFileSync(new URL(file, import.meta.url), Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(Buffer.from(rows), { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
}
