-- Нові доми: Німеччина, Франція, Велика Британія.
INSERT INTO actor (id, type, name_uk, code, color, motto_uk, anchor_lat, anchor_lon) VALUES
 ('DEU', 'state', 'Німеччина',        'DE', '#55565c', NULL, 52.5, 13.4),
 ('FRA', 'state', 'Франція',          'FR', '#3355aa', NULL, 48.85, 2.35),
 ('GBR', 'state', 'Велика Британія',  'GB', '#8a1f3d', NULL, 51.5, -0.12);

INSERT INTO actor (id, type, name_uk) VALUES
 ('merkel', 'person', 'Ангела Меркель'),
 ('scholz', 'person', 'Олаф Шольц'),
 ('merz', 'person', 'Фрідріх Мерц'),
 ('macron', 'person', 'Емманюель Макрон'),
 ('johnson', 'person', 'Борис Джонсон'),
 ('truss', 'person', 'Ліз Трасс'),
 ('sunak', 'person', 'Ріші Сунак'),
 ('starmer', 'person', 'Кір Стармер');

-- TODO source_id для ролей без источника
INSERT INTO actor_role (person_id, org_id, role_uk, valid_from, valid_to, source_id) VALUES
 ('merkel',  'DEU', 'Канцлер',            '2005-11-22', '2021-12-08', NULL),
 ('scholz',  'DEU', 'Канцлер',            '2021-12-08', '2025-05-06', NULL),
 ('merz',    'DEU', 'Канцлер',            '2025-05-06', NULL,         NULL),
 ('macron',  'FRA', 'Президент',          '2017-05-14', NULL,         NULL),
 ('johnson', 'GBR', 'Прем''єр-міністр',   '2019-07-24', '2022-09-06', NULL),
 ('truss',   'GBR', 'Прем''єр-міністр',   '2022-09-06', '2022-10-25', NULL),
 ('sunak',   'GBR', 'Прем''єр-міністр',   '2022-10-25', '2024-07-05', NULL),
 ('starmer', 'GBR', 'Прем''єр-міністр',   '2024-07-05', NULL,         NULL);

-- EU/NATO зливаються з новими домами (Німеччина/Франція/Британія) у центрі
-- Європи — переносимо їхні герби на північний край території НАТО
-- (Норвегія/Арктика), поруч один з одним, як і символічні точки США/Китаю/КНДР.
UPDATE actor SET anchor_lat = 70.0, anchor_lon = 5.0  WHERE id = 'EU';
UPDATE actor SET anchor_lat = 70.0, anchor_lon = 12.0 WHERE id = 'NATO';
