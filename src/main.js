/** Application entry point: boot, wire screens, keep the device awake. */
import { boot, S, can } from './core/store.js';
import { VERSION } from './core/version.js';
import { autoCheckout } from './core/attendance.js';
import { setMode } from './core/places.js';
import { refresh, onRender } from './ui/render.js';
import { $ } from './lib/dom.js';
import * as theme from './ui/theme.js';
import * as gates from './ui/gates.js';
import * as nav from './ui/nav.js';
import * as checkin from './ui/checkin.js';
import * as inside from './ui/inside.js';
import * as records from './ui/records.js';
import * as setup from './ui/setup.js';
import * as branding from './ui/branding.js';
import * as license from './ui/license.js';

function fatal(error) {
  console.error(error);
  const result = $('#res');
  if (!result) return;
  result.className = 'res err';
  result.innerHTML = `<h2>This browser cannot run the app</h2>
    <p class="mt">Open it in a current Chrome, Edge, Safari or Firefox window, served over http(s).</p>`;
}

function watchDevice() {
  let wakeLock = null;
  const request = async () => {
    try {
      if (!document.hidden && S.ui.tab === 'log' && navigator.wakeLock && !(wakeLock && !wakeLock.released)) {
        wakeLock = await navigator.wakeLock.request('screen');
      }
    } catch { /* wake lock is best effort */ }
  };
  document.addEventListener('visibilitychange', request);
  document.addEventListener('click', request);

  let installPrompt = null;
  addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
    $('#inst').hidden = false;
  });
  $('#inst').onclick = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice.catch(() => {});
    installPrompt = null;
    $('#inst').hidden = true;
  };
  addEventListener('appinstalled', () => { $('#inst').hidden = true; });
}

async function start() {
  try {
    await boot();
  } catch (error) {
    fatal(error);
    return;
  }

  theme.apply();
  theme.applyCustomCss();

  nav.mount();
  checkin.mount();
  inside.mount();
  records.mount();
  setup.mount();
  branding.mount();
  license.mount();

  [theme.apply, gates.apply, nav.render, checkin.render, inside.render, records.render, setup.render, branding.render, license.render]
    .forEach(onRender);

  const requested = new URLSearchParams(location.search).get('m');
  if (requested === 'area' || requested === 'event') {
    setMode(requested === 'event' && can('events') ? 'event' : 'area');
  }

  refresh();
  nav.go('log');

  if (autoCheckout().length) refresh();
  setInterval(() => { if (autoCheckout().length) refresh(); }, 60000);

  watchDevice();

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname))) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  window.DoorWay = {
    version: VERSION,
    config: () => S.cfg,
    edition: () => ({ key: S.edition.key, label: S.edition.label, licensed: S.edition.licensed }),
    state: () => S,
    checkIn: query => checkin.handle(query),
    setTab: tab => nav.go(tab),
    refresh
  };
}

start();
