-- Недостающие лорды (дыру показал сам API: у США на 23.02.2022 lord = null)
-- и координаты гербов домов на карте.

INSERT INTO source (url, publisher, title, published_at, tier) VALUES
 ('https://www.aljazeera.com/news/2026/7/12/israel-to-hold-national-elections-on-october-27-parliament-says', 'Al Jazeera', 'Israel to hold national elections on October 27', '2026-07-12', 1),
 ('https://nato.int/en/news-and-events/events/media-advisories/2026/09/18/nato-secretary-general-to-visit-the-united-states-of-america', 'NATO', 'Secretary General Mark Rutte to visit the USA', '2026-09-18', 1);

INSERT INTO actor (id, type, name_uk) VALUES
 ('biden', 'person', 'Джо Байден'),
 ('stoltenberg', 'person', 'Єнс Столтенберг'),
 ('rutte', 'person', 'Марк Рютте'),
 ('bennett', 'person', 'Нафталі Беннет'),
 ('lapid', 'person', 'Яїр Лапід'),
 ('netanyahu', 'person', 'Біньямін Нетаньяху');

-- TODO source_id для ролей без источника
INSERT INTO actor_role (person_id, org_id, role_uk, valid_from, valid_to, source_id) VALUES
 ('biden', 'USA', 'Президент', '2021-01-20', '2025-01-20', NULL),
 ('stoltenberg', 'NATO', 'Генеральний секретар', '2014-10-01', '2024-10-01', NULL),
 ('rutte', 'NATO', 'Генеральний секретар', '2024-10-01', NULL,
     (SELECT id FROM source WHERE publisher = 'NATO' AND published_at = '2026-09-18')),
 ('bennett', 'ISR', 'Прем''єр-міністр', '2021-06-13', '2022-07-01', NULL),
 ('lapid', 'ISR', 'Прем''єр-міністр', '2022-07-01', '2022-12-29', NULL),
 ('netanyahu', 'ISR', 'Прем''єр-міністр', '2022-12-29', NULL,
     (SELECT id FROM source WHERE publisher = 'Al Jazeera' AND published_at = '2026-07-12'));

-- Где стоит герб дома на карте. Для домов вне основного вида (США, Китай, КНДР)
-- точка символическая, у края карты.
ALTER TABLE actor
    ADD COLUMN anchor_lat DOUBLE PRECISION,
    ADD COLUMN anchor_lon DOUBLE PRECISION;

UPDATE actor SET anchor_lat = v.lat, anchor_lon = v.lon
  FROM (VALUES
    ('RUS', 57.5,  47.0),
    ('UKR', 49.6,  31.8),
    ('BLR', 53.7,  27.9),
    ('EU',  49.8,   7.5),
    ('NATO',55.8,  12.5),
    ('USA', 45.5,  -4.5),
    ('TUR', 39.0,  35.0),
    ('IRN', 32.8,  53.7),
    ('ISR', 31.4,  34.9),
    ('CHN', 43.0,  84.0),
    ('PRK', 49.0,  86.0)
  ) AS v(id, lat, lon)
 WHERE actor.id = v.id;
