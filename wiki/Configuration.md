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
| `RESULTS_DIR` | `results` | Default snapshot root (`<site>/<date>/<time>/`) |
| `LOG_DIR` | `log` | JSONL logs by day (`success.log`, `errors.log`) |

`results/` and `log/` are **not** in Git. Copy them manually between machines if needed.

In the UI, under Sites, **Browse** opens the system folder dialog (you can also paste a path). The site list, versions, attachments, downloads, and uploads then use that tree. The choice is stored in `results-dir.json` (not in Git) and overrides `RESULTS_DIR` until you click Default. The header Supabase source does not use this folder.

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
| `FILEDIFF_PROVIDER` | `openai` | `openai` (LM Studio / OpenAI / DeepSeek), `gigachat`, or `yandexgpt` |
| `FILEDIFF_BASE_URL` | `http://127.0.0.1:1234/v1` | OpenAI-compatible API URL. Ignored for GigaChat/YandexGPT unless you override the host |
| `FILEDIFF_MODEL` | empty | Model id; if empty, first listed model is used |
| `FILEDIFF_API_KEY` | `lm-studio` | API key. GigaChat: Authorization key. YandexGPT: API key or IAM token |
| `FILEDIFF_USAGE_PATH` | `results/filediff-usage.jsonl` | Token usage log |
| `FILEDIFF_GIGACHAT_SCOPE` | `GIGACHAT_API_PERS` | GigaChat OAuth scope (`PERS` / `B2B` / `CORP`) |
| `FILEDIFF_GIGACHAT_CLIENT_ID` | empty | Optional; if set, `FILEDIFF_API_KEY` is treated as Client Secret |
| `FILEDIFF_YANDEX_FOLDER_ID` | empty | Required for YandexGPT (`gpt://<folder>/<model>`) |
| `FILEDIFF_VERIFY_SSL` | `true` | TLS certificate check |
| `FILEDIFF_CA_BUNDLE` | empty | Optional CA file (GigaChat needs the Russian Trusted Root CA) |

GigaChat (Russia, no VPN):

```env
FILEDIFF_PROVIDER=gigachat
FILEDIFF_API_KEY=<Authorization key>
FILEDIFF_MODEL=GigaChat
FILEDIFF_GIGACHAT_SCOPE=GIGACHAT_API_PERS
```

YandexGPT:

```env
FILEDIFF_PROVIDER=yandexgpt
FILEDIFF_API_KEY=<API key>
FILEDIFF_YANDEX_FOLDER_ID=<folder id>
FILEDIFF_MODEL=yandexgpt-5-lite
```

DeepSeek (OpenAI-compatible):

```env
FILEDIFF_PROVIDER=openai
FILEDIFF_BASE_URL=https://api.deepseek.com/v1
FILEDIFF_API_KEY=sk-...
FILEDIFF_MODEL=deepseek-chat
```

## Delta explanation (optional)

| Variable | Purpose |
|----------|---------|
| `ANALYZER_PROVIDER` | `openai` or `lmstudio` |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | When provider is OpenAI |
| `POST_ANALYZER_OPENAI_BASE_URL`, `POST_ANALYZER_LLM_MODEL` | When provider is LM Studio |

---

See also: [[How-Comparison-Works]] · [[Windows-Portable]]