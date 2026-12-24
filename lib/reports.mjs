// Reports, for the people who run Wifq. The number behind a report is never shown here:
// it can be stopped without anyone reading it.
export function listReports(db, v) {
  return db.prepare('SELECT * FROM report ORDER BY at DESC').all().map((r) => ({
    id: r.id, date: new Date(r.at).toISOString().slice(0, 16).replace('T', ' '), ...v.open(r.id, 'report', r.body),
    reports: db.prepare('SELECT count(DISTINCT by_mac) n FROM report WHERE about=?').get(r.about).n,
    stopped: !!db.prepare('SELECT 1 FROM stopped WHERE mac=?').get(r.about),
  }));
}
// Signs the reported number out everywhere, turns its codes off and refuses it from now on.
export function stop(db, id, now = Date.now()) {
  const r = db.prepare('SELECT about FROM report WHERE id=?').get(id);
  if (!r) return false;
  const run = (sql, ...a) => db.prepare(sql).run(...a), family = '(SELECT id FROM person WHERE phone_mac=?)';
  run('INSERT OR IGNORE INTO stopped VALUES(?,?)', r.about, now);
  run(`DELETE FROM device WHERE person IN ${family}`, r.about); run(`DELETE FROM session WHERE person IN ${family}`, r.about);
  run('UPDATE person SET paused=1 WHERE phone_mac=?', r.about);
  run(`UPDATE pair SET state='declined' WHERE state='waiting' AND (low IN ${family} OR high IN ${family})`, r.about, r.about);
  return true;
}
export function allow(db, id) {
  const r = db.prepare('SELECT about FROM report WHERE id=?').get(id);
  return !!r && db.prepare('DELETE FROM stopped WHERE mac=?').run(r.about).changes > 0;
}
