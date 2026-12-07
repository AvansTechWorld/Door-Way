/**
 * Single source of truth for runtime state and persistence.
 * UI modules read `S`, call the mutators here, then refresh the views.
 */
import * as db from './db.js';
import { resolveConfig } from './config.js';
import { resolveEdition } from './edition.js';
import { legacySnapshot, clearLegacy } from './migrate.js';
import { uid } from '../lib/format.js';
import { toast } from '../lib/dom.js';

const DEFAULT_SETTINGS = {
  areas: [],
  events: [],
  groups: [],
  closing: '',
  pin: '',
  kiosk: 0,
  mode: 'area',
  sel: {},
  fun: 1,
  snd: 1,
  theme: '',
  accent: '',
  bk: 0,
  license: '',
  branding: {},
  migrated: 0
};

export const S = {
  ready: false,
  cfg: null,
  terms: null,
  edition: null,
  settings: null,
  people: {},
  logs: [],
  ui: { tab: 'log', mode: 'area', unlocked: false, pending: null }
};

export const can = feature => !!S.edition && S.edition.features.has(feature);
export const limit = name => (S.edition ? S.edition.limits[name] || 0 : 0);

function normalizeSettings(raw) {
  const s = { ...DEFAULT_SETTINGS };
  if (!raw || typeof raw !== 'object') return s;

  for (const key of ['areas', 'events', 'groups']) {
    s[key] = Array.isArray(raw[key])
      ? raw[key].filter(x => typeof x === 'string' && x.trim()).map(x => x.trim())
      : [];
  }
  if (/^\d\d:\d\d$/.test(raw.closing || '')) s.closing = raw.closing;
  if (typeof raw.pin === 'string' || (raw.pin && typeof raw.pin === 'object')) s.pin = raw.pin;
  s.kiosk = raw.kiosk ? 1 : 0;
  s.mode = raw.mode === 'event' ? 'event' : 'area';
  s.sel = raw.sel && typeof raw.sel === 'object'
    ? { area: String(raw.sel.area || ''), event: String(raw.sel.event || '') }
    : {};
  s.fun = raw.fun === 0 ? 0 : 1;
  s.snd = raw.snd === 0 ? 0 : 1;
  s.theme = typeof raw.theme === 'string' ? raw.theme : '';
  s.accent = typeof raw.accent === 'string' ? raw.accent : '';
  s.bk = Number(raw.bk) || 0;
  s.license = typeof raw.license === 'string' ? raw.license : '';
  s.branding = raw.branding && typeof raw.branding === 'object' ? raw.branding : {};
  s.migrated = raw.migrated ? 1 : 0;
  if (raw.app && !s.branding.brand) s.branding = { ...s.branding, brand: { name: String(raw.app) } };
  return s;
}

export function fixSel() {
  for (const mode of ['area', 'event']) {
    const list = mode === 'event' ? S.settings.events : S.settings.areas;
    if (!list.includes(S.settings.sel[mode])) S.settings.sel[mode] = list[0] || '';
  }
}

function seedDefaults() {
  const defaults = S.cfg.defaults;
  if (!S.settings.areas.length) S.settings.areas = [...defaults.areas];
  if (!S.settings.events.length) S.settings.events = [...defaults.events];
  if (!S.settings.groups.length) S.settings.groups = [...defaults.groups];
  if (!S.settings.closing) S.settings.closing = defaults.closing || '';
  fixSel();
  S.ui.mode = S.settings.mode === 'event' && can('events') ? 'event' : 'area';
}

let saveTimer = null;
let warnedStorage = false;

function storageError(error) {
  if (warnedStorage) return;
  warnedStorage = true;
  console.error(error);
  toast('This device could not save the last change. Download a backup.', 'err');
}

export function save(immediate = false) {
  clearTimeout(saveTimer);
  if (immediate) return persist();
  saveTimer = setTimeout(persist, 200);
  return Promise.resolve();
}

function persist() {
  return db.saveSettings(S.settings).catch(storageError);
}

export function saveLog(entry) {
  return db.putLog(entry).catch(storageError);
}

export function removeLog(entry) {
  return db.deleteLog(entry.uid).catch(storageError);
}

export function putPerson(person) {
  S.people[person.id] = person;
  db.putPerson(person).catch(storageError);
  return person;
}

export function putPeople(list) {
  list.forEach(p => {
    S.people[p.id] = p;
    db.putPerson(p).catch(storageError);
  });
}

export function dropPerson(id) {
  delete S.people[id];
  db.deletePerson(id).catch(storageError);
}

export async function boot() {
  let data;
  try {
    data = await db.load();
  } catch (error) {
    console.error(error);
    toast('Storage is unavailable. Data will not be kept after closing.', 'err');
    data = { settings: null, people: {}, logs: [] };
  }

  let settings = normalizeSettings(data.settings);
  let people = data.people || {};
  let logs = data.logs || [];
  let imported = false;

  if (!settings.migrated) {
    const legacy = legacySnapshot();
    if (legacy && !Object.keys(people).length && !logs.length) {
      settings = { ...settings, ...normalizeSettings(legacy.settings), migrated: 1 };
      people = legacy.people;
      logs = legacy.logs;
      imported = true;
    } else {
      settings.migrated = 1;
    }
  }

  S.settings = settings;
  S.people = people;
  S.logs = logs
    .filter(entry => entry && typeof entry === 'object')
    .sort((a, b) => a.t - b.t)
    .map(entry => (entry.uid ? entry : { ...entry, uid: uid() }));

  S.cfg = resolveConfig(S.settings.branding);
  S.terms = S.cfg.terms;
  S.edition = await resolveEdition(S.cfg, S.settings.license || S.cfg.license.key);
  seedDefaults();

  if (imported) {
    await db.replaceAll({ settings: S.settings, people: S.people, logs: S.logs });
    clearLegacy();
    toast('Imported the data on this device from the previous version.');
  }
  S.ui.volatile = db.status.volatile;
  S.ready = true;
  return { imported };
}

/** Re-read config after branding, vocabulary, feature or license changes. */
export async function reapply() {
  S.cfg = resolveConfig(S.settings.branding);
  S.terms = S.cfg.terms;
  S.edition = await resolveEdition(S.cfg, S.settings.license || S.cfg.license.key);
  if (!can('events') && S.ui.mode === 'event') S.ui.mode = 'area';
  S.settings.mode = S.ui.mode;
  fixSel();
  save(true);
}

export async function replaceData({ settings, people, logs }) {
  const incoming = normalizeSettings(settings);
  if (!incoming.pin) incoming.pin = S.settings.pin;
  S.settings = { ...S.settings, ...incoming, license: S.settings.license, migrated: 1 };
  S.people = people;
  S.logs = logs;
  S.cfg = resolveConfig(S.settings.branding);
  S.terms = S.cfg.terms;
  seedDefaults();
  await db.replaceAll({ settings: S.settings, people: S.people, logs: S.logs });
}

export async function setLogs(logs) {
  S.logs = logs;
  await db.replaceAll({ settings: S.settings, people: S.people, logs });
}

export async function clearEverything() {
  S.people = {};
  S.logs = [];
  await db.replaceAll({ settings: S.settings, people: {}, logs: [] });
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => { if (S.ready) persist(); });
  document.addEventListener('visibilitychange', () => {
    if (S.ready && document.visibilityState === 'hidden') persist();
  });
}
