# Windows Portable

[[Home]] · **Русский:** [[Windows-Portable-ru]]

End users run **`WebDelta.exe`** without installing Python or Node.

## Build (on Windows)

```powershell
powershell -ExecutionPolicy Bypass -File packaging/windows/build.ps1
```

Or GitHub Actions workflow **Windows portable** → artifact `dist/WebDelta-windows-x64.zip`.

Requires Node.js and Python **on the build machine only**.

## Install for users

1. Unzip into an **empty folder** (keep `runtime/`, `frontend/out/`, `.playwright-browsers/`, `.env`).
2. Run `WebDelta.exe`.
3. Browser opens **http://127.0.0.1:8765/** (or next free port from `.env`).
4. **Close the console window** to stop the app.

Snapshots: `results/` next to the exe.

## Differences from Mac dev

| Topic | Dev (Mac) | Portable |
|-------|-----------|----------|
| UI + API | :3000 + :8000 | Single port ~8765 |
| Playwright | Often Chrome Beta | Bundled Chromium (`PLAYWRIGHT_CHANNEL` empty) |
| LM Studio | Same | Still required for **Model** mode |

## Troubleshooting portable

- **“python.exe not found”** — unpack full zip; run exe from its folder.
- **Download fails** — antivirus/firewall; ensure `.playwright-browsers/` is present.
- **Model greyed out** — start LM Studio on that PC; set `FILEDIFF_*` in `.env` beside exe.

---

[[Getting-Started]] · [[Troubleshooting]]