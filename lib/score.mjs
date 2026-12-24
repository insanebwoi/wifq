import { QUESTIONS, CORE } from './questions.mjs';
import { asks } from './logic.mjs';
// Answers look like { prayer: [option, importance] }, and for facts
// { age: [option, importance, accepted] }, where accepted has one bit per option.
// Choose-several answers are [choices, importance], with one bit per choice.
// A half that was never asked is stored as option -1 or accepted 0, and is not scored.
// Importance: 0 flexible, 1 important, 2 must match.
const WEIGHT = [1, 3, 6];
const everyone = (q) => 2 ** q.options.length - 1;

// How well b's answer suits a, from 0 to 1.
export function suits(q, a, b) {
  if (q.fact) return (a[2] >> b[0]) & 1;
  if (q.multi) {
    const count = (n) => n.toString(2).replaceAll('0', '').length;
    if (q.any !== undefined && (a[0] | b[0]) >> q.any & 1) return 1;
    return count(a[0] & b[0]) / Math.min(count(a[0]), count(b[0])); // 1 when the shorter list is fully shared
  }
  if (a[0] === b[0] || a[0] === q.any || b[0] === q.any) return 1;
  return q.scale && Math.abs(a[0] - b[0]) === 1 ? 0.5 : 0;
}

const ENOUGH = 4; // a category with fewer shared questions would say too much about each one

// One side of the comparison: how well "theirs" suits "mine" over some questions.
function side(questions, mine, theirs) {
  let got = 0, all = 0, missed = false;
  const used = [];
  for (const q of questions) {
    const m = mine[q.id], t = theirs[q.id];
    if (!m || !t) continue; // only questions both people answered count
    if (q.fact && (!m[2] || t[0] < 0 || m[2] === everyone(q))) continue; // not asked, or accepts everyone
    const s = suits(q, m, t);
    got += WEIGHT[m[1]] * s; all += WEIGHT[m[1]]; used.push(q.id);
    // A man who is already married always counts as a must-match for someone who did not accept that.
    if (s === 0 && (m[1] === 2 || t[0] === q.boysOnly)) missed = true;
  }
  return { part: all ? got / all : null, missed, used };
}
// Geometric mean: a result is only high when it is high for both people.
const both = (x, y) => (x.part ?? y.part) === null ? null : Math.sqrt((x.part ?? y.part) * (y.part ?? x.part)) * 100;
const between = (low, n, high) => Math.min(high, Math.max(low, n));

// The whole result. Both people get exactly the same one, and it names no question.
export function compare(a, b) {
  const x = side(QUESTIONS, a, b), y = side(QUESTIONS, b, a), missed = x.missed || y.missed;
  const areas = [...new Set(QUESTIONS.map((q) => q.area))].map((area) => {
    const list = QUESTIONS.filter((q) => q.area === area), p = side(list, a, b), r = side(list, b, a);
    const shared = new Set([...p.used, ...r.used]).size;
    // Steps of 10 from 10 to 90, so an end never proves that every answer was the same.
    return [area, shared < ENOUGH ? null : between(10, Math.round(both(p, r) / 10) * 10, 90)];
  });
  // An unmet must-match halves the total, so it can never hide behind a high number.
  // 0 and 100 would give away every answer, so the ends are blunt.
  return { score: between(5, Math.round(both(x, y) / (missed ? 2 : 1)), 95), missed, areas };
}
export const match = (a, b) => compare(a, b).score;

// Takes everything a person has answered and keeps only what is valid and still relevant.
// Rules look only at earlier questions, so one pass in order is enough: changing
// "Divorced" to "Never married" also drops the answers about children.
export function cleanAnswers(input, gender) {
  const out = {};
  if (!input || typeof input !== 'object') return out;
  for (const q of QUESTIONS) {
    const ask = asks(q, out, gender);
    if (!ask || !Object.hasOwn(input, q.id) || !Array.isArray(input[q.id])) continue;
    let [opt, imp, accept] = input[q.id];
    if (ask.own && !(Number.isInteger(opt) && (q.multi ? opt > 0 && opt <= everyone(q) : opt >= 0 && opt < q.options.length) && (opt !== q.boysOnly || gender === 'boy'))) continue;
    if ((ask.seek || !q.fact) && ![0, 1, 2].includes(imp)) continue;
    if (!q.fact) { out[q.id] = [opt, imp]; continue; }
    if (ask.seek) {
      if (!Number.isInteger(accept) || accept < 1 || accept > everyone(q)) continue;
      // A boy is never shown the boys-only answer, so all the rest means everyone.
      if (gender === 'boy' && q.boysOnly !== undefined && (accept | 2 ** q.boysOnly) === everyone(q)) accept = everyone(q);
    }
    out[q.id] = [ask.own ? opt : -1, ask.seek ? imp : 0, ask.seek ? accept : 0];
  }
  return out;
}
export const isComplete = (a, gender) => CORE.every((q) => a[q.id] || !asks(q, a, gender));
