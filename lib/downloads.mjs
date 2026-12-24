// The download page and the app files. A file in downloads/ turns its button on; without it the page says "soon".
import { existsSync, readFileSync, statSync } from 'node:fs';
const DIR = new URL('../downloads/', import.meta.url), APPS = { android: ['Wifq.apk', 'application/vnd.android.package-archive'], mac: ['Wifq.dmg', 'application/x-apple-diskimage'] };
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', webp: 'image/webp', woff2: 'font/woff2' };
const PAGE = { '/download': 'download.html', '/download.css': 'download.css', '/download.js': 'download.js', '/shots/mac.webp': 'shots/mac.webp', '/shots/result.webp': 'shots/result.webp', '/vajram.woff2': 'vajram.woff2' };
// The App Store address, once there is one. Only Apple's own address is accepted.
const store = (link) => /^https:\/\/(apps|testflight)\.apple\.com\/[\w/.?=-]+$/.test(link ?? '') ? link : null;

export function download(path, env = process.env) {
  if (Object.hasOwn(PAGE, path)) {
    const file = PAGE[path], type = TYPES[file.split('.').pop()], data = readFileSync(new URL(`../public/${file}`, import.meta.url));
    if (path !== '/download') return { type, data };
    const link = { android: ready('android') && '/download/Wifq.apk', mac: ready('mac') && '/download/Wifq.dmg', ios: store(env.IOS_LINK) };
    return { type, data: data.toString().replace(/\{\{(android|ios|mac)\}\}/g, (_, k) => link[k] || '').replace(/\{\{size:(\w+)\}\}/g, (_, k) => ready(k) ? `${Math.max(.1, statSync(ready(k)).size / 1e6).toFixed(1)} MB` : '') };
  }
  const app = Object.values(APPS).find(([name]) => path === `/download/${name}`), file = app && new URL(app[0], DIR);
  return file && existsSync(file) ? { type: app[1], data: readFileSync(file), name: app[0] } : null;
}
function ready(k) { const file = APPS[k] && new URL(APPS[k][0], DIR); return file && existsSync(file) ? file : null; }
