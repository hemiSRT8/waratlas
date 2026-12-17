-- Точка портрета: де малювати портрет лорда, якщо столиця на краю країни
-- (портрет над своєю країною, а не над океаном). Якір (lat/lon — столиця) не змінюється,
-- від портрета до якоря — виноска. NULL — портрет на самій столиці.

ALTER TABLE map_country
    ADD COLUMN label_lat NUMERIC,
    ADD COLUMN label_lon NUMERIC;

-- США: Вашингтон на східному узбережжі → портрет над центром країни (Канзас)
UPDATE map_country SET label_lat = 38.5, label_lon = -95.0 WHERE country_id = 'USA';
