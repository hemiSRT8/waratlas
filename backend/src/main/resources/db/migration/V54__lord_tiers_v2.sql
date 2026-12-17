-- Рівні портретів v2. Завжди видно: 1 — США, Китай; 2 — великі держави й сторони воєн; 3 — регіональні ваги.
-- З наближенням: 4 (~2.4) і 5 (~3.3). Польща вперше на мапі: столиця Варшава, підпис — у центрі країни.
UPDATE map_country SET tier = 1 WHERE country_id IN ('USA', 'CHN');
UPDATE map_country SET tier = 2 WHERE country_id IN ('RUS', 'UKR', 'GBR', 'DEU', 'FRA', 'IND', 'ISR', 'IRN', 'POL');
UPDATE map_country SET tier = 3 WHERE country_id IN ('TUR', 'SAU', 'ARE', 'JPN');
UPDATE map_country SET tier = 4 WHERE country_id IN ('PRK', 'ITA', 'KOR', 'PAK');
UPDATE map_country SET tier = 5 WHERE country_id IN ('BLR');
UPDATE map_country SET on_map = true, capital = 'Warsaw', lat = 52.23, lon = 21.01, label_lat = 52.1, label_lon = 19.4 WHERE country_id = 'POL';
