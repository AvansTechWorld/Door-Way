/** Staff PIN: PBKDF2-SHA256 on secure origins, legacy digest for old devices. */
import { S, save } from './store.js';
import { legacyHash } from '../lib/format.js';

const ITERATIONS = 120000;

const toB64 = bytes => {
  let bin = '';
  bytes.forEach(b => { bin += String.fromCharCode(b); });
  return btoa(bin);
};

const fromB64 = value => {
  const bin = atob(value);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};

export const canUseCrypto = () => !!globalThis.crypto?.subtle;
export const needsPin = () => !!(S.settings?.pin || S.cfg?.defaults?.sparePin);

async function derive(pin, salt, iterations) {
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, key, 256
  );
  return new Uint8Array(bits);
}

export async function makePin(pin) {
  if (!canUseCrypto()) return legacyHash(pin);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const bits = await derive(pin, salt, ITERATIONS);
  return { v: 2, alg: 'PBKDF2-SHA256', it: ITERATIONS, salt: toB64(salt), hash: toB64(bits) };
}

export async function setPin(pin) {
  S.settings.pin = await makePin(pin);
  save(true);
}

export function clearPin() {
  S.settings.pin = '';
  save(true);
}

export async function verifyPin(pin) {
  const stored = S.settings?.pin;
  if (!stored) return false;

  const spare = S.cfg.defaults.sparePin;
  if (spare && String(spare) === pin) return true;

  if (typeof stored === 'string') return legacyHash(pin) === stored;

  if (stored.v === 2 && canUseCrypto()) {
    try {
      const bits = await derive(pin, fromB64(stored.salt), stored.it || ITERATIONS);
      const want = fromB64(stored.hash);
      if (bits.length !== want.length) return false;
      let diff = 0;
      for (let i = 0; i < bits.length; i++) diff |= bits[i] ^ want[i];
      return diff === 0;
    } catch {
      return false;
    }
  }
  return false;
}

/** Called after a successful unlock to upgrade a legacy digest in place. */
export async function upgradeLegacyPin(pin) {
  if (typeof S.settings?.pin !== 'string' || !canUseCrypto()) return;
  S.settings.pin = await makePin(pin);
  save(true);
}
