# Getting Started

[[Home]] · **Русский:** [[Getting-Started-ru]]

## Prerequisites (development)

| Requirement | Notes |
|-------------|--------|
| macOS or Linux | Windows dev: run backend/frontend manually (see README) |
| Python 3.12+ | `python3 dev.py` creates `.venv` automatically |
| Node.js + npm | For the Next.js frontend |
| Chrome Beta (optional) | Only if `PLAYWRIGHT_CHANNEL=chrome-beta` in `.env` |

## First-time setup

```bash
git clone <your-repo-url> webdelta
cd webdelta
cp .env.example .env
python3 dev.py
```

The script installs dependencies and Playwright Chromium, then starts the worker and frontend in this terminal. Close the terminal tab (or press Ctrl+C) to stop both.

Open the UI: **http://localhost:3000**  
API: **http://127.0.0.1:8000**

## First snapshot

1. Enter a **check name** (left list label) or leave empty to use the page title.
2. Paste the full page URL (`https://…`).
3. Click **Download page**.
4. Wait for the success notice and attachment count.
5. The site appears in the left list with date, time, and file count.

## Second snapshot (compare later)

Each download creates a **new** version; old ones are kept.

- Download again from the same URL, or  
- Use the **upload** icon on the site card to add a version from local files (badge **Local**).

You need **at least two versions** of the same site to compare.

## Compare two versions

1. In the header, choose **Hash** or **Model** (if available).
2. Expand the site and check **two** versions (labels 1 and 2).
3. Click **Show Delta**.

## Stop dev servers

Close both Terminal windows or press **Ctrl+C** in each (backend :8000 and frontend :3000).

---

Next: [[Configuration]] · [[How-Comparison-Works]]