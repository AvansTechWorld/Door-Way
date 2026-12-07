# Deploying Door-Way for a customer

Door-Way is a static site: no server, no database, no accounts. Each deployment
is a reviewable folder of files, and each device keeps its own data.

## Checklist

1. **Repository** — create (or reuse) the repository for this customer. One
   repository per deployment is the simplest way to keep branding and support
   apart.
2. **Tenant profile** — edit `config/tenant.js`, or configure in
   **Setup → White label** and copy the downloaded file over it. Check the name,
   colours, vocabulary, places, groups and closing time.
3. **Licence** — if you sell a licensed edition, generate a key (see below) and
   put it in `license.key` or send it to the customer to paste in
   **Setup → License**.
4. **Hosting** — push to the branch the Pages workflow deploys (`main` by
   default). Any static host works; the app needs `https` for the service worker
   and for PIN hashing via WebCrypto.
5. **First run on site** — open the URL on the device, install it from the
   browser menu (*Install app*, or iOS: Share → Add to Home Screen), then:
   - **Setup → People** — import `id,name,role,group` CSV
   - **Setup → Places and groups** — add every door/room that needs counting
   - **Setup → Options** — closing time for automatic check-out
   - **Setup → Options → PIN** — set a staff PIN
6. **Backup** — download one backup immediately and store it somewhere safe.
   Put the backup routine in writing for the customer.
7. **Hand-over** — show check-in, undo, Inside now, Records, guest passes and
   the self-service view. Note that data lives on that device only.

## Licence keys

```bash
npm run license:keygen        # once per vendor, not per customer
npm run license:issue -- --client "Northwind College" --edition enterprise --expires 2027-12-31
npm run license:verify -- --key DWL1...
```

- `license:keygen` writes `tools/keys/private.jwk` (gitignored, back it up and
  keep it offline) and `config/license-public.js` (commit it).
- `--places` and `--people` override limits for a custom deal.
- A key is `DWL1.<payload>.<signature>`; the app verifies it with the public key
  and applies edition and limits. An expired or tampered key is ignored and the
  configured edition applies instead.
- Rotating the key pair invalidates every key already issued.

## Updates

1. Change the files.
2. Bump `C` in `sw.js` (`door-way-v3` → `door-way-v4`) so installed devices pick
   up the new version. Bump `VERSION` in `src/core/version.js` too.
3. Push. The Pages workflow deploys; devices update on the next load.

Data is untouched by updates. Schema changes must either stay backward
compatible or be handled in `src/core/store.js` the way the v1/v2 import is.

## Data and backups

- Records live in IndexedDB on the device; the app is not a server and does not
  synchronise.
- Backups are JSON: settings, people and all entries. The PIN and licence key are
  excluded on purpose.
- **Archive** downloads entries older than N months and then removes them from
  the device; keep the archive file with the customer's records.
- Losing a device without a backup loses its records. Say this at hand-over.

## Multi-device sites

Each device is independent. Two entrances mean two installations and two data
sets; merge them outside the app (CSV exports include date, time, ID, name, role,
group, place and action). If a customer needs a single live view across doors,
that is the multi-device sync item on the roadmap and needs a server.

## Security notes

- The PIN hides screens; it is not disk encryption. Lock the device.
- `sparePin` in `config/tenant.js` is compiled into the site: use it only for
  recovery and keep the repository private.
- Use HTTPS. Without a secure context the browser refuses IndexedDB in some
  modes and PBKDF2; the app warns and falls back.
- Do not publish `tools/keys/`.

## Troubleshooting

| Symptom | Cause / fix |
|---|---|
| Blank page after deploy | Serve over http(s); ES modules do not load from `file://` |
| "Storage is unavailable" banner | Private/incognito window, or storage blocked for the site |
| Old version still showing | Service worker cache: reload twice, or check `C` in `sw.js` |
| Install button missing | Already installed, unsupported browser, or not HTTPS |
| Records older than 30 days missing | Starter edition retention window |
| PIN forgotten | Set `defaults.sparePin` in the tenant file and redeploy |
| Import adds nobody | CSV needs `id` and `name` columns (comma or semicolon separated) |
