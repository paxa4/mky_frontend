# Настройки frontend для рабочего сервера

Инструкция предназначена сотруднику, обслуживающему сервер. Backend-настройки
GigaChat, SMTP и БД описаны в
[инструкции backend](https://github.com/paxa4/mky_backend/blob/main/DEPLOYMENT.md).

## Значения, которые нужно заменить своими

| Переменная | Назначение |
|---|---|
| `VITE_API_URL` | Публичный адрес API. При проксировании через сайт: `https://mku.eduirk.ru`. Укажите адрес своего рабочего сайта или отдельного API |
| `VITE_YANDEX_MAPS_API_KEY` | Ключ **JavaScript API Яндекс.Карт** организации, которая обслуживает сайт |

В этой версии пустой `VITE_API_URL` приводит к использованию старого адреса
Render. Задавайте адрес явно при сборке.

Ключ JavaScript API карт виден посетителю в браузере. В кабинете Яндекса
настройте разрешённый домен своего сайта. Секреты GigaChat, SMTP, БД и
Yandex Cloud Object Storage в frontend не добавляют: все `VITE_*` встраиваются
в публичный JavaScript.

## Docker-сборка

Пример команды из каталога frontend; замените адрес и значение ключа:

```bash
docker build \
  --build-arg VITE_API_URL=https://mku.eduirk.ru \
  --build-arg VITE_YANDEX_MAPS_API_KEY=YOUR_YANDEX_MAPS_JAVASCRIPT_KEY \
  -t mky-frontend .
```

После сборки пересоздайте frontend-контейнер своим обычным способом запуска.
Один `docker restart` продолжит использовать старый образ.

Если frontend собирается в собственном Compose, передайте параметры через `build.args`:

```yaml
services:
  frontend:
    build:
      context: ./front
      args:
        VITE_API_URL: ${VITE_API_URL}
        VITE_YANDEX_MAPS_API_KEY: ${VITE_YANDEX_MAPS_API_KEY}
```

Это фрагмент для включения в существующий Compose, а не полный файл запуска.
Имена сервиса и каталогов замените на свои. Compose берёт переменные из своего
окружения/`.env` рядом с Compose-файлом, а не автоматически из `front/.env.local`.
При таком способе обновление выглядит так:

```bash
git pull --ff-only origin main
docker compose build frontend
docker compose up -d --no-deps frontend
```

Эти команды применимы, если ваш сервис действительно называется `frontend`.
Список сервисов показывает `docker compose config --services`.

Backend использует отдельный `.env`; изменение его значений не пересобирает
frontend. При изменении адреса API или ключа карт **повторите сборку frontend**.
Локальные `.env*` исключены из Docker-контекста: личные настройки разработчика
не подменяют переданные серверные параметры.

## Nginx и сеть

Включённый nginx.conf отправляет запросы на `app:8000`, включая `/health`.
Это имя backend-сервиса в исходном Compose backend-репозитория.
Frontend и backend должны быть в общей Docker-сети, где имя `app` разрешается
в backend. При другом имени согласуйте все `proxy_pass` с серверной конфигурацией.

Для проверки в уже работающей конфигурации:

```bash
docker compose exec frontend nginx -t
curl -fsS https://mku.eduirk.ru/health
```

Если внешний Nginx обслуживает HTTPS перед контейнером frontend, обновляйте
его конфигурацию только при изменениях именно в этом внешнем конфиге.
Новый образ frontend сам содержит обновлённый внутренний nginx.conf.

## Проверка

1. Откройте сайт и обновите страницу с очисткой кеша.
2. В запросах браузера API должен иметь правильный публичный адрес, без старого
   Render и `localhost`.
3. Проверьте вход, реальные данные дашборда и скачивание выданной грамоты.
4. В «Практики → Карта» проверьте интерактивные маркеры, информацию о практике
   и переход к карточке. Простой iframe карты на главной может открываться
   без API-ключа и не подтверждает работоспособность всех маркеров каталога.

## Локальный запуск

Скопируйте [.env.example](.env.example) в `.env.local`, заполните нужные значения:

```ini
VITE_API_URL=http://localhost:8000
VITE_YANDEX_MAPS_API_KEY=YOUR_YANDEX_MAPS_JAVASCRIPT_KEY
```

При остановленном Vite выполните:

```bash
npm ci
npm run dev
```

Для frontend-тестов текущие зависимости требуют Node.js 22 начиная с 22.22.2
либо Node.js 24 начиная с 24.15.0. Локальные файлы с действующими ключами в Git
не добавляйте; в репозитории остаётся только пустой пример.
