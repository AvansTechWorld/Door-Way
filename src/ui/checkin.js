/** Check-in screen: mode, place, input, suggestions, result card, guest passes. */
import { S, save, can } from '../core/store.js';
import { current, list, setMode, addPlace, placeLimitReached } from '../core/places.js';
import { findMatches, resolvePerson, newGuest, roleLabel } from '../core/people.js';
import { record, undo, arrivalsToday } from '../core/checkin.js';
import { inside, attendedCount } from '../core/attendance.js';
import { $, esc, toast } from '../lib/dom.js';
import { hm } from '../lib/format.js';
import { refresh } from './render.js';

const MARKS = { in: 'IN', out: 'OUT', att: '✓', err: '!', dup: '=' };
const GREETINGS = {
  IN: ['Welcome', 'Good to see you', 'Come on in', 'Great to have you'],
  OUT: ['See you soon', 'Take care', 'Safe travels', 'Come back soon'],
  ATT: ['Thanks for coming', 'You made it', 'Glad you are here']
};

let timer = null;
let lastEntry = null;
let pendingQuery = '';

const pick = values => values[Math.floor(Math.random() * values.length)];

export function mount() {
  $('#gf').onsubmit = event => {
    event.preventDefault();
    const value = $('#idIn').value;
    if (value.trim() && handle(value) !== false) {
      $('#idIn').value = '';
      renderSug();
    }
  };

  $('#idIn').oninput = renderSug;

  $('#sug').onclick = event => {
    const button = event.target.closest('[data-i]');
    if (!button) return;
    const person = S.people[button.dataset.i];
    if (!person) return;
    $('#idIn').value = '';
    renderSug();
    commit(person);
    $('#idIn').focus();
  };

  document.querySelectorAll('[data-m]').forEach(button => {
    button.onclick = () => changeMode(button.dataset.m);
  });

  $('#pl').onchange = () => {
    S.settings.sel[S.ui.mode] = $('#pl').value;
    save();
    render();
    idle();
    $('#idIn').focus();
  };

  $('#newP').onclick = openNew;
  $('#nc').onclick = () => $('#nd').close();
  $('#nf').onsubmit = event => {
    event.preventDefault();
    if (addPlace(S.ui.mode, $('#nn').value)) {
      $('#nd').close();
      render();
      idle();
      $('#idIn').focus();
    } else {
      toast(placeLimitReached() ? 'This edition is limited to one place. Upgrade to add more.' : 'Enter a name.', 'err');
    }
  };

  $('#guestBtn').onclick = () => openGuest('');
  $('#gc').onclick = () => $('#gd').close();
  $('#gfm').onsubmit = event => {
    event.preventDefault();
    const name = $('#gn').value.replace(/\s+/g, ' ').trim();
    if (name.length < 2) return;
    if (!current()) { $('#gd').close(); return; }
    const guest = newGuest(name, $('#go').value);
    $('#gd').close();
    commit(guest, S.ui.mode === 'area'
      ? `Your code is <b>${esc(guest.id)}</b>. Type it when you leave.`
      : '');
    $('#idIn').focus();
  };

  $('#res').onclick = event => {
    const target = event.target.id;
    if (target === 'undo') {
      if (undo(lastEntry)) {
        idle();
        refresh();
      }
    } else if (target === 'addFirst') {
      openNew();
    } else if (target === 'asGuest') {
      openGuest(pendingQuery);
    }
  };
}

function changeMode(mode) {
  if (mode === 'event' && !can('events')) return;
  if (!setMode(mode)) return;
  save();
  render();
  idle();
  $('#idIn').focus();
}

function openNew() {
  const noun = (S.ui.mode === 'event' ? S.terms.event : S.terms.area).toLowerCase();
  $('#nt').textContent = `New ${noun}`;
  $('#nn').value = '';
  $('#nd').showModal();
  $('#nn').focus();
}

function openGuest(name = '') {
  $('#gfm').reset();
  $('#gn').value = name;
  $('#gd').showModal();
  $('#gn').focus();
}

function beep(frequency) {
  if (!S.settings.snd) return;
  try {
    if (navigator.vibrate) navigator.vibrate(50);
    const context = beep.context || (beep.context = new AudioContext());
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = frequency;
    gain.gain.value = 0.07;
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.12);
  } catch { /* audio is optional */ }
}

function renderSug() {
  $('#sug').innerHTML = findMatches($('#idIn').value).map(person => `
    <button type="button" class="sg" data-i="${esc(person.id)}">
      <b>${esc(person.name)}</b>
      <span>${esc(roleLabel(person.type))}${person.group ? ` · ${esc(person.group)}` : ''} · ${esc(person.id)}</span>
    </button>`).join('');
}

const personBlock = entry => `
  <div class="nm">${esc(entry.n)}</div>
  <div class="mt">${esc(roleLabel(entry.r))}${entry.g ? ` · ${esc(entry.g)}` : ''}</div>
  <div class="mt">${esc(entry.p)} · ${entry.r === 'guest' ? 'Code' : 'ID'} ${esc(entry.id)} · ${hm(entry.t)}</div>`;

function showResult(kind, title, body, entry) {
  clearTimeout(timer);
  lastEntry = entry || null;
  const result = $('#res');
  result.className = `res ${kind}`;
  result.innerHTML = `<div class="mk" aria-hidden="true">${MARKS[kind]}</div>
    <h2 style="margin:4px 0 0">${esc(title)}</h2>${body}${entry ? '<button class="btn" id="undo" type="button">Wrong? Undo</button>' : ''}`;
  timer = setTimeout(idle, 7000);
}

function commit(person, note = '') {
  const outcome = record(person);
  if (outcome.status === 'dup') {
    beep(300);
    showResult('dup', 'Already logged', personBlock(outcome.entry));
    return;
  }
  if (outcome.status !== 'ok') {
    showResult('err', 'Nothing selected', `<p class="mt">Add a ${esc(S.terms.area.toLowerCase())} first.</p>`);
    return;
  }

  const entry = outcome.entry;
  beep(entry.d === 'OUT' ? 600 : 880);

  let extra = '';
  if (S.settings.fun) {
    const first = person.name.split(' ')[0];
    extra = `<p class="mt"><b>${esc(pick(GREETINGS[entry.d] || GREETINGS.IN))}, ${esc(first)}!</b>`;
    if (entry.d !== 'OUT') {
      const count = arrivalsToday(entry.p, entry.k);
      if (count && count % 50 === 0) extra += ` 🎉 Number ${count} today!`;
    }
    extra += '</p>';
  }

  const title = entry.d === 'IN' ? S.terms.checkIn : entry.d === 'OUT' ? S.terms.checkOut : S.terms.attended;
  const kind = entry.d === 'IN' ? 'in' : entry.d === 'OUT' ? 'out' : 'att';
  showResult(kind, title, personBlock(entry) + extra + (note ? `<p class="mt">${note}</p>` : ''), entry);
  refresh();
}

export function idle() {
  clearTimeout(timer);
  lastEntry = null;
  const result = $('#res');
  if (!result) return;
  result.className = 'res';
  const place = current();
  if (!place) {
    const noun = (S.ui.mode === 'event' ? S.terms.event : S.terms.area).toLowerCase();
    result.innerHTML = `<h2>Add a ${esc(noun)} first</h2><button class="btn" id="addFirst" type="button">+ New</button>`;
    return;
  }
  const hint = S.ui.mode === 'event'
    ? 'Type an ID or name to record attendance.'
    : 'Type an ID or name. First time checks in, second time checks out.';
  result.innerHTML = `<h2>Ready</h2><p class="hint">${esc(hint)}</p>`;
}

/** Resolves typed input and records it. Exported for the integration API. */
export function handle(raw) {
  const query = String(raw ?? '').trim();
  if (!query) return true;

  if (!current()) {
    showResult('err', 'Nothing selected', `<p class="mt">Add a ${esc(S.terms.area.toLowerCase())} first.</p>`);
    return false;
  }
  if (query.length < 2) {
    showResult('err', 'Too short', '<p class="mt">Type at least 2 characters.</p>');
    return false;
  }

  const person = resolvePerson(query);
  if (!person) {
    if (findMatches(query).length) {
      showResult('dup', 'Tap your name', '<p class="mt">Tap your name in the list above, or type your full ID.</p>');
      return false;
    }
    pendingQuery = query;
    showResult('err', 'Not found', `<p class="mt">"${esc(query)}" is not on the list. Check the ID${can('guests') ? ', or sign in as a guest' : ''}.</p>${can('guests') ? '<button class="btn" id="asGuest" type="button">Sign in as guest</button>' : ''}`);
    return false;
  }

  commit(person);
  return true;
}

export function render() {
  const terms = S.terms;
  const mode = S.ui.mode;
  const place = current();

  document.querySelectorAll('[data-m]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.m === mode));
    button.hidden = button.dataset.m === 'event' && !can('events');
  });
  $('#modeArea').textContent = terms.modeArea;
  $('#modeEvent').textContent = terms.modeEvent;
  $('#pll').textContent = mode === 'event' ? terms.event : terms.area;
  $('#newP').textContent = `+ New ${(mode === 'event' ? terms.event : terms.area).toLowerCase()}`;

  const places = list(mode);
  $('#pl').innerHTML = places.map(name => `<option${name === place ? ' selected' : ''}>${esc(name)}</option>`).join('')
    || '<option value="">None yet</option>';

  $('#cnt').textContent = !place ? ''
    : mode === 'area'
      ? `${inside(place).length} inside ${place}`
      : `${attendedCount(place)} ${terms.attended.toLowerCase()} ${place} today`;

  $('#ttl').innerHTML = place
    ? `<h2>${esc(place)}</h2><p class="hint">${esc(mode === 'area' ? terms.modeArea : terms.modeEvent)}</p>`
    : '';

  const hasData = Object.keys(S.people).length || S.logs.length;
  $('#welcome').hidden = !!hasData;
  if (!hasData) {
    $('#welcomeTxt').textContent = `Add your ${terms.people.toLowerCase()} in Setup (import a CSV or type them in). Then check people in on this screen.`;
  }

  $('#bkb').hidden = !(S.logs.length > 20 && (!S.settings.bk || Date.now() - S.settings.bk > 7 * 864e5));

  $('#rec').innerHTML = S.logs.slice(-6).reverse().map(entry => `
    <li>
      <span>${esc(entry.n)} <span class="hint">${esc(entry.p)}</span></span>
      <span class="${entry.d === 'OUT' ? 'do' : 'di'}">${esc(entry.d === 'IN' ? terms.checkIn : entry.d === 'OUT' ? terms.checkOut : terms.attended)}${entry.a ? ' (auto)' : ''} · ${hm(entry.t)}</span>
    </li>`).join('') || '<li class="hint">No entries yet.</li>';

  $('#guestBtn').hidden = !can('guests');
  $('#guestBtn').textContent = `${terms.guest}? Sign in here`;
  $('#kb').hidden = !can('kiosk');
  $('#kb').textContent = terms.kiosk;

  const volatile = $('#volatile');
  if (volatile) volatile.hidden = !(S.ui.volatile || false);
}
