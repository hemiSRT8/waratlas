-- Потоки підтримки: хто кому що дає (гроші, зброя), скільки й за який період, з джерелом.
-- from_id / to_id — actor (країна чи блок) або ISO alpha-3 для країн без дому; amount_eur_bn може бути порожнім,
-- коли джерело дає лише частку/факт (напр. «понад 90% поставок PURL — зі США»).
CREATE TABLE support_flow (
    id            BIGSERIAL PRIMARY KEY,
    from_id       TEXT NOT NULL,
    to_id         TEXT NOT NULL,
    kind          TEXT NOT NULL CHECK (kind IN ('financial', 'military', 'procurement')),
    amount_eur_bn NUMERIC,
    period_start  DATE NOT NULL,
    period_end    DATE NOT NULL,
    label_en      TEXT NOT NULL,
    label_uk      TEXT,
    source_id     BIGINT REFERENCES source (id)
);

INSERT INTO source (url, publisher, title, published_at, tier) VALUES
    ('https://www.kielinstitut.de/publications/news/ukraine-support-tracker-europe-leads-on-aid-us-weapons-remain-key/',
     'Kiel Institute', 'Ukraine Support Tracker: Europe leads on aid, US weapons remain key', DATE '2026-08-13', 1)
ON CONFLICT (url) DO NOTHING;

INSERT INTO support_flow (from_id, to_id, kind, amount_eur_bn, period_start, period_end, label_en, source_id)
SELECT v.from_id, 'UKR', v.kind, v.amount, v.ps, v.pe, v.label, s.id
  FROM (VALUES
    ('EU',  'financial',   6.7, DATE '2026-05-01', DATE '2026-06-30', 'EU institutions · financial & humanitarian'),
    ('EU',  'military',    4.3, DATE '2026-05-01', DATE '2026-06-30', 'EU institutions · military'),
    ('GBR', 'financial',   1.5, DATE '2026-01-01', DATE '2026-06-30', 'United Kingdom · financial & humanitarian'),
    ('DEU', 'military',    0.7, DATE '2026-01-01', DATE '2026-06-30', 'Germany · military'),
    ('DNK', 'military',    0.6, DATE '2026-01-01', DATE '2026-06-30', 'Denmark · military'),
    ('NLD', 'military',    0.5, DATE '2026-01-01', DATE '2026-06-30', 'Netherlands · military'),
    ('NATO','military',   NULL, DATE '2026-01-01', DATE '2026-06-30', 'NATO PURL · over 90% of deliveries US-made')
  ) AS v (from_id, kind, amount, ps, pe, label), source s
 WHERE s.url = 'https://www.kielinstitut.de/publications/news/ukraine-support-tracker-europe-leads-on-aid-us-weapons-remain-key/';

-- гроші Європи на зброю США: щонайменше €3 млрд (≈30% військових закупівель Європи)
INSERT INTO support_flow (from_id, to_id, kind, amount_eur_bn, period_start, period_end, label_en, source_id)
SELECT 'EU', 'USA', 'procurement', 3.0, DATE '2026-01-01', DATE '2026-06-30',
       'European purchases from US defence firms · at least €3B (~30%)', id
  FROM source WHERE url = 'https://www.kielinstitut.de/publications/news/ukraine-support-tracker-europe-leads-on-aid-us-weapons-remain-key/';
