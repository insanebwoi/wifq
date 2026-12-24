// Writes docs/QUESTIONS.md from the question bank, so the list always matches the site.
import { writeFileSync } from 'node:fs';
import { QUESTIONS } from '../lib/questions.mjs';
import { worded } from '../lib/logic.mjs';
const by = Object.fromEntries(QUESTIONS.map((q) => [q.id, q])), areas = [...new Set(QUESTIONS.map((q) => q.area))];
const always = QUESTIONS.filter((q) => !q.when).length;
let out = `# Wifq questions\n\n${QUESTIONS.length} questions in ${areas.length} categories. ${always} are for everyone. ${QUESTIONS.length - always} are follow-ups, asked only when an earlier answer makes them relevant. ${QUESTIONS.filter((q) => q.of === 'boy').length} are answered only by boys and ${QUESTIONS.filter((q) => q.of === 'girl').length} only by girls; the other side says which answers are acceptable. ${QUESTIONS.filter((q) => q.said).length} more are worded differently for each.\n\n**Required** questions must be answered before the code opens. **Accept** means the person also ticks which answers they would accept from the other side.\n`;
areas.forEach((a, n) => {
  const list = QUESTIONS.filter((q) => q.area === a);
  out += `\n## ${n + 1}. ${a} (${list.length})\n`;
  list.forEach((q, i) => {
    const tags = [q.core && 'Required', q.multi && 'Choose several', q.fact && !q.of && 'Accept', q.of && `${q.of === 'girl' ? 'Girl' : 'Boy'} answers, ${q.of === 'girl' ? 'boy' : 'girl'} accepts`].filter(Boolean);
    out += `\n${i + 1}. **${q.text}**${tags.length ? ` (${tags.join('; ')})` : ''}\n`;
    if (q.seek && q.of) out += `   - The ${q.of === 'girl' ? 'boy' : 'girl'} is asked: ${q.seek}\n`;
    if (q.said) for (const g of ['boy', 'girl']) { const t = worded(q, g), o = t.options.filter((x, n) => x !== q.options[n]); const text = q.of && q.of !== g ? q.seek : t.text; if (t.text !== q.text || o.length) out += `   - A ${g} reads: ${text}${o.length ? ` (${o.join(' · ')})` : ''}\n`; }
    if (q.when) out += `   - Only if: ${q.when.map((all) => all.map((w) => `“${by[w.id].text}” is ${w.in.map((x) => by[w.id].options[x]).join(' / ')}${w.how === '~' ? ', for this person or someone they accept' : ''}`).join(', and ')).join('; or ')}\n`;
    out += `   - ${q.options.map((o, x) => o + (x === q.boysOnly ? ' (boys only)' : '')).join(' · ')}\n`;
  });
});
writeFileSync(new URL('../docs/QUESTIONS.md', import.meta.url), out);
