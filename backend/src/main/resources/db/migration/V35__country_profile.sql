-- Профіль країни для короткої довідки (клік по портрету): ВВП і дата заснування.
-- Населення й армія — вже в country_manpower. Кожне число — з джерелом.
CREATE TABLE country_profile (
    country_id        TEXT PRIMARY KEY REFERENCES actor (id),
    gdp_usd_bn        NUMERIC,
    gdp_year          INT,
    gdp_source_id     BIGINT REFERENCES source (id),
    founded           DATE,
    founded_note_en   TEXT,
    founded_note_uk   TEXT,
    founded_source_id BIGINT REFERENCES source (id)
);

INSERT INTO source (url, publisher, title, tier) VALUES
    ('https://tradingeconomics.com/ukraine/gdp', 'Trading Economics (World Bank data)', 'Ukraine GDP', 2),
    ('https://zakon.rada.gov.ua/laws/show/1427-12', 'Verkhovna Rada of Ukraine', 'Act of Declaration of Independence of Ukraine', 1)
ON CONFLICT (url) DO NOTHING;

INSERT INTO country_profile (country_id, gdp_usd_bn, gdp_year, gdp_source_id, founded, founded_note_en, founded_note_uk, founded_source_id)
SELECT 'UKR', 214.23, 2025, g.id, DATE '1991-08-24', 'Act of Declaration of Independence', 'Акт проголошення незалежності', f.id
  FROM source g, source f
 WHERE g.url = 'https://tradingeconomics.com/ukraine/gdp'
   AND f.url = 'https://zakon.rada.gov.ua/laws/show/1427-12';
