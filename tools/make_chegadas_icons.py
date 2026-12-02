#!/usr/bin/env python3
"""Gera os ícones do app Chegadas (precisa do Pillow).
Saída: icons/icon-chegadas-192.png, icons/icon-chegadas-512.png,
       icons/apple-touch-icon-chegadas.png (180).
Uma palheta de painel de aeroporto: fundo preto e um "C" âmbar cortado
ao meio pela linha da palheta. Usa uma fonte mono em negrito do sistema
(JetBrains Mono, DejaVu Sans Mono ou Liberation Mono)."""
import os
from PIL import Image, ImageDraw, ImageFont

BG = (15, 15, 15)
TILE_TOP = (38, 38, 38)
TILE_BOT = (27, 27, 27)
AMBER = (255, 197, 61)
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..", "icons")
FONTS = [
    "/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Bold.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationMono-Bold.ttf",
]
FONT = next(f for f in FONTS if os.path.exists(f))


def render(size):
    ss = 4
    S = size * ss
    im = Image.new("RGB", (S, S), BG)
    d = ImageDraw.Draw(im)
    # palheta centralizada, com folga pra máscara redonda do Android
    w, h = S * 0.50, S * 0.64
    x0, y0 = (S - w) / 2, (S - h) / 2
    r = S * 0.05
    d.rounded_rectangle([x0, y0, x0 + w, y0 + h], radius=r, fill=TILE_BOT)
    d.rounded_rectangle([x0, y0, x0 + w, y0 + h / 2], radius=r, fill=TILE_TOP)
    d.rectangle([x0, y0 + h / 2 - r, x0 + w, y0 + h / 2], fill=TILE_TOP)
    font = ImageFont.truetype(FONT, int(h * 0.82))
    d.text((S / 2, S / 2 + S * 0.01), "C", font=font, fill=AMBER, anchor="mm")
    # a linha da palheta
    d.rectangle([x0, S / 2 - S * 0.006, x0 + w, S / 2 + S * 0.006], fill=BG)
    return im.resize((size, size), Image.LANCZOS)


for name, size in [("icon-chegadas-192.png", 192), ("icon-chegadas-512.png", 512), ("apple-touch-icon-chegadas.png", 180)]:
    render(size).save(os.path.join(ROOT, name))
    print(name)
