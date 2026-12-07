/**
 * License verification.
 *
 * A key is `DWL1.<base64url payload>.<base64url ECDSA P-256 signature>`.
 * The app ships only the public key (config/license-public.js); the vendor
 * signs keys locally with `npm run license:issue`.
 */

function toBytes(b64url) {
  let s = String(b64url).replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export const isConfigured = jwk => !!jwk && jwk.kty === 'EC' && !!jwk.x && !!jwk.y;

export async function verify(token, jwk) {
  if (!token || !isConfigured(jwk) || !globalThis.crypto?.subtle) return null;
  const parts = String(token).trim().split('.');
  if (parts.length !== 3 || parts[0] !== 'DWL1') return null;

  let payloadBytes, signature, payload;
  try {
    payloadBytes = toBytes(parts[1]);
    signature = toBytes(parts[2]);
    payload = JSON.parse(new TextDecoder().decode(payloadBytes));
  } catch {
    return null;
  }

  try {
    const key = await crypto.subtle.importKey(
      'jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']
    );
    const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, signature, payloadBytes);
    if (!ok) return null;
  } catch {
    return null;
  }

  if (payload.exp && Date.now() > Date.parse(payload.exp)) return null;
  return payload;
}
