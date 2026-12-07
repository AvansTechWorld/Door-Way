/**
 * Editions and their capabilities. `limits` use 0 for "unlimited".
 * A signed license may override edition and limits per customer.
 */
import { verify } from './license.js';
import publicKey from '../../config/license-public.js';

export const EDITIONS = {
  starter: {
    label: 'Starter',
    features: ['occupancy', 'records', 'backup', 'suggestions', 'install', 'licensePanel', 'csvImport'],
    limits: { places: 1, people: 250, retentionDays: 30 }
  },
  professional: {
    label: 'Professional',
    features: [
      'occupancy', 'records', 'backup', 'suggestions', 'install', 'licensePanel',
      'events', 'guests', 'kiosk', 'pin', 'autoCheckout', 'csvExport', 'csvImport',
      'themes', 'archives', 'cleanGuests'
    ],
    limits: { places: 0, people: 0, retentionDays: 0 }
  },
  enterprise: {
    label: 'Enterprise',
    features: [
      'occupancy', 'records', 'backup', 'suggestions', 'install', 'licensePanel',
      'events', 'guests', 'kiosk', 'pin', 'autoCheckout', 'csvExport', 'csvImport',
      'themes', 'archives', 'cleanGuests',
      'branding', 'customTerms'
    ],
    limits: { places: 0, people: 0, retentionDays: 0 }
  }
};

export async function resolveEdition(config, token) {
  const payload = token ? await verify(token, publicKey) : null;
  const fromLicense = payload && EDITIONS[payload.edition] ? payload.edition : '';
  const name = fromLicense || (EDITIONS[config.edition] ? config.edition : 'starter');
  const base = EDITIONS[name];

  const features = new Set([...base.features, ...(config.features || [])]);
  (config.disabled || []).forEach(f => features.delete(f));

  const limits = { ...base.limits, ...(config.limits || {}), ...((payload && payload.limits) || {}) };

  return {
    key: name,
    label: base.label,
    base: new Set(base.features),
    features,
    limits,
    payload,
    licensed: !!payload,
    status: payload ? 'licensed' : token ? 'invalid' : 'unlicensed'
  };
}
