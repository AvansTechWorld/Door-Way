/** Setup: people, lists, appearance, options, backup and data hygiene. */
import { S, save, can, limit, reapply, setLogs, clearEverything, dropPerson } from '../core/store.js';
import {
  roleLabel, roleCodes, makePerson, savePerson, importPeople,
  atPeopleLimit, registeredCount, guestCount, cleanGuests
} from '../core/people.js';
import { addPlace, fixSel } from '../core/places.js';
import { parse, table } from '../lib/csv.js';
import { THEMES, apply as applyTheme } from './theme.js';
import { setPin, clearPin } from '../core/pin.js';
import { snapshot, backupName, restore, splitByAge } from '../core/backup.js';
import { $, esc, toast, ask, download } from '../lib/dom.js';
import { dk } from '../lib/format.js';
import { refresh } from './render.js';

export function mount() {
  $('#pf').onsubmit = onPersonSubmit;
  $('#csv').onchange = onImport;
  $('#pcsv').onclick = exportPeople;
  $('#ps').oninput = renderPeople;
  $('#pb').onclick = onPersonClick;

  $('#lists').onsubmit = onListSubmit;
  $('#lists').onclick = onListClick;

  $('#sw').onclick = onThemeClick;
  $('#sac').oninput = () => {
    S.settings.accent = $('#sac').value;
    save();
    applyTheme();
  };
  $('#sacx').onclick = () => {
    S.settings.accent = '';
    save();
    applyTheme();
    render();
  };
  $('#fun').onchange = () => { S.settings.fun = $('#fun').checked ? 1 : 0; save(); };
  $('#snd').onchange = () => { S.settings.snd = $('#snd').checked ? 1 : 0; save(); };
  $('#sa').oninput = () => setBrandName($('#sa').value.trim() || 'Door-Way');
  $('#scl').onchange = () => {
    S.settings.closing = $('#scl').value;
    save();
    toast(S.settings.closing ? `Auto check-out at ${S.settings.closing}` : 'Auto check-out is off');
  };

  $('#spinB').onclick = onSetPin;
  $('#spinX').onclick = onClearPin;

  $('#bk').onclick = () => {
    S.settings.bk = Date.now();
    save();
    $('#bkb').hidden = true;
    download(backupName(), JSON.stringify(snapshot()), 'application/json');
  };
  $('#bkn').onclick = () => $('#bk').click();
  $('#rs').onchange = onRestore;
  $('#arc').onclick = onArchive;
  $('#cg').onclick = onCleanGuests;
  $('#wipe').onclick = onErase;
}

function setBrandName(name) {
  S.settings.branding = {
    ...S.settings.branding,
    brand: { ...(S.settings.branding.brand || {}), name }
  };
  save();
  reapply().then(() => {
    applyTheme();
    refresh();
  });
}

async function onPersonSubmit(event) {
  event.preventDefault();
  const person = makePerson($('#pi').value, $('#pn').value, $('#pr').value, $('#pg').value);
  if (!person) return;

  if (!S.people[person.id] && atPeopleLimit()) {
    toast(`This edition is limited to ${limit('people')} people.`, 'err');
    return;
  }
  if (S.people[person.id] && S.people[person.id].name !== person.name) {
    const ok = await ask('Replace this person?', `ID ${person.id} already belongs to ${S.people[person.id].name}.`, 'Replace', true);
    if (!ok) return;
  }

  savePerson(person);
  ['pi', 'pn', 'pg'].forEach(id => { $(id).value = ''; });
  $('#pi').focus();
  refresh();
  toast(`Saved ${person.name}`);
}

async function onImport(event) {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;

  const rows = parse((await file.text()).replace(/^\uFEFF/, ''));
  if (!rows.length) return;

  const headers = rows[0].map(value => value.trim().toLowerCase());
  const hasHeader = headers.includes('id');
  const column = (name, fallback) => {
    const index = hasHeader ? headers.indexOf(name) : ['id', 'name', 'role', 'group'].indexOf(name);
    return index >= 0 ? index : fallback;
  };
  const roleIndex = column('role', -1);
  let groupIndex = column('group', -1);
  if (groupIndex < 0) {
    groupIndex = ['programme', 'program', 'department', 'dept'].map(key => headers.indexOf(key)).find(index => index >= 0) ?? -1;
  }

  const body = hasHeader ? rows.slice(1) : rows;
  const people = body.map(row => makePerson(
    row[column('id', 0)],
    row[column('name', 1)],
    roleIndex >= 0 ? row[roleIndex] : '',
    groupIndex >= 0 ? row[groupIndex] : ''
  ));

  const result = importPeople(people);
  refresh();
  $('#im').textContent = `Imported ${result.added} people.`
    + (result.skipped ? ` Skipped ${result.skipped} rows with no ID or name.` : '')
    + (result.capped ? ` ${result.capped} were not added because this edition is limited to ${limit('people')} people.` : '');
}

function exportPeople() {
  const rows = [
    ['id', 'name', 'role', 'group'],
    ...Object.values(S.people)
      .filter(person => person.type !== 'guest')
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(person => [person.id, person.name, roleLabel(person.type), person.group])
  ];
  download(`door-way-people-${dk(Date.now())}.csv`, table(rows));
}

async function onPersonClick(event) {
  const button = event.target.closest('[data-pid]');
  if (!button) return;
  const person = S.people[button.dataset.pid];
  if (!person) return;
  if (!await ask(`Delete ${person.name}?`, 'Past records are kept.', 'Delete', true)) return;
  dropPerson(person.id);
  refresh();
}

function onListSubmit(event) {
  const form = event.target.closest('[data-add]');
  if (!form) return;
  event.preventDefault();

  const key = form.dataset.add;
  const input = form.querySelector('input');
  const value = input.value.replace(/\s+/g, ' ').trim();
  input.value = '';
  if (!value) return;

  if (key === 'areas') {
    if (!addPlace('area', value)) toast('This edition is limited to one place.', 'err');
  } else if (key === 'events') {
    if (!can('events')) toast('Events are not included in this edition.', 'err');
    else addPlace('event', value);
  } else if (!S.settings.groups.some(x => x.toLowerCase() === value.toLowerCase())) {
    S.settings.groups.push(value);
    save();
  }
  refresh();
}

async function onListClick(event) {
  const button = event.target.closest('[data-rm]');
  if (!button) return;
  const key = button.dataset.rm;
  const index = Number(button.dataset.i);
  const value = (S.settings[key] || [])[index];
  if (value === undefined) return;
  if (!await ask(`Remove "${value}"?`, 'Past records are kept.', 'Remove', true)) return;

  S.settings[key].splice(index, 1);
  if (key === 'areas' || key === 'events') fixSel();
  save();
  refresh();
}

function onThemeClick(event) {
  const button = event.target.closest('[data-th]');
  if (!button) return;
  S.settings.theme = button.dataset.th;
  S.settings.accent = '';
  save();
  applyTheme();
  render();
}

async function onSetPin() {
  const value = $('#spin').value.trim();
  if (value.length < 4) {
    toast('Use at least 4 characters.', 'err');
    return;
  }
  await setPin(value);
  $('#spin').value = '';
  S.ui.unlocked = true;
  refresh();
  toast('PIN saved. Remember it: there is no reset.');
}

async function onClearPin() {
  if (!await ask('Turn the PIN off?', 'Anyone will be able to open Records and Setup.', 'Turn off', true)) return;
  clearPin();
  refresh();
}

async function onRestore(event) {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;

  let raw;
  try {
    raw = JSON.parse(await file.text());
  } catch {
    toast('That is not a Door-Way backup.', 'err');
    return;
  }

  const count = Array.isArray(raw.logs) ? raw.logs.length : 0;
  const ok = await ask('Replace everything?', `This replaces all entries and people on this device with the backup (${count} entries).`, 'Replace', true);
  if (!ok) return;

  try {
    await restore(raw);
    applyTheme();
    refresh();
    toast('Backup restored');
  } catch (error) {
    toast(error.message || 'That is not a Door-Way backup.', 'err');
  }
}

async function onArchive() {
  const months = Math.max(1, Number($('#am').value) || 12);
  const { old, keep } = splitByAge(months);
  if (!old.length) {
    toast(`Nothing older than ${months} months`);
    return;
  }
  const ok = await ask(`Archive ${old.length} entries?`, 'They are downloaded as a file first, then removed from this device. Keep the file safe.', 'Archive', true);
  if (!ok) return;

  download(`door-way-archive-to-${dk(Date.now())}.json`, JSON.stringify({ doorway: 3, archived: Date.now(), logs: old }), 'application/json');
  await setLogs(keep);
  refresh();
  toast(`Archived ${old.length} entries`);
}

async function onCleanGuests() {
  const months = Math.max(1, Number($('#cgm').value) || 6);
  const ok = await ask('Remove old guest passes?', `Guest passes with no activity for ${months} months are deleted. Attendance records stay.`, 'Remove', true);
  if (!ok) return;
  const removed = cleanGuests(months);
  refresh();
  toast(removed ? `Removed ${removed} guest passes` : 'No guest passes to remove');
}

async function onErase() {
  const ok = await ask('Erase everything?', 'All entries, people and guests on this device are deleted. Download a backup first if unsure.', 'Erase', true);
  if (!ok) return;
  await clearEverything();
  $('#ns').value = '';
  refresh();
  toast('Erased');
}

function renderLists() {
  const keys = [
    ['areas', S.terms.areas],
    ['events', S.terms.events],
    ['groups', S.terms.groups]
  ].filter(([key]) => key !== 'events' || can('events'));

  $('#lists').innerHTML = keys.map(([key, title]) => `
    <h3>${esc(title)}</h3>
    <ul class="pl" id="L_${key}">${(S.settings[key] || []).map((value, index) => `
      <li><span>${esc(value)}</span><button class="lk" data-rm="${key}" data-i="${index}" type="button">Remove</button></li>
    `).join('') || '<li class="hint">None yet.</li>'}</ul>
    <form class="row" data-add="${key}" autocomplete="off">
      <input aria-label="Add to ${esc(title)}" maxlength="80">
      <button class="btn" type="submit">Add</button>
    </form>`).join('') + '<p class="hint">Removing something keeps past records.</p>';
}

function renderPeople() {
  const query = $('#ps').value.trim().toLowerCase();
  const people = Object.values(S.people)
    .filter(person => !query || person.id.toLowerCase().includes(query) || person.name.toLowerCase().includes(query))
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(0, 60);

  $('#pb').innerHTML = people.map(person => `
    <tr>
      <td>${esc(person.id)}</td>
      <td>${esc(person.name)}</td>
      <td>${esc(roleLabel(person.type))}</td>
      <td>${esc(person.group)}</td>
      <td><button class="lk" data-pid="${esc(person.id)}" type="button">Delete</button></td>
    </tr>`).join('');

  const registered = registeredCount();
  const guests = guestCount();
  $('#pc').textContent = registered + (guests > 0 ? ` + ${guests} ${S.terms.guests.toLowerCase()}` : '');
}

function renderRoles() {
  const select = $('#pr');
  const keep = select.value;
  select.innerHTML = roleCodes().map(code => `<option value="${esc(code)}">${esc(roleLabel(code))}</option>`).join('');
  if (keep && roleCodes().includes(keep)) select.value = keep;
}

function renderPlan() {
  const edition = S.edition;
  const limits = edition.limits;
  const bits = [];
  if (limits.places) bits.push(`${limits.places} place`);
  if (limits.people) bits.push(`${limits.people} people`);
  if (limits.retentionDays) bits.push(`last ${limits.retentionDays} days of records`);

  $('#plan').innerHTML = `<b>${esc(edition.label)} edition</b>${edition.licensed ? ' — licensed' : ' — no license key'}`
    + (bits.length ? ` · ${esc(bits.join(' · '))}.` : '.')
    + ' Change or upgrade it in the License panel below.';
}

export function render() {
  if (!S.ready) return;

  renderRoles();
  renderPeople();
  renderLists();
  renderPlan();

  $('#sw').innerHTML = Object.entries(THEMES).map(([key, theme]) =>
    `<button type="button" class="sw1" data-th="${key}" aria-pressed="${(S.settings.theme || S.cfg.brand.theme) === key}" style="background:${theme.ac}">${theme.label}</button>`
  ).join('');

  $('#sac').value = S.settings.accent || S.cfg.brand.primary || THEMES[S.cfg.brand.theme]?.ac || '#0a5560';
  $('#fun').checked = !!S.settings.fun;
  $('#snd').checked = !!S.settings.snd;

  $('#sa').value = S.cfg.brand.name;
  $('#scl').value = S.settings.closing || '';
  $('#spinB').textContent = S.settings.pin ? 'Change PIN' : 'Set PIN';
  $('#spinX').hidden = !S.settings.pin;

  $('#listsSum').textContent = `${S.terms.areas}, ${S.terms.events.toLowerCase()} and ${S.terms.groups.toLowerCase()}`;
  $('#pgl').textContent = S.terms.group;
  $('#gl').innerHTML = S.settings.groups.map(group => `<option value="${esc(group)}"></option>`).join('');

  const backupAge = S.settings.bk ? `${Math.round((Date.now() - S.settings.bk) / 864e5)} days ago` : 'never';
  $('#use').textContent = ` Last backup: ${backupAge}.`;

  if (navigator.storage?.estimate) {
    navigator.storage.estimate().then(info => {
      if (!S.ready) return;
      const kb = Math.round((info.usage || 0) / 1024);
      $('#use').textContent = `Using about ${kb} KB of this device's storage. Last backup: ${backupAge}.`;
    }).catch(() => {});
  }
}
