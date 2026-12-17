-- Портрети над центром країни, де столиця на краю. Столиці по центру й малі країни лишаються на столиці
UPDATE map_country m SET label_lat = v.lat, label_lon = v.lon
  FROM (VALUES
    ('UKR', 49.0, 31.5),
    ('IND', 22.5, 79.0),
    ('DEU', 51.0, 10.3),
    ('FRA', 46.6, 2.5),
    ('GBR', 53.0, -1.8),
    ('IRN', 32.5, 54.5),
    ('PAK', 29.5, 69.5),
    ('KOR', 36.4, 127.9)
  ) AS v (id, lat, lon)
 WHERE m.country_id = v.id;
