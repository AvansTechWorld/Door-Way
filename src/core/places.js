/** Places: the areas people move in and out of, and the events they attend. */
import { S, save, fixSel, can, limit } from './store.js';

export { fixSel };

export const list = mode => (mode === 'event' ? S.settings.events : S.settings.areas);

export const current = () => S.settings.sel[S.ui.mode] || '';

export function setMode(mode) {
  if (mode === 'event' && !can('events')) return false;
  S.ui.mode = mode;
  S.settings.mode = mode;
  fixSel();
  return true;
}

export function placeLimitReached() {
  const cap = limit('places');
  return !!cap && S.settings.areas.length >= cap;
}

export function addPlace(mode, value) {
  const name = String(value ?? '').replace(/\s+/g, ' ').trim();
  if (!name) return false;

  if (mode === 'event' && !can('events')) return false;
  if (mode === 'area' && placeLimitReached()) return false;

  const target = list(mode);
  const existing = target.find(x => x.toLowerCase() === name.toLowerCase());
  if (existing) {
    S.settings.sel[mode] = existing;
  } else {
    target.push(name);
    S.settings.sel[mode] = name;
  }
  save();
  return true;
}

export function removePlace(mode, index) {
  const target = list(mode);
  if (index < 0 || index >= target.length) return;
  target.splice(index, 1);
  fixSel();
  save();
}
