# Frontend MKY / EduIrk

React/Vite frontend проекта MKY / EduIrk: публичные страницы, административные интерфейсы, редактор статей, генератор грамот и чат-бот, подключённый к backend.

## Рабочий сервер и Docker

Собственные адрес API, ключ Яндекс.Карт, Docker-сборка и проверка Nginx описаны
в [DEPLOYMENT.md](DEPLOYMENT.md). Ключи GigaChat и SMTP настраиваются в backend.

## Локальный запуск

Запустите backend на http://localhost:8000. Скопируйте [.env.example](.env.example)
в `.env.local` и задайте адрес API. Затем при остановленном Vite выполните:

```bash
npm ci
npm run dev
```

Frontend доступен на http://localhost:5173. Если изменён package-lock.json,
после git pull повторите npm ci перед запуском.

## Тестовые Пользователи

При запущенном backend с `ENABLE_DEV_TEST_USERS=true` доступны:

- `admin@mky.test` / `admin123`
- `methodist@mky.test` / `methodist123`
- `domu@mky.test` / `domu123`
- `operator@mky.test` / `operator123`
- `user@mky.test` / `user123`

## Проверки

```bash
npm run build
npx eslint src
node scripts/auth.test.mjs
```

Чат-бот обращается к backend /assistant/. Для его ответов нужны настройки GigaChat, индекс и доступные модели на backend.
