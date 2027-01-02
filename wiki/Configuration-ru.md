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
| `RESULTS_DIR` | `results` | Снимки по умолчанию: `<сайт>/<дата>/<время>/` |
| `LOG_DIR` | `log` | Журналы по дням |

`results/` и `log/` **не в Git**. Между ПК копируйте вручную.

В интерфейсе слева, под «Сайты», кнопка **Выбрать** открывает системный диалог папки (путь можно и вставить вручную). Список сайтов, версии, вложения, скачивание и загрузка файлов пойдут туда. Выбор сохраняется в `results-dir.json` (не в Git) и перекрывает `RESULTS_DIR`, пока не нажмёте «По умолчанию». Источник «Supabase» в шапке на эту папку не влияет.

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
| `FILEDIFF_PROVIDER` | `openai` | `openai` (LM Studio / OpenAI / DeepSeek), `gigachat` или `yandexgpt` |
| `FILEDIFF_BASE_URL` | `http://127.0.0.1:1234/v1` | URL OpenAI-совместимого API. Для GigaChat/YandexGPT не нужен, если не переопределяете хост |
| `FILEDIFF_MODEL` | пусто | Id модели; если пусто — первая из списка |
| `FILEDIFF_API_KEY` | `lm-studio` | Ключ API. GigaChat: Authorization key. YandexGPT: API-ключ или IAM-токен |
| `FILEDIFF_USAGE_PATH` | `results/filediff-usage.jsonl` | Учёт токенов |
| `FILEDIFF_GIGACHAT_SCOPE` | `GIGACHAT_API_PERS` | Scope OAuth GigaChat (`PERS` / `B2B` / `CORP`) |
| `FILEDIFF_GIGACHAT_CLIENT_ID` | пусто | Если задан, `FILEDIFF_API_KEY` считается Client Secret |
| `FILEDIFF_YANDEX_FOLDER_ID` | пусто | Обязателен для YandexGPT |
| `FILEDIFF_VERIFY_SSL` | `true` | Проверка TLS-сертификата |
| `FILEDIFF_CA_BUNDLE` | пусто | Файл CA (для GigaChat — корневой сертификат НУЦ Минцифры) |

GigaChat (Россия, без VPN):

```env
FILEDIFF_PROVIDER=gigachat
FILEDIFF_API_KEY=<Authorization key>
FILEDIFF_MODEL=GigaChat
FILEDIFF_GIGACHAT_SCOPE=GIGACHAT_API_PERS
```

YandexGPT:

```env
FILEDIFF_PROVIDER=yandexgpt
FILEDIFF_API_KEY=<API-ключ>
FILEDIFF_YANDEX_FOLDER_ID=<id каталога>
FILEDIFF_MODEL=yandexgpt-5-lite
```

DeepSeek (OpenAI-совместимый):

```env
FILEDIFF_PROVIDER=openai
FILEDIFF_BASE_URL=https://api.deepseek.com/v1
FILEDIFF_API_KEY=sk-...
FILEDIFF_MODEL=deepseek-chat
```

## Объяснение дельты (опционально)

| Переменная | Назначение |
|------------|------------|
| `ANALYZER_PROVIDER` | `openai` или `lmstudio` |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | Для OpenAI |
| `POST_ANALYZER_OPENAI_BASE_URL`, `POST_ANALYZER_LLM_MODEL` | Для LM Studio |

---

См. также: [[How-Comparison-Works-ru]] · [[Windows-Portable-ru]]