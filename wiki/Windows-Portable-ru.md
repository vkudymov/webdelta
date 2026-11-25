# Portable Windows

[[Home-ru]] · **English:** [[Windows-Portable]]

Пользователям достаточно **`WebDelta.exe`** — Python и Node не нужны.

## Сборка (только на Windows)

```powershell
powershell -ExecutionPolicy Bypass -File packaging/windows/build.ps1
```

Либо workflow **Windows portable** в GitHub Actions → `dist/WebDelta-windows-x64.zip`.

Node и Python нужны **только на машине сборки**.

## Установка

1. Распаковать zip **целиком** в пустую папку (`runtime/`, `frontend/out/`, `.playwright-browsers/`, `.env`).
2. Запустить `WebDelta.exe`.
3. Откроется **http://127.0.0.1:8765/** (или следующий свободный порт).
4. **Закройте окно консоли**, чтобы остановить программу.

Снимки — в `results/` рядом с exe.

## Отличия от dev на Mac

| | Разработка | Portable |
|---|------------|----------|
| UI + API | :3000 и :8000 | Один порт ~8765 |
| Playwright | Часто Chrome Beta | Встроенный Chromium |
| LM Studio | Отдельно | Тоже нужен для режима **Модель** |

## Типичные сбои

- Нет `runtime/python.exe` — архив распакован не полностью.
- Не скачивается страница — антивирус; проверьте `.playwright-browsers/`.
- «Модель» неактивна — LM Studio на этом ПК и `FILEDIFF_*` в `.env`.

---

[[Getting-Started-ru]] · [[Troubleshooting-ru]]