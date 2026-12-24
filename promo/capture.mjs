// Pictures of the real app for the videos, with two made-up people. Needs a throwaway server on PORT and its own DB_PATH.
import { spawn } from 'node:child_process'; import { writeFileSync, mkdirSync } from 'node:fs'; import { tmpdir } from 'node:os';
import { QUESTIONS as Q } from '../lib/questions.mjs'; import { asks } from '../lib/logic.mjs'; import { compare, cleanAnswers } from '../lib/score.mjs';
const PORT = process.env.PORT, OUT = new URL('./shots/', import.meta.url).pathname, D = 9345; mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ch = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--hide-scrollbars', `--remote-debugging-port=${D}`, `--user-data-dir=${tmpdir()}/wifq-cap-${Date.now()}`, 'about:blank'], { stdio: 'ignore' });
for (let i = 0; i < 50; i++) { try { await fetch(`http://127.0.0.1:${D}/json/version`); break; } catch { await wait(200); } }
const rects = {};
async function tab(url) {
  const t = await (await fetch(`http://127.0.0.1:${D}/json/new?about:blank`, { method: 'PUT' })).json(), ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
  let n = 0; const w = new Map(); ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { w.get(d.id)(d); w.delete(d.id); } };
  const c = (method, params = {}) => new Promise((r) => { w.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); });
  await c('Page.enable'); await c('Runtime.enable'); await c('Page.setBypassCSP', { enabled: true });
  await c('Emulation.setDeviceMetricsOverride', { width: 390, height: 800, deviceScaleFactor: 3, mobile: true });
  await c('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
  await c('Page.addScriptToEvaluateOnNewDocument', { source: `addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='#test,#fill{display:none!important} *{caret-color:transparent!important}';document.head.append(s)})` });
  const ev = async (x) => { const r = await c('Runtime.evaluate', { expression: `(async()=>{${x}})()`, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(x.slice(0, 90) + JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
  const until = async (x) => { for (let i = 0; i < 80; i++) { if (await ev(`return !!(${x})`)) return; await wait(80); } throw new Error('never: ' + x + ' | ' + await ev('return document.body.innerText.slice(0,200)')); };
  const load = async () => { await c('Page.navigate', { url }); await wait(300); await until(`document.readyState==='complete'&&document.querySelector('#main h1')`); };
  const shot = async (name, marks = {}, q = 88) => { await c('Page.bringToFront'); await ev(`document.getElementById('say').textContent=''`); await wait(q === 88 ? 450 : 60);
    const r = await c('Page.captureScreenshot', { format: 'jpeg', quality: q }); writeFileSync(OUT + name + '.jpg', Buffer.from(r.result.data, 'base64'));
    if (q === 88) rects[name] = await ev(`const o={};for(const [k,s] of Object.entries(${JSON.stringify(marks)})){const e=document.querySelector(s);if(!e){o[k]=null;continue}const b=e.getBoundingClientRect();o[k]=[b.left+b.width/2,b.top+b.height/2,b.width,b.height].map(Math.round)}return o`);
    for (const [k, v] of Object.entries(rects[name] ?? {})) if (!v) console.log('missing', name, k); };
  const roll = async (name, step = 24, max = 9999) => { await ev('scrollTo(0,0)'); const end = Math.min(max, await ev('return document.documentElement.scrollHeight-innerHeight')); let i = 0; for (let y = 0; y <= end; y += step) { await ev(`scrollTo(0,${y})`); await shot(`${name}-${String(i++).padStart(3, '0')}`, {}, 80); } rects[name] = { frames: i, step }; };
  await load(); return { c, ev, until, load, shot, roll };
}
const G = await tab(`http://localhost:${PORT}/`), B = await tab(`http://127.0.0.1:${PORT}/`);
const post = (t, a) => t.ev(`await fetch('/api/answers',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({answers:${JSON.stringify(a)}})})`);
// Two people who agree on much, but not on everything: search seeds for a result worth explaining.
const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function person(gender, r, base, same) {
  const a = {};
  for (const q of Q) { const k = asks(q, a, gender); if (!k) continue; const n = q.options.length, all = 2 ** n - 1, pick = (m) => Math.floor(r() * m);
    const near = base?.[q.id], keep = near && r() < (same[q.area] ?? .72);
    if (q.fact) a[q.id] = [k.own ? (q.id === 'married' || q.id === 'group' ? 0 : pick(Math.min(n, 3))) : -1, k.seek ? pick(2) : 0, k.seek ? (q.id === 'married' ? 1 : r() < .75 ? all : 1 + pick(all)) : 0];
    else a[q.id] = [q.multi ? (keep ? near[0] : 1 << pick(n)) : keep ? near[0] : pick(n), pick(2)]; }
  return cleanAnswers(a, gender);
}
let ga, ba, res;
for (let s = 1; s < 20000; s++) { const r = rng(s); ga = person('girl', r); ba = person('boy', r, ga, { Money: .25, Practices: .35, Lifestyle: .4 }); res = compare(ga, ba);
  const low = res.areas.filter(([, n]) => n !== null && n < 60).map(([a]) => a); if (!res.missed && res.score >= 78 && res.score <= 84 && low.length === 2 && low.includes('Money') && res.areas.every(([, n]) => n >= 40)) { console.log('seed', s, res.score, low); break; } }
console.log(res.score, JSON.stringify(res.areas));
const before = (all, id) => { const out = {}; for (const q of Q) { if (q.id === id) break; if (q.core && all[q.id]) out[q.id] = all[q.id]; } return out; };
const at = async (t, all, id) => { await post(t, before(all, id)); await t.load(); await t.until(`document.querySelector('.dock')`); };
const opt = (n) => `.tiles label:nth-child(${n})`, chip = (n) => `.chips label:nth-child(${n})`, imp = (n) => `#weigh label:nth-child(${n})`;
const check = (t, ...s) => t.ev(s.map((x) => `{const e=document.querySelector(${JSON.stringify(x)}+' input');e.checked=true}`).join(''));
async function sign(t, me, g) {
  if (g) await t.shot('signin', { phone: '#p', go: 'button.main', hint: '#ph' });
  await t.ev(`p.value='${me.show}'`); if (g) await t.shot('signin2', { phone: '#p', go: 'button.main' });
  await t.ev(`p.value='${me.phone}';document.querySelector('form').requestSubmit()`); await t.until(`document.querySelector('#c')`);
  const code = await t.ev(`const c=document.querySelector('.lead strong').textContent;document.querySelector('.lead').textContent='We sent 6 digits on WhatsApp to ${me.show}. It works for 5 minutes.';return c`);
  if (g) { await t.shot('otp', { code: '#c', go: 'button.main' }); await t.ev(`c.value='402816'`); await t.shot('otp2', { code: '#c', go: 'button.main' }); }
  await t.ev(`c.value='${code}';document.querySelector('form').requestSubmit()`); await t.until(`document.querySelector('[name=gender]')`);
  if (g) await t.shot('profile', { gender: '.seg', girl: '.seg label:nth-child(2)' });
  await t.ev(`document.querySelector('[value=${me.gender}]').click();n.value='${me.name}';pl.value='${me.place}';if('${me.gender}'==='girl')r.selectedIndex=1;document.querySelectorAll('#boy p, label[for=r]').forEach(e=>e.innerHTML=e.innerHTML.replace(/\\+?\\d[\\d ]{8,}/,'${me.show}'))`);
  if (g) { await t.shot('profile2', { name: '#n', place: '#pl', girl: '.seg label:nth-child(2)' }); await t.ev(`scrollTo(0,9999)`); await t.shot('adult', { box: '.check', go: 'button.main' }); }
  await t.ev(`document.querySelector('[name=adult]').click()`); if (g) await t.shot('adult2', { box: '.check input', go: 'button.main' });
  await t.ev(`document.querySelector('form').requestSubmit()`); await t.until(`document.querySelector('.dock')`);
}
try {
  const X = String(Date.now()).slice(-7);
  await sign(G, { show: '90000 00001', phone: '901' + X, gender: 'girl', name: 'Safiya', place: 'Kozhikode' }, true);
  await G.shot('age', { badge: '.who b', pick: opt(2), step: '.who span' }); await check(G, opt(2)); await G.shot('age2', { badge: '.who b', pick: opt(2) });
  await G.ev(`document.querySelector('form').requestSubmit()`); await G.until(`document.querySelector('#accept')`);
  await G.shot('accept', { badge: '.who b', any: '#every', a: chip(2), b: chip(3) }); await check(G, chip(2)); await G.shot('accept2', { b: chip(3) }); await check(G, chip(3)); await G.shot('accept3', { any: '#every', weigh: '#weigh .seg', flex: imp(1), imp: imp(2), must: imp(3) });
  await check(G, imp(3)); await G.shot('accept4', { must: imp(3), weigh: '#weigh .seg' });
  await at(G, ga, 'group'); await G.shot('group', { badge: '.who b', a: opt(2), b: opt(3) });
  await at(G, { ...ga, group: [2, 1, 127] }, 'salafigroup'); await G.shot('group2', { a: opt(1), badge: '.who b' });
  await at(G, ga, 'homeoffer'); await G.shot('home-girl', { a: chip(1), b: chip(2), badge: '.who b' }); await check(G, chip(1), chip(2)); await G.shot('home-girl2', { a: chip(1), b: chip(2), imp: imp(2) });
  await at(G, ga, 'dowryask'); await G.shot('dowry-girl', { none: chip(1), badge: '.who b', must: imp(3) }); await check(G, chip(1)); await G.shot('dowry-girl2', { must: imp(3) }); await check(G, imp(3)); await G.shot('dowry-girl3', { must: imp(3) });
  await at(G, ga, 'waliknows'); await G.shot('wali', { a: opt(1), badge: '.who b' }); await check(G, opt(1)); await G.shot('wali2', { a: opt(1) });
  await at(G, ga, 'relocate'); await G.shot('relocate', { a: opt(3), badge: '.who b' });
  await at(G, ga, 'wifework'); await G.shot('work', { a: opt(2), badge: '.who b', imp: imp(2) }); await check(G, opt(2)); await G.shot('work2', { imp: imp(2), badge: '.who b' });
  await at(G, ga, 'loans'); await G.shot('loans', { a: opt(1), imp: imp(2), badge: '.who b' }); await check(G, opt(1)); await G.shot('loans2', { imp: imp(2) });
  await sign(B, { show: '90000 00002', phone: '902' + X, gender: 'boy', name: 'Rashid', place: 'Malappuram' });
  await at(B, ba, 'homeoffer'); await B.shot('home-boy', { a: opt(1), badge: '.who b' }); await check(B, opt(1)); await B.shot('home-boy2', { a: opt(1) });
  await at(B, ba, 'dowryask'); await B.shot('dowry-boy', { a: opt(1), c: opt(4), badge: '.who b' }); await check(B, opt(4)); await B.shot('dowry-boy2', { c: opt(4) });
  // Required answers and some more: a half-full list.
  const part = {}; const full = new Set(['About you', 'Your deen', 'Family', 'Faith']); for (const q of Q) if (ga[q.id] && (q.core || full.has(q.area) || q.id.charCodeAt(1) % 3 === 0)) part[q.id] = ga[q.id];
  await post(G, part); await G.load(); await G.until(`document.querySelector('.mycode')`); await G.shot('home1', { code: '.mycode', send: '#send', copy: '#copy', change: '#new', left: '#left', card: '.pass' });
  await G.ev(`document.querySelector('[data-tab=answers]').click()`); await G.shot('answers', { more: '#more', list: '.areas', row: '.areas li:nth-child(3)' }); await G.roll('answers', 24, 480);
  await G.ev(`scrollTo(0,0);document.querySelector('[data-area=Family]').click()`); await G.until(`document.querySelector('.lines')`); await G.shot('list', { row: '.lines li:nth-child(2)', b: '.lines li:nth-child(4)' });
  await G.ev(`document.querySelector('.lines li:nth-child(2) button').click()`); await G.until(`document.querySelector('.dock')`); await G.shot('change', { a: opt(1), imp: imp(2) });
  const { mahrready: _m, ...bm } = ba, { herplans: _h, ...gh } = ga;
  await post(B, bm); await B.load(); await B.ev(`document.querySelector('#more').click()`); await B.until(`document.querySelector('.dock')`); await B.shot('mahr-boy', { a: opt(1), badge: '.who b' }); await check(B, opt(1)); await B.shot('mahr-boy2', { a: opt(1) });
  await post(G, gh); await G.load(); await G.ev(`document.querySelector('#more').click()`); await G.until(`document.querySelector('.dock')`); await G.shot('plans-girl', { a: opt(1), badge: '.who b' }); await check(G, opt(1)); await G.shot('plans-girl2', { a: opt(1) });
  await post(G, ga); await post(B, ba); await G.load(); await G.until(`document.querySelector('.mycode')`); await G.shot('home', { code: '.mycode', send: '#send', copy: '#copy', change: '#new', left: '#left', card: '.pass' });
  const code = await G.ev(`return document.querySelector('.mycode').getAttribute('aria-label').replace(/[^A-Z0-9]/g,'')`); rects.code = code;
  await B.load(); await B.until(`document.querySelector('#k')`); await B.shot('bhome', { code: '.mycode' });
  const mid = `document.querySelector('#k').closest('.card').scrollIntoView({block:'center'})`;
  await B.ev(mid); await B.shot('enter', { code: '#k', note: '#w', go: '#main form button.main' }); await B.ev(`k.value='${code.slice(0, 3)}-${code.slice(3)}'`); await B.shot('enter2', { code: '#k', note: '#w' }); await B.ev(`w.value='Rashid, from Malappuram'`); await B.shot('enter3', { code: '#k', note: '#w', go: '#main form button.main' });
  await B.ev(`document.querySelector('#main form').requestSubmit()`); await B.until(`document.body.innerText.includes('Waiting for them')`); await wait(900); await B.shot('sent', { row: '.pairs li' });
  await G.load(); await G.until(`document.querySelector('[data-yes]')`); await G.shot('approve', { yes: '[data-yes]', no: '[data-no]', card: '.ask', who: '.ask strong' });
  await G.ev(`document.querySelector('[data-yes]').click()`); await G.until(`document.querySelector('.result')`); await G.shot('result', { pct: '.pct', word: '.verdict', art: '.result .art', dials: '.dials' });
  await G.roll('result', 24); await G.ev(`document.querySelector('.talk').scrollIntoView({block:'center'})`); await G.shot('talk', { talk: '.talks', head: '.talk' });
  await G.ev(`[...document.querySelectorAll('.dial.low')][0].closest('li').scrollIntoView({block:'center'})`); await G.shot('low', { red: 'li:has(.dial.low) .dial', li: 'li:has(.dial.low)' });
  await B.load(); await B.ev(`document.querySelector('[data-tab=matches]').click()`); await B.until(`document.querySelector('.result')`); await B.shot('bresult', { pct: '.pct' });
  await G.ev(`document.querySelector('[data-tab=settings]').click()`); await G.until(`document.querySelector('.settings')`); await G.ev(`for(const e of document.querySelectorAll('.settings *'))if(!e.children.length&&/\\d{8}/.test(e.textContent))e.textContent='90000 00001';for(const e of document.querySelectorAll('.settings input'))if(/\\d{8}/.test(e.value))e.value='90000 00001'`); await G.shot('settings', { on: '#on', note: '.settings section:nth-child(1)' });
  await G.ev(`const e=document.getElementById('on');e.closest('.card').scrollIntoView({block:'center'})`); await G.shot('pause', { on: '#on' }); await G.ev(`document.getElementById('on').click()`); await wait(500); await G.shot('pause2', { on: '#on' });
  await G.ev(`scrollTo(0,9999)`); await G.shot('data', { del: '#del', get: '#get' }); await G.ev(`document.querySelector('#del').click()`); await G.shot('sure', { yes: '#sure-yes', no: '#sure-no' });
  writeFileSync(OUT + 'marks.json', JSON.stringify({ ...rects, score: res.score, areas: res.areas }, null, 1)); console.log('ok', Object.keys(rects).length);
} catch (e) { console.log('FAIL', e.message); } finally { ch.kill(); process.exit(0); }
