/** Navigation, staff PIN gate, kiosk mode and idle locking. */
import { S, save } from '../core/store.js';
import { verifyPin, needsPin, upgradeLegacyPin } from '../core/pin.js';
import { $, toast } from '../lib/dom.js';
import { refresh } from './render.js';
import { idle as idleResult } from './checkin.js';

const IDLE_MS = 5 * 60 * 1000;
let idleTimer = null;

export function mount() {
  document.querySelectorAll('nav button').forEach(button => {
    button.onclick = () => go(button.dataset.t);
  });
  document.querySelectorAll('[data-go]').forEach(button => {
    button.onclick = () => go(button.dataset.go);
  });

  $('#pdf').onsubmit = async event => {
    event.preventDefault();
    const value = $('#pin').value.trim();
    if (await verifyPin(value)) {
      S.ui.unlocked = true;
      $('#pd').close();
      await upgradeLegacyPin(value);
      arm();
      const pending = S.ui.pending;
      S.ui.pending = null;
      if (pending) pending();
    } else {
      $('#pe').textContent = 'Wrong PIN. Try again.';
      $('#pin').select();
    }
  };

  $('#pc2').onclick = () => {
    S.ui.pending = null;
    $('#pd').close();
  };

  $('#kb').onclick = () => setKiosk(true);
  $('#kxb').onclick = () => gate(() => setKiosk(false));

  ['click', 'keydown'].forEach(name => document.addEventListener(name, arm, true));

  document.addEventListener('click', event => {
    if (S.ui.tab === 'log' && !event.target.closest('nav,select,button,input,label,dialog,#toast')) {
      $('#idIn').focus();
    }
  });
}

export function gate(fn) {
  if (!needsPin() || S.ui.unlocked) return fn();
  S.ui.pending = fn;
  $('#pin').value = '';
  $('#pe').textContent = '';
  $('#pd').showModal();
  $('#pin').focus();
  return undefined;
}

function arm() {
  clearTimeout(idleTimer);
  if (!needsPin() || !S.ui.unlocked) return;
  idleTimer = setTimeout(() => {
    S.ui.unlocked = false;
    if (S.ui.tab === 'recs' || S.ui.tab === 'set') {
      go('log');
      toast('Locked after 5 minutes of no use');
    }
  }, IDLE_MS);
}

export function go(tab) {
  if (S.settings.kiosk && tab !== 'log') tab = 'log';
  if ((tab === 'recs' || tab === 'set') && !S.ui.unlocked && needsPin()) {
    return gate(() => go(tab));
  }
  S.ui.tab = tab;
  document.querySelectorAll('[data-tab]').forEach(section => {
    section.hidden = section.id !== tab;
  });
  document.querySelectorAll('nav button').forEach(button => {
    button.setAttribute('aria-selected', String(button.dataset.t === tab));
  });
  refresh();
  if (tab === 'log') {
    idleResult();
    $('#idIn').focus();
  }
  return undefined;
}

export function setKiosk(on) {
  S.settings.kiosk = on ? 1 : 0;
  save();
  if (on) {
    S.ui.unlocked = false;
    try { document.documentElement.requestFullscreen().catch(() => {}); } catch { /* not supported */ }
  } else {
    try { if (document.fullscreenElement) document.exitFullscreen(); } catch { /* not supported */ }
  }
  document.body.classList.toggle('kiosk', on);
  $('#kx').hidden = !on;
  go('log');
}

export function render() {
  document.body.classList.toggle('kiosk', !!S.settings.kiosk);
  $('#kx').hidden = !S.settings.kiosk;
  document.querySelectorAll('nav button').forEach(button => {
    button.setAttribute('aria-selected', String(button.dataset.t === S.ui.tab));
  });
}
