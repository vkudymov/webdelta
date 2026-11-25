# API Reference

[[Home]] · **Русский:** [[API-Reference-ru]]

Base path: `/api/pages` (plus `/api/storage`, `/api/filediff`).

Most endpoints accept **`source`**: `results` (default) or `supabase`.

## Storage

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/storage` | Available sources (`results`, optional `supabase`) |
| GET | `/api/filediff` | Model list for file compare (LM Studio reachability) |

## Pages

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/pages/list?source=` | List sites / checks |
| GET | `/api/pages/snapshots?url=&source=` | Versions for one URL |
| GET | `/api/pages/check?url=&source=` | Whether a saved page exists |
| POST | `/api/pages/download` | Fetch page + attachments → new snapshot |
| POST | `/api/pages/upload` | Multipart local files → new snapshot |
| POST | `/api/pages/compare` | Diff two snapshots (or snapshot vs live if one id omitted) |
| DELETE | `/api/pages/{page_id}?source=` | Delete entire check |
| DELETE | `/api/pages/{page_id}/snapshots` | Delete one version |

### Compare body (JSON)

```json
{
  "url": "https://example.com/",
  "checkName": "My check",
  "snapshotId": "2026-11-17/21-50-11",
  "snapshotId2": "2026-11-17/12-57-20",
  "compareEngine": "hash",
  "compareModel": null,
  "locale": "ru",
  "source": "results"
}
```

- `compareEngine`: `hash` | `llm`
- Local snapshot ids look like `YYYY-MM-DD/HH-MM-SS`

## Authentication

Portable Windows may require header `X-WebDelta-Token` for loopback API (set in launcher).

---

[[Configuration]] · [[How-Comparison-Works]]