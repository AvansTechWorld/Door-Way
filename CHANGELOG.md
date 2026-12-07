# Changelog

## 3.0.0

Rebuild for selling to multiple customers.

### Structure
- Split the single-file app into `src/core` (domain), `src/ui` (screens), `src/lib`
  (helpers), `config` (tenant profiles) and `tools` (dev server, checks, licence CLI).
- Extracted the stylesheet to `styles/app.css`; `index.html` is markup only.
- Added a dependency-free check (`npm run check`) for syntax and asset references.

### Configuration and packaging
- Tenant profile in `config/tenant.js`: brand, colours, theme, vocabulary,
  terminology overrides, modules, defaults and spare PIN.
- Vocabulary packs for education, public libraries, gyms, coworking, conferences,
  workplaces and clubs; every screen uses the configured words.
- Editions (Starter, Professional, Enterprise) with feature flags and limits
  (places, people, record window).
- Signed license keys (ECDSA P-256) with `tools/license.mjs` and an optional
  public key in `config/license-public.js`.
- Setup → White label: edit branding, wording and modules in the browser and
  download a ready-to-ship `tenant.js`.

### Business logic
- IndexedDB storage with automatic import of v1/v2 `localStorage` data.
- Attendance/occupancy rules kept from v2: 3-second repeat guard, one event entry
  per person per day, auto check-out at closing time, manual check-out per person
  or per place.
- PBKDF2-SHA256 PIN hashing on secure origins, with transparent upgrade of legacy
  PIN digests.
- Restore accepts v3 backups and older v1/v2 files; backups no longer contain the
  PIN or license key.
- Cleanup of stale guest passes; CSV export for people as well as records.
- Records respect the edition's retention window and explain when it applies.

### Interface
- Same look and screens as v2, now themeable from the tenant profile.
- Edition badge, license panel and support/version information.
- Storage warning when the browser refuses IndexedDB.
- Small integration API (`window.DoorWay`).

### Fixed
- Guest passes no longer accumulate forever without a cleanup route.
- `toast()` no longer accepts an unused callback.
- Removed the hard-coded "Library"/"Student" wording from shared screens.
- Backup/restore no longer leaks the PIN hash into exported files.

## 2.0.0
- Themes, greetings, busiest-hour chart, average stay, install button, daily
  storage shards, backup reminder.
