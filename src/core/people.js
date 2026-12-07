/** People: identity, roles, suggestions and imports. */
import { S, putPerson, putPeople, dropPerson, save, limit } from './store.js';
import { norm } from '../lib/format.js';

export const roleLabel = code => (S.terms.roleLabels && S.terms.roleLabels[code]) || code || '';

export function roleCodes() {
  return (S.terms.roles && S.terms.roles.length ? S.terms.roles : ['student', 'lecturer', 'staff']);
}

export function roleFromText(text) {
  const value = String(text ?? '').trim().toLowerCase();
  if (!value) return 'student';

  for (const [code, label] of Object.entries(S.terms.roleLabels || {})) {
    if (code !== 'guest' && String(label).toLowerCase() === value) return code;
    if (code !== 'guest' && String(code) === value) return code;
  }
  if (/lectur|academic|teach|trainer|speaker/.test(value)) return 'lecturer';
  if (/staff|admin|librar|coach|organis|reception|volunteer|manager/.test(value)) return 'staff';
  if (/guest|visitor/.test(value)) return 'guest';
  return 'student';
}

export function makePerson(id, name, roleText, group) {
  const key = norm(id);
  const full = String(name ?? '').replace(/\s+/g, ' ').trim();
  if (!key || !full) return null;
  return {
    id: key,
    name: full,
    type: roleFromText(roleText),
    group: String(group ?? '').replace(/\s+/g, ' ').trim()
  };
}

export function registeredCount() {
  return Object.values(S.people).filter(p => p.type !== 'guest').length;
}

export function atPeopleLimit() {
  const cap = limit('people');
  return !!cap && registeredCount() >= cap;
}

export function learnGroup(group) {
  const value = String(group ?? '').trim();
  if (!value) return;
  if (!S.settings.groups.some(x => x.toLowerCase() === value.toLowerCase())) {
    S.settings.groups.push(value);
    save();
  }
}

export function findMatches(query, max = 6) {
  const q = String(query ?? '').trim().toLowerCase();
  if (q.length < 2) return [];
  return Object.values(S.people)
    .filter(p => p.type !== 'guest' && (p.id.toLowerCase().startsWith(q) || p.name.toLowerCase().includes(q)))
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(0, max);
}

export function resolvePerson(raw) {
  const q = String(raw ?? '').trim();
  if (!q) return null;

  let person = S.people[norm(q)];
  if (!person) {
    const exact = Object.values(S.people).filter(p => p.name.toLowerCase() === q.toLowerCase());
    if (exact.length === 1) person = exact[0];
  }
  return person || null;
}

export function savePerson(person) {
  putPerson(person);
  learnGroup(person.group);
  save();
  return person;
}

export function importPeople(list) {
  const accepted = [];
  let skipped = 0;
  let capped = 0;

  for (const person of list) {
    if (!person) { skipped++; continue; }
    if (atPeopleLimit() && !S.people[person.id]) { capped++; continue; }
    accepted.push(person);
  }
  putPeople(accepted);
  accepted.forEach(p => learnGroup(p.group));
  save();
  return { added: accepted.length, skipped, capped };
}

export function newGuest(name, organisation) {
  let id;
  do { id = `G-${1000 + Math.floor(Math.random() * 9000)}`; } while (S.people[id]);
  const guest = {
    id,
    name: String(name ?? '').replace(/\s+/g, ' ').trim(),
    type: 'guest',
    group: String(organisation ?? '').replace(/\s+/g, ' ').trim()
  };
  putPerson(guest);
  save();
  return guest;
}

/** Removes guest passes created by the anonymous sign-in flow. */
export function cleanGuests(months) {
  const cutoff = Date.now() - Math.max(1, months) * 30 * 864e5;
  const lastSeen = new Map();
  S.logs.forEach(l => {
    if (l.t > (lastSeen.get(l.id) || 0)) lastSeen.set(l.id, l.t);
  });

  const removals = Object.values(S.people).filter(p =>
    p.type === 'guest' && (lastSeen.get(p.id) || 0) < cutoff
  );
  removals.forEach(p => dropPerson(p.id));
  save();
  return removals.length;
}

export const guestCount = () => Object.keys(S.people).length - registeredCount();
