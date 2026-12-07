/** Small DOM helpers shared by the UI modules. */

export const $ = id => document.getElementById(String(id).replace(/^#/, ''));

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ENTITIES[c]);

let toastTimer;
export function toast(message, kind = '') {
  const t = $('#toast');
  if (!t) return;
  clearTimeout(toastTimer);
  t.className = kind;
  t.textContent = message;
  t.hidden = false;
  toastTimer = setTimeout(() => { t.hidden = true; }, kind ? 7000 : 3500);
}

export function ask(title, message, okLabel = 'OK', danger = false) {
  return new Promise(resolve => {
    const d = $('#cd');
    $('#ct').textContent = title;
    $('#cm').textContent = message;
    $('#cok').textContent = okLabel;
    $('#cok').classList.toggle('bad', !!danger);
    d.returnValue = '';
    d.onclose = () => resolve(d.returnValue === 'ok');
    d.showModal();
  });
}

export function download(name, content, type = 'text/csv') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
