-- Ще 11 НПЗ з хвилі ударів по нафтопереробці РФ (2025-2026), знайдені й
-- перевірені (дата+джерело) через веб-пошук — Рязанський/Саратовський вже
-- були в базі раніше (V2), тут решта зі списку користувача.
INSERT INTO source (url, publisher, title, published_at, tier) VALUES
 ('https://meduza.io/en/news/2026/09/21/reuters-ukrainian-drone-attack-halts-oil-processing-at-moscow-refinery-on-final-day-of-russia-s-state-duma-election-repairs-could-take-weeks', 'Meduza (Reuters)', 'Drone attack halts oil processing at Moscow refinery', '2026-09-21', 1),
 ('https://kyivindependent.com/ukrainian-forces-strike-russian-oil-refinery-in-samara-oblast-in-overnight-drone-attack/', 'Kyiv Independent', 'Ukrainian forces strike Russian oil refinery in Samara Oblast', '2026-09-22', 1),
 ('https://www.usnews.com/news/world/articles/2026-09-25/russias-novoshakhtinsk-oil-refinery-suspends-operations-after-drone-attack-governor-says', 'US News', 'Novoshakhtinsk oil refinery suspends operations after drone attack', '2026-09-25', 1),
 ('https://united24media.com/war-in-ukraine/major-russian-lukoil-refinery-targeted-in-second-drone-attack-since-august-22851', 'UNITED24 Media', 'Second drone strike hits major Lukoil refinery in Perm Krai', '2026-08-21', 1),
 ('https://www.pravda.com.ua/eng/news/2026/07/03/8042295/', 'Ukrainska Pravda', 'Lukoil''s largest oil refinery halts operations after drone attack', '2026-07-03', 1),
 ('https://kyivindependent.com/russian-oil-refinery-reportedly-struck-by-ukrainian-drones-in-volgograd/', 'Kyiv Independent', 'Russian oil refinery struck by Ukrainian drones in Volgograd', '2026-05-29', 1),
 ('https://euromaidanpress.com/2026/08/30/ukraine-strikes-russias-second-largest-oil-refinery-again/', 'Euromaidan Press', 'Ukraine strikes Russia''s second-largest oil refinery again', '2026-08-30', 1),
 ('https://kyivindependent.com/russian-oil-refinery-in-syzran-reportedly-struck-in-ukrainian-attack/', 'Kyiv Independent', 'Syzran oil refinery halts operation after drone strike', '2026-05-21', 1),
 ('https://www.themoscowtimes.com/2026/08/28/ukrainian-drone-attack-kills-one-sparks-fire-at-yaroslavl-oil-refinery-a93595', 'The Moscow Times', 'Ukrainian drone attack kills one, sparks fire at Yaroslavl oil refinery', '2026-08-28', 1),
 ('https://kyivindependent.com/russias-hard-hit-tuapse-oil-refinery-struck-by-ukrainian-drones-for-4th-time-as-fires-ravage-site/', 'Kyiv Independent', 'Tuapse oil refinery struck by Ukrainian drones for 4th time', '2026-05-01', 1),
 ('https://www.themoscowtimes.com/2026/08/08/ukraine-strikes-oil-refinery-in-russias-krasnodar-region-in-drone-attack-a93441', 'The Moscow Times', 'Ukraine strikes oil refinery in Russia''s Krasnodar region', '2026-08-08', 1);

INSERT INTO event (event_date, date_precision, title_uk, summary_uk, type, category, geom, status) VALUES
 ('2026-09-20', 'day', 'Удар по Московському НПЗ (Капотня)', 'Загорілись обидві установки первинної переробки, ремонт може зайняти тижні.', 'strike', 'infrastructure', ST_SetSRID(ST_MakePoint(37.775, 55.660), 4326)::geography, 'published'),
 ('2026-09-21', 'day', 'Удар по Куйбишевському НПЗ (Самара)', 'Уражено дві основні установки первинної переробки, масштабна пожежа.', 'strike', 'infrastructure', ST_SetSRID(ST_MakePoint(50.208, 53.150), 4326)::geography, 'published'),
 ('2026-09-25', 'day', 'Удар по Новошахтинському заводу нафтопродуктів', 'Завод призупинив роботу після удару дронів.', 'strike', 'infrastructure', ST_SetSRID(ST_MakePoint(39.938, 47.755), 4326)::geography, 'published'),
 ('2026-08-21', 'day', 'Удар по ПНОС (Лукойл-Пермнафтооргсинтез)', 'Другий удар дронами з початку серпня, масштабна пожежа на установках.', 'strike', 'infrastructure', ST_SetSRID(ST_MakePoint(56.150, 57.953), 4326)::geography, 'published'),
 ('2026-07-02', 'day', 'Удар по Нижегородському НПЗ (Кстово)', 'Четвертий за розміром завод Лукойла в РФ, потужна пожежа після удару.', 'strike', 'infrastructure', ST_SetSRID(ST_MakePoint(44.166, 56.152), 4326)::geography, 'published'),
 ('2026-05-29', 'day', 'Удар по Волгоградському НПЗ', 'Уражені установки АВТ, завод повністю зупиняв переробку нафти.', 'strike', 'infrastructure', ST_SetSRID(ST_MakePoint(44.462, 48.649), 4326)::geography, 'published'),
 ('2026-08-30', 'day', 'Удар по КІНЕФ (Кириши)', 'Другий за потужністю НПЗ Росії повністю зупинив переробку нафти.', 'strike', 'infrastructure', ST_SetSRID(ST_MakePoint(32.033, 59.448), 4326)::geography, 'published'),
 ('2026-05-21', 'day', 'Удар по Сизранському НПЗ', 'Завод зупинив роботу після удару дронів по ключових установках.', 'strike', 'infrastructure', ST_SetSRID(ST_MakePoint(48.435, 53.180), 4326)::geography, 'published'),
 ('2026-08-28', 'day', 'Удар по Ярославському НПЗ (Слов''янафта-ЯНОС)', 'Один із найбільших НПЗ Росії, восьмий удар по заводу за 2026 рік.', 'strike', 'infrastructure', ST_SetSRID(ST_MakePoint(39.905, 57.630), 4326)::geography, 'published'),
 ('2026-05-01', 'day', 'Удар по Туапсинському НПЗ', 'Четвертий удар по заводу за місяць, масштабні пожежі на резервуарах.', 'strike', 'infrastructure', ST_SetSRID(ST_MakePoint(39.070, 44.096), 4326)::geography, 'published'),
 ('2026-08-08', 'day', 'Удар по Ільському НПЗ', 'Щонайменше 16-й удар по заводу з початку повномасштабної війни.', 'strike', 'infrastructure', ST_SetSRID(ST_MakePoint(38.556, 44.833), 4326)::geography, 'published');

INSERT INTO event_actor (event_id, actor_id, role)
  SELECT id, 'UKR', 'initiator' FROM event WHERE title_uk IN (
    'Удар по Московському НПЗ (Капотня)', 'Удар по Куйбишевському НПЗ (Самара)',
    'Удар по Новошахтинському заводу нафтопродуктів', 'Удар по ПНОС (Лукойл-Пермнафтооргсинтез)',
    'Удар по Нижегородському НПЗ (Кстово)', 'Удар по Волгоградському НПЗ',
    'Удар по КІНЕФ (Кириши)', 'Удар по Сизранському НПЗ',
    'Удар по Ярославському НПЗ (Слов''янафта-ЯНОС)', 'Удар по Туапсинському НПЗ',
    'Удар по Ільському НПЗ');
INSERT INTO event_actor (event_id, actor_id, role)
  SELECT id, 'RUS', 'target' FROM event WHERE title_uk IN (
    'Удар по Московському НПЗ (Капотня)', 'Удар по Куйбишевському НПЗ (Самара)',
    'Удар по Новошахтинському заводу нафтопродуктів', 'Удар по ПНОС (Лукойл-Пермнафтооргсинтез)',
    'Удар по Нижегородському НПЗ (Кстово)', 'Удар по Волгоградському НПЗ',
    'Удар по КІНЕФ (Кириши)', 'Удар по Сизранському НПЗ',
    'Удар по Ярославському НПЗ (Слов''янафта-ЯНОС)', 'Удар по Туапсинському НПЗ',
    'Удар по Ільському НПЗ');

INSERT INTO event_source (event_id, source_id)
  SELECT e.id, s.id FROM event e JOIN source s ON
    (e.title_uk = 'Удар по Московському НПЗ (Капотня)' AND s.url LIKE '%meduza.io%repairs-could-take-weeks') OR
    (e.title_uk = 'Удар по Куйбишевському НПЗ (Самара)' AND s.url LIKE '%samara-oblast-in-overnight%') OR
    (e.title_uk = 'Удар по Новошахтинському заводу нафтопродуктів' AND s.url LIKE '%novoshakhtinsk-oil-refinery-suspends%') OR
    (e.title_uk = 'Удар по ПНОС (Лукойл-Пермнафтооргсинтез)' AND s.url LIKE '%major-russian-lukoil-refinery-targeted%') OR
    (e.title_uk = 'Удар по Нижегородському НПЗ (Кстово)' AND s.url LIKE '%pravda.com.ua%') OR
    (e.title_uk = 'Удар по Волгоградському НПЗ' AND s.url LIKE '%struck-by-ukrainian-drones-in-volgograd%') OR
    (e.title_uk = 'Удар по КІНЕФ (Кириши)' AND s.url LIKE '%second-largest-oil-refinery-again%') OR
    (e.title_uk = 'Удар по Сизранському НПЗ' AND s.url LIKE '%syzran-oil-refinery%') OR
    (e.title_uk = 'Удар по Ярославському НПЗ (Слов''янафта-ЯНОС)' AND s.url LIKE '%yaroslavl-oil-refinery%') OR
    (e.title_uk = 'Удар по Туапсинському НПЗ' AND s.url LIKE '%tuapse-oil-refinery%') OR
    (e.title_uk = 'Удар по Ільському НПЗ' AND s.url LIKE '%krasnodar-region-in-drone-attack%');
