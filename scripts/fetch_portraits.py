#!/usr/bin/env python3
"""
Качает портреты лордов с Wikimedia Commons и сохраняет лицензию рядом с каждым файлом.

Логика: имя -> Wikidata -> свойство P18 (главное фото) -> Commons -> файл + лицензия.
Берем только свободные лицензии. Все остальное пропускаем и печатаем в отчет.

Запуск на Mac (нужен только python3, без pip):
    python3 scripts/fetch_portraits.py
Результат:
    frontend/assets/portraits/<id>.jpg
    frontend/assets/portraits/credits.json   автор, лицензия, ссылка: это обязательно показывать на сайте
"""
import json
import os
import re
import sys
import urllib.parse
import urllib.request

LORDS = {
    "zelensky":    "Volodymyr Zelenskyy",
    "putin":       "Vladimir Putin",
    "lukashenko":  "Alexander Lukashenko",
    "xi":          "Xi Jinping",
    "kim":         "Kim Jong Un",
    "khamenei":    "Ali Khamenei",
    "trump":       "Donald Trump",
    "erdogan":     "Recep Tayyip Erdoğan",
    "vonderleyen": "Ursula von der Leyen",
    "biden":       "Joe Biden",
    "stoltenberg": "Jens Stoltenberg",
    "rutte":       "Mark Rutte",
    "bennett":     "Naftali Bennett",
    "lapid":       "Yair Lapid",
    "netanyahu":   "Benjamin Netanyahu",
    "merkel":      "Angela Merkel",
    "scholz":      "Olaf Scholz",
    "merz":        "Friedrich Merz",
    "macron":      "Emmanuel Macron",
    "johnson":     "Boris Johnson",
    "truss":       "Liz Truss",
    "sunak":       "Rishi Sunak",
    "starmer":     "Keir Starmer",
    "draghi":      "Mario Draghi",
    "meloni":      "Giorgia Meloni",
    "morawiecki":  "Mateusz Morawiecki",
    "tusk":        "Donald Tusk",
    "modi":        "Narendra Modi",
    "takaichi":    "Sanae Takaichi",
    "leejm":       "Lee Jae-myung",
    "sharif":      "Shehbaz Sharif",
    "mbs":         "Mohammed bin Salman",
}

ALLOWED = re.compile(r"^(CC0|CC BY( |-)|CC-BY|Public domain|PD|OGL|GODL)", re.I)
UA = "WarAtlas/0.1 (portrait fetcher; contact: khvorovartem@gmail.com)"
OUT = os.path.join(os.path.dirname(__file__), "..", "frontend", "assets", "portraits")
WIDTH = 480


def get(url, params=None):
    if params:
        url += "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def wikidata_id(name):
    data = json.loads(get("https://www.wikidata.org/w/api.php", {
        "action": "wbsearchentities", "search": name, "language": "en", "format": "json", "limit": 1}))
    return data["search"][0]["id"] if data.get("search") else None


def main_image(qid):
    data = json.loads(get("https://www.wikidata.org/w/api.php", {
        "action": "wbgetclaims", "entity": qid, "property": "P18", "format": "json"}))
    claims = data.get("claims", {}).get("P18", [])
    # предпочитаем claim с рангом preferred
    claims.sort(key=lambda c: c.get("rank") != "preferred")
    return claims[0]["mainsnak"]["datavalue"]["value"] if claims else None


def commons_info(filename):
    data = json.loads(get("https://commons.wikimedia.org/w/api.php", {
        "action": "query", "titles": "File:" + filename, "prop": "imageinfo",
        "iiprop": "url|extmetadata", "iiurlwidth": WIDTH, "format": "json"}))
    page = next(iter(data["query"]["pages"].values()))
    info = page["imageinfo"][0]
    meta = info.get("extmetadata", {})
    strip = lambda k: re.sub(r"<[^>]+>", "", meta.get(k, {}).get("value", "")).strip()
    return {
        "file": filename,
        "page": info["descriptionurl"],
        "thumb": info.get("thumburl") or info["url"],
        "license": strip("LicenseShortName"),
        "license_url": strip("LicenseUrl"),
        "author": strip("Artist"),
        "credit": strip("Credit"),
    }


def main():
    os.makedirs(OUT, exist_ok=True)
    credits_path = os.path.join(OUT, "credits.json")
    credits = json.load(open(credits_path, encoding="utf-8")) if os.path.exists(credits_path) else {}
    skipped = []
    for lord_id, name in LORDS.items():
        if lord_id in credits and os.path.exists(os.path.join(OUT, lord_id + ".jpg")):
            print(f"есть {lord_id}")
            continue
        try:
            qid = wikidata_id(name)
            fname = main_image(qid) if qid else None
            if not fname:
                skipped.append((lord_id, "нет фото в Wikidata"))
                continue
            info = commons_info(fname)
            if not ALLOWED.match(info["license"]):
                skipped.append((lord_id, "лицензия не подходит: " + info["license"]))
                continue
            with open(os.path.join(OUT, lord_id + ".jpg"), "wb") as f:
                f.write(get(info["thumb"]))
            info["wikidata"] = qid
            credits[lord_id] = info
            print(f"OK   {lord_id:12} {info['license']:14} {info['author'][:60]}")
        except Exception as e:  # сеть, формат ответа
            skipped.append((lord_id, repr(e)))
    with open(os.path.join(OUT, "credits.json"), "w", encoding="utf-8") as f:
        json.dump(credits, f, ensure_ascii=False, indent=2)
    for lord_id, why in skipped:
        print(f"SKIP {lord_id:12} {why}")
    print(f"\nСкачано {len(credits)} из {len(LORDS)}. Лицензии: {OUT}/credits.json")
    return 0 if credits else 1


if __name__ == "__main__":
    sys.exit(main())
