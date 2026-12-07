/** Backup, restore and archive. Accepts v3 backups and older v1/v2 files. */
import { S, replaceData } from './store.js';
import { makePerson } from './people.js';
import { uid } from '../lib/format.js';
import { VERSION } from './version.js';

const strings = value => (Array.isArray(value) ? value : [])
  .filter(x => typeof x === 'string' && x.trim())
  .map(x => x.trim());

const validLog = entry =>
  entry &&
  typeof entry.id === 'string' &&
  typeof entry.n === 'string' &&
  typeof entry.p === 'string' &&
  Number.isFinite(entry.t) &&
  (entry.k === 'event' || entry.k === 'area') &&
  ['IN', 'OUT', 'ATT'].includes(entry.d);

const cleanLogs = logs => (Array.isArray(logs) ? logs : [])
  .filter(validLog)
  .map(entry => ({
    uid: entry.uid || uid(),
    t: entry.t,
    id: entry.id,
    n: entry.n,
    r: entry.r || 'student',
    g: entry.g || '',
    k: entry.k,
    p: entry.p,
    d: entry.d,
    ...(entry.a ? { a: 1 } : {})
  }))
  .sort((a, b) => a.t - b.t);

export function snapshot() {
  return {
    doorway: 3,
    version: VERSION,
    exported: Date.now(),
    settings: { ...S.settings, pin: '', license: '', migrated: 1 },
    people: S.people,
    logs: S.logs
  };
}

export const backupName = () => `door-way-backup-${new Date().toISOString().slice(0, 10)}.json`;

export function normalizeRestore(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('That is not a Door-Way backup.');

  if (raw.doorway === 3 && raw.settings) {
    const people = {};
    Object.values(raw.people || {}).forEach(p => {
      const made = p && makePerson(p.id, p.name, p.type || p.r, p.group);
      if (made) people[made.id] = made;
    });
    return { settings: raw.settings, people, logs: cleanLogs(raw.logs) };
  }

  if (Array.isArray(raw.logs)) {
    const people = {};
    Object.values(raw.people || {}).forEach(p => {
      const made = p && makePerson(p.id, p.name, p.type || p.r, p.group);
      if (made) people[made.id] = made;
    });
    const settings = {
      areas: strings(raw.areas),
      events: strings(raw.events),
      groups: strings(raw.groups || [...(raw.programmes || []), ...(raw.departments || [])]),
      ...(/^\d\d:\d\d$/.test(raw.closing || '') ? { closing: raw.closing } : {}),
      ...(raw.app ? { branding: { brand: { name: String(raw.app) } } } : {})
    };
    return { settings, people, logs: cleanLogs(raw.logs) };
  }

  throw new Error('That is not a Door-Way backup.');
}

export async function restore(raw) {
  const data = normalizeRestore(raw);
  await replaceData(data);
  return data;
}

export function splitByAge(months) {
  const cutoff = new Date();
  cutoff.setMonth(cutoff.getMonth() - Math.max(1, months));
  const limit = cutoff.getTime();
  return {
    old: S.logs.filter(entry => entry.t < limit),
    keep: S.logs.filter(entry => entry.t >= limit),
    cutoff
  };
}

export { cleanLogs };
