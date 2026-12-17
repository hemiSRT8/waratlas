-- Склад блоків (NATO, згодом EU тощо): хто член і з якої дати; hub — центр, від якого йдуть рішення (для NATO — США).
-- country_id — ISO alpha-3 (як у Natural Earth), без FK на actor: більшість членів не мають власного дому.
CREATE TABLE bloc_member (
    bloc_id    TEXT    NOT NULL REFERENCES actor (id),
    country_id TEXT    NOT NULL,
    joined     DATE    NOT NULL,
    hub        BOOLEAN NOT NULL DEFAULT FALSE,
    source_id  BIGINT  REFERENCES source (id),
    PRIMARY KEY (bloc_id, country_id)
);

INSERT INTO source (url, publisher, title, tier) VALUES
    ('https://www.nato.int/cps/en/natohq/topics_52044.htm', 'NATO', 'NATO member countries', 1)
ON CONFLICT (url) DO NOTHING;

INSERT INTO bloc_member (bloc_id, country_id, joined, hub, source_id)
SELECT 'NATO', v.country_id, v.joined, v.country_id = 'USA', s.id
  FROM (VALUES
    ('BEL', DATE '1949-08-24'), ('CAN', DATE '1949-08-24'), ('DNK', DATE '1949-08-24'), ('FRA', DATE '1949-08-24'),
    ('ISL', DATE '1949-08-24'), ('ITA', DATE '1949-08-24'), ('LUX', DATE '1949-08-24'), ('NLD', DATE '1949-08-24'),
    ('NOR', DATE '1949-08-24'), ('PRT', DATE '1949-08-24'), ('GBR', DATE '1949-08-24'), ('USA', DATE '1949-08-24'),
    ('GRC', DATE '1952-02-18'), ('TUR', DATE '1952-02-18'),
    ('DEU', DATE '1955-05-06'),
    ('ESP', DATE '1982-05-30'),
    ('CZE', DATE '1999-03-12'), ('HUN', DATE '1999-03-12'), ('POL', DATE '1999-03-12'),
    ('BGR', DATE '2004-03-29'), ('EST', DATE '2004-03-29'), ('LVA', DATE '2004-03-29'), ('LTU', DATE '2004-03-29'),
    ('ROU', DATE '2004-03-29'), ('SVK', DATE '2004-03-29'), ('SVN', DATE '2004-03-29'),
    ('ALB', DATE '2009-04-01'), ('HRV', DATE '2009-04-01'),
    ('MNE', DATE '2017-06-05'),
    ('MKD', DATE '2020-03-27'),
    ('FIN', DATE '2023-04-04'),
    ('SWE', DATE '2024-03-07')
  ) AS v (country_id, joined), source s
 WHERE s.url = 'https://www.nato.int/cps/en/natohq/topics_52044.htm';
