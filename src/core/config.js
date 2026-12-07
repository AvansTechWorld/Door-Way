/**
 * Resolves the active configuration: built-in defaults <- config/tenant.js
 * <- per-device overrides saved by the White label editor.
 */
import tenant from '../../config/tenant.js';
import { VOCABULARIES } from '../../config/presets.js';

export const BASE_TERMS = {
  person: 'Person',
  people: 'People',
  group: 'Group',
  groups: 'Groups',
  area: 'Area',
  areas: 'Areas',
  event: 'Event',
  events: 'Events',
  place: 'Place',
  places: 'Places',
  modeArea: 'Check in / out',
  modeEvent: 'Event attendance',
  inside: 'Inside now',
  kiosk: 'Self-service view',
  checkIn: 'Checked in',
  checkOut: 'Checked out',
  attended: 'Attended',
  guest: 'Guest',
  guests: 'Guests',
  roleLabels: { student: 'Student', lecturer: 'Lecturer', staff: 'Staff', guest: 'Guest' },
  roles: ['student', 'lecturer', 'staff']
};

const BASE = {
  schema: 2,
  brand: {
    name: 'Door-Way',
    tagline: '',
    theme: 'lagoon',
    primary: '',
    accent: '',
    vendor: '',
    supportEmail: '',
    customCss: ''
  },
  edition: 'starter',
  vocabulary: 'generic',
  terms: {},
  features: [],
  disabled: [],
  limits: {},
  defaults: { areas: ['Main'], events: [], groups: [], closing: '', sparePin: '' },
  license: { key: '' }
};

const isPlain = v => !!v && typeof v === 'object' && !Array.isArray(v);

/** Recursive merge for plain objects; arrays and scalars replace. */
export function merge(base, over) {
  if (over === undefined) return base;
  if (!isPlain(base) || !isPlain(over)) return over;
  const out = { ...base };
  for (const [key, value] of Object.entries(over)) {
    out[key] = isPlain(value) && isPlain(base[key]) ? merge(base[key], value) : value;
  }
  return out;
}

let current = null;

export function resolveConfig(overrides = {}) {
  const raw = merge(merge(BASE, tenant), overrides || {});
  const vocab = VOCABULARIES[raw.vocabulary] || {};
  raw.terms = merge(merge(merge(BASE_TERMS, vocab), tenant.terms || {}), (overrides || {}).terms || {});
  raw.features = Array.isArray(raw.features) ? raw.features : [];
  raw.disabled = Array.isArray(raw.disabled) ? raw.disabled : [];
  raw.limits = isPlain(raw.limits) ? raw.limits : {};
  raw.defaults = merge(BASE.defaults, raw.defaults || {});
  raw.brand = merge(BASE.brand, raw.brand || {});
  current = raw;
  return raw;
}

export function cfg() {
  if (!current) resolveConfig();
  return current;
}

export { VOCABULARIES };
export const VOCABULARY_NAMES = Object.keys(VOCABULARIES);
