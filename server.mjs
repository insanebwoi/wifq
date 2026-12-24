import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createHash, timingSafeEqual } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { createApp, Refused, RELATIONS, REPORTS } from './lib/app.mjs';
import { masterKey } from './lib/master.mjs';
import { QUESTIONS } from './lib/questions.mjs';
import { whatsappSender } from './lib/whatsapp.mjs';
import { pusher } from './lib/push.mjs';
import { download } from './lib/downloads.mjs';

const here = new URL('.', import.meta.url), at = (p) => new URL(p, here);
if (existsSync(at('.env'))) process.loadEnvFile(at('.env'));
const live = process.env.NODE_ENV === 'production', whatsapp = whatsappSender(process.env);
const { MASTER_KEY, CONTACT, PREVIEW_PASSWORD: preview } = process.env, contact = /^[^\s@<>&"]+@[^\s@<>&"]+\.[^\s@<>&"]+$/.test(CONTACT ?? '') ? CONTACT : null;
if (live && !MASTER_KEY) throw new Error('Online mode needs MASTER_KEY. See README.md');
// Without WhatsApp the sign-in code is shown on the page, so anyone could use any number.
// Online, that is allowed only as a preview behind a password.
if (live && !whatsapp && !(preview?.length >= 12)) throw new Error('Online mode needs the WHATSAPP_* settings, or PREVIEW_PASSWORD (12+ characters) for a private preview. See README.md');
if (live && whatsapp && !contact) throw new Error('Online mode needs CONTACT, an email address people can write to. See README.md');

mkdirSync(at('data'), { recursive: true, mode: 0o700 });
const master = masterKey(here);
const app = createApp({
  dbPath: process.env.DB_PATH ?? at('data/wifq.db').pathname, master,
  push: contact || !live ? pusher(master, contact ?? 'test@example.com') : null,
  // Test mode: nothing is sent, the code is shown on the page instead.
  sendOtp: whatsapp ?? (async (_to, code) => ({ testCode: code })),
});
app.tidy(); setInterval(app.tidy, 3_600_000).unref();

const FILES = { '/': ['index.html', 'text/html'], '/icon.svg': ['icon.svg', 'image/svg+xml'], '/app.js': ['app.js', 'text/javascript'], '/logic.js': ['../lib/logic.mjs', 'text/javascript'], '/style.css': ['style.css', 'text/css'],
  '/theme.js': ['theme.js', 'text/javascript'], '/ml.js': ['ml.js', 'text/javascript'], '/sw.js': ['sw.js', 'text/javascript'], '/privacy': ['privacy.html', 'text/html'], '/manifest.webmanifest': ['manifest.webmanifest', 'application/manifest+json'],
  ...Object.fromEntries([180, 192, 512].map((n) => [`/icon-${n}.png`, [`icon-${n}.png`, 'image/png']])) };
const HEADERS = {
  'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; font-src 'self'; img-src 'self' data:; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'cache-control': 'no-store',
  ...(live && { 'strict-transport-security': 'max-age=31536000' }),
};
const cookie = (value, age) => `wifq=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${live ? '; Secure' : ''}`;
async function body(req) {
  if (!/^application\/json/.test(req.headers['content-type'] ?? '')) throw new Refused('Bad request.');
  let s = '';
  for await (const part of req) { s += part; if (s.length > 20_000) throw new Refused('Too much data.', 413); }
  try { const o = JSON.parse(s); if (o && typeof o === 'object') return o; } catch {}
  throw new Refused('Bad request.');
}
const ACTIONS = {
  profile: app.saveProfile, 'profile/switch': app.switchProfile, block: app.block, unblock: app.unblock, answers: app.saveAnswers, 'code/change': app.changeCode, ask: app.ask, decide: app.decide,
  details: app.saveDetails, settings: app.saveSettings, 'device/add': app.addDevice, 'device/remove': app.removeDevice, 'logout/others': app.logoutOthers,
};
const digest = (s) => createHash('sha256').update(s).digest(), tries = new Map();
// The preview password, asked by the browser itself. The user name can be anything.
function allowed(req, ip) {
  if (!live || whatsapp) return true;
  const [n, until] = tries.get(ip) ?? [0, 0];
  if (n >= 20 && until > Date.now()) return false;
  const given = /^Basic (.+)$/.exec(req.headers.authorization ?? '')?.[1];
  if (!given) return false;
  if (timingSafeEqual(digest(Buffer.from(given, 'base64').toString().replace(/^[^:]*:/, '')), digest(preview))) return true;
  if (tries.size > 10_000) tries.clear();
  tries.set(ip, [until > Date.now() ? n + 1 : 1, Date.now() + 3_600_000]);
  return false;
}

const server = createServer(async (req, res) => {
  const send = (status, data, extra) => { res.writeHead(status, { ...HEADERS, 'content-type': 'application/json', ...extra }); res.end(JSON.stringify(data)); };
  try {
    const path = new URL(req.url, 'http://x').pathname;
    // Behind a proxy, name the header it sets with the visitor's address (IP_HEADER), or use
    // TRUST_PROXY=1 if it adds that address last in x-forwarded-for.
    const ip = (process.env.IP_HEADER && req.headers[process.env.IP_HEADER.toLowerCase()]) || (process.env.TRUST_PROXY === '1' && req.headers['x-forwarded-for']?.split(',').at(-1).trim()) || req.socket.remoteAddress;
    if (path === '/health') { app.db.prepare('SELECT 1').get(); return send(200, { ok: true }); }
    if (!allowed(req, ip)) return send(401, { error: 'This preview needs its password.' }, { 'www-authenticate': 'Basic realm="Wifq preview", charset="UTF-8"' });
    if (req.method === 'GET' && Object.hasOwn(FILES, path)) {
      const [file, type] = FILES[path];
      let data = readFileSync(at(`public/${file}`));
      if (path === '/privacy') data = data.toString().replaceAll('{{CONTACT}}', contact ? `<a href="mailto:${contact}">${contact}</a>` : 'This is a test version, so there is no contact address yet.');
      const zip = type !== 'image/png' && /\bgzip\b/.test(req.headers['accept-encoding'] ?? '');
      res.writeHead(200, { ...HEADERS, 'content-type': type === 'image/png' ? type : `${type}; charset=utf-8`, ...(zip && { 'content-encoding': 'gzip' }) });
      return res.end(zip ? gzipSync(data) : data);
    }
    const got = req.method === 'GET' && download(path); // the download page and the app files
    if (got) { res.writeHead(200, { ...HEADERS, 'content-type': got.type, ...(got.name && { 'content-disposition': `attachment; filename="${got.name}"` }), ...(/^(image|font)/.test(got.type) && { 'cache-control': 'public, max-age=86400' }) }); return res.end(got.data); }
    const token = /(?:^|;\s*)wifq=([\w-]+)/.exec(req.headers.cookie ?? '')?.[1];
    const state = (t = token) => ({ test: !whatsapp, ...app.state(t) });
    if (req.method === 'GET' && path === '/api/state') return send(200, state());
    if (req.method === 'GET' && path === '/api/news') return send(200, app.news(token));
    if (req.method === 'GET' && path === '/api/questions') return send(200, { questions: QUESTIONS, relations: RELATIONS, reports: REPORTS });
    if (req.method !== 'POST' || !path.startsWith('/api/')) return send(404, { error: 'Not found.' });
    if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) throw new Refused('Bad request.', 403);
    const input = await body(req), name = path.slice(5);
    if (name === 'otp') return send(200, await app.requestOtp(input, ip));
    if (name === 'verify') { const t = app.verifyOtp(input, ip); return send(200, state(t), { 'set-cookie': cookie(t, 604800) }); }
    if (name === 'device/check') return send(200, app.checkDevice(token, input));
    if (name === 'logout' || name === 'delete') {
      if (name === 'delete' ? app.remove(token) : app.logout(token)) return send(200, state()); // another child is still here
      return send(200, { test: !whatsapp, signedIn: false }, { 'set-cookie': cookie('', 0) });
    }
    if (!Object.hasOwn(ACTIONS, name)) return send(404, { error: 'Not found.' });
    ACTIONS[name](token, input, ip);
    send(200, state());
  } catch (e) {
    if (!(e instanceof Refused)) console.error(e.message); // never log what people typed
    send(e.status ?? 500, { error: e instanceof Refused ? e.message : 'Something went wrong. Please try again.' });
  }
});
server.listen(process.env.PORT ?? 4600, live ? '0.0.0.0' : '127.0.0.1', () => console.log(`Wifq: http://localhost:${process.env.PORT ?? 4600} (${whatsapp ? 'WhatsApp' : live ? 'private preview, no messages are sent' : 'test mode, no messages are sent'})`));
// Finish writing before the host stops or replaces the app.
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { server.close(() => { app.db.close(); process.exit(0); }); server.closeAllConnections(); });
