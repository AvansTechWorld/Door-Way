# Door-Way 3 — product plan

Why the product was rebuilt, what it now sells as, and what is deliberately left
for later.

## What v2 was

A single `index.html` (43 KB, one script scope, ~250 dense lines) plus a tiny
`config.js` and a service worker. It worked for one institution: library and
event logging on a browser, offline, one device, no server.

## What blocked selling it

| # | Problem | Effect on a second customer |
|---|---|---|
| 1 | Every screen, rule and string in one global scope | Any change risked unrelated screens; no testable boundaries |
| 2 | Client wording hard-coded ("Library", "Student", "Programme", the WPU programme list) | Selling to a gym meant a fork with scattered edits |
| 3 | No packaging: no editions, limits or licence | Nothing concrete to quote, invoice or renew |
| 4 | localStorage only, ~5 MB ceiling, day shards | A busy library fills it; quota failures mid-shift |
| 5 | PIN stored as a non-cryptographic digest, and exported with backups | Weak staff protection; credential leak in shared files |
| 6 | Guest passes never cleaned up | People table grows forever |
| 7 | No version or supplier shown in the product | Support cannot tell what a customer runs |
| 8 | Duplicate guard used a one-sided time check | A clock set backwards blocks every scan until it catches up |
| 9 | No integration surface | Host systems cannot drive or inspect it |

## What v3 is

The same product, rebuilt as a configurable white-label system:

- **One code base, many customers.** Brand, colours, vocabulary, modules,
  defaults and limits come from `config/tenant.js` (or a tenant file produced by
  the in-app editor). No per-client forks.
- **Packaging with editions.** Starter / Professional / Enterprise with explicit
  features and limits, plus optional signed licence keys so a customer's plan
  can be issued, renewed and audited.
- **Engineered structure.** `src/core` (domain and storage), `src/ui` (screens),
  `src/lib` (helpers), `config` (customer profile), `tools` (dev, checks,
  licence CLI), `docs`. No build step and no dependencies, so GitHub Pages and
  any static host keep working and the code stays auditable.
- **Durable storage.** IndexedDB with a memory fallback and a visible warning.
  v1/v2 data is imported automatically on first load.
- **Security hygiene.** PBKDF2-SHA256 PIN (legacy digests upgrade on unlock),
  backups without the PIN or licence key, CSV export escaped against formula
  injection.

## Who it is sold to

| Segment | Vocabulary pack | Places | Events |
|---|---|---|---|
| Schools and colleges | `education` | Library, labs, study areas | Orientation, workshops |
| Public / corporate libraries | `library` | Library, reading room | Talks, sessions |
| Gyms and studios | `gym` | Studio, floor | Classes |
| Coworking | `coworking` | Space, meeting rooms | Community events |
| Conferences and venues | `conference` | Venue, hall | Sessions |
| Workplace reception | `workplace` | Office | Meetings |
| Clubs | `club` | Club | Training |

The buying trigger is the same in all of them: a device at a door, people who
must be counted, no IT project, no cloud account.

## Packaging

| | Starter | Professional | Enterprise |
|---|---|---|---|
| Places | 1 | unlimited | unlimited |
| People | 250 | unlimited | unlimited |
| Record window | 30 days | full | full |
| Events, guests, staff PIN, self-service view, auto check-out, themes | — | yes | yes |
| CSV export, archive, guest cleanup | — | yes | yes |
| White label editor, custom wording, tenant export | — | — | yes |

Suggested commercial shape: a per-site licence (one-time or annual) with the
edition defining what is included, plus an optional support plan. Licences are
issued per deployment and expire on a date; renewal is a new key, no reinstall.

Feature flags run in the browser and are honour-based. They organise the product
and make upgrades concrete; they are not copy protection. Say so in the contract
rather than over-promising DRM.

## Customisation matrix

Changed by the customer or reseller, no code:

- brand name, tagline, vendor, support email
- theme, primary and accent colour
- vocabulary pack and individual words
- modules on/off within the edition
- default places, events, groups, closing time
- people, roles, CSV import/export
- PIN, greetings, sound, self-service mode

Needs the vendor:

- a new vocabulary pack (`config/presets.js`)
- custom CSS for a deployment (`brand.customCss`)
- a new module or rule
- licence issue, renewal, plan change

## How the rebuild is organised

```
index.html          shell only, no logic
styles/app.css      presentation
config/             tenant profile, vocabulary packs, licence public key
src/core/           config, editions, licence, storage, migration, domain rules
src/lib/            formatting, DOM, CSV
src/ui/             one module per screen, theme, feature gates, navigation
tools/              dev server, check script, licence CLI
```

Decisions and trade-offs:

- **No bundler.** ES modules are served as-is: no dependency tree, no build
  artefacts, deploys work on any static host, and the code the customer runs is
  the code in the repository.
- **Configuration is data, resolved once.** `config/tenant.js` is merged with
  defaults and a per-device override (the White label editor). Shipping a
  customer means replacing one file.
- **One in-memory store, asynchronous persistence.** Screens stay synchronous
  (fast, simple), writes go to IndexedDB per entry, and settings are debounced.
  If storage is unavailable the app still runs and says so.
- **Licences are signed payloads, not secrets.** Only the public key ships. The
  private key stays with the vendor in `tools/keys/` and is used by the CLI.
- **Editions gate screens, not data.** Limits restrict new places/people and the
  visible record window; existing records are never deleted on downgrade.

## Roadmap (not built)

Ordered by what closes the most deals per unit of work:

1. **Scheduled/monthly export** to a chosen folder (File System Access API) so
   records leave the device without a manual backup.
2. **Archive browser** — search and re-import archived entries, so the full
   history is queryable without loading it into memory.
3. **Structured reports** — per group per week, occupancy peaks, CSV/PDF export
   for management and auditors.
4. **Custom fields per person** (student number, ticket type) with CSV mapping.
5. **Language packs** — the terminology layer already centralises copy; add
   dictionaries for Dutch/English switching per tenant.
6. **Barcode / QR input** — keyboard-wedge scanners already work; add camera
   scanning for phones.
7. **Occupancy alerts** — warn when a place is near a configured capacity.
8. **Multi-device aggregation** — optional export/merge or a small sync service
   for sites with several entrances; needs a server and a privacy decision.
9. **Audit trail** — who edited or deleted which record, for regulated customers.
10. **Signed exports** — hash-chained exports to prove records were not altered.

## Risks and how the product answers them

| Risk | Mitigation |
|---|---|
| Device loss or damage | Backup reminder, JSON backups, restore on a new device, archive files |
| Staff misuse | PIN gate on Records/Setup, per-entry delete confirmation, audit trail on the roadmap |
| Gating bypass | Accept and disclose; sell on support, updates and liability, not DRM |
| Browser support | Chrome, Edge, Safari, Firefox current versions; IndexedDB fallback warning |
| iOS install limits | Install via Share → Add to Home Screen; documented in the deploy guide |
| Privacy of guest names | Guest entries stay on the device; cleanup tool; customer owns the data |
| Clock changes / DST | Records store absolute timestamps; duplicate guard tolerates clock drift |

## Verification status at hand-over

- `npm run check` — every script parses, every asset referenced by `index.html`
  and `sw.js` exists.
- Domain smoke test (headless): check-in/out, duplicate guard, one attendance per
  day, occupancy, auto check-out, records/statistics, CSV, backup/restore,
  PIN hashing.
- UI harness (jsdom): boot, branding/vocabulary, person creation, check-in,
  result card, occupancy count, records table and stats, setup screens.
- Licence CLI: key generation, issuing, verification, tamper rejection.
- **Not verified at hand-over:** install on a real phone/tablet, Safari, and the
  GitHub Pages deployment itself. Check those on the first real device.
