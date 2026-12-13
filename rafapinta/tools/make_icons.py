#!/usr/bin/env python3
"""Gera os ícones do app Rafa Pinta (precisa do Pillow).
Uso, na raiz do repositório: python3 rafapinta/tools/make_icons.py
Saída: rafapinta/icons/icon-192.png, icon-512.png e apple-touch-icon.png (180).
No estilo da capa "Rafa Pinta e a Nuvem": fundo ferrugem com grão e
"Rafa / Pinta" em creme (Amatic SC Bold, em tools/fonts — licença SIL OFL)."""
import os
import random
from PIL import Image, ImageDraw, ImageFont

RUST_TOP = (168, 67, 31)
RUST_BOTTOM = (126, 51, 27)
CREAM = (234, 220, 200)  # --accent
HERE = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(HERE, "fonts", "AmaticSC-Bold.ttf")
OUT = os.path.join(HERE, "..", "icons")
LINES = ["Rafa", "Pinta"]


def background(S):
    im = Image.new("RGB", (S, S))
    d = ImageDraw.Draw(im)
    for y in range(S):
        t = y / (S - 1)
        d.line([(0, y), (S, y)], fill=tuple(round(a + (b - a) * t) for a, b in zip(RUST_TOP, RUST_BOTTOM)))
    # grão de xerox: pontinhos escuros espalhados, sempre os mesmos
    rnd = random.Random(7)
    grain = Image.new("L", (S, S), 0)
    g = ImageDraw.Draw(grain)
    for _ in range(S * S // 40):
        x, y = rnd.randrange(S), rnd.randrange(S)
        r = rnd.choice((1, 1, 2))
        g.ellipse([x, y, x + r, y + r], fill=rnd.randrange(30, 90))
    return Image.composite(Image.new("RGB", (S, S), (40, 16, 8)), im, grain)


def render(size):
    ss = 4
    S = size * ss
    im = background(S)
    d = ImageDraw.Draw(im)
    # a maior letra em que as duas linhas cabem em ~72% do ícone
    # (zona segura do ícone maskable)
    px = int(S * 0.7)
    while True:
        font = ImageFont.truetype(FONT, px)
        boxes = [d.textbbox((0, 0), t, font=font, anchor="ms") for t in LINES]
        w = max(b[2] - b[0] for b in boxes)
        cap = max(-b[1] for b in boxes)  # altura acima da linha de base
        lead = cap * 1.08
        h = cap + lead
        if (w <= S * 0.72 and h <= S * 0.72) or px < 10:
            break
        px -= 4
    top = (S - h) / 2
    d.text((S * 0.5, top + cap), LINES[0], font=font, fill=CREAM, anchor="ms")
    d.text((S * 0.5, top + cap + lead), LINES[1], font=font, fill=CREAM, anchor="ms")
    return im.resize((size, size), Image.LANCZOS)


os.makedirs(OUT, exist_ok=True)
for name, size in [("icon-192.png", 192), ("icon-512.png", 512), ("apple-touch-icon.png", 180)]:
    render(size).save(os.path.join(OUT, name))
    print(name)
