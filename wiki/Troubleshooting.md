# Troubleshooting

[[Home]] · **Русский:** [[Troubleshooting-ru]]

## Empty list on another PC

- Copy the **`results/`** folder (not in Git).
- Header source: **Files**, not Supabase (unless keys are in `.env`).
- Use the **same app version** (recent compare fixes).

## Download / fetch fails

- Site needs login or blocks automation.
- **Chrome Beta** missing while `PLAYWRIGHT_CHANNEL=chrome-beta` — install Beta or clear channel and use bundled Chromium.
- Portable: full zip with `.playwright-browsers/`.
- Corporate proxy / VPN.

## Compare counts look wrong

- Compare **two versions of the same site** (same check name / URL).
- Old builds: ghost entries in `page.json` vs missing `files/` — update to latest backend.
- Identical files (same hash, different names) pair as unchanged, not added/removed.

## Model mode disabled

- LM Studio not running or model not loaded.
- Check `FILEDIFF_BASE_URL` in `.env`; restart app.
- `GET /api/filediff` should return `available: true`.

## Ports busy (dev)

- Stop **both** :3000 and :3000 terminals.
- `run.py` may kill listeners on 8000/3000; close stale Terminal windows.

## Clearing `log/`

Safe — app recreates `log/` on start. Do **not** delete `results/` if you need snapshots.

## Chrome blocks downloaded zip

Browser Safe Browsing — use another browser or confirm download; not a WebDelta bug.

## Supabase out of sync

Snapshots always write locally first. Cloud copy only when keys are set **at download time**. Switching header source does not merge storages.

---

[[Getting-Started]] · [[Configuration]] · [[Windows-Portable]]