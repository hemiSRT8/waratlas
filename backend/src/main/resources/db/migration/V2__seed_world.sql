-- Стартовый мир: реальные данные из разбора 21.09.2026.
-- TODO перед публикацией: у ролей и части знамен нет source_id, привязать к первоисточникам.
-- Источники tier=2 (Wikipedia) заменить на первичные.

INSERT INTO source (id, url, publisher, title, published_at, tier) VALUES
 (1,  'https://energyandcleanair.org/august-2026-monthly-analysis-of-russian-fossil-fuel-exports-and-sanctions/', 'CREA', 'August 2026: Russian fossil fuel exports and sanctions', '2026-09-01', 1),
 (2,  'https://www.kommersant.ru/doc/8362154', 'Коммерсантъ / Минфин РФ', 'Нефтегазовые доходы 2025', '2026-01-15', 1),
 (3,  'https://www.sipri.org/publications/2026/sipri-insights-peace-and-security/budget-fifth-year-war-military-spending-russias-budget-2026', 'SIPRI', 'Military spending in Russia''s budget for 2026', '2026-03-01', 1),
 (4,  'https://united24media.com/war-in-ukraine/russia-spends-record-125-billion-on-military-in-first-half-of-2026-nearly-44-of-federal-budget-22422', 'UNITED24 Media', 'Russia military spending H1 2026', '2026-07-15', 1),
 (5,  'https://www.themoscowtimes.com/2026/08/03/russian-oil-refining-falls-to-24-year-low-after-ukrainian-drone-strikes-bloomberg-a93404', 'The Moscow Times / Bloomberg', 'Russian oil refining falls to 24-year low', '2026-08-03', 1),
 (6,  'https://en.wikipedia.org/wiki/2025%E2%80%932026_Russian_fuel_crisis', 'Wikipedia', '2025-2026 Russian fuel crisis', NULL, 2),
 (7,  'https://minfin.com.ua/ua/2026/07/02/176938362/', 'Мінфін', 'Бюджет-2026: оборона 1,4 трлн грн', '2026-07-02', 1),
 (8,  'https://www.sipri.org/media/press-release/2026/global-military-spending-rise-continues-european-and-asian-expenditures-surge', 'SIPRI', 'World military expenditure 2025', '2026-04-27', 1),
 (9,  'https://www.npr.org/2026/02/28/1123499337/iran-israel-ayatollah-ali-khamenei-killed', 'NPR', 'Iran''s Supreme Leader Khamenei killed', '2026-02-28', 1),
 (10, 'https://en.wikipedia.org/wiki/Economic_impact_of_the_2026_Iran_war', 'Wikipedia', 'Economic impact of the 2026 Iran war', NULL, 2),
 (11, 'https://www.euronews.com/my-europe/2026/07/06/ukraine-hits-vital-russian-oil-refinery-more-than-2500km-behind-the-border', 'Euronews', 'Ukraine hits vital refinery 2,500km behind border', '2026-07-06', 1),
 (12, 'https://militarnyi.com/en/news/omsk-oil-refinery-lost-75-capacity-suspend/', 'Militarnyi (Reuters)', 'Omsk refinery lost 75% of capacity', '2026-07-08', 1),
 (13, 'https://forbes.ua/news/verkhovna-rada-ukhvalila-zmini-do-derzhbyudzhetu-oboroni-vidatki-zrostut-na-156-trln-grn-10062026-39499', 'Forbes.ua', 'Рада збільшує оборонний бюджет на 1,56 трлн грн', '2026-06-10', 1),
 (14, 'https://www.cnbc.com/2026/06/23/us-iran-oil-sanction-relief-strait-of-hormuz-peace-deal-.html', 'CNBC', 'U.S. issues Iran oil sanctions waivers', '2026-06-23', 1),
 (15, 'https://www.iea.org/articles/energy-fact-sheet-why-does-russian-oil-and-gas-matter', 'IEA', 'Why does Russian oil and gas matter', '2022-03-21', 1);
SELECT setval('source_id_seq', 15);

-- Дома
INSERT INTO actor (id, type, name_uk, code, color, motto_uk) VALUES
 ('RUS',  'state', 'Росія',     'РФ',   '#6b2226', 'Нафта платить за війну'),
 ('UKR',  'state', 'Україна',   'UA',   '#24509a', 'Тримає удар'),
 ('BLR',  'state', 'Білорусь',  'BY',   '#55282e', NULL),
 ('CHN',  'state', 'Китай',     'КНР',  '#7a5a1e', 'Купує, поки дешево'),
 ('PRK',  'state', 'КНДР',      'КНДР', '#5c2a2a', NULL),
 ('IRN',  'state', 'Іран',      'IR',   '#4a2d4a', 'Протока як зброя'),
 ('USA',  'state', 'США',       'US',   '#2f4470', 'Найбільший арсенал'),
 ('TUR',  'state', 'Туреччина', 'TR',   '#3d4650', 'Торгує з усіма'),
 ('ISR',  'state', 'Ізраїль',   'IL',   '#2c4a6e', NULL),
 ('EU',   'bloc',  'ЄС',        'ЄС',   '#2a3f7a', 'Платить і досі купує'),
 ('NATO', 'bloc',  'НАТО',      'NATO', '#34465f', NULL);

-- Лорды
INSERT INTO actor (id, type, name_uk) VALUES
 ('zelensky', 'person', 'Володимир Зеленський'),
 ('putin', 'person', 'Володимир Путін'),
 ('lukashenko', 'person', 'Олександр Лукашенко'),
 ('xi', 'person', 'Сі Цзіньпін'),
 ('kim', 'person', 'Кім Чен Ин'),
 ('khamenei', 'person', 'Алі Хаменеї'),
 ('trump', 'person', 'Дональд Трамп'),
 ('erdogan', 'person', 'Реджеп Ердоган'),
 ('vonderleyen', 'person', 'Урсула фон дер Ляєн');

INSERT INTO actor_role (person_id, org_id, role_uk, valid_from, valid_to, source_id) VALUES
 ('zelensky', 'UKR', 'Президент', '2019-05-20', NULL, NULL),
 ('putin', 'RUS', 'Президент', '2000-05-07', '2008-05-07', NULL),
 ('putin', 'RUS', 'Президент', '2012-05-07', NULL, NULL),
 ('lukashenko', 'BLR', 'Президент', '1994-07-20', NULL, NULL),
 ('xi', 'CHN', 'Голова КНР', '2013-03-14', NULL, NULL),
 ('kim', 'PRK', 'Верховний лідер', '2011-12-17', NULL, NULL),
 ('khamenei', 'IRN', 'Верховний лідер', '1989-06-04', '2026-02-28', 9),
 ('trump', 'USA', 'Президент', '2017-01-20', '2021-01-20', NULL),
 ('trump', 'USA', 'Президент', '2025-01-20', NULL, NULL),
 ('erdogan', 'TUR', 'Президент', '2014-08-28', NULL, NULL),
 ('vonderleyen', 'EU', 'Голова Єврокомісії', '2019-12-01', NULL, NULL);

-- Знамена
INSERT INTO relation (actor_a, actor_b, kind, label_uk, valid_from, source_id) VALUES
 ('RUS', 'BLR', 'alliance',    'Союзна держава', '1999-12-08', NULL),
 ('RUS', 'CHN', 'partnership', '«Дружба без меж»', '2022-02-04', NULL),
 ('RUS', 'UKR', 'war',         'Повномасштабне вторгнення', '2022-02-24', NULL),
 ('RUS', 'PRK', 'alliance',    'Договір про стратегічне партнерство', '2024-06-19', NULL),
 ('RUS', 'IRN', 'partnership', 'Договір про стратегічне партнерство', '2025-01-17', NULL),
 ('UKR', 'NATO','partnership', 'Рада Україна-НАТО', '2023-07-12', NULL),
 ('UKR', 'EU',  'agreement',   'Переговори про вступ', '2024-06-25', NULL),
 ('UKR', 'USA', 'agreement',   'Угода про надра', '2025-04-30', NULL),
 ('USA', 'IRN', 'war',         'Удари США та Ізраїлю', '2026-02-28', 9),
 ('ISR', 'IRN', 'war',         'Удари США та Ізраїлю', '2026-02-28', 9);

-- Хроника
INSERT INTO event (id, event_date, date_precision, title_uk, summary_uk, type, geom, status) VALUES
 (1, '2025-08-27', 'day',   'Удар по Рязанському НПЗ', 'Одна з головних паливних артерій на Москву.', 'strike', ST_SetSRID(ST_MakePoint(39.76, 54.57), 4326)::geography, 'published'),
 (2, '2026-02-28', 'day',   'Удари США та Ізраїлю по Ірану, Хаменеї загинув', NULL, 'politics', ST_SetSRID(ST_MakePoint(51.39, 35.69), 4326)::geography, 'published'),
 (3, '2026-03-04', 'day',   'Іран закрив Ормузьку протоку', 'Через протоку йшло близько 20% світового морського експорту нафти і СПГ.', 'economy', ST_SetSRID(ST_MakePoint(56.25, 26.57), 4326)::geography, 'published'),
 (4, '2026-06-10', 'day',   'Рада додала 1,56 трлн грн на оборону', NULL, 'economy', ST_SetSRID(ST_MakePoint(30.52, 50.45), 4326)::geography, 'published'),
 (5, '2026-06-23', 'day',   'США послабили нафтові санкції проти Ірану', NULL, 'sanctions', NULL, 'published'),
 (6, '2026-07-06', 'day',   'Удар по Омському НПЗ', 'Найбільший НПЗ Росії, понад 2 500 км від кордону. Втрачено 75% потужності.', 'strike', ST_SetSRID(ST_MakePoint(73.37, 54.98), 4326)::geography, 'published'),
 (7, '2026-07-07', 'day',   'Саратовський НПЗ зупинив роботу', NULL, 'strike', ST_SetSRID(ST_MakePoint(46.03, 51.53), 4326)::geography, 'published'),
 (8, '2026-08-03', 'day',   'Переробка в Росії на мінімумі з 2002 року', '3,6 млн бар/добу в липні проти норми 5,3-5,6.', 'economy', NULL, 'published'),
 (9, '2026-08-01', 'month', 'Шесхарис: 9 днів без відвантажень', 'Завантаження в Новоросійську -58% за місяць.', 'strike', ST_SetSRID(ST_MakePoint(37.79, 44.72), 4326)::geography, 'published');
SELECT setval('event_id_seq', 9);

INSERT INTO event_source (event_id, source_id) VALUES
 (1, 6), (2, 9), (3, 10), (4, 13), (5, 14), (6, 11), (6, 12), (7, 6), (8, 5), (9, 1);

INSERT INTO event_actor (event_id, actor_id, role) VALUES
 (1, 'UKR', 'initiator'), (1, 'RUS', 'target'),
 (2, 'USA', 'initiator'), (2, 'ISR', 'initiator'), (2, 'IRN', 'target'),
 (3, 'IRN', 'initiator'),
 (4, 'UKR', 'initiator'),
 (5, 'USA', 'initiator'), (5, 'IRN', 'participant'),
 (6, 'UKR', 'initiator'), (6, 'RUS', 'target'),
 (7, 'UKR', 'initiator'), (7, 'RUS', 'target'),
 (8, 'RUS', 'participant'),
 (9, 'UKR', 'initiator'), (9, 'RUS', 'target');

-- Казна
INSERT INTO metric (series, actor_id, period_start, period_end, value, unit, source_id, note_uk) VALUES
 ('rus.fossil_export_revenue', 'RUS', '2026-08-01', '2026-08-31', 604, 'EUR_mln_per_day', 1, 'Експорт викопного палива'),
 ('rus.crude_buyer_share.CHN', 'RUS', '2026-08-01', '2026-08-31', 50, 'percent', 1, NULL),
 ('rus.crude_buyer_share.IND', 'RUS', '2026-08-01', '2026-08-31', 37, 'percent', 1, NULL),
 ('rus.crude_buyer_share.TUR', 'RUS', '2026-08-01', '2026-08-31', 5, 'percent', 1, NULL),
 ('rus.crude_buyer_share.EU',  'RUS', '2026-08-01', '2026-08-31', 5, 'percent', 1, NULL),
 ('rus.oil_gas_budget_revenue', 'RUS', '2025-01-01', '2025-12-31', 8.5, 'RUB_trln', 2, NULL),
 ('rus.budget_expenditure',     'RUS', '2025-01-01', '2025-12-31', 42.9, 'RUB_trln', 2, NULL),
 ('rus.military_expenditure',   'RUS', '2025-01-01', '2025-12-31', 16.0, 'RUB_trln', 3, 'Оцінка SIPRI'),
 ('rus.refinery_runs',          'RUS', '2026-07-01', '2026-07-31', 3.6, 'mbpd', 5, 'Мінімум з 2002 року'),
 ('rus.refinery_runs',          'RUS', '2021-01-01', '2021-12-31', 5.6, 'mbpd', 15, NULL),
 ('rus.crude_buyer_share.EUROPE', 'RUS', '2021-01-01', '2021-12-31', 51, 'percent', 15, '2,4 з 4,7 млн бар/добу'),
 ('rus.crude_buyer_share.CHN',    'RUS', '2021-01-01', '2021-12-31', 34, 'percent', 15, '1,6 з 4,7 млн бар/добу'),
 ('ukr.defense_share_of_spending', 'UKR', '2026-01-01', '2026-06-30', 63, 'percent', 7, NULL),
 ('world.military_expenditure', NULL, '2025-01-01', '2025-12-31', 2887, 'USD_bn', 8, NULL);
