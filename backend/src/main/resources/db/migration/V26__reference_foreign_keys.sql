-- Звʼязки довідкових таблиць: код країни → actor(id), джерела наборів даних → source.

-- рядки без актора (напр. POL у map_country) — прибираємо, інакше FK не створиться
DELETE FROM map_country WHERE country_id NOT IN (SELECT id FROM actor);

ALTER TABLE alliance         ADD FOREIGN KEY (head)       REFERENCES actor (id);
ALTER TABLE alliance_member  ADD FOREIGN KEY (country_id) REFERENCES actor (id);
ALTER TABLE alliance_link    ADD FOREIGN KEY (a)          REFERENCES actor (id),
                             ADD FOREIGN KEY (b)          REFERENCES actor (id);
ALTER TABLE country_manpower ADD FOREIGN KEY (country_id) REFERENCES actor (id);
ALTER TABLE nuclear_arsenal  ADD FOREIGN KEY (country_id) REFERENCES actor (id);
ALTER TABLE nuclear_host     ADD FOREIGN KEY (country_id) REFERENCES actor (id);
ALTER TABLE map_country      ADD FOREIGN KEY (country_id) REFERENCES actor (id);
ALTER TABLE corporation      ADD FOREIGN KEY (lord)       REFERENCES actor (id);

-- країна — лише в одному Домі
ALTER TABLE alliance_member ADD UNIQUE (country_id);

-- джерела наборів даних — у спільній таблиці source
INSERT INTO source (url, publisher, title, tier)
SELECT v.url, v.publisher, v.title, v.tier
  FROM (VALUES
    ('https://population.un.org/wpp/', 'UN DESA', 'UN World Population Prospects 2024', 1),
    ('https://www.iiss.org/publications/the-military-balance/', 'IISS', 'IISS Military Balance 2024 (open summaries)', 2),
    ('https://fas.org/initiative/status-world-nuclear-forces/', 'FAS', 'FAS Status of World Nuclear Forces 2024', 2),
    ('https://www.sipri.org/yearbook/2024', 'SIPRI', 'SIPRI Yearbook 2024', 1)
  ) AS v (url, publisher, title, tier)
 WHERE NOT EXISTS (SELECT 1 FROM source s WHERE s.url = v.url);

CREATE TABLE dataset_source (
    dataset_id TEXT   NOT NULL REFERENCES dataset (id),
    source_id  BIGINT NOT NULL REFERENCES source (id),
    sort_order INT    NOT NULL,
    PRIMARY KEY (dataset_id, source_id)
);

INSERT INTO dataset_source (dataset_id, source_id, sort_order)
SELECT v.dataset_id, s.id, v.sort_order
  FROM (VALUES
    ('manpower', 'https://population.un.org/wpp/', 1),
    ('manpower', 'https://www.iiss.org/publications/the-military-balance/', 2),
    ('nuclear', 'https://fas.org/initiative/status-world-nuclear-forces/', 1),
    ('nuclear', 'https://www.sipri.org/yearbook/2024', 2)
  ) AS v (dataset_id, url, sort_order)
  JOIN source s ON s.url = v.url;

ALTER TABLE dataset DROP COLUMN source;
