# ATLAS (war-atlas)

Жива мапа світової сили: блоки Atlantic Accords і Dragon Pact, лідери, війни, армії, гроші й ядерні арсенали — кожне число з джерелом.
Домен: https://atlaswatch.ai. Про проєкт, стратегію й технічні нюанси — [docs/PROJECT.md](docs/PROJECT.md).

## Що тут є

```
war-atlas/
├── docker-compose.yml     база (Postgres + PostGIS), бекенд, nginx для фронту
├── .env.example           скопіювати в .env
├── docker-compose.prod.yml  прод: Caddy (HTTPS), закриті внутрішні порти
├── deploy/Caddyfile       HTTPS і www-редирект для atlaswatch.ai
├── web.conf               nginx фронту: статика + проксі /api
├── backend/               Java 25, Spring Boot, Flyway
│   └── src/main/resources/db/migration/   схема й дані: V1…V55, кожна зміна — новий файл
├── frontend/              мапа (index.html + модулі вкладок) і згенеровані SEO-сторінки
├── scripts/               build-seo.mjs, скрипти портретів і World Bank
├── media/                 вихідні файли картинок (не публікуються)
└── docs/                  PROJECT.md, SEO.md, GUIDE.md
```

## Запуск (потрібен тільки Docker Desktop)

```bash
cp .env.example .env          # і поміняй паролі
docker compose up --build
```

Перший запуск збирає бекенд всередині контейнера, це кілька хвилин. Далі:

- http://localhost:8000: мапа (API тут же: http://localhost:8000/api/…)
- http://localhost:8080/api/world: світ на сьогодні
- http://localhost:8080/api/world?at=2022-02-23: світ за день до вторгнення: немає війни, немає «дружби без меж»
- http://localhost:8080/api/world?at=2026-02-27: Хаменеї ще лорд Ірану, з 28.02 вже ні
- http://localhost:8080/api/metrics/rus.refinery_runs: переробка Росії: 5,6 (2021) і 3,6 (07.2026)

Після змін у бекенді: `docker compose up -d --build backend`. Після зміни даних — оновити сторінки для пошуку:
`node scripts/build-seo.mjs` (бекенд має бути запущений).

## Документація

- [docs/PROJECT.md](docs/PROJECT.md): що за проєкт, блоки, вкладки, контентна стратегія, дизайн, архітектура, нюанси деплою
- [docs/DEPLOY.md](docs/DEPLOY.md): деплой на atlaswatch.ai (Docker + Caddy з HTTPS), оновлення, бекап
- [docs/SEO.md](docs/SEO.md): SEO-сторінки, генератор `scripts/build-seo.mjs`, адреси мапи (`?country=…`), що зробити після деплою
- [docs/GUIDE.md](docs/GUIDE.md): гід-робот Atlas: поведінка, тур, підказки вкладок
- [CREDITS.md](CREDITS.md): ліцензії портретів

## Розробка в IntelliJ

1. `docker compose up -d db`: тільки база
2. Відкрити `backend/build.gradle` як проєкт
3. Запустити `WarAtlasApplication`. Налаштування за замовчуванням дивляться на localhost

## Правила

- Схема бази тільки міграціями Flyway. Нову зміну додаємо новим файлом `V…__...sql`, старі не редагуємо
- Налаштування тільки через змінні оточення, без паролів у коді
- Кожне число і подія мають джерело. Джерела tier=2 (Wikipedia) перед публікацією замінити на первинні
- Інтерфейс лише англійською; тексти в базі — `*_en` поруч із `*_uk`, `*_uk` не перезаписуємо
- Нічого про позиції ЗСУ, влучання по Україні і роботу ППО (ст. 114-2 ККУ)

## Відомі TODO

- Сховище файлів (S3) поки не підключене. MinIO більше не публікує образи в Docker Hub, локально візьмемо іншу S3-сумісну заміну, коли дійде до архіву джерел
- Ролі лордів і частина знамен без `source_id`
- Spring Boot 3.5.5: перевірити останню 3.5.x на start.spring.io
- postgis/postgis йде під amd64, на Apple Silicon через емуляцію. Для ARM-сервера взяти мультиарх образ
- `media/guide.mp4` з водяним знаком Luma AI — потрібна версія без нього для анімації робота
