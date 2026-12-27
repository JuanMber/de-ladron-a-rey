"""Prepara las láminas pintadas para el juego: recorta, limpia, reduce y guarda en WebP.

Uso: python3 tools/arte.py <carpeta con los PNG originales>
Las láminas pueden traer transparencia o un fondo liso magenta, que se quita aquí.
Necesita Pillow y numpy.
"""
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

SRC = Path(sys.argv[1])
OUT = Path(__file__).resolve().parent.parent / 'src/render/art'
SHEET = 640  # Las láminas miden 1024 en las coordenadas de `rigs.ts`.


def save(img: Image.Image, name: str, quality: int) -> None:
    path = OUT / f'{name}.webp'
    img.save(path, quality=quality, alpha_quality=80, method=6)
    print(f'{name:12} {img.width}x{img.height} {path.stat().st_size // 1024} KB')


def cut(img: Image.Image) -> Image.Image:
    """Quita el fondo magenta y el reflejo que deja en los bordes. Lo que ya es transparente no se toca."""
    if img.mode == 'RGBA' and img.getchannel('A').getextrema()[0] < 255:
        return img
    px = np.asarray(img.convert('RGB')).astype(float)
    pink = np.minimum(px[..., 0], px[..., 2]) - px[..., 1]
    rim = np.concatenate([px[:8].reshape(-1, 3), px[:, :8].reshape(-1, 3), px[:, -8:].reshape(-1, 3)])
    back = np.median(rim, axis=0)
    full = min(back[0], back[2]) - back[1]
    if full < 90:
        raise SystemExit('El fondo no es magenta liso: hay que repetir la lámina.')
    alpha = 1 - np.clip((pink / full - 0.12) / 0.76, 0, 1)
    a = np.maximum(alpha, 0.02)[..., None]
    clean = np.clip((px - (1 - a) * back) / a, 0, 255)
    # Lo que quede de rosa en un borde a medio recortar es reflejo del fondo.
    spill = np.clip(np.minimum(clean[..., 0], clean[..., 2]) - clean[..., 1], 0, None) * (alpha < 0.98)
    clean[..., 0] -= spill
    clean[..., 2] -= spill
    return Image.fromarray(np.dstack([clean, alpha * 255]).round().astype('uint8'), 'RGBA')


# Muñones de muslo que asoman bajo el faldellín: sobran, porque la pierna de verdad va por su cuenta.
STUBS = {
    'heroe': [
        [(677, 382), (696, 359), (715, 346), (733, 332), (748, 343), (759, 362), (771, 374), (775, 389), (771, 405), (681, 405)],
        [(881, 382), (889, 357), (900, 333), (905, 311), (912, 315), (919, 324), (927, 340), (927, 392), (881, 395)],
    ],
    'bandido': [
        [(589, 365), (595, 359), (613, 342), (630, 334), (650, 327), (670, 357), (673, 375), (660, 387), (589, 387)],
        [(762, 367), (770, 345), (779, 329), (783, 305), (790, 312), (799, 329), (801, 369), (762, 377)],
    ],
    'lobo': [
        [(303, 584), (306, 569), (328, 557), (348, 550), (372, 549), (402, 556), (404, 584)],
    ],
}


def drop_stubs(img: Image.Image, polygons: list[list[tuple[int, int]]]) -> Image.Image:
    k = img.width / 1024
    mask = Image.new('L', img.size, 0)
    for poly in polygons:
        ImageDraw.Draw(mask).polygon([(x * k, y * k) for x, y in poly], fill=255)
    img.putalpha(ImageChops.subtract(img.getchannel('A'), mask.filter(ImageFilter.GaussianBlur(1.5))))
    return img


# Cinturas pintadas con la piel al aire: se tiñen de tela para que no se vea una franja bajo la ropa.
OLIVE = (0.46, 0.43, 0.31)
BARE = {
    'arquero': ((560, 126, 815, 200), OLIVE),
    'bandido': ((564, 126, 815, 200), OLIVE),
    'cultista': ((600, 128, 780, 202), (0.27, 0.33, 0.25)),
}


def lift(img: Image.Image) -> Image.Image:
    """Levanta las sombras hacia un violeta frío: ropa negra que no se pierda en una sala oscura."""
    a = np.asarray(img).astype(float)
    lum = a[..., :3].mean(axis=2, keepdims=True)
    dark = np.clip(1 - lum / 120, 0, 1)
    a[..., :3] += dark * np.clip(lum - 12, 0, None) * 0.85 * np.array([0.92, 0.88, 1.3])
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')


def warm(img: Image.Image, reach: int) -> Image.Image:
    """Quita el rosa que el fondo deja en paja y madera: ahí el verde nunca baja tanto respecto al rojo."""
    px = np.asarray(img).astype(float)
    solid = img.getchannel('A').point(lambda v: 255 if v > 250 else 0)
    core = np.asarray(solid.filter(ImageFilter.GaussianBlur(reach))).astype(float) / 255
    k = np.clip((1 - core) * 2.4, 0, 1)
    r, g, b = px[..., 0], px[..., 1], px[..., 2]
    green = np.maximum(g, r * 0.72)
    blue = np.minimum(b, green * 0.68)
    px[..., 1] += (green - g) * k
    px[..., 2] += (blue - b) * k
    return Image.fromarray(px.clip(0, 255).round().astype('uint8'), 'RGBA')


def unpink(img: Image.Image, reach: int) -> Image.Image:
    """Quita el rosa de los bordes sin tocar azules, grises ni pardos."""
    px = np.asarray(img).astype(float)
    solid = img.getchannel('A').point(lambda v: 255 if v > 250 else 0)
    core = np.asarray(solid.filter(ImageFilter.GaussianBlur(reach))).astype(float) / 255
    k = np.clip((1 - core) * 2.4, 0, 1)
    spill = np.clip(np.minimum(px[..., 0], px[..., 2]) - px[..., 1] * 0.94, 0, None) * k
    px[..., 0] -= spill
    px[..., 2] -= spill
    return Image.fromarray(px.clip(0, 255).round().astype('uint8'), 'RGBA')


# Bajos de tela y lana donde el fondo dejó motas claras y rosadas.
HEMS = {'bruto': (250, 380, 812, 475), 'clan': (318, 300, 990, 560)}


def singe(img: Image.Image, box: tuple[int, int, int, int]) -> Image.Image:
    """Oscurece las motas: en lana, cuero y tela parda el azul nunca se acerca al verde."""
    k = img.width / 1024
    x0, y0, x1, y1 = (round(v * k) for v in box)
    px = np.asarray(img).astype(float)
    part = px[y0:y1, x0:x1]
    light = part[..., :3].mean(axis=2)
    spot = (light > 112) & (part[..., 2] > 0.84 * part[..., 1])
    soft = np.asarray(Image.fromarray((spot * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.2 * k)))[..., None] / 255
    part[..., :3] += (np.array([74, 62, 46]) - part[..., :3]) * soft
    px[y0:y1, x0:x1] = part
    return Image.fromarray(px.clip(0, 255).round().astype('uint8'), 'RGBA')


def in_bed(img: Image.Image, box: tuple[int, int, int, int] = (28, 66, 240, 318), since: int = 236) -> Image.Image:
    """La cabeza del rey sola y sin el cuello de lana roja: en la alcoba pelea medio desnudo."""
    k = img.width / 1024
    out = Image.new('RGBA', img.size)
    x0, y0, x1, y1 = (round(v * k) for v in box)
    px = np.asarray(img.crop((x0, y0, x1, y1))).astype(float)
    rows = np.arange(y1 - y0)[:, None] / k + box[1]
    red = (px[..., 0] > 2.25 * px[..., 1]) & (rows > since)
    keep = Image.fromarray(np.where(red, 0, 255).astype('uint8')).filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.MinFilter(27)).filter(ImageFilter.GaussianBlur(2 * k))
    # El borde de abajo se funde con el pecho.
    fade = np.clip((box[3] - 10 - rows) / 26, 0, 1)
    px[..., 3] *= np.asarray(keep).astype(float) / 255 * fade
    out.paste(Image.fromarray(px.clip(0, 255).round().astype('uint8'), 'RGBA'), (x0, y0))
    return out


def blacken(img: Image.Image) -> Image.Image:
    """El escudo azul, repintado de negro para la guardia del rey: solo cambian las tablas."""
    k = img.width / 1024
    out = Image.new('RGBA', img.size)
    box = tuple(round(v * k) for v in (61, 96, 299, 504))
    px = np.asarray(img.crop(box)).astype(float)
    grey = px[..., :3].mean(axis=2, keepdims=True)
    blue = np.clip((px[..., 2:3] - px[..., 0:1] + 4) / 12, 0, 1)
    px[..., :3] = px[..., :3] * (1 - blue) + grey * np.array([0.62, 0.58, 0.6]) * blue
    out.paste(Image.fromarray(px.clip(0, 255).round().astype('uint8'), 'RGBA'), box[:2])
    return out


def dress(img: Image.Image, box: tuple[int, int, int, int], dye: tuple[float, float, float]) -> Image.Image:
    k = img.width / 1024
    x0, y0, x1, y1 = (round(v * k) for v in box)
    px = np.asarray(img).astype(float)
    part = px[y0:y1, x0:x1]
    r, g, b = part[..., 0], part[..., 1], part[..., 2]
    skin = np.clip((r - b - 38) / 26, 0, 1) * np.clip((r - g - 16) / 14, 0, 1)
    soft = np.asarray(Image.fromarray((skin * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.5 * k))) / 255
    lum = part[..., :3].mean(axis=2, keepdims=True)
    cloth = lum * np.array(dye)
    part[..., :3] += (cloth - part[..., :3]) * soft[..., None]
    px[y0:y1, x0:x1] = part
    return Image.fromarray(px.clip(0, 255).round().astype('uint8'), 'RGBA')


for name in ['heroe', 'veterano', 'guardia', 'capitan', 'bandido', 'bruto', 'cazador', 'arquero', 'tuerto', 'cultista', 'muerto', 'sacerdote', 'yara', 'mercenario', 'incendiario', 'brenna', 'lobo', 'soldado', 'clan', 'caballero', 'murtagh', 'simio', 'ulmar', 'ascalante', 'strabonus', 'tsotha', 'arpello', 'rey', 'dragon', 'koth', 'demonio', 'hierro', 'serpiente', 'arana', 'armas', 'armas2']:
    if not (SRC / f'{name}.png').exists():
        print('falta', name)
        continue
    img = cut(Image.open(SRC / f'{name}.png')).convert('RGBA')
    if name in ('veterano', 'ascalante', 'strabonus', 'tsotha', 'arpello', 'rey', 'dragon', 'koth', 'bruto', 'clan', 'murtagh'):
        img = unpink(img, 6)
    if name in ('demonio', 'hierro', 'serpiente', 'arana'):
        img = unpink(img, 12)
    if name in HEMS:
        img = singe(img, HEMS[name])
    if name in STUBS:
        img = drop_stubs(img, STUBS[name])
    if name in BARE:
        img = dress(img, *BARE[name])
    if name == 'simio':
        # El pelo de la cadera se pierde en el de los muslos, para que no parezca un calzón.
        k = img.width / 1024
        x0, y0, x1, y1 = (round(v * k) for v in (650, 262, 950, 400))
        fade = Image.linear_gradient('L').transpose(Image.FLIP_TOP_BOTTOM).resize((x1 - x0, y1 - y0))
        alpha = img.getchannel('A')
        alpha.paste(ImageChops.multiply(alpha.crop((x0, y0, x1, y1)), fade), (x0, y0))
        img.putalpha(alpha)
    if name == 'yara':
        img = lift(img)
    if name == 'rey':
        save(in_bed(img).resize((640, 640), Image.LANCZOS), 'rey-lecho', 84)
    if name == 'armas':
        # La cruz del mandoble invade la fila de la espada.
        img.paste((0, 0, 0, 0), tuple(round(v * img.width / 1024) for v in (280, 168, 340, 191)))
    save(img.resize((SHEET, SHEET), Image.LANCZOS), name, 84)


# Las piezas de los movimientos. Solo se guardan las que se usan: la cadera ya estaba.
MOVES = {
    'heroe-2': [(36, 66, 290, 306), (490, 504, 470, 482)],
    'veterano-2': [(26, 62, 214, 260), (326, 62, 232, 258), (612, 62, 364, 394), (490, 530, 456, 454)],
    'rey-2': [(44, 64, 268, 314), (340, 64, 276, 310), (660, 64, 300, 404), (462, 514, 520, 454)],
}


def hair_only(img: Image.Image, box: tuple[int, int, int, int], since: int) -> None:
    """De la nuca solo queda la melena: los hombros los pone el tronco, y la capa va por encima."""
    k = img.width / 1024
    x, y, w, h = box
    crop = tuple(round(v * k) for v in (x, y, x + w, y + h))
    px = np.asarray(img.crop(crop)).astype(float)
    rows = np.arange(px.shape[0])[:, None] / k + y
    skin = (px[..., 0] - px[..., 2] > 34) & (rows > since)
    # Se abre la máscara para que no quede suelta la línea del contorno de los hombros.
    keep = Image.fromarray(np.where(skin | (px[..., 3] < 128), 0, 255).astype('uint8')).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(k))
    keep = Image.fromarray(np.where(rows > since, np.asarray(keep), 255).astype('uint8'))
    px[..., 3] *= np.asarray(keep).astype(float) / 255
    img.paste(Image.fromarray(px.clip(0, 255).round().astype('uint8'), 'RGBA'), crop[:2])


for name, boxes in MOVES.items():
    img = unpink(cut(Image.open(SRC / f'{name}.png')).convert('RGBA'), 6)
    if len(boxes) > 2:
        hair_only(img, boxes[1], 236)
    sheet = Image.new('RGBA', img.size)
    for x, y, w, h in boxes:
        crop = tuple(round(v * img.width / 1024) for v in (x, y, x + w, y + h))
        sheet.paste(img.crop(crop), crop[:2])
    if name == 'rey-2':
        # El mismo grito sin el cuello rojo, para la alcoba: va debajo.
        sheet.alpha_composite(in_bed(img, (44, 64, 312, 372), 270), (0, 1000))
    save(sheet.resize((SHEET, SHEET), Image.LANCZOS), name, 84)

# Los cinco objetos de la bolsa, en fila y cada uno en su casilla.
goods = unpink(cut(Image.open(SRC / 'objetos.png')).convert('RGBA'), 6)
CELL = 160
row = Image.new('RGBA', (CELL * 5, CELL))
for i, box in enumerate([(70, 110, 340, 480), (380, 90, 675, 480), (700, 95, 955, 480), (95, 545, 485, 940), (535, 545, 930, 940)]):
    one = goods.crop(tuple(round(v * 2) for v in box))
    one = one.crop(one.getchannel('A').point(lambda a: 255 if a > 40 else 0).getbbox())
    # Lo morado de la bolsa se parece al fondo: por dentro, todo es macizo.
    solid = one.getchannel('A').point(lambda a: 255 if a > 90 else 0).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(9))
    one.putalpha(ImageChops.lighter(one.getchannel('A'), solid))
    one.thumbnail((CELL - 6, CELL - 6), Image.LANCZOS)
    row.paste(one, (i * CELL + (CELL - one.width) // 2, (CELL - one.height) // 2))
save(row, 'objetos', 84)

for name in ['muro1', 'muro2']:
    img = Image.open(SRC / f'{name}.png').convert('RGBA')
    if name == 'muro2':
        # Empieza en el canto de una casa: fuera las vigas de la anterior, y se funde con el primer muro.
        img = img.crop((1655, 0, img.width, img.height))
        img.paste((0, 0, 0, 0), (0, 0, 45, 296))
        ramp = Image.new('L', img.size, 255)
        ramp.paste(Image.linear_gradient('L').rotate(90).resize((70, img.height)), (0, 0))
        img.putalpha(ImageChops.multiply(img.getchannel('A'), ramp))
    save(img.resize((round(img.width * 0.8), round(img.height * 0.8)), Image.LANCZOS), name, 74)

sky = Image.open(SRC / 'cielo.png').convert('RGB')
save(sky.crop((40, 60, 3021, 1212)).resize((1500, 580), Image.LANCZOS), 'cielo', 78)
# El empedrado se repite: el final se funde con el principio para que no se vea la costura.
ground = Image.open(SRC / 'suelo.png').convert('RGB')
FADE = 170
wide = ground.crop((230, 0, 2590, 352))
tile = wide.crop((0, 0, wide.width - FADE, 352))
ramp = Image.linear_gradient('L').rotate(90).resize((FADE, 352))
tile.paste(Image.composite(tile.crop((0, 0, FADE, 352)), wide.crop((wide.width - FADE, 0, wide.width, 352)), ramp), (0, 0))
save(tile.resize((1460, 235), Image.LANCZOS), 'suelo', 76)
tower = Image.open(SRC / 'torre.png').convert('RGBA')
save(tower.crop(tower.getbbox()).resize((150, 820), Image.LANCZOS), 'torre', 82)


def loop(img: Image.Image, fade: int) -> Image.Image:
    """Funde el final con el principio para que la tira se repita sin costura."""
    w, h = img.width - fade, img.height
    px = np.asarray(img.convert('RGBA')).astype(float) / 255
    px[..., :3] *= px[..., 3:]  # Se mezcla ya multiplicado, o lo transparente mancha.
    ramp = np.linspace(0, 1, fade)[None, :, None]
    out = px[:, :w].copy()
    out[:, :fade] = px[:, :fade] * ramp + px[:, w:] * (1 - ramp)
    out[..., :3] /= np.maximum(out[..., 3:], 1e-3)
    return Image.fromarray((out.clip(0, 1) * 255).round().astype('uint8'), 'RGBA').convert(img.mode)


# La caravana.
sky = Image.open(SRC / 'cielo-estepa.png').convert('RGB')
save(sky.crop((40, 262, 2536, 1074)).resize((1500, 488), Image.LANCZOS), 'cielo-estepa', 78)
ridge = loop(cut(Image.open(SRC / 'colinas.png')).crop((30, 480, 2546, 1080)), 220)
save(ridge.resize((1530, 400), Image.LANCZOS), 'colinas', 76)
trail = loop(Image.open(SRC / 'suelo-estepa.png').convert('RGB').crop((60, 500, 2516, 1060)), 260)
save(trail.resize((1560, 300), Image.LANCZOS), 'suelo-estepa', 74)
camp = cut(Image.open(SRC / 'campamento.png'))
# Dos rotos en el fondo de la tienda roja dejaban ver el magenta.
hole = Image.new('RGBA', camp.size, (0, 0, 0, 0))
hole.paste((34, 17, 16, 255), (1325, 440, 1445, 520))
patch = camp.crop((1325, 440, 1445, 520))
patch.putalpha(patch.getchannel('A').point(lambda a: 255 if a > 250 else 0))
hole.alpha_composite(patch, (1325, 440))
camp.paste(hole.crop((1325, 440, 1445, 520)), (1325, 440))
camp = camp.resize((1600, 900), Image.LANCZOS)
# La estaca de la tienda y las flechas del carro comparten columna: el carro se aparta un poco.
wagon = camp.crop((1030, 90, 1580, 440))
wagon.paste((0, 0, 0, 0), (0, 170, 24, 350))
camp.paste((0, 0, 0, 0), (1030, 90, 1600, 260))
camp.paste((0, 0, 0, 0), (1054, 260, 1600, 440))
camp.alpha_composite(wagon, (1050, 90))
save(camp, 'campamento', 80)

# La aldea.
sky = Image.open(SRC / 'cielo-frontera.png').convert('RGB')
save(sky.crop((20, 40, 2556, 1064)).resize((1500, 606), Image.LANCZOS), 'cielo-frontera', 78)
fields = loop(cut(Image.open(SRC / 'campos.png')).crop((6, 478, 2570, 1090)), 300)
save(fields.resize((1700, 460), Image.LANCZOS), 'campos', 76)
earth = loop(Image.open(SRC / 'suelo-aldea.png').convert('RGB').crop((20, 420, 2556, 1000)), 260)
save(earth.resize((1560, 300), Image.LANCZOS), 'suelo-aldea', 74)
save(warm(cut(Image.open(SRC / 'aldea.png')), 16).resize((1800, 1012), Image.LANCZOS), 'aldea', 80)

# El puente.
valley = cut(Image.open(SRC / 'valle.png'))
valley.putalpha(valley.getchannel('A').filter(ImageFilter.MinFilter(5)))
save(loop(unpink(valley, 10).crop((14, 480, 2562, 1090)), 300).resize((1700, 461), Image.LANCZOS), 'valle', 76)
save(unpink(cut(Image.open(SRC / 'ejercitos.png')), 16).resize((1800, 1012), Image.LANCZOS), 'ejercitos', 80)
save(unpink(cut(Image.open(SRC / 'pretil.png')), 8).resize((1600, 900), Image.LANCZOS), 'pretil', 78)
shields = unpink(cut(Image.open(SRC / 'escudos.png')), 8).resize((900, 506), Image.LANCZOS)
save(shields, 'escudos', 82)
save(blacken(shields), 'escudo-negro', 82)

# El foso.
fence = unpink(cut(Image.open(SRC / 'empalizada.png')), 8)
save(fence.crop((0, 304, 2576, 1050)).resize((1700, 492), Image.LANCZOS), 'empalizada', 78)
crowd = loop(unpink(cut(Image.open(SRC / 'publico.png')), 8).crop((0, 440, 2576, 1080)), 60)
save(crowd.resize((1500, 382), Image.LANCZOS), 'publico', 76)


def sand(img: Image.Image) -> Image.Image:
    """De tierra a arena: ocre, más pareja y sin las rodadas que cruzan la lámina."""
    px = np.asarray(img.convert('RGB')).astype(float)
    lum = px.mean(axis=2)
    rows = lum.mean(axis=1)
    lum = lum - (rows - rows.mean())[:, None] * 0.85
    lum = 96 + (lum - lum.mean()) * 0.76
    t = np.clip(lum / 200, 0, 1)[..., None]
    tone = np.array([42, 27, 23]) * (1 - t) + np.array([236, 176, 112]) * t
    return Image.fromarray((tone * 0.82 + px * 0.18).clip(0, 255).round().astype('uint8'), 'RGB')


pit = loop(sand(Image.open(SRC / 'suelo-arena.png').crop((20, 420, 2556, 1000))), 260)
save(pit.resize((1560, 300), Image.LANCZOS), 'suelo-arena', 74)

# La fortaleza.
castle = unpink(cut(Image.open(SRC / 'castillo.png')), 8)
save(castle.crop((220, 140, 2356, 1449)).resize((1000, 613), Image.LANCZOS), 'castillo', 78)
save(unpink(cut(Image.open(SRC / 'asedio.png')), 16).resize((1800, 1012), Image.LANCZOS), 'asedio', 80)
save(unpink(cut(Image.open(SRC / 'porton.png')), 8).resize((1600, 900), Image.LANCZOS), 'porton', 80)
for name in ['patio', 'patio-2']:
    wall = Image.open(SRC / f'{name}.png').convert('RGB')
    save(wall.crop((8, 0, 2568, 1024)).resize((1500, 600), Image.LANCZOS), name, 76)

# Las mazmorras. Se quita el poyete de abajo: el suelo va aparte.
for name in ['celdas', 'celdas-2', 'templo']:
    wall = Image.open(SRC / f'{name}.png').convert('RGB')
    save(wall.crop((8, 0, 2568, 985)).resize((1500, 600), Image.LANCZOS), name, 74)
flags = loop(Image.open(SRC / 'suelo-losas.png').convert('RGB').crop((10, 226, 2566, 772)), 200)
save(flags.resize((1500, 320), Image.LANCZOS), 'suelo-losas', 74)

# La torre. Se deja el arranque del suelo, donde pisan las patas de los muebles.
for name in ['salon', 'santuario', 'camara']:
    wall = Image.open(SRC / f'{name}.png').convert('RGB')
    save(wall.crop((8, 0, 2568, 1019)).resize((1500, 597), Image.LANCZOS), name, 76)
flags = loop(Image.open(SRC / 'suelo-torre.png').convert('RGB').crop((10, 380, 2566, 926)), 200)
save(flags.resize((1500, 320), Image.LANCZOS), 'suelo-torre', 74)

for name in ['mapa-ladron', 'mapa-frontera', 'mapa-aquilonia']:
    save(Image.open(SRC / f'{name}.png').convert('RGB').resize((1600, 900), Image.LANCZOS), name, 78)

# Los lugares del rey.
for name in ['palacio', 'alcoba', 'trono']:
    wall = Image.open(SRC / f'{name}.png').convert('RGB')
    save(wall.crop((8, 0, 2568, 1012)).resize((1500, 593), Image.LANCZOS), name, 76)
town = unpink(cut(Image.open(SRC / 'shamar.png')), 8)
save(town.crop((20, 320, 2556, 1236)).resize((1300, 470), Image.LANCZOS), 'shamar', 78)
for name in ['muralla', 'campamento-koth', 'campo-muertos']:
    save(unpink(cut(Image.open(SRC / f'{name}.png')), 12).resize((1800, 1012), Image.LANCZOS), name, 80)

# La serpiente del relieve, suelta: cuello y cabeza, para el conjuro del sacerdote.
NECK = [
    (231, 535), (237, 487), (253, 447), (280, 420), (333, 387), (380, 363), (433, 322), (480, 287), (495, 253), (499, 220),
    (490, 193), (467, 172), (440, 169), (437, 200), (428, 226), (408, 254), (392, 283), (378, 308), (366, 318), (343, 321),
    (318, 319), (302, 309), (294, 290), (281, 265), (262, 246), (253, 220), (252, 190), (258, 165), (270, 147), (290, 136),
    (308, 121), (335, 98), (367, 77), (403, 64), (440, 61), (507, 74), (560, 110), (597, 167), (610, 227), (603, 280),
    (580, 333), (533, 380), (490, 407), (433, 443), (380, 473), (364, 505), (362, 535),
]
relief = Image.open(SRC / 'templo.png').convert('RGB').crop((880, 60, 1660, 980))
mask = Image.new('L', (relief.width * 2, relief.height * 2))
ImageDraw.Draw(mask).polygon([(x * 2, y * 2) for x, y in NECK], fill=255)
mask = mask.filter(ImageFilter.GaussianBlur(5)).point(lambda v: max(0, min(255, (v - 110) * 5))).resize(relief.size, Image.LANCZOS)
a = np.asarray(relief).astype(float)
lum = a.mean(axis=2, keepdims=True)
# De piedra dorada a escama viva: más contraste y verde de bruja.
a = a * 0.6 + lum * np.array([0.32, 0.56, 0.24])
a = np.clip((a - 18) * 1.22, 0, 255).astype(np.uint8)
snake = Image.fromarray(a, 'RGB').convert('RGBA')
snake.putalpha(mask)
save(snake.crop((240, 50, 620, 530)).resize((285, 360), Image.LANCZOS), 'sierpe', 82)

# Las caras: de cada lámina, la misma cabeza con dolor y con furia. En `caras-1` a `caras-4` están todas en el mismo sitio que en la de siempre.
# Hoja, x, y con dolor, y con furia, ancho y alto. El orden y las casillas son los de `FACED` en `rigs.ts`.
FACES = {
    'guardia': (1, 25, 118, 883, 403, 528), 'bandido': (1, 478, 161, 926, 403, 443), 'bruto': (1, 931, 162, 927, 403, 441), 'capitan': (1, 1384, 124, 889, 403, 517),
    'cazador': (1, 1837, 130, 895, 403, 505), 'arquero': (1, 2290, 154, 919, 403, 457), 'tuerto': (2, 25, 132, 897, 403, 501), 'cultista': (2, 478, 152, 917, 403, 461),
    'sacerdote': (2, 931, 84, 849, 403, 597), 'yara': (2, 1384, 119, 884, 403, 526), 'mercenario': (2, 1837, 154, 919, 403, 456), 'incendiario': (2, 2290, 157, 922, 403,
    450), 'brenna': (3, 25, 114, 879, 403, 537), 'soldado': (3, 478, 128, 893, 403, 508), 'clan': (3, 931, 143, 908, 403, 478), 'ulmar': (3, 1384, 138, 903, 403, 489),
    'ascalante': (3, 1837, 126, 891, 403, 512), 'strabonus': (3, 2290, 139, 904, 403, 486), 'tsotha': (4, 25, 163, 928, 403, 438), 'arpello': (4, 478, 126, 891, 403, 512),
    'dragon': (4, 931, 130, 895, 403, 504), 'koth': (4, 1384, 107, 872, 403, 551), 'simio': (4, 2290, 171, 936, 403, 423), 'murtagh': (4, 1837, 115, 880, 403, 535),
    'caballero': (5, 70, 88, 853, 403, 588), 'muerto': (5, 614, 139, 904, 403, 487), 'heroe': (5, 1158, 148, 913, 403, 468), 'veterano': (5, 1702, 140, 905, 403, 485),
    'rey': (5, 2246, 140, 905, 403, 485), 'rey-lecho': (5, 2246, 140, 905, 403, 485),
}
CELL_W, CELL_H, PER_ROW = 166, 222, 4
heads = Image.new('RGBA', (CELL_W * PER_ROW * 2, CELL_H * -(-len(FACES) // PER_ROW)))
pages = {n: cut(Image.open(SRC / f'caras-{n}.png')).convert('RGBA') for n in {f[0] for f in FACES.values()}}
rigs = (OUT.parent / 'rigs.ts').read_text()
for i, (name, (page, x, hurt, fury, w, h)) in enumerate(FACES.items()):
    # El ancho de la cabeza en su lámina manda el tamaño: así pesa y se ve igual que la de siempre.
    rig = {'rey': 'veterano', 'rey-lecho': 'veterano'}.get(name, name)
    box = [int(v) for v in re.search(rf"sheet: '{rig}'.*?head: {{ box: \[([\d, ]+)\]", rigs, re.S).group(1).split(',')]
    size = (round(box[2] * SHEET / 1024), round(box[3] * SHEET / 1024))
    for j, y in enumerate((hurt, fury)):
        one = unpink(pages[page].crop((x, y, x + w, y + h)), 6)
        if name == 'yara':
            one = lift(one)
        one = one.resize(size, Image.LANCZOS)
        if name == 'rey-lecho':
            # Sin el cuello de lana: se recorta por donde la cabeza de `in_bed`.
            at = [round(v * SHEET / 1024) for v in box[:2]]
            bare = Image.open(OUT / 'rey-lecho.webp').convert('RGBA').crop((*at, at[0] + size[0], at[1] + size[1]))
            one.putalpha(ImageChops.darker(one.getchannel('A'), bare.getchannel('A')))
        heads.paste(one, ((i % PER_ROW * 2 + j) * CELL_W, i // PER_ROW * CELL_H))
save(heads, 'caras', 84)

# Los cuadros de la historia y la portada.
for name in ['cuadro-llegada', 'cuadro-mercenario', 'cuadro-corona', 'cuadro-final', 'portada']:
    save(Image.open(SRC / f'{name}.png').convert('RGB').resize((1600, 900), Image.LANCZOS), name, 80)

# La intro: los cuadros van aparte, en `public/intro`, y su profundidad, dentro del juego.
FILM, FAR = OUT.parents[2] / 'public' / 'intro', OUT.parent / 'intro'
for name in ['mar', 'reinos', 'batalla', 'montes', 'ladron', 'guerra', 'trono', 'portada']:
    if name != 'portada':
        Image.open(SRC / f'intro-{name}.png').convert('RGB').resize((1600, 900), Image.LANCZOS).save(FILM / f'{name}.webp', quality=80, method=6)
    far = Image.open(SRC / f'intro-{name}-fondo.png').convert('L').resize((640, 360), Image.LANCZOS)
    # Lo cercano se ensancha un poco: el borde de cada figura se mueve con ella y no con el fondo.
    far = far.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(3)).resize((320, 180), Image.LANCZOS)
    far.convert('RGB').save(FAR / f'{name}.webp', quality=70, method=6)

# Dos cielos más: el alba del puente y el enfermo de Shamu.
for name in ['cielo-alba', 'cielo-enfermo']:
    sky = Image.open(SRC / f'{name}.png').convert('RGB')
    save(sky.crop((20, 330, 2700, 1413)).resize((1500, 606), Image.LANCZOS), name, 78)
