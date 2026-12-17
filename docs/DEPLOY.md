# Деплой на atlaswatch.ai

Схема однакова локально й на сервері: браузер ходить лише на один домен; nginx (`web`) віддає фронт і проксує `/api` у бекенд.
На проді перед ним стоїть Caddy — він сам отримує й оновлює HTTPS-сертифікат.

```
локально:  браузер → :8000 nginx (web) ─┬─ статичні файли ./frontend
                                        └─ /api → backend:8080 → db
прод:      браузер → :443 Caddy (HTTPS) → nginx (web) → те саме
```

Назовні на проді відкриті лише 80/443 (Caddy). База, бекенд і nginx — тільки всередині docker-мережі
(`docker-compose.prod.yml` прибирає їхні порти).

## Що потрібно

- VPS з Docker (amd64; для ARM див. коментар про образ PostGIS у `docker-compose.yml`), від 2 ГБ RAM.
- DNS: записи **A** (і AAAA, якщо є IPv6) для `atlaswatch.ai` і `www.atlaswatch.ai` → IP сервера.
- Відкриті порти 80 і 443.
- Node 18+ на сервері — лише щоб генерувати SEO-сторінки (або генерувати локально й заливати разом із кодом).

## Перший запуск

```bash
git clone … war-atlas && cd war-atlas
cp .env.example .env            # сильні паролі для бази
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

Перший запуск: збірка бекенду кілька хвилин, Flyway накатує всі міграції, Caddy отримує сертифікат (потрібні вже налаштовані DNS).
Перевірка: `https://atlaswatch.ai` відкривається, `https://atlaswatch.ai/api/world` віддає JSON, `http://` і `www.` перекидає на `https://atlaswatch.ai`.

Потім сторінки для пошуку:

```bash
ATLAS_API=https://atlaswatch.ai/api node scripts/build-seo.mjs
```

І після цього — кроки з [SEO.md](SEO.md#після-деплою-на-atlaswatchai) (Search Console, Bing, перевірка прев'ю).

## Оновлення

```bash
git pull
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build   # бекенд + нові міграції
ATLAS_API=https://atlaswatch.ai/api node scripts/build-seo.mjs                   # якщо мінялися дані
```

Фронт — звичайні файли з `./frontend`, nginx віддає їх одразу після `git pull` (код і дані з `no-cache`, тож браузери підхоплять нове).
Картинки кешуються на день — нову картинку кладемо під новим ім'ям.

## Корисне

- Логи: `docker compose -f docker-compose.yml -f docker-compose.prod.yml logs -f backend` (або `web`, `caddy`).
- Бекап бази: `docker compose exec db pg_dump -U $POSTGRES_USER $POSTGRES_DB > backup.sql`.
- Локально нічого не змінилось: `docker compose up -d`, сайт на http://localhost:8000, API також напряму на http://localhost:8080/api.

## Файли

| Файл | Що робить |
|---|---|
| `docker-compose.yml` | db, backend, web — для локальної роботи (порти 5433, 8080, 8000) |
| `docker-compose.prod.yml` | додає Caddy, ховає порти db/backend/web, `restart: unless-stopped`, CORS лише для atlaswatch.ai |
| `deploy/Caddyfile` | HTTPS, редирект www → без www, безпечні заголовки, стиснення |
| `web.conf` | nginx: проксі `/api` з лімітом запитів, кеш, gzip, редирект без слеша, 404 |
| `deploy/security-headers.conf` | CSP і заголовки безпеки (для nginx локально й на проді); HSTS — у Caddyfile |
