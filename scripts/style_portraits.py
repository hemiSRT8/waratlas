#!/usr/bin/env python3
"""
Готовит квадратний webp-аватар (400x400, центр-кроп) з JPG,
скачаного fetch_portraits.py, для frontend/assets/portraits/styled/.
Потрібен Pillow (pip install pillow).

Запуск:
    python3 scripts/style_portraits.py merkel scholz merz macron
"""
import os
import sys

from PIL import Image

SRC = os.path.join(os.path.dirname(__file__), "..", "frontend", "assets", "portraits")
DST = os.path.join(SRC, "styled")
SIZE = 400


def style(lord_id, src=SRC, dst=DST):
    im = Image.open(os.path.join(src, lord_id + ".jpg")).convert("RGB")
    w, h = im.size
    side = min(w, h)
    left, top = (w - side) // 2, (h - side) // 2
    im = im.crop((left, top, left + side, top + side)).resize((SIZE, SIZE), Image.LANCZOS)
    os.makedirs(dst, exist_ok=True)
    im.save(os.path.join(dst, lord_id + ".webp"), "WEBP", quality=82)
    print("OK", lord_id)


if __name__ == "__main__":
    for lord_id in sys.argv[1:]:
        style(lord_id)
