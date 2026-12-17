-- Географічна привʼязка лорда: місце уряду (столиця) — джерело істини для позиції на мапі.
-- tier: 1 — глобальні гравці, 2 — важливі регіональні, 3 — другорядні (на світовому зумі ховаються).

ALTER TABLE map_country
    ADD COLUMN capital TEXT,
    ADD COLUMN lat     NUMERIC,
    ADD COLUMN lon     NUMERIC,
    ADD COLUMN tier    INT NOT NULL DEFAULT 2;

UPDATE map_country m SET capital = v.capital, lat = v.lat, lon = v.lon, tier = v.tier
  FROM (VALUES
    ('USA', 'Washington, D.C.', 38.90, -77.04, 1),
    ('CHN', 'Beijing', 39.90, 116.40, 1),
    ('RUS', 'Moscow', 55.76, 37.62, 1),
    ('UKR', 'Kyiv', 50.45, 30.52, 2),
    ('IND', 'New Delhi', 28.61, 77.21, 2),
    ('GBR', 'London', 51.51, -0.13, 2),
    ('FRA', 'Paris', 48.86, 2.35, 2),
    ('DEU', 'Berlin', 52.52, 13.40, 2),
    ('JPN', 'Tokyo', 35.68, 139.69, 2),
    ('IRN', 'Tehran', 35.69, 51.39, 2),
    ('TUR', 'Ankara', 39.93, 32.86, 2),
    ('ISR', 'Jerusalem', 31.78, 35.22, 2),
    ('PRK', 'Pyongyang', 39.03, 125.75, 2),
    ('SAU', 'Riyadh', 24.71, 46.68, 2),
    ('ITA', 'Rome', 41.90, 12.50, 3),
    ('KOR', 'Seoul', 37.57, 126.98, 3),
    ('PAK', 'Islamabad', 33.69, 73.06, 3),
    ('ARE', 'Abu Dhabi', 24.45, 54.38, 3),
    ('BLR', 'Minsk', 53.90, 27.57, 3)
  ) AS v (id, capital, lat, lon, tier)
 WHERE m.country_id = v.id;
