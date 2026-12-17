#!/usr/bin/env python3
"""
Лідери «по кліку»: країни без портрета на мапі. Портрет показується лише коли країну вибрали.
Окремо від основних лордів: свої файли, свої ліцензії, свій список.

Хто зараз при владі — не з пам'яті, а з Wikidata: поточна (без дати кінця) заява
P6 (глава уряду) або P35 (глава держави) країни — за тим, хто реально керує.
Wikidata буває застарілою: тоді четвертим елементом — Wikidata особи, перевірений за новинами (з датою перевірки).
Далі як у fetch_portraits.py: P18 → Commons → лише вільні ліцензії → квадратний webp як у style_portraits.py.

Запуск (потрібен Pillow):
    python3 scripts/fetch_click_leaders.py
Результат:
    frontend/assets/portraits/on-click/styled/<id>.webp
    frontend/assets/portraits/on-click/credits.json   автор, ліцензія, посилання
    frontend/data/click-leaders.json                  дані для фронта: країна, лідер, столиця, координати
"""
import json
import os
import sys

from PIL import Image

from fetch_portraits import ALLOWED, commons_info, get, main_image
from style_portraits import SIZE, style

ROOT = os.path.join(os.path.dirname(__file__), "..", "frontend")
OUT = os.path.join(ROOT, "assets", "portraits", "on-click")
DATA = os.path.join(ROOT, "data", "click-leaders.json")

# a3 (як у countries.geojson) → (Wikidata країни, властивість, посада англійською[, Wikidata особи — ручне виправлення])
# рівень показу на мапі для окремих країн (за замовчуванням — 6, лише на глибокому зумі)
TIER = {"KAZ": 3}
# Швеції поки немає: після виборів 13.09.2026 Крістерссон пішов у відставку, новий уряд ще формується
COUNTRIES = {
    # великі європейські
    "POL": ("Q36", "P6", "Prime Minister"),
    "ESP": ("Q29", "P6", "Prime Minister"),
    "NLD": ("Q29999", "P6", "Prime Minister"),  # Королівство Нідерландів: у Q55 немає ISO-коду
    "BEL": ("Q31", "P6", "Prime Minister"),
    "NOR": ("Q20", "P6", "Prime Minister"),
    "FIN": ("Q33", "P35", "President"),
    "DNK": ("Q35", "P6", "Prime Minister"),
    "AUT": ("Q40", "P6", "Federal Chancellor"),
    "CZE": ("Q213", "P6", "Prime Minister"),
    "ROU": ("Q218", "P35", "President"),
    "HUN": ("Q28", "P6", "Prime Minister"),
    "GRC": ("Q41", "P6", "Prime Minister"),
    "PRT": ("Q45", "P6", "Prime Minister"),
    "IRL": ("Q27", "P6", "Prime Minister"),
    # великі решта світу
    "BRA": ("Q155", "P35", "President"),
    "IDN": ("Q252", "P35", "President"),
    "EGY": ("Q79", "P35", "President"),
    "KAZ": ("Q232", "P35", "President"),
    "IRQ": ("Q796", "P6", "Prime Minister", "Q139573306"),  # Алі аз-Зейді з 14.05.2026, перевірено 04.10.2026
    "ETH": ("Q115", "P6", "Prime Minister"),
    "NGA": ("Q1033", "P35", "President"),
    "THA": ("Q869", "P6", "Prime Minister", "Q16139757"),  # Анутін Чарнвіракун з 09.2025, перевірено 04.10.2026
    "PHL": ("Q928", "P35", "President"),
    "MYS": ("Q833", "P6", "Prime Minister"),
    "QAT": ("Q846", "P35", "Emir"),
    "DZA": ("Q262", "P35", "President"),
    "MAR": ("Q1028", "P35", "King"),
    "UZB": ("Q265", "P35", "President"),
    "AZE": ("Q227", "P35", "President"),
    "TWN": ("Q865", "P35", "President"),
    "SYR": ("Q858", "P35", "President"),
}

# фото, де центр-кроп дає дрібне обличчя (людина сидить / широкий кадр): частка кадру (ліво, верх, право, низ) після кропу
CROP = {"aze": (0.22, 0.0, 0.78, 0.56)}


def claims(qid, prop):
    data = json.loads(get("https://www.wikidata.org/w/api.php", {
        "action": "wbgetclaims", "entity": qid, "property": prop, "format": "json"}))
    return data.get("claims", {}).get(prop, [])


def current(qid, prop):
    """Поточне значення: без кваліфікатора P582 (дата кінця), preferred — першим."""
    cs = [c for c in claims(qid, prop) if "P582" not in c.get("qualifiers", {}) and c.get("rank") != "deprecated"]
    cs.sort(key=lambda c: c.get("rank") != "preferred")
    return cs[0]["mainsnak"]["datavalue"]["value"] if cs else None


def label(qid):
    data = json.loads(get("https://www.wikidata.org/w/api.php", {
        "action": "wbgetentities", "ids": qid, "props": "labels", "languages": "uk|en", "format": "json"}))
    labels = data["entities"][qid]["labels"]
    return (labels.get("uk") or labels.get("en"))["value"], labels["en"]["value"]


def main():
    os.makedirs(OUT, exist_ok=True)
    credits, leaders, skipped = {}, [], []
    for a3, (cqid, prop, title, *fix) in COUNTRIES.items():
        try:
            person = fix[0] if fix else current(cqid, prop)["id"]
            name = label(person)[1]
            cap = current(cqid, "P36")["id"]
            coord = current(cap, "P625")
            capital = label(cap)[1]
            flag = current(cqid, "P297").lower()
            fname = main_image(person)
            if not fname:
                skipped.append((a3, name, "немає фото у Wikidata"))
                continue
            info = commons_info(fname)
            if not ALLOWED.match(info["license"]):
                skipped.append((a3, name, "ліцензія не підходить: " + info["license"]))
                continue
            pid = a3.lower()
            with open(os.path.join(OUT, pid + ".jpg"), "wb") as f:
                f.write(get(info["thumb"]))
            style(pid, OUT, os.path.join(OUT, "styled"))
            if pid in CROP:
                path = os.path.join(OUT, "styled", pid + ".webp")
                l, t, r, b = (round(v * SIZE) for v in CROP[pid])
                Image.open(path).crop((l, t, r, b)).resize((SIZE, SIZE), Image.LANCZOS).save(path, "WEBP", quality=82)
            os.remove(os.path.join(OUT, pid + ".jpg"))
            info["wikidata"] = person
            credits[pid] = info
            leaders.append({"id": a3, "name": name, "title": title, "capital": capital,
                            "lat": round(coord["latitude"], 2), "lon": round(coord["longitude"], 2), "flag": flag,
                            "image": f"assets/portraits/on-click/styled/{pid}.webp",
                            **({"tier": TIER[a3]} if a3 in TIER else {})})
            print(f"OK   {a3} {name:32} {info['license']:14} {info['author'][:40]}")
        except Exception as e:  # мережа, формат відповіді, відсутні дані
            skipped.append((a3, "", repr(e)))
    with open(os.path.join(OUT, "credits.json"), "w", encoding="utf-8") as f:
        json.dump(credits, f, ensure_ascii=False, indent=2)
    with open(DATA, "w", encoding="utf-8") as f:
        json.dump(leaders, f, ensure_ascii=False, indent=2)
    for a3, who, why in skipped:
        print(f"SKIP {a3} {who} {why}")
    print(f"\nГотово {len(leaders)} з {len(COUNTRIES)}")
    return 0 if leaders else 1


if __name__ == "__main__":
    sys.exit(main())
