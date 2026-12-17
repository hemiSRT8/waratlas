-- Територія країни: загальна площа й окупована частина (ким, станом на коли, з джерелом).
-- country_id — ISO alpha-3 без FK (Молдова, Грузія, Кіпр, Сирія не мають власного дому). Площа країн, що вже є в
-- country_manpower, береться звідти; тут — лише ті, кого там немає.
CREATE TABLE country_territory (
    country_id         TEXT PRIMARY KEY,
    area_km2           NUMERIC,
    area_source_id     BIGINT REFERENCES source (id),
    occupied_km2       NUMERIC,
    occupied_by        TEXT,
    occupied_note_en   TEXT,
    occupied_note_uk   TEXT,
    occupied_as_of     DATE,
    occupied_source_id BIGINT REFERENCES source (id)
);

INSERT INTO source (url, publisher, title, published_at, tier) VALUES
    ('https://www.russiamatters.org/news/russia-ukraine-war-report-card/russia-ukraine-war-report-card-sept-30-2026',
     'Russia Matters (ISW data)', 'The Russia-Ukraine War Report Card, Sept. 30, 2026', DATE '2026-09-30', 1),
    ('https://en.wikipedia.org/wiki/Transnistria', 'Wikipedia', 'Transnistria', NULL, 2),
    ('https://en.wikipedia.org/wiki/Moldova', 'Wikipedia', 'Moldova', NULL, 2),
    ('https://en.wikipedia.org/wiki/Russian-occupied_territories_of_Georgia', 'Wikipedia', 'Russian-occupied territories of Georgia', NULL, 2),
    ('https://en.wikipedia.org/wiki/Georgia_(country)', 'Wikipedia', 'Georgia', NULL, 2),
    ('https://en.wikipedia.org/wiki/Northern_Cyprus', 'Wikipedia', 'Northern Cyprus', NULL, 2),
    ('https://en.wikipedia.org/wiki/Cyprus', 'Wikipedia', 'Cyprus', NULL, 2),
    ('https://en.wikipedia.org/wiki/Golan_Heights', 'Wikipedia', 'Golan Heights', NULL, 2),
    ('https://en.wikipedia.org/wiki/Syria', 'Wikipedia', 'Syria', NULL, 2)
ON CONFLICT (url) DO NOTHING;

-- Україна: 45 187 кв. миль під контролем РФ (разом із Кримом і частинами Донбасу до 2022) ≈ 117 033 км², ~19%
INSERT INTO country_territory (country_id, occupied_km2, occupied_by, occupied_note_en, occupied_note_uk, occupied_as_of, occupied_source_id)
SELECT 'UKR', 117033, 'RUS', 'Incl. Crimea and parts of Donbas seized before 2022', 'Разом із Кримом і частинами Донбасу, захопленими до 2022',
       DATE '2026-09-29', id
  FROM source WHERE url = 'https://www.russiamatters.org/news/russia-ukraine-war-report-card/russia-ukraine-war-report-card-sept-30-2026';

INSERT INTO country_territory (country_id, area_km2, area_source_id, occupied_km2, occupied_by, occupied_note_en, occupied_note_uk, occupied_source_id)
SELECT v.id, v.area, a.id, v.occ, v.by, v.note_en, v.note_uk, o.id
  FROM (VALUES
    ('MDA', 33846, 'https://en.wikipedia.org/wiki/Moldova', 4163, 'RUS', 'Transnistria · Russian troops stationed', 'Придністров''я · стоять російські війська',
     'https://en.wikipedia.org/wiki/Transnistria'),
    ('GEO', 69700, 'https://en.wikipedia.org/wiki/Georgia_(country)', 12565, 'RUS', 'Abkhazia and South Ossetia', 'Абхазія й Південна Осетія',
     'https://en.wikipedia.org/wiki/Russian-occupied_territories_of_Georgia'),
    ('CYP', 9251, 'https://en.wikipedia.org/wiki/Cyprus', 3355, 'TUR', 'Northern Cyprus', 'Північний Кіпр',
     'https://en.wikipedia.org/wiki/Northern_Cyprus'),
    ('SYR', 185180, 'https://en.wikipedia.org/wiki/Syria', 1200, 'ISR', 'Golan Heights', 'Голанські висоти',
     'https://en.wikipedia.org/wiki/Golan_Heights')
  ) AS v (id, area, area_url, occ, by, note_en, note_uk, occ_url)
  JOIN source a ON a.url = v.area_url
  JOIN source o ON o.url = v.occ_url;
