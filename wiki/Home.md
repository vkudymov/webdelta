# Welcome to the WebDelta Wiki!

**WebDelta** is a tool for tracking changes on web pages. It downloads page content and attachments, stores versioned snapshots locally, and shows a visual diff between any two versions.

**Русский:** [[Home-ru]]

---

## Quick Links

| Topic | Description |
|-------|-------------|
| [[Getting-Started]] | Installation and first run |
| [[Configuration]] | Environment variables and `.env` setup |
| [[How-Comparison-Works]] | Hash vs Model modes, delta detection |
| [[Windows-Portable]] | Standalone `.exe` for end users |
| [[API-Reference]] | REST endpoints for automation |
| [[Troubleshooting]] | Common issues and solutions |

---

## Features at a Glance

- **Download & Archive** — Save page text and document attachments (PDF, Word, Excel, etc.) with timestamps.
- **Visual Diff** — Compare any two saved versions side-by-side with highlighted changes.
- **Hash Mode** — Fast byte-level comparison using MD5; no external dependencies.
- **Model Mode** — Semantic comparison via LLM (LM Studio or compatible); detects meaning changes even when text shifts.
- **Local-first** — All snapshots stored in `results/`; works offline.
- **Optional Cloud** — Sync to Supabase when configured.
- **AI Explanation** — Short summary of changes (OpenAI or local model).
- **Bilingual UI** — Russian and English.

---

## Architecture Overview

```
┌─────────────┐      ┌─────────────┐
│  Frontend   │◄────►│   Backend   │
│  (Next.js)  │ REST │  (FastAPI)  │
└─────────────┘      └──────┬──────┘
                            │
              ┌─────────────┼─────────────┐
              ▼             ▼             ▼
        ┌──────────┐  ┌──────────┐  ┌──────────┐
        │ results/ │  │ Supabase │  │ Playwright│
        │  (local) │  │ (optional)│  │ (browser) │
        └──────────┘  └──────────┘  └──────────┘
```

| Component | Role |
|-----------|------|
| **Frontend** | React UI (Next.js + Tailwind CSS) served on port 3000 (dev) or bundled in portable |
| **Backend** | Python FastAPI; handles page fetching, storage, diffing, and AI calls |
| **Playwright** | Renders pages in headless Chromium to capture dynamic content |
| **results/** | Local folder with dated snapshots (`page.json`, `files/`) |
| **Supabase** | Optional Postgres DB + object storage for cloud sync |

---

## Supported Attachment Types

WebDelta downloads documents linked from the page:

| Category | Extensions |
|----------|------------|
| PDF | `.pdf` |
| Microsoft Office | `.doc`, `.docx`, `.xls`, `.xlsx`, `.ppt`, `.pptx` |
| OpenDocument | `.odt`, `.ods`, `.odp` |
| Plain text | `.txt`, `.csv`, `.rtf` |
| Archives | `.zip`, `.rar`, `.7z` |

Images and tracking pixels are **not** downloaded.

---

## Running Modes

### Development (macOS / Linux)

```bash
python3 dev.py  # Cursor terminal; Ctrl+C or close the tab to stop
```

- Frontend: `http://localhost:3000`
- Backend: `http://127.0.0.1:8000`

### Windows Portable

Download `WebDelta-windows-x64.zip`, extract, and run `WebDelta.exe`.

- UI + API: `http://127.0.0.1:8765`
- No Python or Node required on the user's machine.

See [[Windows-Portable]] for build instructions.

---

## Delta Detection Pipeline

1. **Text diff** — Line-by-line comparison of page content (`compare_texts`).
2. **Attachment pairing** — Match files by MD5 hash first, then by normalized filename (NFC, case-insensitive).
3. **Ghost filtering** — Drop `page.json` entries whose bytes are missing from `files/`.
4. **Hash diff** — For paired files with different hashes, extract text (docx, pdf, xlsx) and show line diff.
5. **(Optional) Model diff** — Send changed files to LLM for semantic alignment (`same` / `changed` / `left_only` / `right_only`).
6. **(Optional) Explanation** — Generate a short summary via OpenAI or local model.

See [[How-Comparison-Works]] for details.

---

## Environment Variables (`.env`)

| Variable | Purpose |
|----------|---------|
| `RESULTS_DIR` | Default snapshot folder (`results`). The UI can point at another folder. |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Cloud storage (optional) |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | AI explanation (optional) |
| `FILEDIFF_PROVIDER`, `FILEDIFF_MODEL` | Model-mode file comparison (`openai` / `gigachat` / `yandexgpt`) |
| `PLAYWRIGHT_CHANNEL` | Browser channel (`chrome-beta` or empty for bundled Chromium) |

Full list: [[Configuration]]

---

## Contributing

1. Fork the repository.
2. Create a feature branch.
3. Run `./dev.sh` and test your changes.
4. Submit a pull request.

---

## License

MIT

---

_Last updated: November 2026_
