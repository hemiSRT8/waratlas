-- Росія: Москва впритул до України → портрет над Сибіром; Китай: Пекін на східному краю → портрет над центром країни
UPDATE map_country SET label_lat = 61.0, label_lon = 95.0 WHERE country_id = 'RUS';
UPDATE map_country SET label_lat = 34.0, label_lon = 103.0 WHERE country_id = 'CHN';
