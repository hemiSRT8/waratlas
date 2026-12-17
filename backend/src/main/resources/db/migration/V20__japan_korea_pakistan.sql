-- Нові доми: Японія, Південна Корея, Пакистан. Лорд — реальний глава уряду
-- (Японія, Пакистан — прем'єр-міністр; Південна Корея — президент).
INSERT INTO actor (id, type, name_uk, code, color, motto_uk, anchor_lat, anchor_lon) VALUES
 ('JPN', 'state', 'Японія',          'JP', '#bc002d', NULL, 35.68, 139.69),
 ('KOR', 'state', 'Південна Корея',  'KR', '#0047a0', NULL, 37.57, 126.98),
 ('PAK', 'state', 'Пакистан',        'PK', '#01411c', NULL, 33.69, 73.06);

INSERT INTO actor (id, type, name_uk) VALUES
 ('takaichi', 'person', 'Санае Такаїчі'),
 ('leejm',    'person', 'Лі Дже Мьон'),
 ('sharif',   'person', 'Шахбаз Шаріф');

-- TODO source_id для ролей без источника
INSERT INTO actor_role (person_id, org_id, role_uk, valid_from, valid_to, source_id) VALUES
 ('takaichi', 'JPN', 'Прем''єр-міністр', '2025-10-21', NULL, NULL),
 ('leejm',    'KOR', 'Президент',        '2025-06-04', NULL, NULL),
 ('sharif',   'PAK', 'Прем''єр-міністр', '2024-03-04', NULL, NULL);

UPDATE actor SET portrait_path = 'assets/portraits/styled/takaichi.webp', portrait_source_url = 'https://commons.wikimedia.org/wiki/File:Official_portrait_of_Sanae_Takaichi,_Prime_Minister_of_Japan_(HD).jpg', portrait_author = 'Cabinet Public Affairs Office (via MOFA)', portrait_license = 'CC BY 4.0', portrait_license_url = 'https://creativecommons.org/licenses/by/4.0', portrait_modified = TRUE WHERE id = 'takaichi';
UPDATE actor SET portrait_path = 'assets/portraits/styled/leejm.webp', portrait_source_url = 'https://commons.wikimedia.org/wiki/File:President_Lee_Jae-myung_2025_(cropped).jpg', portrait_author = 'Republic of Korea', portrait_license = 'CC BY-SA 2.0', portrait_license_url = 'https://creativecommons.org/licenses/by-sa/2.0', portrait_modified = TRUE WHERE id = 'leejm';
UPDATE actor SET portrait_path = 'assets/portraits/styled/sharif.webp', portrait_source_url = 'https://commons.wikimedia.org/wiki/File:Shehbaz_Sharif_in_2024.jpg', portrait_author = 'Press Service of the President of the Republic of Azerbaijan', portrait_license = 'CC BY 4.0', portrait_license_url = 'https://creativecommons.org/licenses/by/4.0', portrait_modified = TRUE WHERE id = 'sharif';
