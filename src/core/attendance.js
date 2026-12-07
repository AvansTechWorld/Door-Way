/** Occupancy and attendance views. */
import { S, saveLog } from './store.js';
import { uid, dk } from '../lib/format.js';

/** Latest area entry per person per place, filtered to those still inside. */
export function inside(place = '') {
  const latest = new Map();
  const sorted = [...S.logs].sort((a, b) => a.t - b.t);
  for (const entry of sorted) {
    if (entry.k !== 'area') continue;
    if (place && entry.p !== place) continue;
    latest.set(`${entry.p}\u0001${entry.id}`, entry);
  }
  return [...latest.values()].filter(entry => entry.d === 'IN');
}

export function checkOut(entries, at, auto = false) {
  const written = [];
  for (const source of entries) {
    const entry = {
      uid: uid(),
      t: at ? at(source) : Date.now(),
      id: source.id,
      n: source.n,
      r: source.r,
      g: source.g || '',
      k: 'area',
      p: source.p,
      d: 'OUT',
      ...(auto ? { a: 1 } : {})
    };
    S.logs.push(entry);
    saveLog(entry);
    written.push(entry);
  }
  S.logs.sort((a, b) => a.t - b.t);
  return written;
}

/** Checks out anyone whose stay passed the configured closing time. */
export function autoCheckout(now = Date.now()) {
  const closing = S.settings.closing;
  if (!/^\d\d:\d\d$/.test(closing)) return [];
  const [hours, minutes] = closing.split(':').map(Number);
  const closingFor = entry => {
    const at = new Date(entry.t);
    at.setHours(hours, minutes, 0, 0);
    if (at.getTime() < entry.t) at.setDate(at.getDate() + 1);
    return at.getTime();
  };
  const due = inside().filter(entry => closingFor(entry) <= now);
  if (!due.length) return [];
  return checkOut(due, closingFor, true);
}

/** Attended today per event, keyed by event name. */
export function attendanceToday(place = '') {
  const day = dk(Date.now());
  const grouped = {};
  for (const entry of S.logs) {
    if (entry.k !== 'event' || dk(entry.t) !== day) continue;
    if (place && entry.p !== place) continue;
    (grouped[entry.p] = grouped[entry.p] || {})[entry.id] = entry;
  }
  return grouped;
}

export function attendedCount(place) {
  const day = dk(Date.now());
  return new Set(
    S.logs.filter(l => l.k === 'event' && l.p === place && dk(l.t) === day).map(l => l.id)
  ).size;
}
