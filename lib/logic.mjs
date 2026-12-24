// Decides which questions a person is asked. Used by the server and the browser.
// A fact has two halves: own (about me) and seek (who I accept). Views have only the first.
// Stored facts are [option, importance, accepted]; a half that was not asked is -1 or 0.
export function asks(q, answers, gender) {
  const test = (half) => !q.when || q.when.some((all) => all.every((w) => {
    const a = answers[w.id];
    if (!a) return false;
    const mine = w.in.includes(a[0]), accepts = w.in.some((i) => (a[2] ?? 0) >> i & 1);
    return w.how === '~' ? mine || accepts : half === 'seek' && a.length > 2 ? accepts : mine;
  }));
  const own = (!q.of || q.of === gender) && test('own');
  const seek = !!q.fact && (!q.of || q.of !== gender) && test('seek');
  return own || seek ? { own, seek } : null;
}
// The question in the words meant for this reader. Answers stay in the same order.
export function worded(q, gender) {
  const [text, ...options] = q.said?.[gender] ?? [], keep = (now, was) => !now || now === '.' ? was : now;
  return { text: keep(text, q.text), options: q.options.map((o, i) => keep(options[i], o)) };
}
