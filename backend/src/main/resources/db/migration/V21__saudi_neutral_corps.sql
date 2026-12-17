-- Новий дім: Саудівська Аравія (нейтрал). Лорд — Мухаммед бін Салман,
-- прем'єр-міністр з 27.09.2022 (кронпринц).
INSERT INTO actor (id, type, name_uk, code, color, motto_uk, anchor_lat, anchor_lon) VALUES
 ('SAU', 'state', 'Саудівська Аравія', 'SA', '#006c35', NULL, 24.71, 46.68);

INSERT INTO actor (id, type, name_uk) VALUES
 ('mbs', 'person', 'Мухаммед бін Салман');

-- TODO source_id для ролей без источника
INSERT INTO actor_role (person_id, org_id, role_uk, valid_from, valid_to, source_id) VALUES
 ('mbs', 'SAU', 'Прем''єр-міністр', '2022-09-27', NULL, NULL);

UPDATE actor SET portrait_path = 'assets/portraits/styled/mbs.webp', portrait_source_url = 'https://commons.wikimedia.org/wiki/File:%D8%A7%D9%84%D8%B5%D9%88%D8%B1%D8%A9_%D8%A7%D9%84%D8%B1%D8%B3%D9%85%D9%8A%D8%A9_%D9%84%D9%84%D8%A3%D9%85%D9%8A%D8%B1_%D9%85%D8%AD%D9%85%D8%AF_%D8%A8%D9%86_%D8%B3%D9%84%D9%85%D8%A7%D9%86_%D8%A8%D9%86_%D8%B9%D8%A8%D8%AF%D8%A7%D9%84%D8%B9%D8%B2%D9%8A%D8%B2_%D8%A2%D9%84_%D8%B3%D8%B9%D9%88%D8%AF_(%D9%85%D9%82%D8%B5%D9%88%D8%B5%D8%A9).jpg', portrait_author = 'Saudi Press Agency', portrait_license = 'CC BY-SA 4.0', portrait_license_url = 'https://creativecommons.org/licenses/by-sa/4.0', portrait_modified = TRUE WHERE id = 'mbs';

-- Нейтральні корпорації: великі компанії країн поза блоками.
INSERT INTO corp_house (id, label_uk, color) VALUES
 ('neutral', 'Нейтральні', '#b8c4d4');

UPDATE corporation SET house = 'neutral' WHERE id = 'aramco';

INSERT INTO corporation (id, name, country_uk, house, ticker, domain, sort_order) VALUES
 ('reliance', 'Reliance Industries', 'Індія', 'neutral', 'RELIANCE', 'ril.com',   9),
 ('tata',     'Tata Group',          'Індія', 'neutral', 'TATA',     'tata.com',  10),
 ('adnoc',    'ADNOC',               'ОАЕ',   'neutral', NULL,       'adnoc.ae',  11);
