/** License panel: plan, limits, key entry and version information. */
import { S, save, reapply } from '../core/store.js';
import { VERSION } from '../core/version.js';
import { $, esc, toast } from '../lib/dom.js';
import { refresh } from './render.js';
import { apply as applyGates } from './gates.js';

export function mount() {
  $('#lic').addEventListener('click', async event => {
    if (!event.target.closest('#licSave')) return;
    S.settings.license = $('#licKey').value.trim();
    save(true);
    await reapply();
    applyGates();
    refresh();
    toast(S.edition.licensed ? 'License applied.' : 'That key is not valid for this app.', S.edition.licensed ? '' : 'err');
  });
}

export function render() {
  if (!S.ready) return;
  const edition = S.edition;
  const payload = edition.payload || {};

  const status = edition.licensed
    ? `Licensed${payload.client ? ` to ${esc(payload.client)}` : ''}${payload.exp ? `, valid until ${esc(payload.exp)}` : ''}`
    : edition.status === 'invalid'
      ? 'The entered key is not valid for this app.'
      : 'No license key. The edition in config/tenant.js applies.';

  const limits = edition.limits;
  const limitBits = [
    limits.places ? `${limits.places} place` : 'Unlimited places',
    limits.people ? `${limits.people} people` : 'Unlimited people',
    limits.retentionDays ? `${limits.retentionDays}-day record window` : 'Full record history'
  ].join(' · ');

  $('#lic').innerHTML = `
    <p class="hint"><b>${esc(edition.label)}</b> — ${status}</p>
    <div class="row">
      <div><label for="licKey">License key</label><input id="licKey" spellcheck="false" autocomplete="off" value="${esc(S.settings.license || '')}"></div>
      <button class="btn" id="licSave" type="button">Apply key</button>
    </div>
    <p class="hint">${esc(limitBits)}.</p>
    <p class="hint">Version ${esc(VERSION)}${S.cfg.brand.vendor ? ` · ${esc(S.cfg.brand.vendor)}` : ''}${S.cfg.brand.supportEmail ? ` · ${esc(S.cfg.brand.supportEmail)}` : ''}</p>`;
}
