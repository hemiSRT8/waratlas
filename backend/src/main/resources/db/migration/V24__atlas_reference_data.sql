-- Довідкові дані мапи, що раніше жили у фронтенді: альянси (Доми), людський
-- ресурс, ядерний баланс, штаб-квартири корпорацій. Усі цифри — оцінки (≈).

CREATE TABLE alliance (
    id         TEXT PRIMARY KEY,
    label      TEXT NOT NULL,
    color      TEXT NOT NULL,
    head       TEXT,
    sort_order INT  NOT NULL
);

CREATE TABLE alliance_member (
    alliance_id TEXT NOT NULL REFERENCES alliance (id),
    country_id  TEXT NOT NULL,
    sort_order  INT  NOT NULL,
    PRIMARY KEY (alliance_id, country_id)
);

CREATE TABLE alliance_link (
    alliance_id TEXT    NOT NULL REFERENCES alliance (id),
    a           TEXT    NOT NULL,
    b           TEXT    NOT NULL,
    secondary   BOOLEAN NOT NULL DEFAULT FALSE,
    sort_order  INT     NOT NULL,
    PRIMARY KEY (alliance_id, a, b)
);

INSERT INTO alliance (id, label, color, head, sort_order) VALUES
    ('eagle', 'House of the Eagle', '#35c4ff', 'USA', 1),
    ('dragon', 'House of the Dragon', '#ff3b55', 'CHN', 2),
    ('neutral', 'Neutral', '#b8c4d4', NULL, 3);

INSERT INTO alliance_member (alliance_id, country_id, sort_order) VALUES
    ('eagle', 'USA', 1), ('eagle', 'GBR', 2), ('eagle', 'FRA', 3), ('eagle', 'DEU', 4), ('eagle', 'ITA', 5),
    ('eagle', 'UKR', 6), ('eagle', 'ISR', 7), ('eagle', 'TUR', 8), ('eagle', 'JPN', 9), ('eagle', 'KOR', 10),
    ('dragon', 'CHN', 1), ('dragon', 'RUS', 2), ('dragon', 'BLR', 3), ('dragon', 'PRK', 4), ('dragon', 'IRN', 5),
    ('dragon', 'PAK', 6),
    ('neutral', 'IND', 1), ('neutral', 'ARE', 2), ('neutral', 'SAU', 3);

INSERT INTO alliance_link (alliance_id, a, b, secondary, sort_order) VALUES
    ('eagle', 'USA', 'GBR', FALSE, 1), ('eagle', 'USA', 'FRA', FALSE, 2), ('eagle', 'USA', 'DEU', FALSE, 3),
    ('eagle', 'USA', 'ITA', FALSE, 4), ('eagle', 'USA', 'UKR', FALSE, 5), ('eagle', 'USA', 'ISR', FALSE, 6),
    ('eagle', 'USA', 'TUR', FALSE, 7), ('eagle', 'USA', 'JPN', FALSE, 8), ('eagle', 'USA', 'KOR', FALSE, 9),
    ('eagle', 'GBR', 'FRA', TRUE, 10), ('eagle', 'FRA', 'DEU', TRUE, 11), ('eagle', 'JPN', 'KOR', TRUE, 12),
    ('dragon', 'CHN', 'RUS', FALSE, 1), ('dragon', 'CHN', 'PRK', FALSE, 2), ('dragon', 'CHN', 'IRN', FALSE, 3),
    ('dragon', 'CHN', 'PAK', FALSE, 4), ('dragon', 'CHN', 'BLR', FALSE, 5), ('dragon', 'RUS', 'IRN', TRUE, 6);

-- набір даних: дата, джерело й світові бази (для часток «% світу») чи параметри моделі
CREATE TABLE dataset (
    id      TEXT  PRIMARY KEY,
    updated DATE  NOT NULL,
    source  TEXT  NOT NULL,
    params  JSONB NOT NULL
);

INSERT INTO dataset (id, updated, source, params) VALUES
    ('manpower', '2026-09-28', 'UN World Population Prospects 2024 · IISS Military Balance 2024 (open summaries)',
     '{"world": {"pop": 8.12e9, "active": 20.6e6}, "mobModel": {"age18to49": 0.42, "male": 0.5, "fit": 0.7}}'),
    ('nuclear', '2026-09-28', 'FAS Status of World Nuclear Forces 2024 · SIPRI Yearbook 2024',
     '{"world": {"total": 12121, "stockpile": 9585, "deployed": 3904}}');

-- людський ресурс країни (ESTIMATE / REPORTED, округлено)
CREATE TABLE country_manpower (
    country_id TEXT PRIMARY KEY,
    name       TEXT    NOT NULL,
    pop        NUMERIC NOT NULL,
    active     NUMERIC,
    reserve    NUMERIC,
    idp        NUMERIC,
    urban      NUMERIC,
    area       NUMERIC,
    median_age NUMERIC,
    sort_order INT     NOT NULL
);

INSERT INTO country_manpower (country_id, name, pop, active, reserve, idp, urban, area, median_age, sort_order) VALUES
    ('USA', 'United States', 340e6, 1.32e6, 0.8e6, NULL, 83, 9833520, 38.5, 1),
    ('CHN', 'China', 1.41e9, 2.035e6, 0.51e6, NULL, 66, 9596961, 39.5, 2),
    ('IND', 'India', 1.44e9, 1.475e6, 1.155e6, NULL, 37, 3287263, 28.8, 3),
    ('RUS', 'Russia', 144e6, 1.13e6, 1.5e6, NULL, 75, 17098246, 39.6, 4),
    ('PRK', 'North Korea', 26e6, 1.28e6, 0.6e6, NULL, 63, 120540, 35.6, 5),
    ('UKR', 'Ukraine', 37e6, 0.8e6, 1.2e6, 3.7e6, 70, 603550, 43, 6),
    ('PAK', 'Pakistan', 245e6, 0.66e6, NULL, NULL, 38, 881913, 20.6, 7),
    ('IRN', 'Iran', 90e6, 0.61e6, 0.35e6, NULL, 77, 1648195, 33.8, 8),
    ('KOR', 'South Korea', 51.7e6, 0.5e6, 3.1e6, NULL, 81, 100210, 45.5, 9),
    ('TUR', 'Türkiye', 85e6, 0.355e6, 0.379e6, NULL, 77, 783562, 33.5, 10),
    ('SAU', 'Saudi Arabia', 33e6, 0.257e6, NULL, NULL, 85, 2149690, 30.8, 11),
    ('JPN', 'Japan', 124e6, 0.247e6, 0.056e6, NULL, 92, 377975, 49.4, 12),
    ('FRA', 'France', 68e6, 0.202e6, 0.041e6, NULL, 82, 551695, 42.3, 13),
    ('DEU', 'Germany', 84e6, 0.18e6, 0.034e6, NULL, 78, 357022, 45.5, 14),
    ('ISR', 'Israel', 9.8e6, 0.17e6, 0.465e6, NULL, 93, 22145, 30.4, 15),
    ('ITA', 'Italy', 59e6, 0.161e6, 0.018e6, NULL, 72, 301340, 48.4, 16),
    ('GBR', 'United Kingdom', 68e6, 0.141e6, 0.07e6, NULL, 84, 243610, 40.6, 17),
    ('ARE', 'UAE', 10e6, 0.063e6, NULL, NULL, 88, 83600, 33.4, 18),
    ('BLR', 'Belarus', 9.2e6, 0.048e6, 0.29e6, NULL, 80, 207600, 41.6, 19);

-- ядерний арсенал: total — усі боєголовки, stockpile — військовий запас, deployed — розгорнуті;
-- triad — носії: L суша, S море, A повітря; status — declared / undeclared
CREATE TABLE nuclear_arsenal (
    country_id TEXT PRIMARY KEY,
    total      INT  NOT NULL,
    stockpile  INT  NOT NULL,
    deployed   INT  NOT NULL,
    triad      TEXT NOT NULL,
    test_year  INT,
    status     TEXT NOT NULL,
    sort_order INT  NOT NULL
);

INSERT INTO nuclear_arsenal (country_id, total, stockpile, deployed, triad, test_year, status, sort_order) VALUES
    ('RUS', 5580, 4380, 1710, 'LSA', 1949, 'declared', 1),
    ('USA', 5044, 3708, 1770, 'LSA', 1945, 'declared', 2),
    ('CHN', 500, 500, 24, 'LSA', 1964, 'declared', 3),
    ('FRA', 290, 290, 280, 'SA', 1960, 'declared', 4),
    ('GBR', 225, 225, 120, 'S', 1952, 'declared', 5),
    ('IND', 172, 172, 0, 'LSA', 1974, 'declared', 6),
    ('PAK', 170, 170, 0, 'LA', 1998, 'declared', 7),
    ('ISR', 90, 90, 0, 'LSA', NULL, 'undeclared', 8),
    ('PRK', 50, 50, 0, 'L', 2006, 'declared', 9);

-- країни без власної зброї, але з розміщеною чужою
CREATE TABLE nuclear_host (
    country_id TEXT PRIMARY KEY,
    note       TEXT NOT NULL
);

INSERT INTO nuclear_host (country_id, note) VALUES
    ('DEU', 'Hosts US B61 bombs (NATO sharing)'),
    ('ITA', 'Hosts US B61 bombs (NATO sharing)'),
    ('TUR', 'Hosts US B61 bombs (NATO sharing)'),
    ('BLR', 'Russian tactical weapons (claimed 2023, unverified)');

-- корпорації: штаб-квартира й лорд, до якого йде «зворотний» імпульс
ALTER TABLE corporation ADD COLUMN lat NUMERIC, ADD COLUMN lon NUMERIC, ADD COLUMN lord TEXT;

UPDATE corporation c SET lat = v.lat, lon = v.lon, lord = v.lord
  FROM (VALUES
    ('blackrock', 40.71, -74.0, 'USA'), ('vanguard', 40.04, -75.51, 'USA'), ('jpmorgan', 40.76, -73.98, 'USA'),
    ('microsoft', 47.64, -122.13, 'USA'), ('tencent', 22.54, 114.06, 'CHN'), ('alibaba', 30.27, 120.16, 'CHN'),
    ('huawei', 22.65, 114.06, 'CHN'), ('aramco', 26.29, 50.11, 'SAU'), ('reliance', 19.07, 72.88, 'IND'),
    ('tata', 18.93, 72.83, 'IND'), ('adnoc', 24.45, 54.38, 'ARE'), ('shell', 51.5, -0.12, 'GBR'),
    ('hsbc', 51.505, -0.02, 'GBR'), ('total', 48.89, 2.24, 'FRA'), ('lvmh', 48.87, 2.31, 'FRA'),
    ('siemens', 48.14, 11.58, 'DEU'), ('volkswagen', 52.42, 10.79, 'DEU'), ('gazprom', 59.99, 30.18, 'RUS'),
    ('rosneft', 55.75, 37.62, 'RUS')
  ) AS v (id, lat, lon, lord)
 WHERE c.id = v.id;
