# ВебДельта (WebDelta)

Инструмент для отслеживания изменений на веб-страницах.

A tool for tracking changes on web pages.

## Функциональность / Features

- **Скачать страницу / Download page**: Сохраняет текст страницы и вложения
- **Показать дельту / Show Delta**: Сравнивает две выбранные версии из списка и показывает различия с подсветкой
- В шапке выбирается способ сверки файлов: **Хеш** (как раньше, по байтам и номеру строки) или **Модель**. Модель ищет соответствующий фрагмент даже если выше вставили текст, и отдельно решает, изменился ли смысл. Провайдер задаётся `FILEDIFF_PROVIDER`: `openai` (LM Studio / OpenAI / DeepSeek), `gigachat` или `yandexgpt`. Учёт токенов пишется в `FILEDIFF_USAGE_PATH`.

## Хранение / Storage

- Снимки страниц **всегда** пишутся в папку `results/<сайт>/<дата>/<время>/` (`page.json`, вложения, `error.json`). Каталог `results/` **не хранится в Git** (`.gitignore`); это только локальные данные.
- Текст страницы лежит в `page.json` (`content`). В `files/` сохраняются только документы по ссылкам: PDF, Word, Excel, PowerPoint, ODF, CSV, RTF, TXT и архивы. Картинки и пиксели счётчиков не скачиваются.
- **Supabase** опционален: если в `.env` заданы `SUPABASE_URL` и `SUPABASE_SERVICE_ROLE_KEY`, те же данные дополнительно пишутся в облачную БД.
- Без ключей Supabase приложение работает только с файлами.
- В шапке рядом с языком выбирается, **откуда читать** данные: **Файлы** или **Supabase**.

## Технический стек / Tech Stack

- **Frontend**: Next.js + Tailwind CSS
- **Backend**: Python + FastAPI
- **Web reading**: Playwright (rendered DOM)
- **Storage**: local `results/` + optional Supabase (Postgres)
- **AI**: OpenAI SDK — короткое объяснение дельты (опционально)

## Запуск разработки / Dev

В консоли Cursor, из корня проекта:

```bash
python3 dev.py
```

Поднимает worker (API) и frontend в этой же консоли. Закройте вкладку терминала или нажмите Ctrl+C — остановятся оба.

- Frontend: http://localhost:3000
- Worker / API: http://127.0.0.1:8000

Отдельные окна macOS Terminal: `./dev.sh` или `run.py`.

## Portable Windows

Сборка для Windows — отдельная папка с `WebDelta.exe`. Python и Node на компьютере пользователя не нужны. Разработка на Mac (`./dev.sh`, `run`, `run.py`) не меняется: по-прежнему Next на порту 3000 и API на порту 8000.

Собрать архив можно только на Windows (нужны Node.js и Python 3.12 — они нужны сборке, не пользователю):

```powershell
powershell -ExecutionPolicy Bypass -File packaging/windows/build.ps1
```

Либо GitHub Actions: workflow `Windows portable` (вручную или по тегу `v*`). Артефакт: `dist/WebDelta-windows-x64.zip`.

Распакуйте zip в пустую папку и запустите `WebDelta.exe`. В папке лежат `runtime/`, `frontend/out/`, `.playwright-browsers/` и `.env`. Интерфейс и API открываются вместе на `http://127.0.0.1:8765/` (порт из `.env`, если занят — следующий свободный). Проверка WebLLM в браузере: `http://127.0.0.1:8765/webllm-test` или кнопка **WebLLM** в шапке. Закройте окно консоли, чтобы остановить приложение. Снимки пишутся в `results/` рядом с exe. Режим «Модель» по-прежнему требует отдельно запущенный LM Studio. В portable-шаблоне `PLAYWRIGHT_CHANNEL` пустой: используется Chromium из папки, а не Chrome Beta.

The Windows package is a folder with `WebDelta.exe`. End users do not install Python or Node. Mac dev scripts stay as they are. Build the zip on Windows with `packaging/windows/build.ps1`, or via the `Windows portable` GitHub Actions workflow. Unzip into an empty folder and start `WebDelta.exe` (`http://127.0.0.1:8765/`). Close the console window to stop it.

## Переменные окружения / Environment

Скопируйте пример и заполните нужные значения:

```bash
cp .env.example .env
```

Локальные снимки сохраняются в `RESULTS_DIR` (по умолчанию `results/`). В интерфейсе слева можно выбрать другую папку — сайты, версии и вложения читаются и пишутся оттуда. Ключи Supabase нужны только если хотите читать и писать в облако.

## Supabase schema

SQL схема лежит в `backend/supabase/schema.sql`. Её можно выполнить в Supabase SQL Editor (service role).

## API Endpoints

- `GET /api/storage` — доступные источники (`results`, опционально `supabase`) и текущая папка снимков
- `PUT /api/storage/results-dir` — выбрать локальную папку снимков (`{"path": "..."}`)
- `POST /api/storage/results-dir/browse` — системный диалог выбора папки
- `GET /api/pages/check?url=<url>&source=` — проверить наличие сохранённой страницы
- `POST /api/pages/download` — скачать и сохранить страницу
- `POST /api/pages/compare` — сравнить текущую версию с сохранённой (в ответе может быть `explanation`)
- `GET /api/pages/list?source=` — список сайтов
- `DELETE /api/pages/{id}?source=` — удалить сайт

Параметр `source` — `results` или `supabase`.

## Структура проекта / Project Structure

```
webdelta/
├── backend/
│   ├── app/                  # FastAPI + Playwright + storage layer + agent
│   ├── requirements.txt
│   └── supabase/
│       └── schema.sql
├── frontend/
│   ├── src/                  # Next.js App Router UI
│   └── package.json
├── results/                  # локальные снимки страниц
└── README.md
```

## Wiki / Документация

Тексты для [GitHub Wiki](https://github.com/vkudymov/webdelta/wiki) лежат в папке [`wiki/`](wiki/). См. [`wiki/README.md`](wiki/README.md).

После первого сохранения страницы в Wiki на GitHub:

```bash
./wiki/publish-to-github.sh
```

## Локализация / Localization

Интерфейс поддерживает два языка:
- Русский (по умолчанию)
- English

Переключение языка доступно в шапке приложения.
