#!/usr/bin/env python3
"""Gera os ícones do app Ciel (precisa do Pillow).
Saída: ciel/icons/icon-192.png, ciel/icons/icon-512.png, ciel/icons/apple-touch-icon.png (180).
Fundo grafite com "ciel" escrito à mão em azul-acinzentado claro
(Reenie Beanie, em tools/fonts — licença SIL OFL)."""
import os
from PIL import Image, ImageDraw, ImageFont

BAND = (59, 62, 66)      # --band
ACCENT = (195, 204, 211)  # --accent
HERE = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(HERE, "fonts", "ReenieBeanie.ttf")
ROOT = os.path.join(HERE, "..", "ciel", "icons")


def render(size):
    ss = 4
    S = size * ss
    im = Image.new("RGB", (S, S), BAND)
    d = ImageDraw.Draw(im)
    # a maior letra que cabe em ~70% da largura (zona segura do ícone maskable)
    px = int(S * 0.8)
    while True:
        font = ImageFont.truetype(FONT, px)
        l, t, r, b = d.textbbox((0, 0), "ciel", font=font, anchor="mm")
        if r - l <= S * 0.7 or px < 10:
            break
        px -= 4
    d.text((S * 0.5, S * 0.5), "ciel", font=font, fill=ACCENT, anchor="mm")
    return im.resize((size, size), Image.LANCZOS)


os.makedirs(ROOT, exist_ok=True)
for name, size in [("icon-192.png", 192), ("icon-512.png", 512), ("apple-touch-icon.png", 180)]:
    render(size).save(os.path.join(ROOT, name))
    print(name)
