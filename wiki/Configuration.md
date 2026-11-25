# Configuration

[[Home]] · **Русский:** [[Configuration-ru]]

Copy the template and edit values next to the app (repo root, or next to `WebDelta.exe` on portable):

```bash
cp .env.example .env
```

## Server

| Variable | Default | Purpose |
|----------|---------|---------|
| `HOST` | `127.0.0.1` | Bind address |
| `PORT` | `8000` (dev) / `8765` (portable) | API port |
| `CORS_ORIGINS` | `http://localhost:3000` | Allowed browser origin in dev |
| `NEXT_PUBLIC_API_URL` | `http://127.0.0.1:8000` | Frontend → API (empty / `same-origin` on portable) |

## Local data

| Variable | Default | Purpose |
|----------|---------|---------|
| `RESULTS_DIR` | `results` | Snapshot root (`<site>/<date>/<time>/`) |
| `LOG_DIR` | `log` | JSONL logs by day (`success.log`, `errors.log`) |

`results/` and `log/` are **not** in Git. Copy them manually between machines if needed.

## Supabase (optional)

| Variable | Purpose |
|----------|---------|
| `SUPABASE_URL` | Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role (server only) |
| `SUPABASE_ATTACHMENTS_BUCKET` | Storage bucket name |

Schema: `backend/supabase/schema.sql` (run in SQL Editor).

Without keys, use **Files** source in the header only.

## Playwright

| Variable | Default | Purpose |
|----------|---------|---------|
| `PLAYWRIGHT_HEADLESS` | `true` | Headless browser |
| `PLAYWRIGHT_CHANNEL` | `chrome-beta` (dev) | Installed Chrome channel; **empty** = bundled Chromium |

Portable Windows ships with Chromium; keep `PLAYWRIGHT_CHANNEL` empty.

## File compare — Model mode

| Variable | Default | Purpose |
|----------|---------|---------|
| `FILEDIFF_BASE_URL` | `http://127.0.0.1:1234/v1` | LM Studio or OpenAI-compatible API |
| `FILEDIFF_MODEL` | empty | Model id; if empty, first listed model is used |
| `FILEDIFF_API_KEY` | `lm-studio` | API key (LM Studio accepts any non-empty string) |
| `FILEDIFF_USAGE_PATH` | `results/filediff-usage.jsonl` | Token usage log |

## Delta explanation (optional)

| Variable | Purpose |
|----------|---------|
| `ANALYZER_PROVIDER` | `openai` or `lmstudio` |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | When provider is OpenAI |
| `POST_ANALYZER_OPENAI_BASE_URL`, `POST_ANALYZER_LLM_MODEL` | When provider is LM Studio |

---

See also: [[How-Comparison-Works]] · [[Windows-Portable]]