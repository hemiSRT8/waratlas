-- Конфіг мапи, що раніше жив у фронтенді: прапори країн, які лорди на мапі, годинники в шапці.

-- flag — код прапора flagcdn.com; on_map — лорд малюється на мапі; sort_order — порядок малювання
CREATE TABLE map_country (
    country_id TEXT    PRIMARY KEY,
    flag       TEXT    NOT NULL,
    on_map     BOOLEAN NOT NULL,
    sort_order INT     NOT NULL
);

INSERT INTO map_country (country_id, flag, on_map, sort_order) VALUES
    ('UKR', 'ua', TRUE, 1), ('RUS', 'ru', TRUE, 2), ('USA', 'us', TRUE, 3), ('CHN', 'cn', TRUE, 4),
    ('IND', 'in', TRUE, 5), ('DEU', 'de', TRUE, 6), ('FRA', 'fr', TRUE, 7), ('GBR', 'gb', TRUE, 8),
    ('IRN', 'ir', TRUE, 9), ('TUR', 'tr', TRUE, 10), ('ISR', 'il', TRUE, 11), ('ARE', 'ae', TRUE, 12),
    ('PRK', 'kp', TRUE, 13), ('BLR', 'by', TRUE, 14), ('ITA', 'it', TRUE, 15), ('JPN', 'jp', TRUE, 16),
    ('KOR', 'kr', TRUE, 17), ('PAK', 'pk', TRUE, 18), ('SAU', 'sa', TRUE, 19), ('POL', 'pl', FALSE, 20);

-- годинники в шапці: місто, часовий пояс IANA, прапор, колір
CREATE TABLE world_clock (
    city       TEXT PRIMARY KEY,
    tz         TEXT NOT NULL,
    flag       TEXT NOT NULL,
    color      TEXT NOT NULL,
    sort_order INT  NOT NULL
);

INSERT INTO world_clock (city, tz, flag, color, sort_order) VALUES
    ('Washington', 'America/New_York', 'us', '#35c4ff', 1),
    ('Beijing', 'Asia/Shanghai', 'cn', '#ffd35c', 2),
    ('Kyiv', 'Europe/Kyiv', 'ua', '#35c4ff', 3),
    ('Moscow', 'Europe/Moscow', 'ru', '#ff4a5c', 4),
    ('Berlin', 'Europe/Berlin', 'de', '#35c4ff', 5);
