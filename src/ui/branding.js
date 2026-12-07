/** White label: edit brand, vocabulary, wording and modules, then export tenant.js. */
import { S, save, can, reapply } from '../core/store.js';
import { BASE_TERMS, VOCABULARIES, VOCABULARY_NAMES, merge } from '../core/config.js';
import { THEMES, apply as applyTheme } from './theme.js';
import { $, esc, toast, download } from '../lib/dom.js';
import { refresh } from './render.js';
import { apply as applyGates } from './gates.js';

const TERM_FIELDS = [
  ['person', 'One person'],
  ['people', 'People'],
  ['group', 'Group'],
  ['groups', 'Groups'],
  ['area', 'Place'],
  ['areas', 'Places'],
  ['event', 'Event'],
  ['events', 'Events'],
  ['modeArea', 'Main mode button'],
  ['modeEvent', 'Event mode button'],
  ['inside', 'Inside screen'],
  ['kiosk', 'Self-service view'],
  ['guest', 'Guest']
];

let signature = '';

const MODULES = [
  ['events', 'Event attendance'],
  ['guests', 'Guest sign-in'],
  ['kiosk', 'Self-service view'],
  ['pin', 'Staff PIN'],
  ['autoCheckout', 'Auto check-out at closing time']
];

export function mount() {
  $('#branding').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.id === 'bApply') applyBranding();
    if (button.id === 'bDownload') downloadTenant();
    if (button.id === 'bReset') resetBranding();
  });
}

async function applyBranding() {
  const vocabulary = $('#bVocab').value;
  const base = merge(BASE_TERMS, VOCABULARIES[vocabulary] || {});

  const terms = {};
  TERM_FIELDS.forEach(([key]) => {
    const input = $(`bt_${key}`);
    if (!input) return;
    const value = input.value.trim();
    if (value && value !== String(base[key] ?? '')) terms[key] = value;
  });

  const disabled = MODULES
    .filter(([key]) => S.edition.base.has(key) && !$(`bf_${key}`)?.checked)
    .map(([key]) => key);

  S.settings.branding = {
    brand: {
      name: $('#bName').value.trim() || 'Door-Way',
      tagline: $('#bTagline').value.trim(),
      vendor: $('#bVendor').value.trim(),
      supportEmail: $('#bEmail').value.trim(),
      theme: $('#bTheme').value,
      primary: $('#bPrimary').value,
      accent: $('#bAccent').value,
      customCss: S.cfg.brand.customCss || ''
    },
    vocabulary,
    terms,
    disabled
  };
  S.settings.theme = '';
  S.settings.accent = '';

  await reapply();
  applyTheme();
  applyGates();
  refresh();
  toast('Branding applied to this device.');
}

function downloadTenant() {
  const data = {
    schema: 2,
    brand: S.cfg.brand,
    edition: S.cfg.edition,
    vocabulary: S.cfg.vocabulary,
    terms: (S.settings.branding && S.settings.branding.terms) || {},
    disabled: S.cfg.disabled,
    defaults: {
      areas: S.settings.areas,
      events: S.settings.events,
      groups: S.settings.groups,
      closing: S.settings.closing,
      sparePin: ''
    },
    license: { key: '' }
  };
  download('tenant.js', `export default ${JSON.stringify(data, null, 2)};\n`, 'text/javascript');
  toast('tenant.js downloaded. Copy it over config/tenant.js and deploy.');
}

async function resetBranding() {
  S.settings.branding = {};
  S.settings.theme = '';
  S.settings.accent = '';
  await reapply();
  applyTheme();
  applyGates();
  refresh();
  toast('Back to the shipped configuration.');
}

export function render() {
  if (!S.ready) return;
  const brand = S.cfg.brand;

  const next = JSON.stringify([brand, S.cfg.vocabulary, S.cfg.terms, S.cfg.disabled, S.edition.key]);
  if (next === signature) return;
  signature = next;

  $('#branding').innerHTML = `
    <p class="hint">Changes stay on this device until you apply them. Download the tenant file to ship the same branding to every device of a customer.</p>
    <div class="row">
      <div><label for="bName">Brand name</label><input id="bName" maxlength="40" value="${esc(brand.name)}"></div>
      <div><label for="bTagline">Tagline</label><input id="bTagline" maxlength="80" value="${esc(brand.tagline)}"></div>
    </div>
    <div class="row">
      <div><label for="bVendor">Your company</label><input id="bVendor" maxlength="60" value="${esc(brand.vendor)}"></div>
      <div><label for="bEmail">Support email</label><input id="bEmail" type="email" maxlength="80" value="${esc(brand.supportEmail)}"></div>
    </div>
    <div class="row">
      <div><label for="bVocab">Vocabulary</label><select id="bVocab">${VOCABULARY_NAMES.map(name => `<option value="${name}"${S.cfg.vocabulary === name ? ' selected' : ''}>${esc(name)}</option>`).join('')}</select></div>
      <div><label for="bTheme">Theme</label><select id="bTheme">${Object.entries(THEMES).map(([key, theme]) => `<option value="${key}"${brand.theme === key ? ' selected' : ''}>${theme.label}</option>`).join('')}</select></div>
      <div style="flex:0 0 110px"><label for="bPrimary">Primary</label><input type="color" id="bPrimary" value="${esc(brand.primary || THEMES[brand.theme]?.ac || '#0a5560')}"></div>
      <div style="flex:0 0 110px"><label for="bAccent">Accent</label><input type="color" id="bAccent" value="${esc(brand.accent || '#f2b705')}"></div>
    </div>
    <h3>Words</h3>
    <div class="grid2">${TERM_FIELDS.map(([key, label]) => `
      <div><label for="bt_${key}">${esc(label)}</label>
      <input id="bt_${key}" maxlength="40" value="${esc(S.cfg.terms[key])}"></div>`).join('')}
    </div>
    <h3>Modules</h3>
    <div class="grid2">${MODULES.map(([key, label]) => `
      <label><input type="checkbox" id="bf_${key}" ${can(key) ? 'checked' : ''} ${S.edition.base.has(key) ? '' : 'disabled'}> ${esc(label)}</label>`).join('')}
    </div>
    <p class="hint">Modules outside your edition are locked.</p>
    <div class="row">
      <button class="btn" id="bApply" type="button">Apply to this device</button>
      <button class="btn g" id="bDownload" type="button">Download tenant</button>
      <button class="btn g" id="bReset" type="button">Reset</button>
    </div>`;
}
