-- Рівні лордів за вагою (впливає на розмір портрета й на те, з якого зуму його видно):
-- 1 — головні гравці (Китай, США); 2 — великі держави; 3 — нейтрали стартового кадру; 4–5 — з'являються з наближенням.
UPDATE map_country SET tier = 1 WHERE country_id IN ('CHN', 'USA');
UPDATE map_country SET tier = 2 WHERE country_id IN ('RUS', 'IND', 'DEU', 'FRA', 'UKR', 'ISR', 'ARE');
UPDATE map_country SET tier = 3 WHERE country_id IN ('TUR');
UPDATE map_country SET tier = 4 WHERE country_id IN ('GBR', 'JPN', 'IRN', 'PRK', 'SAU');
UPDATE map_country SET tier = 5 WHERE country_id IN ('ITA', 'KOR', 'PAK', 'BLR');
