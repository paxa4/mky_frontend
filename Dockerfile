FROM node:22-alpine AS build

# Укажите публичный адрес API при сборке, например https://mku.eduirk.ru.
# Ключ JavaScript API Яндекс.Карт доступен браузеру; секреты backend сюда не передаются.
ARG VITE_API_URL=
ARG VITE_YANDEX_MAPS_API_KEY=
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_YANDEX_MAPS_API_KEY=$VITE_YANDEX_MAPS_API_KEY

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
