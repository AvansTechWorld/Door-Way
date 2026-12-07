/** Shared formatting and small pure helpers. */

export const two = n => String(n).padStart(2, '0');

export const hm = t => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export const dk = t => {
  const d = new Date(t);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
};

export const tm = t => (dk(t) === dk(Date.now()) ? hm(t) : `${dk(t)} ${hm(t)}`);

export const sod = t => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

export const norm = s => String(s ?? '').trim().toUpperCase();

let seq = 0;
export const uid = () => `${Date.now().toString(36)}-${(seq++).toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

/** Legacy PIN digest kept so devices upgraded from v2 can still unlock. */
export const legacyHash = s => {
  let a = 3735928559, b = 1103547991;
  for (let i = 0, c; i < s.length; i++) {
    c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
};
