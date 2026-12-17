-- Іран: після фіктивної смерті Хаменеї (28.02.2026) наступника у базі не було.
-- Додаємо реального президента Ірану Масуда Пезешкіана під його справжньою
-- посадою («Президент», не «Верховний лідер» — цю посаду ніхто не займав).
-- valid_from навмисно = дню завершення ролі Хаменеї (а не реальній даті
-- інавгурації 28.07.2024): у actor_role LIMIT 1 ORDER BY valid_from DESC,
-- тож більш рання дата дала б конфлікт пріоритету з роллю Хаменеї в 2024-2026.
INSERT INTO source (url, publisher, title, published_at, tier) VALUES
 ('https://en.wikipedia.org/wiki/Masoud_Pezeshkian', 'Wikipedia', 'Masoud Pezeshkian', '2026-02-28', 2),
 ('https://en.wikipedia.org/wiki/Mohamed_bin_Zayed_Al_Nahyan', 'Wikipedia', 'Mohamed bin Zayed Al Nahyan', '2022-05-14', 2);

INSERT INTO actor (id, type, name_uk) VALUES
 ('pezeshkian', 'person', 'Масуд Пезешкіан');

INSERT INTO actor_role (person_id, org_id, role_uk, valid_from, valid_to, source_id) VALUES
 ('pezeshkian', 'IRN', 'Президент',
     '2026-02-28', NULL,
     (SELECT id FROM source WHERE publisher = 'Wikipedia' AND title = 'Masoud Pezeshkian'));

UPDATE actor SET
  portrait_path = 'assets/portraits/styled/pezeshkian.webp',
  portrait_source_url = 'https://commons.wikimedia.org/wiki/File:Masoud_Pezeshkian_2024_portrait.jpg',
  portrait_author = 'khamenei.ir',
  portrait_license = 'CC BY 4.0',
  portrait_license_url = 'https://creativecommons.org/licenses/by/4.0',
  portrait_modified = TRUE
 WHERE id = 'pezeshkian';

-- ОАЕ як новий дім: реальна держава (a3 = ARE, є в countries.geojson),
-- лорд — Мухаммед бін Заєд Аль Нахаян, чинний президент ОАЕ.
INSERT INTO actor (id, type, name_uk, code, color, motto_uk, anchor_lat, anchor_lon) VALUES
 ('ARE', 'state', 'ОАЕ', 'AE', '#3a6b52', 'Нейтралітет як бізнес-модель', 24.0, 54.0);

INSERT INTO actor (id, type, name_uk) VALUES
 ('mbz', 'person', 'Мухаммед бін Заєд Аль Нахаян');

INSERT INTO actor_role (person_id, org_id, role_uk, valid_from, valid_to, source_id) VALUES
 ('mbz', 'ARE', 'Президент',
     '2022-05-14', NULL,
     (SELECT id FROM source WHERE publisher = 'Wikipedia' AND title = 'Mohamed bin Zayed Al Nahyan'));

UPDATE actor SET
  portrait_path = 'assets/portraits/styled/mbz.webp',
  portrait_source_url = 'https://commons.wikimedia.org/wiki/File:Sheikh-Mohamed-bin-Zayed.jpg',
  portrait_author = 'Ryan Carter / Crown Prince Court - Abu Dhabi',
  portrait_license = 'CC BY-SA 4.0',
  portrait_license_url = 'https://creativecommons.org/licenses/by-sa/4.0',
  portrait_modified = TRUE
 WHERE id = 'mbz';
