# Справочник API

[[Home-ru]] · **English:** [[API-Reference]]

Префикс: `/api/pages`, также `/api/storage`, `/api/filediff`.

Параметр **`source`**: `results` (по умолчанию) или `supabase`.

## Источники

| Метод | Путь | Описание |
|-------|------|----------|
| GET | `/api/storage` | Доступные источники данных |
| GET | `/api/filediff` | Список моделей для сверки файлов |

## Страницы

| Метод | Путь | Описание |
|-------|------|----------|
| GET | `/api/pages/list?source=` | Список сайтов / проверок |
| GET | `/api/pages/snapshots?url=&source=` | Версии одного URL |
| GET | `/api/pages/check?url=&source=` | Есть ли сохранённая страница |
| POST | `/api/pages/download` | Скачать страницу → новый снимок |
| POST | `/api/pages/upload` | Загрузка файлов с ПК → новый снимок |
| POST | `/api/pages/compare` | Дельта двух версий |
| DELETE | `/api/pages/{page_id}?source=` | Удалить проверку целиком |
| DELETE | `/api/pages/{page_id}/snapshots` | Удалить одну версию |

### Тело compare (JSON)

```json
{
  "url": "https://example.com/",
  "checkName": "Моя проверка",
  "snapshotId": "2026-11-17/21-50-11",
  "snapshotId2": "2026-11-17/12-57-20",
  "compareEngine": "hash",
  "compareModel": null,
  "locale": "ru",
  "source": "results"
}
```

- `compareEngine`: `hash` | `llm`
- Id локального снимка: `ГГГГ-ММ-ДД/ЧЧ-ММ-СС`

## Авторизация

В portable Windows для API на loopback может требоваться заголовок `X-WebDelta-Token`.

---

[[Configuration-ru]] · [[How-Comparison-Works-ru]]