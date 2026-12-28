# How Comparison Works

[[Home]] · **Русский:** [[How-Comparison-Works-ru]]

When you click **Show Delta**, the backend runs `POST /api/pages/compare` and builds a structured diff.

## Page text

- Stored in each snapshot’s `page.json` field `content`.
- Compared **line by line** (`backend/app/diffing.py`, `compare_texts`).
- UI shows added / removed / changed lines.

## Attachments (always, “Hash” path)

Custom logic in `backend/app/routes_pages.py` (`_diff_snapshots`):

1. **Ghost filter** — drop `page.json` rows whose file is missing under `files/` for that version.
2. **Pairing** — match attachments by **MD5 hash** first, then by **normalized filename** (NFC, case-insensitive, storage prefix stripped).
3. **Classify** — added / removed / unchanged (same hash) / modified (different hash).
4. **Disk merge** — scan `files/` so “missing in version N” counts match real files on disk.
5. **Text extract** — for modified docs (docx, pdf, xlsx, …), extract text and run line diff (`document_text.py`).

No external library for pairing — Python `hashlib`, `unicodedata`, project code.

## Hash vs Model (header)

| Mode | `compareEngine` | What changes |
|------|-----------------|--------------|
| **Hash** | `hash` (default) | Steps above only |
| **Model** | `llm` | After step 5, changed files go through **`filediff_llm`**: paragraph alignment + LLM labels `same` / `changed` / `left_only` / `right_only` (handles text shifted by insertions above) |

Model needs LM Studio (or compatible API) — see [[Configuration]].

## Optional explanation block

If configured (`OPENAI_API_KEY` or LM Studio analyzer), a separate LLM writes short bullet points in `explanation`. Does **not** change counts — cosmetic summary only.

## Snapshot layout

```
results/<check-name-or-url>/YYYY-MM-DD/HH-MM-SS/
  page.json      # content, attachments metadata
  files/         # downloaded documents
```

---

[[API-Reference]] · [[Troubleshooting]]