-- Показники конкретного конфлікту для war room: сторона × показник на дату, з джерелом.
-- conflict — ключ війни як у знаменах: '<жертва>|<дата початку>'. value_hi — верхня межа, якщо джерело дає діапазон.
-- Ряд (кілька as_of для одного показника) — динаміка, напр. частка окупованої території.
CREATE TABLE conflict_metric (
    id         BIGSERIAL PRIMARY KEY,
    conflict   TEXT    NOT NULL,
    actor_id   TEXT    NOT NULL REFERENCES actor (id),
    metric     TEXT    NOT NULL,
    value      NUMERIC NOT NULL,
    value_hi   NUMERIC,
    unit       TEXT    NOT NULL,
    as_of      DATE    NOT NULL,
    note_uk    TEXT,
    note_en    TEXT,
    source_id  BIGINT  NOT NULL REFERENCES source (id)
);
CREATE INDEX idx_conflict_metric ON conflict_metric (conflict, metric, as_of);

INSERT INTO source (url, publisher, title, published_at, tier) VALUES
    ('https://www.sipri.org/sites/default/files/Military%20Expenditure%202025.pdf', 'SIPRI', 'Trends in World Military Expenditure, 2025', DATE '2026-04-27', 1),
    ('https://www.csis.org/analysis/russian-blood-and-treasure-ballooning-costs-putins-war', 'CSIS', 'Russian Blood and Treasure: The Ballooning Costs of Putin''s War', DATE '2026-07-01', 1),
    ('https://data.unhcr.org/en/situations/ukraine', 'UNHCR', 'Ukraine Refugee Situation', DATE '2026-04-30', 1),
    ('https://dtm.iom.int/ukraine', 'IOM DTM', 'Ukraine — Internal Displacement Report', DATE '2026-06-30', 1),
    ('https://www.globalfirepower.com/country-military-strength-detail.php?country_id=ukraine', 'Global Firepower', 'Ukraine Military Strength', NULL, 2),
    ('https://www.globalfirepower.com/country-military-strength-detail.php?country_id=russia', 'Global Firepower', 'Russia Military Strength', NULL, 2),
    ('https://www.aljazeera.com/news/2025/8/14/trump-putin-meeting-how-much-territory-does-russia-control-in-ukraine', 'Al Jazeera (ISW data)', 'How much territory does Russia control in Ukraine?', DATE '2025-08-14', 2),
    ('https://www.worldbank.org/en/news/press-release/2025/02/25/updated-ukraine-recovery-and-reconstruction-needs-assessment-released', 'World Bank', 'Ukraine Rapid Damage and Needs Assessment (RDNA4)', DATE '2025-02-25', 1)
ON CONFLICT (url) DO NOTHING;

INSERT INTO conflict_metric (conflict, actor_id, metric, value, value_hi, unit, as_of, note_uk, note_en, source_id)
SELECT 'UKR|2022-02-24', v.a, v.m, v.v, v.hi, v.u, v.d::date, v.nu, v.ne, s.id
  FROM (VALUES
    ('UKR', 'milex.usd', 84.1e9, NULL::numeric, 'USD', '2025-12-31', '40% ВВП, +20% за рік', '40% of GDP, +20% year on year', 'https://www.sipri.org/sites/default/files/Military%20Expenditure%202025.pdf'),
    ('RUS', 'milex.usd', 190e9, NULL, 'USD', '2025-12-31', '7,5% ВВП, +5,9% за рік', '7.5% of GDP, +5.9% year on year', 'https://www.sipri.org/sites/default/files/Military%20Expenditure%202025.pdf'),
    ('UKR', 'milex.gdp', 40, NULL, 'percent', '2025-12-31', NULL, NULL, 'https://www.sipri.org/sites/default/files/Military%20Expenditure%202025.pdf'),
    ('RUS', 'milex.gdp', 7.5, NULL, 'percent', '2025-12-31', NULL, NULL, 'https://www.sipri.org/sites/default/files/Military%20Expenditure%202025.pdf'),
    ('UKR', 'losses.total', 525000, 625000, 'people', '2026-06-30', 'Убиті, поранені й зниклі безвісти, оцінка', 'Killed, wounded and missing, estimate', 'https://www.csis.org/analysis/russian-blood-and-treasure-ballooning-costs-putins-war'),
    ('RUS', 'losses.total', 1400000, NULL, 'people', '2026-06-30', 'Убиті, поранені й зниклі безвісти, оцінка', 'Killed, wounded and missing, estimate', 'https://www.csis.org/analysis/russian-blood-and-treasure-ballooning-costs-putins-war'),
    ('UKR', 'losses.killed', 125000, 150000, 'people', '2026-06-30', NULL, NULL, 'https://www.csis.org/analysis/russian-blood-and-treasure-ballooning-costs-putins-war'),
    ('RUS', 'losses.killed', 400000, 450000, 'people', '2026-06-30', NULL, NULL, 'https://www.csis.org/analysis/russian-blood-and-treasure-ballooning-costs-putins-war'),
    ('UKR', 'manpower.fit', 12731272, NULL, 'people', '2025-12-31', 'Придатні до служби', 'Fit for service', 'https://www.globalfirepower.com/country-military-strength-detail.php?country_id=ukraine'),
    ('RUS', 'manpower.fit', 46189226, NULL, 'people', '2025-12-31', 'Придатні до служби', 'Fit for service', 'https://www.globalfirepower.com/country-military-strength-detail.php?country_id=russia'),
    ('UKR', 'refugees', 5762000, NULL, 'people', '2026-04-30', 'Зареєстровані у світі, без Росії', 'Recorded globally, excl. Russia', 'https://data.unhcr.org/en/situations/ukraine'),
    ('UKR', 'idp', 3900000, NULL, 'people', '2026-06-30', NULL, NULL, 'https://dtm.iom.int/ukraine'),
    ('UKR', 'occupied.pct', 27, NULL, 'percent', '2022-04-01', 'Пік вторгнення', 'Invasion peak', 'https://www.aljazeera.com/news/2025/8/14/trump-putin-meeting-how-much-territory-does-russia-control-in-ukraine'),
    ('UKR', 'occupied.pct', 18, NULL, 'percent', '2022-12-31', 'Після контрнаступів 2022', 'After the 2022 counteroffensives', 'https://www.aljazeera.com/news/2025/8/14/trump-putin-meeting-how-much-territory-does-russia-control-in-ukraine'),
    ('UKR', 'occupied.pct', 18.97, NULL, 'percent', '2025-08-14', '114 500 км²', '114,500 km²', 'https://www.aljazeera.com/news/2025/8/14/trump-putin-meeting-how-much-territory-does-russia-control-in-ukraine'),
    ('UKR', 'damage.usd', 176e9, NULL, 'USD', '2024-12-31', 'Прямі збитки; потреби відновлення — $524 млрд', 'Direct damage; recovery needs $524B', 'https://www.worldbank.org/en/news/press-release/2025/02/25/updated-ukraine-recovery-and-reconstruction-needs-assessment-released'),
    ('UKR', 'recovery.usd', 524e9, NULL, 'USD', '2024-12-31', 'На 10 років', 'Over the next decade', 'https://www.worldbank.org/en/news/press-release/2025/02/25/updated-ukraine-recovery-and-reconstruction-needs-assessment-released')
  ) AS v (a, m, v, hi, u, d, nu, ne, url)
  JOIN source s ON s.url = v.url;
