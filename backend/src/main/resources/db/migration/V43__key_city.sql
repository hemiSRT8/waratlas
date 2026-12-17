-- Ключові міста країни для досьє: населення (з джерелом), роль, координати.
-- Україна — оцінка Держстату на 1.01.2022 (останні офіційні дані до повномасштабного вторгнення).
CREATE TABLE key_city (
    country_id TEXT    NOT NULL,
    name_en    TEXT    NOT NULL,
    name_uk    TEXT,
    population NUMERIC NOT NULL,
    role_en    TEXT,
    role_uk    TEXT,
    capital    BOOLEAN NOT NULL DEFAULT FALSE,
    lat        NUMERIC NOT NULL,
    lon        NUMERIC NOT NULL,
    source_id  BIGINT REFERENCES source (id),
    PRIMARY KEY (country_id, name_en)
);

INSERT INTO source (url, publisher, title, tier) VALUES
    ('https://en.wikipedia.org/wiki/List_of_cities_in_Ukraine', 'Wikipedia (State Statistics Service of Ukraine, 1 Jan 2022)', 'List of cities in Ukraine', 2)
ON CONFLICT (url) DO NOTHING;

INSERT INTO key_city (country_id, name_en, name_uk, population, role_en, role_uk, capital, lat, lon, source_id)
SELECT 'UKR', v.n, v.nu, v.p, v.r, v.ru, v.c, v.lat, v.lon, s.id
  FROM (VALUES
    ('Kyiv',    'Київ',    2952301, 'Capital',    'Столиця',       TRUE,  50.450, 30.523),
    ('Kharkiv', 'Харків',  1421125, 'Industrial', 'Промисловий',   FALSE, 49.994, 36.231),
    ('Odesa',   'Одеса',   1010537, 'Port',       'Порт',          FALSE, 46.482, 30.723),
    ('Dnipro',  'Дніпро',   968502, 'Industrial', 'Промисловий',   FALSE, 48.464, 35.046),
    ('Lviv',    'Львів',    717273, 'Western hub','Західний хаб',  FALSE, 49.839, 24.029)
  ) AS v (n, nu, p, r, ru, c, lat, lon), source s
 WHERE s.url = 'https://en.wikipedia.org/wiki/List_of_cities_in_Ukraine';
