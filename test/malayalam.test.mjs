import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ML from '../public/ml.js';
import { QUESTIONS } from '../lib/questions.mjs';
import { RELATIONS, REPORTS } from '../lib/app.mjs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), plain = (s) => s.replaceAll("\\'", "'");
const texts = (q) => [q.text, q.seek, ...q.options, ...Object.values(q.said ?? {}).flat()].filter((s) => s && s !== '.');
test('every question, answer and category has Malayalam', () => {
  assert.deepEqual([...new Set(QUESTIONS.flatMap((q) => [q.area, ...texts(q)]))].filter((s) => !ML[s]), []);
});
test('no two answers of one question look the same in Malayalam', () => {
  for (const q of QUESTIONS) for (const who of ['boy', 'girl']) {
    const all = q.options.map((o, i) => { const s = q.said?.[who]?.[i + 1], t = !s || s === '.' ? o : s; return ML[`${q.id}/${t}`] ?? ML[t]; });
    assert.equal(new Set(all).size, all.length, q.id);
  }
});
test('every page text and message has Malayalam', () => {
  const app = read('public/app.js'), need = new Set([...RELATIONS, ...REPORTS]);
  for (const m of app.matchAll(/\bL\((?:[^'()`]*\? )?'((?:\\'|[^'\n])+)'(?: : '((?:\\'|[^'\n])+)')?/g)) for (const s of m.slice(1)) if (s) need.add(plain(s));
  for (const m of app.matchAll(/'((?:\\'|[^'\n])*)'/g)) if (/^[A-Z“{][^<>=]* [^<>=]*$/.test(m[1])) need.add(plain(m[1])); // whole sentences given to say(), sure(), Error and lists
  for (const f of ['lib/app.mjs', 'server.mjs']) for (const m of read(f).matchAll(/(?:Refused\(|HOUR, |DAY, |MIN, |wrong = )'((?:\\'|[^'])+)'/g)) need.add(plain(m[1]));
  for (const m of read('public/index.html').matchAll(/data-t[^>]*>([^<]+)</g)) need.add(m[1]);
  assert.ok(need.size > 250, String(need.size)); assert.deepEqual([...need].filter((s) => !ML[s]), []);
});
test('values keep their places, and the words are the ones we chose', () => {
  for (const [en, ml] of Object.entries(ML)) {
    assert.deepEqual((ml.match(/\{\d\}/g) ?? []).sort(), (en.match(/\{\d\}/g) ?? []).sort(), en);
    assert.doesNotMatch(ml, /(?<=^|[\s“(])വലി(?=$|[\s,.?!”)]|ക്ക്|യുടെ|യോട്)|പുരുഷൻ(?![ാ-്])|<|>/, en); assert.equal(ml, ml.normalize('NFC').trim(), en);
  }
});
