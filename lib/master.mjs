import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
// The key that locks everything stored. Used by the server and by tools/reports.mjs.
export function masterKey(home) {
  const { MASTER_KEY } = process.env, dir = new URL('secrets/', home), file = new URL('master.key', dir);
  if (MASTER_KEY) return Buffer.from(MASTER_KEY, /^[0-9a-f]{64}$/i.test(MASTER_KEY) ? 'hex' : 'base64');
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  if (!existsSync(file)) writeFileSync(file, randomBytes(32).toString('hex'), { mode: 0o600 });
  return Buffer.from(readFileSync(file, 'utf8').trim(), 'hex');
}
