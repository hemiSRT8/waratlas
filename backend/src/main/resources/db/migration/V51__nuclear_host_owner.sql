-- Чия зброя розміщена в країні-господарі (для ліній «розміщено за кордоном» у Doomsday) і англійські примітки.
ALTER TABLE nuclear_host ADD COLUMN owner_id TEXT REFERENCES actor (id);
UPDATE nuclear_host SET owner_id = 'USA' WHERE country_id IN ('DEU', 'ITA', 'TUR');
UPDATE nuclear_host SET owner_id = 'RUS' WHERE country_id = 'BLR';
