# Вихідні файли (не публікуються)

Оригінали, з яких зроблено картинки сайту. Лежать поза `frontend/`, тож nginx їх не віддає.

| Файл | Що це | Що з нього зроблено |
|---|---|---|
| `atlas-logo-original.png` | логотип 1154×282 | `frontend/assets/atlas-logo-624.png`, `atlas-logo.avif` |
| `favicon-source.jpg` | джерело іконки | `frontend/assets/favicon.png`, `apple-touch-icon.png` |
| `guide.jpg` | кадр робота (Luma AI) | вирізаний фон → `guide.png` → `guide-body` + `guide-arm` (PNG і AVIF) |
| `guide.png` | робот без фону, цілий | розрізаний на тіло й руку |
| `guide.mp4` | idle-відео робота з водяним знаком Luma AI | не використовується — потрібна версія без знака |

Заставка `frontend/assets/splash.jpg` лишилась у `frontend/` — це запасний варіант для браузерів без AVIF.
