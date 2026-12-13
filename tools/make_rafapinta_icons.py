#!/usr/bin/env python3
"""Gera os ícones do app Rafa Pinta (precisa do Pillow).
Saída: rafapinta/icons/icon-192.png, rafapinta/icons/icon-512.png, rafapinta/icons/apple-touch-icon.png (180).
Fundo marrom-escuro com "rafa / pinta" escrito à mão em terracota claro,
em duas linhas (Reenie Beanie, em tools/fonts — licença SIL OFL)."""
import os
from PIL import Image, ImageDraw, ImageFont

BAND = (69, 55, 47)       # --band
ACCENT = (230, 191, 166)  # --accent
HERE = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(HERE, "fonts", "ReenieBeanie.ttf")
ROOT = os.path.join(HERE, "..", "rafapinta", "icons")
LINES = ["rafa", "pinta"]


def render(size):
    ss = 4
    S = size * ss
    im = Image.new("RGB", (S, S), BAND)
    d = ImageDraw.Draw(im)
    # a maior letra em que as duas linhas cabem em ~70% do ícone
    # (zona segura do ícone maskable)
    px = int(S * 0.6)
    while True:
        font = ImageFont.truetype(FONT, px)
        lead = px * 0.78
        w = max(d.textbbox((0, 0), t, font=font, anchor="mm")[2] - d.textbbox((0, 0), t, font=font, anchor="mm")[0] for t in LINES)
        h = lead + px * 0.55
        if (w <= S * 0.7 and h <= S * 0.7) or px < 10:
            break
        px -= 4
    cy = S * 0.5
    d.text((S * 0.5, cy - lead / 2), LINES[0], font=font, fill=ACCENT, anchor="mm")
    d.text((S * 0.5, cy + lead / 2), LINES[1], font=font, fill=ACCENT, anchor="mm")
    return im.resize((size, size), Image.LANCZOS)


os.makedirs(ROOT, exist_ok=True)
for name, size in [("icon-192.png", 192), ("icon-512.png", 512), ("apple-touch-icon.png", 180)]:
    render(size).save(os.path.join(ROOT, name))
    print(name)
