-- Коди країн — ISO 3166-1 alpha-2, як в усіх інших (були українські абревіатури КНР, КНДР, РФ).
UPDATE actor SET code = 'CN' WHERE id = 'CHN';
UPDATE actor SET code = 'KP' WHERE id = 'PRK';
UPDATE actor SET code = 'RU' WHERE id = 'RUS';
