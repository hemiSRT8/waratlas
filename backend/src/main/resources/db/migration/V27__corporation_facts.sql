-- Досьє корпорацій: капіталізація, виручка, ключовий факт + джерело (звіти компаній).
-- ESTIMATE: округлено, у млрд USD; капіталізація — орієнтир на 2025, звірити перед релізом.

ALTER TABLE corporation
    ADD COLUMN market_cap_bn NUMERIC,
    ADD COLUMN revenue_bn    NUMERIC,
    ADD COLUMN fiscal_year   TEXT,
    ADD COLUMN fact_uk       TEXT,
    ADD COLUMN source_id     BIGINT REFERENCES source (id);

INSERT INTO source (url, publisher, title, tier)
SELECT v.url, v.publisher, v.title, 2
  FROM (VALUES
    ('https://ir.blackrock.com', 'BlackRock', 'BlackRock Investor Relations'),
    ('https://corporate.vanguard.com', 'Vanguard', 'Vanguard Facts & Figures'),
    ('https://www.jpmorganchase.com/ir', 'JPMorgan Chase', 'JPMorgan Chase Investor Relations'),
    ('https://www.microsoft.com/en-us/investor', 'Microsoft', 'Microsoft Investor Relations'),
    ('https://www.tencent.com/en-us/investors.html', 'Tencent', 'Tencent Investor Relations'),
    ('https://www.alibabagroup.com/en-US/ir', 'Alibaba Group', 'Alibaba Group Investor Relations'),
    ('https://www.huawei.com/en/annual-report', 'Huawei', 'Huawei Annual Report'),
    ('https://www.aramco.com/en/investors', 'Saudi Aramco', 'Aramco Investors'),
    ('https://www.ril.com/investors', 'Reliance Industries', 'RIL Investor Relations'),
    ('https://www.tata.com/investors', 'Tata Group', 'Tata Group Investors'),
    ('https://www.adnoc.ae', 'ADNOC', 'ADNOC'),
    ('https://www.shell.com/investors.html', 'Shell', 'Shell Investors'),
    ('https://www.hsbc.com/investors', 'HSBC', 'HSBC Investors'),
    ('https://totalenergies.com/investors', 'TotalEnergies', 'TotalEnergies Investors'),
    ('https://www.lvmh.com/investors', 'LVMH', 'LVMH Investors'),
    ('https://www.siemens.com/investor', 'Siemens', 'Siemens Investor Relations'),
    ('https://www.volkswagen-group.com/en/investor-relations', 'Volkswagen Group', 'Volkswagen Group Investor Relations'),
    ('https://www.gazprom.com/investors/', 'Gazprom', 'Gazprom Investors'),
    ('https://www.rosneft.com/Investors/', 'Rosneft', 'Rosneft Investors')
  ) AS v (url, publisher, title)
 WHERE NOT EXISTS (SELECT 1 FROM source s WHERE s.url = v.url);

UPDATE corporation c
   SET market_cap_bn = v.cap, revenue_bn = v.rev, fiscal_year = v.fy, fact_uk = v.fact,
       source_id = (SELECT s.id FROM source s WHERE s.url = v.url)
  FROM (VALUES
    ('blackrock', 150, 20.4, '2024', 'Найбільший у світі керуючий активами: ≈ $11.6 трлн під управлінням', 'https://ir.blackrock.com'),
    ('vanguard', NULL, NULL, '2024', 'Приватна, належить власним фондам; ≈ $10 трлн під управлінням', 'https://corporate.vanguard.com'),
    ('jpmorgan', 700, 177.6, '2024', 'Найбільший банк США за активами (≈ $4 трлн)', 'https://www.jpmorganchase.com/ir'),
    ('microsoft', 3500, 245.1, 'FY2024', 'Хмара Azure, Windows, Office; ключовий інвестор OpenAI', 'https://www.microsoft.com/en-us/investor'),
    ('tencent', 600, 92, '2024', 'WeChat (≈ 1.4 млрд користувачів), ігри, фінтех', 'https://www.tencent.com/en-us/investors.html'),
    ('alibaba', 300, 137, 'FY2025', 'E-commerce Taobao/Tmall і хмара Alibaba Cloud', 'https://www.alibabagroup.com/en-US/ir'),
    ('huawei', NULL, 118, '2024', 'Приватна (власність працівників); телеком-обладнання 5G, чипи, під санкціями США', 'https://www.huawei.com/en/annual-report'),
    ('aramco', 1600, 436, '2024', 'Найбільший експортер нафти; ≈ 12 млн бар./добу, контролює держава', 'https://www.aramco.com/en/investors'),
    ('reliance', 220, 125, 'FY2025', 'Нафтопереробка (Джамнагар — найбільший НПЗ світу), Jio, рітейл', 'https://www.ril.com/investors'),
    ('tata', NULL, 165, 'FY2024', 'Конгломерат: TCS, Tata Steel, Tata Motors (JLR), Air India', 'https://www.tata.com/investors'),
    ('adnoc', NULL, NULL, '2024', 'Державна нафтова компанія ОАЕ; потужність ≈ 4.8 млн бар./добу', 'https://www.adnoc.ae'),
    ('shell', 200, 284, '2024', 'Найбільший трейдер СПГ у світі', 'https://www.shell.com/investors.html'),
    ('hsbc', 200, 65.9, '2024', 'Найбільший банк Європи; ключова частина бізнесу — Гонконг і Азія', 'https://www.hsbc.com/investors'),
    ('total', 135, 195.6, '2024', 'Нафта, газ, СПГ і відновлювана енергетика', 'https://totalenergies.com/investors'),
    ('lvmh', 300, 91, '2024', 'Найбільший люксовий конгломерат: Louis Vuitton, Dior, Moët Hennessy', 'https://www.lvmh.com/investors'),
    ('siemens', 180, 82, 'FY2024', 'Промислова автоматизація, енергетика, інфраструктура', 'https://www.siemens.com/investor'),
    ('volkswagen', 55, 351, '2024', 'Другий автовиробник світу: VW, Audi, Porsche, Škoda', 'https://www.volkswagen-group.com/en/investor-relations'),
    ('gazprom', 40, 115, '2024', 'Державний газовий монополіст РФ; експорт до ЄС обвалився після 2022', 'https://www.gazprom.com/investors/'),
    ('rosneft', 55, 110, '2024', 'Найбільша нафтова компанія РФ, під санкціями', 'https://www.rosneft.com/Investors/')
  ) AS v (id, cap, rev, fy, fact, url)
 WHERE c.id = v.id;
