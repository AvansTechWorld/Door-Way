/** Record queries, statistics and CSV rows. */
import { S } from './store.js';
import { sod, dk, two } from '../lib/format.js';
import { roleLabel } from './people.js';
import { table } from '../lib/csv.js';

export const PERIODS = ['today', '7', '30', 'all', 'date'];

export function windowFrom(period, date) {
  const now = Date.now();
  if (period === 'today') return sod(now);
  if (period === '7') return sod(now - 6 * 864e5);
  if (period === '30') return sod(now - 29 * 864e5);
  if (period === 'date') return sod(new Date(`${date || dk(now)}T00:00:00`).getTime());
  return 0;
}

export function retentionFloor() {
  const days = S.edition.limits.retentionDays;
  return days ? Date.now() - days * 864e5 : 0;
}

export function query({ period = 'today', date = '', place = '', q = '' } = {}) {
  const from = Math.max(windowFrom(period, date), retentionFloor());
  const to = period === 'date' ? windowFrom('date', date) + 864e5 : Infinity;
  const needle = String(q).trim().toLowerCase();

  return S.logs
    .filter(entry =>
      entry.t >= from &&
      entry.t < to &&
      (!place || `${entry.k}|${entry.p}` === place) &&
      (!needle || entry.id.toLowerCase().includes(needle) || entry.n.toLowerCase().includes(needle))
    )
    .sort((a, b) => b.t - a.t);
}

export function stats(list) {
  const people = new Map();
  const hourly = Array(24).fill(0);
  const open = new Map();
  let stay = 0;
  let stays = 0;

  for (const entry of list) people.set(entry.id, entry);

  for (let i = list.length - 1; i >= 0; i--) {
    const entry = list[i];
    if (entry.d !== 'OUT') hourly[new Date(entry.t).getHours()]++;
    if (entry.k !== 'area') continue;
    const key = `${entry.p}\u0001${entry.id}`;
    if (entry.d === 'IN') open.set(key, entry.t);
    else if (open.has(key)) {
      if (!entry.a) { stay += entry.t - open.get(key); stays++; }
      open.delete(key);
    }
  }

  const groups = {};
  people.forEach(entry => {
    const key = entry.g || '(none)';
    groups[key] = (groups[key] || 0) + 1;
  });

  return {
    entries: list.length,
    people: people.size,
    hourly,
    avgStay: stays ? Math.round(stay / stays / 60000) : 0,
    groups
  };
}

export function csvRows(list) {
  const t = S.terms;
  return [
    ['date', 'time', 'id', 'name', 'role', 'group', 'place', 'action'],
    ...list.map(entry => [
      dk(entry.t),
      `${two(new Date(entry.t).getHours())}:${two(new Date(entry.t).getMinutes())}`,
      entry.id,
      entry.n,
      roleLabel(entry.r),
      entry.g || '',
      entry.p,
      `${entry.d === 'IN' ? t.checkIn : entry.d === 'OUT' ? t.checkOut : t.attended}${entry.a ? ' (auto)' : ''}`
    ])
  ];
}

export const toCsv = list => table(csvRows(list));
