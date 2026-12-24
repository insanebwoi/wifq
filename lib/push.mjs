import { createECDH, createPrivateKey, hkdfSync, sign } from 'node:crypto';
// Web push with no content: the browser company (Google, Apple, Mozilla, Microsoft) learns only
// that this device has "something new". The words shown are fixed in public/sw.js.
const HOSTS = ['fcm.googleapis.com', '.push.services.mozilla.com', '.push.apple.com', '.notify.windows.com'];
export function pushAddress(v) {
  let u; try { u = new URL(String(v)); } catch { return null; }
  // Only real push services, so nobody can make the server call an address of their choice.
  const known = HOSTS.some((h) => h[0] === '.' ? u.hostname.endsWith(h) : u.hostname === h);
  return u.protocol === 'https:' && !u.port && !u.username && !u.password && known && u.href.length <= 1000 ? u.href : null;
}
const b64 = (v) => Buffer.from(v).toString('base64url');
export function pusher(master, contact, { now = Date.now, send = fetch } = {}) {
  // The signing key comes from the master key, so there is no second key to look after.
  const ec = createECDH('prime256v1');
  ec.setPrivateKey(Buffer.from(hkdfSync('sha256', master, Buffer.alloc(0), 'mizan/push', 32)));
  const pub = ec.getPublicKey(), key = createPrivateKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', d: b64(ec.getPrivateKey().toString('hex').padStart(64, '0').match(/../g).map((x) => parseInt(x, 16))), x: b64(pub.subarray(1, 33)), y: b64(pub.subarray(33)) } });
  return {
    key: b64(pub),
    // Resolves to false when the device is gone and should be forgotten.
    async send(address) {
      const claim = `${b64('{"typ":"JWT","alg":"ES256"}')}.${b64(JSON.stringify({ aud: new URL(address).origin, exp: Math.floor(now() / 1000) + 43_200, sub: `mailto:${contact}` }))}`;
      const res = await send(address, {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10_000),
        headers: { ttl: '86400', urgency: 'normal', authorization: `vapid t=${claim}.${b64(sign('sha256', Buffer.from(claim), { key, dsaEncoding: 'ieee-p1363' }))}, k=${b64(pub)}` },
      });
      if (res.status === 404 || res.status === 410) return false;
      if (!res.ok) throw new Error(`Push refused (${res.status})`);
      return true;
    },
  };
}
