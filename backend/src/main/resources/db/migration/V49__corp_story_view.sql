-- «Історія» компанії на мапі: ручний кадр камери (центр і зум) і смислові потоки — звідки й куди йде продукт
-- (СПГ, нафтопродукти, чипи, хмара, обмеження експорту). Дані ведуться вручну; поки — Shell, Microsoft, NVIDIA.
-- Потоки — з річних звітів і сторінок проєктів компаній (tier 2, джерело компанії), точки — орієнтовні (порт/місто/регіон).

CREATE TABLE corp_view (
    corp_id TEXT PRIMARY KEY REFERENCES corporation (id),
    lon     NUMERIC NOT NULL,
    lat     NUMERIC NOT NULL,
    zoom    NUMERIC NOT NULL,
    note_en TEXT
);

-- kind: lng, oil, fuel, chips, memory, compute, cloud, restricted
CREATE TABLE corp_flow (
    id         BIGSERIAL PRIMARY KEY,
    corp_id    TEXT     NOT NULL REFERENCES corporation (id),
    kind       TEXT     NOT NULL,
    from_name  TEXT     NOT NULL,
    from_lon   NUMERIC  NOT NULL,
    from_lat   NUMERIC  NOT NULL,
    to_name    TEXT     NOT NULL,
    to_country TEXT,
    to_lon     NUMERIC  NOT NULL,
    to_lat     NUMERIC  NOT NULL,
    label_en   TEXT     NOT NULL,
    weight     SMALLINT NOT NULL DEFAULT 2 CHECK (weight BETWEEN 1 AND 3),
    sort_order SMALLINT NOT NULL DEFAULT 0
);
CREATE INDEX idx_corp_flow_corp ON corp_flow (corp_id);

INSERT INTO corp_view (corp_id, lon, lat, zoom, note_en) VALUES
    ('shell', 18, 33, 2.35, 'London HQ; LNG from Nigeria, Qatar, Australia and Canada to Europe and Asia'),
    ('microsoft', -112, 42, 3.1, 'Redmond HQ and the US West Coast AI cluster; Azure regions overseas'),
    ('nvidia', -168, 34, 2.05, 'Pacific supply chain: Korea and Taiwan to California');

INSERT INTO corp_flow (corp_id, kind, from_name, from_lon, from_lat, to_name, to_country, to_lon, to_lat, label_en, weight, sort_order) VALUES
    ('shell', 'lng', 'Nigeria LNG, Bonny Island', 7.15, 4.43, 'Europe', 'ESP', -3.7, 40.4, 'LNG cargoes to Europe (Shell 25.6% of NLNG)', 3, 1),
    ('shell', 'lng', 'Ras Laffan, Qatar', 51.55, 25.92, 'NW Europe', 'NLD', 4.3, 51.95, 'Qatari LNG to Europe (Shell partner in North Field East)', 2, 2),
    ('shell', 'lng', 'Ras Laffan, Qatar', 51.55, 25.92, 'North Asia', 'JPN', 139.7, 35.6, 'Qatari LNG to Asia', 2, 3),
    ('shell', 'lng', 'Prelude FLNG', 123.3, -13.8, 'North Asia', 'JPN', 139.7, 35.6, 'Floating LNG off Western Australia to Japan, Korea, China (Shell 67.5%)', 3, 4),
    ('shell', 'lng', 'LNG Canada, Kitimat', -128.65, 54.05, 'North Asia', 'KOR', 129.0, 35.1, 'First cargoes 2025, across the Pacific to Asia (Shell 40%)', 2, 5),
    ('shell', 'fuel', 'Pernis refinery, Rotterdam', 4.38, 51.88, 'NW Europe fuel market', 'DEU', 9.0, 51.0, 'Europe''s largest refinery supplies fuels to NW Europe', 2, 6),
    ('shell', 'lng', 'Shell trading, London', -0.115, 51.503, 'Global LNG portfolio', NULL, 51.55, 25.92, 'World''s largest LNG trader — portfolio steered from London', 1, 7),
    ('microsoft', 'compute', 'Microsoft, Redmond', -122.13, 47.64, 'OpenAI, San Francisco', 'USA', -122.41, 37.76, 'Largest investor in OpenAI; exclusive Azure compute partner', 3, 1),
    ('microsoft', 'cloud', 'Microsoft, Redmond', -122.13, 47.64, 'Quincy data centres', 'USA', -119.85, 47.23, 'Core Azure capacity in Washington state', 3, 2),
    ('microsoft', 'cloud', 'Microsoft, Redmond', -122.13, 47.64, 'Azure North Europe, Dublin', 'IRL', -6.26, 53.35, 'Azure region serving Europe', 2, 3),
    ('microsoft', 'cloud', 'Microsoft, Redmond', -122.13, 47.64, 'Azure Southeast Asia, Singapore', 'SGP', 103.82, 1.35, 'Azure region serving Asia', 2, 4),
    ('microsoft', 'chips', 'NVIDIA, Santa Clara', -121.96, 37.37, 'Microsoft, Redmond', 'USA', -122.13, 47.64, 'AI accelerators for Azure', 2, 5),
    ('nvidia', 'memory', 'SK hynix, Icheon', 127.48, 37.27, 'TSMC, Hsinchu', 'TWN', 121.01, 24.77, 'HBM memory stacked with GPUs in CoWoS packaging', 2, 1),
    ('nvidia', 'chips', 'TSMC, Hsinchu', 121.01, 24.77, 'NVIDIA, Santa Clara', 'USA', -121.96, 37.37, 'TSMC fabricates and packages NVIDIA GPUs', 3, 2),
    ('nvidia', 'compute', 'NVIDIA, Santa Clara', -121.96, 37.37, 'Microsoft, Redmond', 'USA', -122.13, 47.64, 'GPUs for Azure', 2, 3),
    ('nvidia', 'compute', 'NVIDIA, Santa Clara', -121.96, 37.37, 'Amazon, Seattle', 'USA', -122.34, 47.62, 'GPUs for AWS', 2, 4),
    ('nvidia', 'compute', 'NVIDIA, Santa Clara', -121.96, 37.37, 'Meta, Menlo Park', 'USA', -122.15, 37.48, 'GPUs for Meta AI clusters', 2, 5),
    ('nvidia', 'compute', 'NVIDIA, Santa Clara', -121.96, 37.37, 'OpenAI, San Francisco', 'USA', -122.41, 37.76, 'Training compute', 2, 6),
    ('nvidia', 'restricted', 'NVIDIA, Santa Clara', -121.96, 37.37, 'China', 'CHN', 116.4, 39.9, 'Advanced GPUs restricted by US export controls', 1, 7);
