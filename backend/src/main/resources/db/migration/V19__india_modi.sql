-- Новий дім: Індія. Лорд — реальний глава уряду (прем'єр-міністр).
INSERT INTO actor (id, type, name_uk, code, color, motto_uk, anchor_lat, anchor_lon) VALUES
 ('IND', 'state', 'Індія', 'IN', '#ff9933', NULL, 28.6, 77.2);

INSERT INTO actor (id, type, name_uk) VALUES
 ('modi', 'person', 'Нарендра Моді');

-- TODO source_id для ролей без источника
INSERT INTO actor_role (person_id, org_id, role_uk, valid_from, valid_to, source_id) VALUES
 ('modi', 'IND', 'Прем''єр-міністр', '2014-05-26', NULL, NULL);

UPDATE actor SET portrait_path = 'assets/portraits/styled/modi.webp', portrait_source_url = 'https://commons.wikimedia.org/wiki/File:Prime_Minister_Of_Bharat_Shri_Narendra_Damodardas_Modi.jpg', portrait_author = 'Prime Minister''s Office', portrait_license = 'GODL-India', portrait_license_url = 'https://data.gov.in/sites/default/files/Gazette_Notification_OGDL.pdf', portrait_modified = TRUE WHERE id = 'modi';
