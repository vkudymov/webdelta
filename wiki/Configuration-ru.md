# Настройка (.env)

[[Home-ru]] · **English:** [[Configuration]]

Скопируйте шаблон и отредактируйте рядом с приложением (корень репозитория или папка с `WebDelta.exe`):

```bash
cp .env.example .env
```

## Сервер

| Переменная | По умолчанию | Назначение |
|------------|--------------|------------|
| `HOST` | `127.0.0.1` | Адрес привязки API |
| `PORT` | `8000` (dev) / `8765` (portable) | Порт API |
| `CORS_ORIGINS` | `http://localhost:3000` | Origin браузера в dev |
| `NEXT_PUBLIC_API_URL` | `http://127.0.0.1:8000` | Куда ходит frontend (на portable — пусто или `same-origin`) |

## Локальные данные

| Переменная | По умолчанию | Назначение |
|------------|--------------|------------|
| `RESULTS_DIR` | `results` | Снимки: `<сайт>/<дата>/<время>/` |
| `LOG_DIR` | `log` | Журналы по дням |

`results/` и `log/` **не в Git**. Между ПК копируйте вручную.

## Supabase (опционально)

| Переменная | Назначение |
|------------|------------|
| `SUPABASE_URL` | URL проекта |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role (только сервер) |
| `SUPABASE_ATTACHMENTS_BUCKET` | Имя бакета |

Схема: `backend/supabase/schema.sql`.

Без ключей в шапке доступен только источник **Файлы**.

## Playwright

| Переменная | По умолчанию | Назначение |
|------------|--------------|------------|
| `PLAYWRIGHT_HEADLESS` | `true` | Браузер без окна |
| `PLAYWRIGHT_CHANNEL` | `chrome-beta` в dev | Канал Chrome; **пусто** — встроенный Chromium |

В portable Windows оставьте `PLAYWRIGHT_CHANNEL` пустым.

## Сверка файлов — режим «Модель»

| Переменная | По умолчанию | Назначение |
|------------|--------------|------------|
| `FILEDIFF_BASE_URL` | `http://127.0.0.1:1234/v1` | LM Studio или совместимый API |
| `FILEDIFF_MODEL` | пусто | Id модели; если пусто — первая из списка |
| `FILEDIFF_API_KEY` | `lm-studio` | Ключ API |
| `FILEDIFF_USAGE_PATH` | `results/filediff-usage.jsonl` | Учёт токенов |

## Объяснение дельты (опционально)

| Переменная | Назначение |
|------------|------------|
| `ANALYZER_PROVIDER` | `openai` или `lmstudio` |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | Для OpenAI |
| `POST_ANALYZER_OPENAI_BASE_URL`, `POST_ANALYZER_LLM_MODEL` | Для LM Studio |

---

См. также: [[How-Comparison-Works-ru]] · [[Windows-Portable-ru]]