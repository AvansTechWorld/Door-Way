# Branding and tenant configuration

Everything a customer sees is configuration. There are three layers, merged in
this order:

1. built-in defaults (`src/core/config.js`)
2. `config/tenant.js` — the shipped customer profile
3. per-device overrides saved by **Setup → White label** (`settings.branding`)

The White label editor writes layer 3 and can export a complete `tenant.js` for
shipping.

## `config/tenant.js`

```js
export default {
  schema: 2,
  brand: {
    name: 'Door-Way',
    tagline: 'Offline check-in, occupancy and attendance',
    theme: 'lagoon',
    primary: '',
    accent: '',
    vendor: '',
    supportEmail: '',
    customCss: ''
  },
  edition: 'enterprise',
  vocabulary: 'education',
  terms: {},
  features: [],
  disabled: [],
  limits: {},
  defaults: {
    areas: ['Library'],
    events: [],
    groups: ['BSc Computer Programming'],
    closing: '',
    sparePin: ''
  },
  license: { key: '' }
};
```

| Key | Meaning |
|---|---|
| `brand.name` | Product name in the header, window title and install prompt |
| `brand.tagline` | Small line under the name (hidden on narrow screens) |
| `brand.theme` | `lagoon`, `sunset`, `forest`, `berry`, `slate`, `night` |
| `brand.primary` | Overrides the theme's main colour (hex) |
| `brand.accent` | Focus ring and logo highlight colour |
| `brand.vendor` | Your company, shown in the licence panel |
| `brand.supportEmail` | Support address shown in the licence panel |
| `brand.customCss` | Extra CSS appended to the page (enterprise) |
| `edition` | `starter`, `professional`, `enterprise`; a valid licence overrides it |
| `vocabulary` | Pack name from `config/presets.js` |
| `terms` | Overrides on top of the pack (see keys below) |
| `features` | Extra features to enable beyond the edition |
| `disabled` | Features to switch off even when the edition includes them |
| `limits` | Override edition limits (`places`, `people`, `retentionDays`; 0 = unlimited) |
| `defaults` | Seed data for a fresh device |
| `defaults.sparePin` | Recovery PIN that always works; leave empty normally |
| `license.key` | Optional signed key, same effect as entering it in Setup |

## Wording keys

| Key | Default | Education pack |
|---|---|---|
| `person` / `people` | Person / People | Student / Students |
| `group` / `groups` | Group / Groups | Programme / Programmes and departments |
| `area` / `areas` | Area / Areas | Library / Libraries |
| `event` / `events` | Event / Events | Event / Events |
| `place` / `places` | Place / Places | (generic labels) |
| `modeArea` | Check in / out | Library in / out |
| `modeEvent` | Event attendance | Event attendance |
| `inside` | Inside now | Inside now |
| `kiosk` | Self-service view | Student view |
| `checkIn` / `checkOut` / `attended` | Checked in / Checked out / Attended | same |
| `guest` / `guests` | Guest / Guests | same |
| `roleLabels` | student/lecturer/staff/guest | Student / Lecturer / Staff / Guest |
| `roles` | `student, lecturer, staff` | same |

The internal role codes never change: `student`, `lecturer`, `staff`, `guest`.
Only their labels do, so imports and exports stay stable across customers.

## Vocabulary packs

`config/presets.js` ships `generic`, `education`, `library`, `gym`, `coworking`,
`conference`, `workplace`, `club`. Add a pack by copying one and giving it the
words the customer uses; then set `vocabulary` in `tenant.js`.

## White label workflow

1. Open **Setup → White label** on any device of the deployment.
2. Set brand, colours, vocabulary, words and modules.
3. **Apply to this device** to see the result immediately.
4. **Download tenant** to get a `tenant.js` containing the current brand, words,
   modules and the places/groups on this device.
5. Replace `config/tenant.js` with that file and deploy.

`Reset` returns to the shipped `config/tenant.js`. Per-device colour choices in
**Look and feel** override the brand theme on that device only; applying a tenant
clears them.

## Modules and editions

Modules: `events`, `guests`, `kiosk`, `pin`, `autoCheckout`, `csvExport`,
`csvImport`, `themes`, `archives`, `cleanGuests`, `branding`, `customTerms`.

`schema`, `brand`, `terms` and `defaults` are safe for any deployment. Module
toggles belong to the edition: a module your edition does not include is locked
in the editor and hidden in the app. Use `disabled` when a customer bought the
edition but does not want a module (for example guests).

## Limits

`places` caps the number of areas; `people` caps registered people (guests do not
count); `retentionDays` limits the visible record window and CSV export, it never
deletes data. Existing data stays on the device after a downgrade.
