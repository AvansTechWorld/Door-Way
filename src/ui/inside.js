/** Everyone currently inside, plus today's event attendance. */
import { S } from '../core/store.js';
import { inside, attendanceToday, checkOut } from '../core/attendance.js';
import { roleLabel } from '../core/people.js';
import { $, esc, ask } from '../lib/dom.js';
import { tm, hm } from '../lib/format.js';
import { refresh } from './render.js';

export function mount() {
  $('#ns').oninput = render;

  $('#nowA').onclick = async event => {
    const button = event.target.closest('button');
    if (!button) return;

    if (button.dataset.all) {
      const list = inside().filter(entry => entry.p === button.dataset.all);
      if (list.length && await ask('Check everyone out?', `${list.length} still marked inside ${button.dataset.all}.`, 'Check all out', true)) {
        checkOut(list);
        refresh();
      }
      return;
    }

    if (button.dataset.id) {
      const entry = inside().find(x => x.p === button.dataset.p && x.id === button.dataset.id);
      if (entry) {
        checkOut([entry]);
        refresh();
      }
    }
  };
}

export function render() {
  if (!S.ready) return;
  const terms = S.terms;
  const query = $('#ns').value.trim().toLowerCase();

  const grouped = {};
  inside()
    .filter(entry => !query || entry.n.toLowerCase().includes(query) || entry.id.toLowerCase().includes(query))
    .forEach(entry => { (grouped[entry.p] = grouped[entry.p] || []).push(entry); });

  const places = [...new Set([...S.settings.areas, ...Object.keys(grouped)])];
  $('#nowA').innerHTML = places.map(name => {
    const list = (grouped[name] || []).sort((a, b) => a.n.localeCompare(b.n));
    return `<h3>${esc(name)} <span class="tag">${list.length}</span>
      ${list.length ? `<button class="lk n" data-all="${esc(name)}" type="button">Check all out</button>` : ''}</h3>
      <ul class="pl">${list.map(entry => `
        <li>
          <span>${esc(entry.n)} <span class="hint">${esc(roleLabel(entry.r))}${entry.g ? ` · ${esc(entry.g)}` : ''}</span></span>
          <span class="hint">in ${tm(entry.t)}
            <button class="lk n" data-p="${esc(entry.p)}" data-id="${esc(entry.id)}" type="button">${esc(terms.checkOut.toLowerCase())}</button>
          </span>
        </li>`).join('')}</ul>`;
  }).join('') || '<p class="hint">Nobody is inside.</p>';

  const today = attendanceToday();
  const events = [...new Set([...S.settings.events, ...Object.keys(today)])];
  $('#nowE').innerHTML = events.map(name => {
    const list = Object.values(today[name] || {}).sort((a, b) => a.n.localeCompare(b.n));
    return `<details><summary>${esc(name)} <span class="tag">${list.length}</span></summary>
      <ul class="pl">${list.map(entry => `
        <li><span>${esc(entry.n)} <span class="hint">${esc(roleLabel(entry.r))}</span></span><span class="hint">${hm(entry.t)}</span></li>
      `).join('') || '<li class="hint">Nobody yet.</li>'}</ul></details>`;
  }).join('') || `<p class="hint">No ${esc(terms.events.toLowerCase())} yet.</p>`;
}
