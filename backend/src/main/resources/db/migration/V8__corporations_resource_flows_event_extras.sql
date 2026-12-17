-- Дім Капіталу: реальні корпорації (раніше хардкод на фронті).
CREATE TABLE corp_house (
    id       TEXT PRIMARY KEY,
    label_uk TEXT NOT NULL,
    color    TEXT NOT NULL
);

CREATE TABLE corporation (
    id          TEXT PRIMARY KEY,
    name        TEXT     NOT NULL,
    country_uk  TEXT     NOT NULL,
    house       TEXT     NOT NULL REFERENCES corp_house(id),
    ticker      TEXT,
    domain      TEXT     NOT NULL,
    sort_order  SMALLINT NOT NULL
);

INSERT INTO corp_house (id, label_uk, color) VALUES
 ('west',   'Дім Орла',    '#35c4ff'),
 ('china',  'Дім Дракона', '#ff8c42'),
 ('energy', 'Дім Нафти',   '#e0c34a');

INSERT INTO corporation (id, name, country_uk, house, ticker, domain, sort_order) VALUES
 ('blackrock', 'BlackRock',     'США',               'west',   'BLK',  'blackrock.com', 1),
 ('vanguard',  'Vanguard',      'США',               'west',   'VG',   'vanguard.com',  2),
 ('jpmorgan',  'J.P. Morgan',   'США',               'west',   'JPM',  'jpmorgan.com',  3),
 ('microsoft', 'Microsoft',     'США',               'west',   'MSFT', 'microsoft.com', 4),
 ('tencent',   'Tencent',       'Китай',             'china',  '700',  'tencent.com',   5),
 ('alibaba',   'Alibaba',       'Китай',             'china',  'BABA', 'alibaba.com',   6),
 ('huawei',    'Huawei',        'Китай',             'china',  'HW',   'huawei.com',    7),
 ('aramco',    'Saudi Aramco',  'Саудівська Аравія', 'energy', '2222', 'aramco.com',    8);

-- Дім Нафти: реальні публічні маршрути нафти/газу (раніше хардкод на фронті).
-- route — [[lon,lat], ...], лише для відображення лінії, без геопросторових запитів.
CREATE TABLE resource_flow (
    id         BIGSERIAL PRIMARY KEY,
    name       TEXT    NOT NULL,
    status_uk  TEXT    NOT NULL,
    broken     BOOLEAN NOT NULL DEFAULT FALSE,
    color      TEXT    NOT NULL,
    route      JSONB   NOT NULL,
    source_id  BIGINT  REFERENCES source(id)
);

INSERT INTO source (url, publisher) VALUES
 ('https://en.wikipedia.org/wiki/TurkStream', 'Wikipedia'),
 ('https://en.wikipedia.org/wiki/Power_of_Siberia', 'Wikipedia'),
 ('https://en.wikipedia.org/wiki/Nord_Stream', 'Wikipedia');

INSERT INTO resource_flow (name, status_uk, broken, color, route, source_id) VALUES
 ('TurkStream', 'діє', FALSE, '#35c4ff',
  '[[37.35,44.9],[31.3,42.7],[28.0,41.9]]'::jsonb,
  (SELECT id FROM source WHERE url = 'https://en.wikipedia.org/wiki/TurkStream')),
 ('«Сила Сибіру»', 'діє', FALSE, '#35c4ff',
  '[[118.5,61.0],[123.0,56.0],[127.5,53.0]]'::jsonb,
  (SELECT id FROM source WHERE url = 'https://en.wikipedia.org/wiki/Power_of_Siberia')),
 ('Nord Stream', 'зруйновано (вибухи, 09.2022)', TRUE, '#ff5a3c',
  '[[28.7,60.7],[20.0,58.5],[13.7,54.1]]'::jsonb,
  (SELECT id FROM source WHERE url = 'https://en.wikipedia.org/wiki/Nord_Stream'));

-- Категорія події (напр. «критична інфраструктура») — раніше визначалась
-- за ключовими словами в заголовку на фронті.
ALTER TABLE event ADD COLUMN category TEXT;
UPDATE event SET category = 'infrastructure' WHERE id IN (1, 6, 7, 8, 9);

-- Вузлова подія (перекритий транспортний коридор) — геометрія й підпис,
-- раніше хардкод на фронті за id події.
ALTER TABLE event
    ADD COLUMN chokepoint_barrier    JSONB,
    ADD COLUMN chokepoint_label_uk   TEXT,
    ADD COLUMN chokepoint_status_uk  TEXT,
    ADD COLUMN chokepoint_label_lat  DOUBLE PRECISION,
    ADD COLUMN chokepoint_label_lon  DOUBLE PRECISION;

UPDATE event SET
    chokepoint_barrier   = '[[56.14,26.7],[56.36,26.44]]'::jsonb,
    chokepoint_label_uk  = 'ОРМУЗЬКА ПРОТОКА',
    chokepoint_status_uk = 'ЗАКРИТО',
    chokepoint_label_lat = 27.05,
    chokepoint_label_lon = 55.6
 WHERE id = 3;
