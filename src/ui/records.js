/** Records: filters, summary, busiest hour, average stay, table and CSV. */
import { S, limit, removeLog } from '../core/store.js';
import { query, stats, toCsv } from '../core/records.js';
import { roleLabel } from '../core/people.js';
import { $, esc, ask, download, toast } from '../lib/dom.js';
import { hm, dk, tm } from '../lib/format.js';
import { refresh } from './render.js';

let shown = [];

export function mount() {
  $('#rd').value = dk(Date.now());
  ['rd', 'rq'].forEach(id => $(id).addEventListener('input', render));
  ['rp', 'rpd'].forEach(id => $(id).addEventListener('change', render));

  $('#rcsv').onclick = () => {
    const list = query({
      period: $('#rpd').value,
      date: $('#rd').value,
      place: $('#rp').value,
      q: $('#rq').value
    });
    if (!list.length) {
      toast('Nothing to export for this selection.');
      return;
    }
    download('door-way-records.csv', toCsv(list));
  };

  $('#rb').onclick = async event => {
    const button = event.target.closest('[data-i]');
    if (!button) return;
    const entry = shown[Number(button.dataset.i)];
    if (!entry) return;
    const ok = await ask('Delete this entry?', `${entry.n} · ${entry.p} · ${tm(entry.t)}`, 'Delete', true);
    if (!ok) return;
    S.logs.splice(S.logs.indexOf(entry), 1);
    removeLog(entry);
    refresh();
  };
}

function placeOptions() {
  const keep = $('#rp').value;
  const seen = new Set();
  const options = [];
  const add = (mode, name) => {
    const value = `${mode}|${name}`;
    if (!name || seen.has(value)) return;
    seen.add(value);
    options.push(`<option value="${esc(value)}">${esc(name)}</option>`);
  };
  S.settings.areas.forEach(name => add('area', name));
  S.settings.events.forEach(name => add('event', name));
  S.logs.forEach(entry => add(entry.k, entry.p));

  $('#rp').innerHTML = '<option value="">All places</option>' + options.join('');
  $('#rp').value = seen.has(keep) ? keep : '';
}

export function render() {
  if (!S.ready) return;
  const terms = S.terms;

  $('#rdw').hidden = $('#rpd').value !== 'date';
  placeOptions();

  const period = $('#rpd').value;
  const list = query({ period, date: $('#rd').value, place: $('#rp').value, q: $('#rq').value });
  shown = list.slice(0, 200);
  const withDate = !['today', 'date'].includes(period);

  $('#rh').innerHTML = `<tr>${withDate ? '<th>Date</th>' : ''}<th>Time</th><th>Name</th><th>ID</th><th>Role</th><th>${esc(terms.group)}</th><th>${esc(terms.place)}</th><th>Action</th><th></th></tr>`;

  $('#rb').innerHTML = shown.map((entry, index) => `
    <tr>
      ${withDate ? `<td>${dk(entry.t)}</td>` : ''}
      <td>${hm(entry.t)}</td>
      <td>${esc(entry.n)}</td>
      <td>${esc(entry.id)}</td>
      <td>${esc(roleLabel(entry.r))}</td>
      <td>${esc(entry.g)}</td>
      <td>${esc(entry.p)}</td>
      <td class="${entry.d === 'OUT' ? 'do' : 'di'}">${esc(entry.d === 'IN' ? terms.checkIn : entry.d === 'OUT' ? terms.checkOut : terms.attended)}${entry.a ? ' (auto)' : ''}</td>
      <td><button class="lk" data-i="${index}" type="button">Delete</button></td>
    </tr>`).join('');

  const people = new Set(list.map(entry => entry.id)).size;
  let summary = list.length
    ? `${list.length} entries · ${people} people` + (list.length > 200 ? '. Showing the latest 200; the CSV has all.' : '')
    : 'No entries for this selection.';

  const days = limit('retentionDays');
  if (days && (period === 'all' || period === '30')) {
    summary += ` This edition shows the last ${days} days.`;
  }
  $('#rsum').textContent = summary;

  const info = stats(list);
  const busiest = Math.max(...info.hourly);
  $('#stats').innerHTML = busiest ? `
    <p class="hint">Arrivals by hour. Busiest: <b>${info.hourly.indexOf(busiest)}:00</b>${info.avgStay ? ` · Average stay: <b>${info.avgStay} min</b>` : ''}</p>
    <div class="bars">${info.hourly.map((count, hour) => `<i title="${hour}:00 · ${count}" style="height:${Math.max(3, (count / busiest) * 100)}%"></i>`).join('')}</div>`
    : '';

  const groups = Object.entries(info.groups).sort((a, b) => b[1] - a[1]);
  $('#rbk').innerHTML = groups.map(([name, count]) => `<li><span>${esc(name)}</span><b>${count}</b></li>`).join('')
    || '<li class="hint">No entries.</li>';
}
