import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes, randomInt } from 'node:crypto';
// AES-256-GCM. Each person has their own key, derived from the master key and
// their account id. The field name is authenticated, so values cannot be swapped.
export function vault(master) {
  if (master.length !== 32) throw new Error('MASTER_KEY must be 32 bytes, written as 64 hex characters');
  const sub = (info) => Buffer.from(hkdfSync('sha256', master, Buffer.alloc(0), info, 32));
  const macKey = sub('mizan/lookup');
  return {
    mac: (kind, value) => createHmac('sha256', macKey).update(`${kind}\0${value}`).digest('hex'),
    seal(id, field, value) {
      const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', sub(`mizan/person/${id}`), iv);
      c.setAAD(Buffer.from(`${id}/${field}`));
      const body = Buffer.concat([c.update(JSON.stringify(value), 'utf8'), c.final()]);
      return Buffer.concat([iv, c.getAuthTag(), body]);
    },
    open(id, field, sealed) {
      const b = Buffer.from(sealed), d = createDecipheriv('aes-256-gcm', sub(`mizan/person/${id}`), b.subarray(0, 12), { authTagLength: 16 });
      d.setAAD(Buffer.from(`${id}/${field}`)); d.setAuthTag(b.subarray(12, 28));
      return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8'));
    },
  };
}
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no O, 0, I or 1
export const newCode = () => Array.from({ length: 6 }, () => ALPHABET[randomInt(32)]).join('');
export const newOtp = () => String(randomInt(1_000_000)).padStart(6, '0');
export const cleanCode = (v) => {
  const s = String(v ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return s.length === 6 && [...s].every((c) => ALPHABET.includes(c)) ? s : null;
};
export function cleanPhone(v) {
  const s = String(v ?? '').trim();
  let d = s.replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  else if (!s.startsWith('+') && /^0?[6-9]\d{9}$/.test(d)) d = '91' + d.slice(-10);
  return /^[1-9]\d{9,14}$/.test(d) ? d : null;
}
