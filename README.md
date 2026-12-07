# Door-Way 3

Check-in, occupancy and attendance logging that runs entirely in the browser. One
device, one installation: no server, no accounts, no cloud. Every customer gets
their own branded copy, and each device keeps its own data.

Door-Way is sold as a white-label product: the same code serves libraries,
colleges, gyms, coworking spaces, conferences and workplaces. Branding, wording,
places, modules and limits are configuration, not separate code bases.

## What it does

- **Check in / out** — type an ID, scan it or pick a name. First entry checks in,
  next checks out. One tap to undo a wrong entry.
- **Occupancy** — who is inside right now, per place, with manual and automatic
  check-out at a closing time.
- **Attendance** — one entry per person per event per day, with a live list.
- **Records** — filters, arrivals by hour, average stay, count by group, CSV.
- **Setup** — people and CSV import/export, places, groups, themes, PIN, backup,
  archive and restore.
- **Guest passes** — visitors sign themselves in and get a code to sign out.
- **Kiosk / self-service view** — locks the screen to check-in; staff unlock with a PIN.
- **Offline** — installable PWA with a service worker, keeps working with no network.

## Quick start

Any static host works; the app is pure HTML, CSS and ES modules.

```bash
npm run dev        # http://localhost:3000  (no dependencies to install)
npm run check      # parse every script and verify all referenced assets exist
```

The service worker only registers on `https:` or `localhost`, so use the dev
server rather than opening `index.html` from disk (ES modules need http).

Deploy to GitHub Pages by pushing to `main`: `.github/workflows/static.yml`
publishes the repository as-is.

## Ship it to a customer

1. Copy this project into a repository the customer will own (or keep it private
   under your brand).
2. Edit `config/tenant.js` — brand, colours, vocabulary, defaults, licence.
   Or configure it in **Setup → White label** and press **Download tenant**, then
   paste the file over `config/tenant.js`.
3. Optionally issue a licensed edition: `npm run license:issue -- --client "…" --edition enterprise --expires 2027-12-31`.
4. Deploy, open the app once on the customer's device, install it from the
   browser menu.
5. Import people (**Setup → People → Import CSV**: `id,name,role,group`).

Details: [docs/DEPLOY.md](docs/DEPLOY.md) · [docs/BRANDING.md](docs/BRANDING.md).

## Editions

| | Starter | Professional | Enterprise |
|---|---|---|---|
| Places | 1 | unlimited | unlimited |
| People | 250 | unlimited | unlimited |
| Record window | 30 days | full | full |
| Events, guests, PIN, kiosk, auto check-out, themes | — | yes | yes |
| CSV import / export, archive, backup | import + backup | yes | yes |
| White-label editor, custom wording, tenant export | — | — | yes |

The edition comes from `config/tenant.js` or from a signed license key entered in
**Setup → License**. Feature flags are honour-based in the browser; they organise
packaging, they are not a copy-protection mechanism.

Licence tooling:

```bash
npm run license:keygen    # once: writes tools/keys/private.jwk + config/license-public.js
npm run license:issue -- --client "Northwind College" --edition enterprise --expires 2027-12-31
npm run license:verify -- --key DWL1...
```

Back up `tools/keys/private.jwk` somewhere safe: without it you cannot issue or
renew keys, and a new key pair invalidates every key already sent out.

## Data and privacy

- Records live in the browser's IndexedDB on that device. Nothing leaves the device.
- Backups are plain JSON files the customer downloads and stores themselves.
- Upgrading from v1/v2 imports the old `localStorage` data automatically and keeps it.
- The PIN uses PBKDF2-SHA256 on secure origins (legacy digests are upgraded on first unlock).
- Backups omit the PIN and license key.

## Project structure

```
index.html              shell markup only
styles/app.css          styles
config/tenant.js        active customer profile  <- edit per client
config/presets.js       vocabulary packs
config/license-public.js  public key for licence verification
src/main.js             boot, wiring, window.DoorWay API
src/core/               config, editions, licence, storage, domain logic
src/lib/                formatting, DOM, CSV helpers
src/ui/                 one module per screen + theme, gates, navigation
tools/                  dev server, check, license CLI
docs/                   product plan, branding reference, deployment guide
sw.js                   offline cache (bump the version on release)
```

Architecture and the reason for each folder: [docs/PRODUCT-PLAN.md](docs/PRODUCT-PLAN.md).

## Integration API

The page exposes a small API for host systems and automated checks:

```js
DoorWay.version                // '3.0.0'
DoorWay.edition()              // { key, label, licensed }
DoorWay.checkIn('S12345')      // behaves like typing the ID and pressing Enter
DoorWay.setTab('records')      // 'log' | 'now' | 'recs' | 'set'
DoorWay.config()               // resolved configuration
DoorWay.refresh()
```

## Upgrading from v2

Replace the files and bump `C` in `sw.js`. The first load imports people, places
and entries from the old storage keys, then the app uses IndexedDB. `config.js`
is gone: settings live in `config/tenant.js`, and the spare PIN moved to
`defaults.sparePin`.

## License

Proprietary. See [LICENSE](LICENSE).
