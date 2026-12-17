-- Інтерфейс поки англійською; українська й російська — пізніше.
-- Тому поруч із *_uk додаємо *_en і заповнюємо; API віддає *_en (а якщо порожньо — *_uk).
-- Коли з'явиться вибір мови, бекенд просто братиме потрібну колонку.

ALTER TABLE actor      ADD COLUMN name_en TEXT, ADD COLUMN motto_en TEXT;
ALTER TABLE actor_role ADD COLUMN role_en TEXT;
ALTER TABLE relation   ADD COLUMN label_en TEXT;
ALTER TABLE event      ADD COLUMN title_en TEXT, ADD COLUMN summary_en TEXT,
                       ADD COLUMN chokepoint_label_en TEXT, ADD COLUMN chokepoint_status_en TEXT;

UPDATE actor a SET name_en = v.name, motto_en = v.motto
  FROM (VALUES
    ('ARE', 'UAE', 'Neutrality as a business model'),
    ('BLR', 'Belarus', NULL),
    ('CHN', 'China', 'Buys while it''s cheap'),
    ('DEU', 'Germany', NULL),
    ('EU', 'EU', 'Pays and still buys'),
    ('FRA', 'France', NULL),
    ('GBR', 'United Kingdom', NULL),
    ('IND', 'India', NULL),
    ('IRN', 'Iran', 'The strait as a weapon'),
    ('ISR', 'Israel', NULL),
    ('ITA', 'Italy', NULL),
    ('JPN', 'Japan', NULL),
    ('KOR', 'South Korea', NULL),
    ('NATO', 'NATO', NULL),
    ('PAK', 'Pakistan', NULL),
    ('POL', 'Poland', NULL),
    ('PRK', 'North Korea', NULL),
    ('RUS', 'Russia', 'Oil pays for the war'),
    ('SAU', 'Saudi Arabia', NULL),
    ('TUR', 'Türkiye', 'Trades with everyone'),
    ('UKR', 'Ukraine', 'Holding the line'),
    ('USA', 'United States', 'The largest arsenal'),
    ('bennett', 'Naftali Bennett', NULL),
    ('biden', 'Joe Biden', NULL),
    ('draghi', 'Mario Draghi', NULL),
    ('erdogan', 'Recep Tayyip Erdoğan', NULL),
    ('johnson', 'Boris Johnson', NULL),
    ('khamenei', 'Ali Khamenei', NULL),
    ('kim', 'Kim Jong Un', NULL),
    ('lapid', 'Yair Lapid', NULL),
    ('leejm', 'Lee Jae-myung', NULL),
    ('lukashenko', 'Alexander Lukashenko', NULL),
    ('macron', 'Emmanuel Macron', NULL),
    ('mbs', 'Mohammed bin Salman', NULL),
    ('mbz', 'Mohamed bin Zayed Al Nahyan', NULL),
    ('meloni', 'Giorgia Meloni', NULL),
    ('merkel', 'Angela Merkel', NULL),
    ('merz', 'Friedrich Merz', NULL),
    ('modi', 'Narendra Modi', NULL),
    ('morawiecki', 'Mateusz Morawiecki', NULL),
    ('netanyahu', 'Benjamin Netanyahu', NULL),
    ('pezeshkian', 'Masoud Pezeshkian', NULL),
    ('putin', 'Vladimir Putin', NULL),
    ('rutte', 'Mark Rutte', NULL),
    ('scholz', 'Olaf Scholz', NULL),
    ('sharif', 'Shehbaz Sharif', NULL),
    ('starmer', 'Keir Starmer', NULL),
    ('stoltenberg', 'Jens Stoltenberg', NULL),
    ('sunak', 'Rishi Sunak', NULL),
    ('takaichi', 'Sanae Takaichi', NULL),
    ('trump', 'Donald Trump', NULL),
    ('truss', 'Liz Truss', NULL),
    ('tusk', 'Donald Tusk', NULL),
    ('vonderleyen', 'Ursula von der Leyen', NULL),
    ('xi', 'Xi Jinping', NULL),
    ('zelensky', 'Volodymyr Zelenskyy', NULL)
  ) AS v (id, name, motto)
 WHERE a.id = v.id;

-- посади: однакові українські назви → одна англійська
UPDATE actor_role SET role_en = CASE role_uk
    WHEN 'Президент' THEN 'President'
    WHEN 'Прем''єр-міністр' THEN 'Prime Minister'
    WHEN 'Канцлер' THEN 'Chancellor'
    WHEN 'Верховний лідер' THEN 'Supreme Leader'
    WHEN 'Генеральний секретар' THEN 'Secretary General'
    WHEN 'Голова Єврокомісії' THEN 'President of the European Commission'
    WHEN 'Голова КНР' THEN 'President of the PRC'
  END;

UPDATE relation r SET label_en = v.label
  FROM (VALUES
    (1, 'Union State'),
    (2, '"No limits" friendship'),
    (3, 'Full-scale invasion'),
    (4, 'Comprehensive strategic partnership treaty'),
    (5, 'Comprehensive strategic partnership treaty'),
    (6, 'NATO-Ukraine Council'),
    (7, 'Accession negotiations'),
    (8, 'Minerals deal'),
    (9, 'US and Israeli strikes'),
    (10, 'US and Israeli strikes')
  ) AS v (id, label)
 WHERE r.id = v.id;

UPDATE event e SET title_en = v.title, summary_en = v.summary
  FROM (VALUES
    (1, 'Strike on the Ryazan refinery', 'One of the main fuel arteries supplying Moscow.'),
    (2, 'US and Israeli strikes on Iran; Khamenei killed', NULL),
    (3, 'Iran closes the Strait of Hormuz', 'About 20% of the world''s seaborne oil and LNG exports passed through the strait.'),
    (4, 'Rada adds UAH 1.56 trillion for defence', NULL),
    (5, 'US eases oil sanctions on Iran', NULL),
    (6, 'Strike on the Omsk refinery', 'Russia''s largest refinery, over 2,500 km from the border. 75% of capacity lost.'),
    (7, 'Saratov refinery halts operations', NULL),
    (8, 'Russian refining at its lowest since 2002', '3.6 million bbl/day in July versus a normal 5.3–5.6.'),
    (9, 'Sheskharis: 9 days without loadings', 'Loadings in Novorossiysk down 58% month on month.'),
    (10, 'Strike on the Moscow refinery (Kapotnya)', 'Both primary distillation units caught fire; repairs may take weeks.'),
    (11, 'Strike on the Kuibyshev refinery (Samara)', 'Two main primary distillation units hit; large fire.'),
    (12, 'Strike on the Novoshakhtinsk petroleum products plant', 'The plant suspended operations after a drone strike.'),
    (13, 'Strike on PNOS (Lukoil-Permnefteorgsintez)', 'Second drone strike since early August; large fire at the units.'),
    (14, 'Strike on the Nizhny Novgorod refinery (Kstovo)', 'Lukoil''s fourth-largest plant in Russia; major fire after the strike.'),
    (15, 'Strike on the Volgograd refinery', 'CDU/VDU units hit; the plant fully halted crude processing.'),
    (16, 'Strike on KINEF (Kirishi)', 'Russia''s second-largest refinery fully halted crude processing.'),
    (17, 'Strike on the Syzran refinery', 'The plant halted operations after drones hit key units.'),
    (18, 'Strike on the Yaroslavl refinery (Slavneft-YANOS)', 'One of Russia''s largest refineries; the eighth strike on the plant in 2026.'),
    (19, 'Strike on the Tuapse refinery', 'Fourth strike on the plant this month; large fires at the tank farm.'),
    (20, 'Strike on the Ilsky refinery', 'At least the 16th strike on the plant since the full-scale war began.')
  ) AS v (id, title, summary)
 WHERE e.id = v.id;

UPDATE event SET chokepoint_label_en = 'STRAIT OF HORMUZ', chokepoint_status_en = 'CLOSED' WHERE id = 3;
