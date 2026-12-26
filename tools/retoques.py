"""Recorta la lámina de retoques: lo que cambia en la escena cuando se cumple un objetivo.

Uso: python3 tools/retoques.py <retoques.png>
La lámina son seis cuadros (3 x 2) pintados encima de los propios muros del juego, así que cada trozo vuelve a su sitio exacto.
Necesita Pillow y numpy.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ART = Path(__file__).resolve().parent.parent / 'src/render/art'
SHEET = Image.open(sys.argv[1]).convert('RGB').resize((2752, 1536), Image.LANCZOS)
PANEL = (896, 744)
GUTTER = 16
SCALE = 2  # Píxeles guardados por cada uno del muro, que mide 1000 x 398.


def panel(col: int, row: int) -> Image.Image:
    x, y = GUTTER + col * (PANEL[0] + GUTTER), GUTTER + row * (PANEL[1] + GUTTER)
    return SHEET.crop((x, y, x + PANEL[0], y + PANEL[1]))


def patch(wall: str, col: int, view: tuple[int, int, int], box: tuple[int, int, int, int], soft: int) -> Image.Image:
    """Un trozo de muro, con el tono del muro de verdad y los bordes fundidos. `view`: qué enseña el cuadro (x, y, ancho)."""
    k = PANEL[0] / view[2]
    new = panel(col, 0)
    old = Image.open(ART / f'{wall}.webp').convert('RGB')
    ox, oy = old.width / 1000, old.height / 398
    old = old.crop(tuple(round(v) for v in (view[0] * ox, view[1] * oy, (view[0] + view[2]) * ox, (view[1] + PANEL[1] / k) * oy))).resize(PANEL, Image.LANCZOS)
    x0, y0, x1, y1 = (round(v * k) for v in (box[0] - view[0], box[1] - view[1], box[0] + box[2] - view[0], box[1] + box[3] - view[1]))
    a, b = np.asarray(new).astype(float), np.asarray(old).astype(float)
    # El marco que rodea al retoque es el mismo en las dos pinturas: de ahí sale cuánto ha virado el color.
    ring = np.ones(a.shape[:2], bool)
    ring[y0:y1, x0:x1] = False
    ring[:12] = ring[-12:] = False
    gain = b[ring].mean(axis=0) / a[ring].mean(axis=0)
    print(wall, 'viraje', gain.round(3), 'diferencia', np.abs(a * gain - b)[ring].mean().round(1))
    img = Image.fromarray((a * gain).clip(0, 255).astype('uint8')).crop((x0, y0, x1, y1)).resize((box[2] * SCALE, box[3] * SCALE), Image.LANCZOS)
    edge = Image.new('L', img.size, 0)
    m = soft * SCALE
    edge.paste(255, (m, m, img.width - m, img.height - m))
    img.putalpha(edge.filter(ImageFilter.BoxBlur(m - 1)))
    return img


def loose(img: Image.Image) -> Image.Image:
    """Quita el fondo magenta y el rosa que deja en los bordes."""
    px = np.asarray(img).astype(float)
    pink = np.minimum(px[..., 0], px[..., 2]) - px[..., 1]
    alpha = 1 - np.clip((pink / 255 - 0.12) / 0.7, 0, 1)
    a = np.maximum(alpha, 0.02)[..., None]
    px = np.clip((px - (1 - a) * np.array([255, 0, 255])) / a, 0, 255)
    spill = np.clip(np.minimum(px[..., 0], px[..., 2]) - px[..., 1], 0, None)
    px[..., 0] -= spill
    px[..., 2] -= spill
    alpha[:12] = alpha[-12:] = alpha[:, :12] = alpha[:, -12:] = 0
    return Image.fromarray(np.dstack([px, alpha * 255]).round().astype('uint8'), 'RGBA')


def save(img: Image.Image, name: str) -> None:
    path = ART / f'{name}.webp'
    img.save(path, quality=84, alpha_quality=90, method=6)
    print(f'{name:10} {img.width}x{img.height} {path.stat().st_size // 1024} KB')


# El sitio de cada trozo en la lámina, igual que en `crown.ts` y `chores.ts`.
rock = loose(panel(1, 1))
rock = rock.crop(rock.getchannel('A').point(lambda v: 255 if v > 90 else 0).getbbox())
rock = rock.resize((128, round(rock.height * 128 / rock.width)), Image.LANCZOS)
atlas = Image.new('RGBA', (800, 560))
atlas.paste(patch('alcoba', 0, (45, 140, 270), (108, 148, 146, 214), 7), (0, 0))
atlas.paste(patch('palacio', 1, (82, 134, 288), (97, 204, 254, 58), 5), (292, 0))
atlas.paste(patch('trono', 2, (690, 176, 266), (730, 282, 206, 114), 7), (292, 116))
atlas.paste(rock, (0, 428))
print('roca', rock.size)
save(atlas, 'retoques')

# La fosa vuelve al tamaño de `campo-muertos`, en el mismo sitio de su hoja.
k = (619 + 40) / PANEL[0]
grave = loose(panel(0, 1)).resize((619 + 40, round(PANEL[1] * k)), Image.LANCZOS)
top = 168 * k  # Lo que hay de aire sobre la fosa en su cuadro.
save(grave.crop((20, round(top) + 50, 20 + 619, round(top) + 50 + 220)), 'fosa')
