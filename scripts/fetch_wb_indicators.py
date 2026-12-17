# Річні ряди World Bank для правої панелі країни (економіка, люди, залежності, інфраструктура, оборона).
# Генерує Flyway-міграцію: python3 scripts/fetch_wb_indicators.py > backend/src/main/resources/db/migration/V46__wb_country_indicators.sql
import json, sys, urllib.request, datetime

COUNTRIES = "ARE BLR CHN DEU FRA GBR IND IRN ISR ITA JPN KOR PAK POL PRK RUS SAU TUR UKR USA".split()
IND = [  # series, код WB, одиниця, назва
    ("gdp.usd", "NY.GDP.MKTP.CD", "USD", "GDP (current US$)"),
    ("gdp.growth", "NY.GDP.MKTP.KD.ZG", "percent", "GDP growth (annual %)"),
    ("cpi.inflation", "FP.CPI.TOTL.ZG", "percent", "Inflation, consumer prices (annual %)"),
    ("unemployment", "SL.UEM.TOTL.ZS", "percent", "Unemployment, total (% of total labor force)"),
    ("exports.gdp", "NE.EXP.GNFS.ZS", "percent", "Exports of goods and services (% of GDP)"),
    ("imports.gdp", "NE.IMP.GNFS.ZS", "percent", "Imports of goods and services (% of GDP)"),
    ("sector.agri", "NV.AGR.TOTL.ZS", "percent", "Agriculture, forestry, and fishing, value added (% of GDP)"),
    ("sector.industry", "NV.IND.TOTL.ZS", "percent", "Industry (including construction), value added (% of GDP)"),
    ("sector.services", "NV.SRV.TOTL.ZS", "percent", "Services, value added (% of GDP)"),
    ("life.expectancy", "SP.DYN.LE00.IN", "years", "Life expectancy at birth, total (years)"),
    ("age.0_14", "SP.POP.0014.TO.ZS", "percent", "Population ages 0-14 (% of total population)"),
    ("age.65", "SP.POP.65UP.TO.ZS", "percent", "Population ages 65 and above (% of total population)"),
    ("labor.force", "SL.TLF.TOTL.IN", "people", "Labor force, total"),
    ("edu.tertiary", "SE.TER.ENRR", "percent", "School enrollment, tertiary (% gross)"),
    ("import.fuel", "TM.VAL.FUEL.ZS.UN", "percent", "Fuel imports (% of merchandise imports)"),
    ("import.food", "TM.VAL.FOOD.ZS.UN", "percent", "Food imports (% of merchandise imports)"),
    ("export.hitech", "TX.VAL.TECH.MF.ZS", "percent", "High-technology exports (% of manufactured exports)"),
    ("export.fuel", "TX.VAL.FUEL.ZS.UN", "percent", "Fuel exports (% of merchandise exports)"),
    ("internet.users", "IT.NET.USER.ZS", "percent", "Individuals using the Internet (% of population)"),
    ("electricity.access", "EG.ELC.ACCS.ZS", "percent", "Access to electricity (% of population)"),
    ("rail.km", "IS.RAI.TOTL.KM", "km", "Rail lines (total route-km)"),
    ("air.passengers", "IS.AIR.PSGR", "people", "Air transport, passengers carried"),
    ("port.teu", "IS.SHP.GOOD.TU", "TEU", "Container port traffic (TEU: 20 foot equivalent units)"),
    ("mil.gdp", "MS.MIL.XPND.GD.ZS", "percent", "Military expenditure (% of GDP)"),
    ("mil.usd", "MS.MIL.XPND.CD", "USD", "Military expenditure (current USD)"),
]

def fetch(code):
    url = f"https://api.worldbank.org/v2/country/{';'.join(COUNTRIES)}/indicator/{code}?format=json&date=2000:2025&per_page=20000"
    for attempt in range(4):
        try:
            data = json.load(urllib.request.urlopen(url, timeout=120))
            break
        except (TimeoutError, OSError):
            if attempt == 3:
                raise
    if len(data) < 2:  # індикатор архівний чи недоступний — пропускаємо
        print(f"skip {code}: {data}", file=sys.stderr)
        return None, []
    meta, rows = data
    return meta.get("lastupdated"), [(r["countryiso3code"], int(r["date"]), r["value"]) for r in rows or [] if r["value"] is not None]

out = [f"-- Річні ряди World Bank (2000–2025) для правої панелі країни; завантажено з api.worldbank.org {datetime.date.today():%d.%m.%Y}",
       "-- скриптом scripts/fetch_wb_indicators.py. Кожен індикатор — окрема серія в metric зі своїм джерелом."]
for series, code, unit, title in IND:
    updated, rows = fetch(code)
    if not rows:
        continue
    out.append(f"""
INSERT INTO source (url, publisher, title, published_at, tier) VALUES
    ('https://data.worldbank.org/indicator/{code}', 'World Bank', '{title.replace("'", "''")} ({code})', DATE '{updated}', 1)
ON CONFLICT (url) DO NOTHING;
INSERT INTO metric (series, actor_id, period_start, period_end, value, unit, source_id)
SELECT '{series}', v.c, make_date(v.y, 1, 1), make_date(v.y, 12, 31), v.v, '{unit}', s.id
  FROM (VALUES
""" + ",\n".join(f"    ('{c}', {y}, {v!r})" for c, y, v in sorted(rows)) + f"""
  ) AS v(c, y, v)
  JOIN source s ON s.url = 'https://data.worldbank.org/indicator/{code}';""")
print("\n".join(out))
