-- EU/NATO (Рютте, фон дер Ляєн) прибрані з карти: WorldRepository.houses()
-- тепер віддає лише type='state' — блоки без власної країни/лорда більше
-- не малюються як герб. Самі актори EU/NATO і зв'язані з ними знамена
-- (UKR-NATO, UKR-EU) в базі лишаються — це реальні задокументовані стосунки,
-- просто без точки на карті.

-- Нові доми: Італія, Польща. Лорд — реальний глава уряду (як і в DEU/FRA/GBR),
-- не церемоніальний президент.
INSERT INTO actor (id, type, name_uk, code, color, motto_uk, anchor_lat, anchor_lon) VALUES
 ('ITA', 'state', 'Італія',  'IT', '#3d7a5c', NULL, 41.6, 16.7),
 ('POL', 'state', 'Польща',  'PL', '#b03a3a', NULL, 51.2, 23.1);

INSERT INTO actor (id, type, name_uk) VALUES
 ('draghi',     'person', 'Маріо Драгі'),
 ('meloni',     'person', 'Джорджа Мелоні'),
 ('morawiecki', 'person', 'Матеуш Моравецький'),
 ('tusk',       'person', 'Дональд Туск');

-- TODO source_id для ролей без источника
INSERT INTO actor_role (person_id, org_id, role_uk, valid_from, valid_to, source_id) VALUES
 ('draghi',     'ITA', 'Прем''єр-міністр', '2021-02-13', '2022-10-22', NULL),
 ('meloni',     'ITA', 'Прем''єр-міністр', '2022-10-22', NULL,         NULL),
 ('morawiecki', 'POL', 'Прем''єр-міністр', '2017-12-11', '2023-12-13', NULL),
 ('tusk',       'POL', 'Прем''єр-міністр', '2023-12-13', NULL,         NULL);

UPDATE actor SET portrait_path = 'assets/portraits/styled/draghi.webp', portrait_source_url = 'https://commons.wikimedia.org/wiki/File:Mario_Draghi_2024_(cropped).jpg', portrait_author = 'European Parliament', portrait_license = 'CC BY 2.0', portrait_license_url = 'https://creativecommons.org/licenses/by/2.0', portrait_modified = TRUE WHERE id = 'draghi';
UPDATE actor SET portrait_path = 'assets/portraits/styled/meloni.webp', portrait_source_url = 'https://commons.wikimedia.org/wiki/File:Giorgia_Meloni_Official_2024_(cropped).jpg', portrait_author = 'Governo Italiano', portrait_license = 'CC BY 3.0 it', portrait_license_url = 'https://creativecommons.org/licenses/by/3.0/it/deed.en', portrait_modified = TRUE WHERE id = 'meloni';
UPDATE actor SET portrait_path = 'assets/portraits/styled/morawiecki.webp', portrait_source_url = 'https://commons.wikimedia.org/wiki/File:Mateusz_Morawiecki_Prezes_Rady_Ministr%C3%B3w_(cropped).jpg', portrait_author = 'Kancelaria Premiera', portrait_license = 'Public domain', portrait_license_url = NULL, portrait_modified = TRUE WHERE id = 'morawiecki';
UPDATE actor SET portrait_path = 'assets/portraits/styled/tusk.webp', portrait_source_url = 'https://commons.wikimedia.org/wiki/File:Premier_Donald_Tusk_KPRM.jpg', portrait_author = 'The Chancellery of the Prime Minister of the Republic of Poland', portrait_license = 'CC BY 3.0 pl', portrait_license_url = 'https://creativecommons.org/licenses/by/3.0/pl/deed.en', portrait_modified = TRUE WHERE id = 'tusk';
