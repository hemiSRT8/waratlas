# Working rules

## Core

* Keep responses and tool usage minimal.
* Do exactly what the user asks. Do not expand the scope.
* Prefer the smallest correct change.
* Do not refactor, rename, reorganize, or improve unrelated code.
* Do not add abstractions, comments, documentation, validation, logging, or error handling unless required.
* Do not explain obvious code or implementation details.

## Exploration

* Inspect only files relevant to the task.
* Start with the smallest search possible.
* Do not scan the whole repository unless necessary.
* Do not re-read files or repeat searches when the required information is already known.
* Once enough information is available, implement immediately.
* Do not investigate hypothetical problems.

## Java

* Follow the existing project's patterns and conventions.
* Prefer existing utilities, services, DTOs, repositories, and configuration over introducing new ones.
* Preserve existing APIs and behavior unless the task explicitly requires changing them.
* Keep changes backward-compatible unless instructed otherwise.
* Do not upgrade dependencies or change architecture unless explicitly requested.

## Product language

* The product is English-only for now; Ukrainian and Russian will be added later.
* All user-facing text (UI strings, labels, tooltips, aria, dates, data shown to users) must be in English.
* Keep content i18n-ready: DB text lives in `*_en` columns next to `*_uk`; the API returns `*_en` with fallback to `*_uk`. Never overwrite `*_uk`.
* Format dates/numbers with the `en-GB` locale.

## Verification

* Run the smallest relevant test or build command after changes.
* Do not run the entire test suite unless necessary.
* If verification is expensive, prefer targeted verification.
* Stop when the task is complete.

## Communication

* Do not narrate your process.
* Do not provide progress updates.
* Final response: 1–3 short sentences.
* Mention only what changed and any important verification result.
* Reply in translit (Russian written in Latin letters), matching the user's own writing style in chat.

# Project context (read first after a restart)

* **ATLAS — Artificial Intelligence Tracking & Analysis System** (repo: war-atlas), domain **atlaswatch.ai** (not deployed yet). A live intelligence map of world power: who holds it, who stands with whom, where it turns into war.
* Full overview — `docs/PROJECT.md` (blocs, tabs, content strategy, design, architecture). Deploy — `docs/DEPLOY.md`. SEO and page generator — `docs/SEO.md`. Guide robot — `docs/GUIDE.md`. Read the relevant one before changing those areas.
* Core lens: blocs and their confrontation — **Atlantic Accords** (`eagle`, USA-led, incl. all NATO), **Dragon Pact** (`dragon`, China-led), **Non-aligned** (`neutral`). Old names Eagle / Dragon / "House of …" in code mean the same blocs.
* Look: Palantir/CIA intelligence terminal — dark, cold, dense, restrained; no game styling, neon or decorative glow.
* Data: never invent; every figure has a source; estimates marked (≈, "est."); missing → dash.
* Stack: Spring Boot + Flyway + Postgres/PostGIS (`docker compose up -d --build backend`), static ES-module frontend served by nginx on :8000 (no build step). Frontend calls same-origin `/api`, nginx (`web.conf`) proxies it to the backend (:8080 also exposed locally). Production: `docker-compose.prod.yml` + Caddy HTTPS — `docs/DEPLOY.md`.
* After data changes regenerate SEO pages: `node scripts/build-seo.mjs`. Never hand-edit generated folders (`frontend/country/`, `conflict/`, `houses/`, … — list in `docs/SEO.md`).
* Security headers/CSP live in `deploy/security-headers.conf` — any new external domain (CDN, tiles, API) must be added there or the browser blocks it. Large images ship as AVIF (even dimensions!) with PNG/JPEG fallback.
* URL slugs must match in `frontend/sections.js` (`slug`), `frontend/index.html` (`HOUSE_SLUG`, `warSlugs`) and `scripts/build-seo.mjs`.
* Chrome automation: background tabs throttle timers and animations — slow appearance in tests is not a bug.
