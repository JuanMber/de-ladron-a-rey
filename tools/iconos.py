"""Recorta la lámina de iconos: ocho cosas sueltas (4 x 2) sobre magenta, cada una a su casilla de 160.

Uso: python3 tools/iconos.py <iconos.png>
Necesita Pillow y numpy.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / 'src/render/art/iconos.webp'
CELL = 160
sheet = Image.open(sys.argv[1]).convert('RGB')
px = np.asarray(sheet).astype(float)
back = np.median(px[:40].reshape(-1, 3), axis=0)
pink = np.minimum(px[..., 0], px[..., 2]) - px[..., 1]
alpha = 1 - np.clip((pink / (min(back[0], back[2]) - back[1]) - 0.12) / 0.7, 0, 1)
a = np.maximum(alpha, 0.02)[..., None]
px = np.clip((px - (1 - a) * back) / a, 0, 255)
# El rosa que queda en los bordes es reflejo del fondo; el lacre rojo no tiene azul y no se toca.
spill = np.clip(np.minimum(px[..., 0], px[..., 2]) - px[..., 1], 0, None)
px[..., 0] -= spill
px[..., 2] -= spill
clean = Image.fromarray(np.dstack([px, alpha * 255]).round().astype('uint8'), 'RGBA')
w, h = sheet.width / 4, sheet.height / 2
row = Image.new('RGBA', (CELL * 8, CELL))
for i in range(8):
    x, y = i % 4 * w, i // 4 * h
    one = clean.crop((round(x), round(y), round(x + w), round(y + h)))
    box = one.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox()
    print(i, box, 'de', round(w), round(h))
    one = one.crop(box)
    k = (CELL - 8) / max(one.size)
    one = one.resize((round(one.width * k), round(one.height * k)), Image.LANCZOS)
    row.paste(one, (i * CELL + (CELL - one.width) // 2, (CELL - one.height) // 2))
row.save(OUT, quality=84, alpha_quality=90, method=6)
print(row.size, OUT.stat().st_size // 1024, 'KB')
