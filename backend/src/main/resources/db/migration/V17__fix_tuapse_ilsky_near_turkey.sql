-- V16 розвела НПЗ від будинків/один від одного, але не рахувала близькість
-- САМЕ до TUR/IRN — Туапсе й Ільський (Краснодарський край, реально близько
-- до Туреччини) опинились в 62-84px від герба Туреччини: візуально читалось
-- як «НПЗ в Туреччині». Перерахунок цього разу явно максимізує відстань до
-- TUR/IRN (перевірено point-in-polygon по тому самому countries.geojson,
-- не лише по анкерах домів) — тепер 100+ px від обох.
UPDATE event SET geom = ST_SetSRID(ST_MakePoint(59.947, 50.800), 4326)::geography WHERE title_uk = 'Шесхарис: 9 днів без відвантажень';
UPDATE event SET geom = ST_SetSRID(ST_MakePoint(47.413, 43.005), 4326)::geography WHERE title_uk = 'Удар по Туапсинському НПЗ';
UPDATE event SET geom = ST_SetSRID(ST_MakePoint(59.896, 54.573), 4326)::geography WHERE title_uk = 'Удар по Ільському НПЗ';
