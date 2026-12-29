# 2WW.BY — классифайд v16

Next.js 16 App Router · PostgreSQL 16 · Drizzle ORM · TypeScript · Leaflet/OSM · PWA.

## Запуск

1. Скопируйте `.env` и задайте одну и ту же базу в `DATABASE_URL` и `drizzle.config.json`.
2. Установите зависимости: `npm install`.
3. Примените схему: `npx drizzle-kit push`.
4. Примените разрешённые функциональные индексы и CHECK: `psql "$DATABASE_URL" -f drizzle/0001_functional_indexes.sql`.
5. Наполните реестры (upsert, безопасно повторять):

```bash
SUPERADMIN_EMAIL=admin@2ww.by SUPERADMIN_PASSWORD=demo123 npx tsx src/db/seed.ts
```

Локальная приёмка: супер-админ `admin@2ww.by / demo123` (обязательная смена при первом входе), продавец `seller@2ww.by / user123`, покупатель `buyer@2ww.by / user123`. Промокод `BREST10` создаётся сидером.

```bash
npm run build
npm run start
```

Health-check: `GET /api/health` (`select 1`). Витрина при пустой базе запускает идемпотентный bootstrap-сидер; при недоступной базе города и категории берутся из `src/db/seed-data.ts`.

## Cron и уведомления

Одна джоба cron-job.org каждые 15 минут:

```bash
curl -X POST -H "X-Cron-Token: $CRON_TOKEN" https://2ww.by/api/cron/tick
```

Шаги: письма по диалогам, saved searches с серией 1ч/2ч, lifecycle, unpaid removal; раз в сутки — `seo_pages` и `market_stats`. Повторный вызов безопасен благодаря WHERE-условиям и маркерам. Email не имитируется: для реальной доставки задайте `email_enabled=true` и `MAIL_WEBHOOK_URL` (+ опционально `MAIL_WEBHOOK_TOKEN`). Без webhook API честно сообщает, что доставка не настроена.

Web Push: сгенерируйте VAPID keys (`npx web-push generate-vapid-keys`), задайте `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`. Подписка включается в кабинете → «Оповещения». Без ключей кнопка объясняет конфигурацию, ложной отправки нет.

## Карта, фото, платежи

Leaflet + OpenStreetMap работает без ключа. При `show_exact=false` offset 100–300 м вычисляется один раз. Фото сжимаются на клиенте в WebP и проверяются по MIME/размеру в `/api/upload`; в production каталог `public/uploads` должен быть доступен на запись или заменён объектным хранилищем.

Платёжный сценарий: услуга → заявка → необязательный промокод → QR данных заявки (не банковский QR) → номер квитанции → подтверждение админом → активация. Возврат доступен только супер-админу. Внешний банковский API не подключён и не симулируется.

## Резервные копии

Ежедневно и перед миграцией:

```bash
pg_dump "$DATABASE_URL" > "backup-$(date +%F-%H%M).sql"
```

Node.js должен поддерживаться Next.js 16 (рекомендуется Node 22+). PWA и Web Push требуют HTTPS. Для Studio Vision заранее проверьте Node, persistent storage и внешний cron.
