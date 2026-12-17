-- Штаб-квартира блоку: звідки на мапі «йде» підтримка блоку (для NATO — Брюссель, а не найближча до фронту країна).
CREATE TABLE bloc (
    id        TEXT PRIMARY KEY REFERENCES actor (id),
    hq_city   TEXT    NOT NULL,
    hq_lat    NUMERIC NOT NULL,
    hq_lon    NUMERIC NOT NULL,
    source_id BIGINT REFERENCES source (id)
);

INSERT INTO source (url, publisher, title, tier) VALUES
    ('https://www.nato.int/cps/en/natohq/topics_49284.htm', 'NATO', 'NATO Headquarters', 1)
ON CONFLICT (url) DO NOTHING;

INSERT INTO bloc (id, hq_city, hq_lat, hq_lon, source_id)
SELECT 'NATO', 'Brussels', 50.879, 4.426, id FROM source WHERE url = 'https://www.nato.int/cps/en/natohq/topics_49284.htm';
