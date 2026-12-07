/** Check-in / check-out / attendance rules. */
import { S, saveLog, removeLog } from './store.js';
import { current } from './places.js';
import { uid, dk } from '../lib/format.js';

export function lastFor(id, place, mode) {
  for (let i = S.logs.length - 1; i >= 0; i--) {
    const entry = S.logs[i];
    if (entry.id === id && entry.p === place && entry.k === mode) return entry;
  }
  return null;
}

/**
 * Records one interaction for a person at the selected place.
 * Area mode toggles IN/OUT; event mode records one attendance per day.
 * Repeats inside 3 seconds are treated as accidental double taps.
 */
export function record(person, place = current(), mode = S.ui.mode, now = Date.now()) {
  if (!person || !place) return { status: 'error', reason: 'no-place' };

  const last = lastFor(person.id, place, mode);
  // Guard both ways: a device clock that moved backwards must not block check-ins.
  if (last && Math.abs(now - last.t) < 3000) return { status: 'dup', entry: last };

  let direction;
  if (mode === 'area') {
    direction = last && last.d === 'IN' ? 'OUT' : 'IN';
  } else {
    if (last && dk(last.t) === dk(now)) return { status: 'dup', entry: last };
    direction = 'ATT';
  }

  const entry = {
    uid: uid(),
    t: now,
    id: person.id,
    n: person.name,
    r: person.type,
    g: person.group || '',
    k: mode,
    p: place,
    d: direction
  };
  S.logs.push(entry);
  saveLog(entry);
  return { status: 'ok', entry };
}

export function undo(entry) {
  if (!entry) return false;
  const index = S.logs.indexOf(entry);
  if (index < 0) return false;
  S.logs.splice(index, 1);
  removeLog(entry);
  return true;
}

/** How many people arrived at this place today (used for milestone greetings). */
export function arrivalsToday(place, mode, now = Date.now()) {
  let count = 0;
  const day = dk(now);
  for (let i = S.logs.length - 1; i >= 0; i--) {
    const entry = S.logs[i];
    if (dk(entry.t) !== day) break;
    if (entry.p === place && entry.k === mode && entry.d !== 'OUT') count++;
  }
  return count;
}
