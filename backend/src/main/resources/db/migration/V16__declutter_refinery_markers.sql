-- 15 НПЗ мали свої реальні координати, але на дефолтному (світовому) зумі
-- карти вони буквально накладались на портрети лордів РФ/БЛР/УКР — надто
-- щільно один до одного й до РФ-герба в проекції. Точки зсунуті (розрахунок:
-- та ж fitBounds-проекція, що і для домів раніше) в межах свого регіону —
-- лишаються символічними «десь там», а не прив'язкою до конкретного заводу
-- по вулиці, як і домовились: точність координат тут не критична.
UPDATE event SET geom = ST_SetSRID(ST_MakePoint(37.515, 55.108), 4326)::geography WHERE title_uk = 'Удар по Рязанському НПЗ';
UPDATE event SET geom = ST_SetSRID(ST_MakePoint(71.171, 55.451), 4326)::geography WHERE title_uk = 'Удар по Омському НПЗ';
UPDATE event SET geom = ST_SetSRID(ST_MakePoint(44.705, 52.198), 4326)::geography WHERE title_uk = 'Саратовський НПЗ зупинив роботу';
UPDATE event SET geom = ST_SetSRID(ST_MakePoint(40.063, 47.000), 4326)::geography WHERE title_uk = 'Шесхарис: 9 днів без відвантажень';
UPDATE event SET geom = ST_SetSRID(ST_MakePoint(37.697, 58.052), 4326)::geography WHERE title_uk = 'Удар по Московському НПЗ (Капотня)';
UPDATE event SET geom = ST_SetSRID(ST_MakePoint(52.601, 56.061), 4326)::geography WHERE title_uk = 'Удар по Куйбишевському НПЗ (Самара)';
UPDATE event SET geom = ST_SetSRID(ST_MakePoint(39.979, 50.500), 4326)::geography WHERE title_uk = 'Удар по Новошахтинському заводу нафтопродуктів';
UPDATE event SET geom = ST_SetSRID(ST_MakePoint(58.087, 58.920), 4326)::geography WHERE title_uk = 'Удар по ПНОС (Лукойл-Пермнафтооргсинтез)';
UPDATE event SET geom = ST_SetSRID(ST_MakePoint(42.945, 55.571), 4326)::geography WHERE title_uk = 'Удар по Нижегородському НПЗ (Кстово)';
UPDATE event SET geom = ST_SetSRID(ST_MakePoint(46.452, 48.597), 4326)::geography WHERE title_uk = 'Удар по Волгоградському НПЗ';
UPDATE event SET geom = ST_SetSRID(ST_MakePoint(29.834, 59.822), 4326)::geography WHERE title_uk = 'Удар по КІНЕФ (Кириши)';
UPDATE event SET geom = ST_SetSRID(ST_MakePoint(51.120, 52.705), 4326)::geography WHERE title_uk = 'Удар по Сизранському НПЗ';
UPDATE event SET geom = ST_SetSRID(ST_MakePoint(41.241, 60.419), 4326)::geography WHERE title_uk = 'Удар по Ярославському НПЗ (Слов''янафта-ЯНОС)';
UPDATE event SET geom = ST_SetSRID(ST_MakePoint(43.000, 43.980), 4326)::geography WHERE title_uk = 'Удар по Туапсинському НПЗ';
UPDATE event SET geom = ST_SetSRID(ST_MakePoint(38.400, 44.200), 4326)::geography WHERE title_uk = 'Удар по Ільському НПЗ';
