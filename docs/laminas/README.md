# Láminas de la etapa de ladrón: prompts para Gemini

Cada lámina se genera en la aplicación de Gemini subiendo sus referencias **en el orden indicado** y pegando el prompt.
Las referencias están en [`referencias/`](referencias). El fondo magenta lo quita `tools/arte.py`.

Al guardar, el nombre del archivo es el que va entre paréntesis en cada título.

## La caravana

### Arquero de los Cuervos (`arquero`)

Dispara en la caravana y en la torre.

Referencias:

1. [`ref-2-nueve-piezas-ligero`](referencias/ref-2-nueve-piezas-ligero.jpg)
2. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: Nueve piezas sueltas, en el mismo sitio que en la plantilla.

```text
Create a square 1:1 image: a cut-out puppet parts sheet for a 2D game character.

IMAGE 1 IS THE TEMPLATE. Keep its layout exactly: 9 separate pieces, each one in the same position, at the same size, at the same angle and seen from the same side as in image 1. The new sheet will be animated with the same skeleton, so the pieces must line up. Repaint every piece as a DIFFERENT character; do not keep the face, clothes or colours of image 1.

IMAGE 2 IS THE FINISHED GAME. Match its painting style only (dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush). Do not copy its people or its scenery.

NEW CHARACTER: an ARCHER of a raider band that robs caravans on the steppe of an ancient eastern land: lean, patient, weathered, in faded olive-green and brown cloth.

TOP ROW, left to right:
1. HEAD with neck, face in profile looking RIGHT: narrow sunburnt face, short stubble, hooked nose, olive-green hood pushed slightly back, a thin leather headband.
2. TORSO only, from the base of the neck to the waist, NO arms, NO head: quilted olive-brown jerkin, a wide leather strap across the chest, one crow feather tied to it.
3. HIPS and skirt only, NO legs, dressed up to its top edge, no bare skin at the waist: simple belt with a small pouch, short split tunic to mid-thigh.
4. BACK PIECE alone: a short ragged olive cloak with a leather quiver full of plain grey-feathered arrows strapped over it, hanging straight down.

BOTTOM ROW, left to right, each limb hanging straight down, rounded at both ends:
5. UPPER ARM, shoulder to elbow: loose faded olive sleeve.
6. FOREARM with a CLOSED FIST, holding nothing: long leather archery bracer, bare fist.
7. FOREARM with an OPEN hand: long leather archery bracer, bare hand.
8. THIGH, hip to knee: loose dark brown trousers.
9. LOWER LEG with the foot pointing RIGHT: soft leather boot bound with cords.

LIGHT: soft even light from above, seen as through a long 100 mm lens at f/11 with everything sharp, thin warm edge light (about 3000 K) so the dark cloth reads against a dark background. PALETTE: #454A2A, #5B412F, #A48A63.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: assembled full figure, extra, missing or duplicated pieces, pieces touching each other or cut by the edge, weapons, text, letters, numbers, arrows, boxes, grid lines, cast shadows, blood, likeness of any real actor, bow.
```

### El Tuerto, jefe de los Cuervos (`tuerto`)

Jefe de la caravana.

Referencias:

1. [`ref-3-nueve-piezas-fuerte`](referencias/ref-3-nueve-piezas-fuerte.jpg)
2. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: El parche se ve entero, en el ojo que mira hacia nosotros.

```text
Create a square 1:1 image: a cut-out puppet parts sheet for a 2D game character.

IMAGE 1 IS THE TEMPLATE. Keep its layout exactly: 9 separate pieces, each one in the same position, at the same size, at the same angle and seen from the same side as in image 1. The new sheet will be animated with the same skeleton, so the pieces must line up. Repaint every piece as a DIFFERENT character; do not keep the face, clothes or colours of image 1.

IMAGE 2 IS THE FINISHED GAME. Match its painting style only (dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush). Do not copy its people or its scenery.

NEW CHARACTER: the ONE-EYED CHIEF of a raider band of the steppe in an ancient eastern land: big, broad, about fifty, brutal and amused, dressed in stolen riches gone dirty.

TOP ROW, left to right:
1. HEAD with neck, face in profile looking RIGHT: scarred weather-beaten face, black leather patch over the eye that faces us, broken nose, thick grey-streaked beard with two small bronze rings, shaved temples and a short greasy topknot.
2. TORSO only, from the base of the neck to the waist, NO arms, NO head: thick chest in a scuffed ox-hide cuirass over a dirty ochre silk shirt, a heavy gold chain, a strap with three empty knife sheaths.
3. HIPS and skirt only, NO legs, dressed up to its top edge, no bare skin at the waist: broad studded belt with a tarnished gold buckle, heavy hide skirt to mid-thigh.
4. BACK PIECE alone: a long heavy cloak of black crow feathers over dark brown fur, hanging straight down.

BOTTOM ROW, left to right, each limb hanging straight down, rounded at both ends:
5. UPPER ARM, shoulder to elbow: bulging arm in ochre silk with one iron shoulder plate.
6. FOREARM with a CLOSED FIST, holding nothing: wide bronze bracer, big scarred bare fist.
7. FOREARM with an OPEN hand: wide bronze bracer, big scarred bare hand.
8. THIGH, hip to knee: thick dark leather trousers.
9. LOWER LEG with the foot pointing RIGHT: heavy fur-trimmed riding boot.

LIGHT: soft even light from above, seen as through a long 100 mm lens at f/11 with everything sharp, thin warm edge light (about 2800 K). PALETTE: #6D4A1C, #2A2019, #C2AC7C.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: assembled full figure, extra, missing or duplicated pieces, pieces touching each other or cut by the edge, weapons, text, letters, numbers, arrows, boxes, grid lines, cast shadows, blood, likeness of any real actor.
```

### Arcos, bastones y cuchillos (`armas2`)

Las armas de los enemigos nuevos de toda la etapa.

Referencias:

1. [`ref-5-armas`](referencias/ref-5-armas.jpg)

Formato 1:1. Comprobar: Siete armas, el arco sin cuerda y la antorcha sin llama.

```text
Create a square 1:1 image: a sheet of separate weapons for a 2D game.

IMAGE 1 IS THE STYLE AND THE LAYOUT. Same dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush. Same arrangement: each weapon lies perfectly horizontal in its own row, handle on the LEFT and point on the RIGHT, wide empty gaps between rows. Paint DIFFERENT weapons, exactly 7, from top to bottom:

1. A recurved horn-and-wood BOW, almost as wide as the image, lying horizontally with its belly towards the top, WITHOUT any string, leather grip in the exact middle.
2. A plain ARROW, thin straight shaft, grey feathers on the LEFT, small iron head on the RIGHT, half the image width.
3. A long PRIEST'S STAFF, almost as wide as the image: dark wood, its RIGHT end a rearing bronze cobra with a spread hood.
4. A long SORCERER'S STAFF, almost as wide as the image: black polished wood with silver rings, its RIGHT end a silver claw holding one rough green jewel.
5. A small THROWING KNIFE, leaf-shaped iron blade, cord-wrapped handle, a quarter of the image width.
6. A curved SACRIFICIAL DAGGER, wavy dull bronze blade, handle carved like a snake, half the image width.
7. An unlit TORCH, short thick wooden handle on the LEFT, wrapped charred rags on the RIGHT, NO flame, half the image width.

LIGHT: soft even light from above, thin pale edge light, worn dull metal, seen flat from the side as through a 100 mm lens at f/11. PALETTE: #5B412F, #A49A86, #B7A660.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: hands, people, flames, sparks, glow, bowstring, extra or duplicated weapons, weapons touching each other, text, numbers, labels, boxes, cast shadows, blood.
```

### Cielo del anochecer (`cielo-estepa`)

Cielo de la caravana.

Referencias:

1. [`ref-8-cielo`](referencias/ref-8-cielo.jpg)

Formato 21:9. Comprobar: Solo cielo, sin tierra ni sol.

```text
Create a wide 21:9 image: ONLY sky, a background painting for a 2D game.

IMAGE 1 IS THE STYLE. Match its dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush. Same scale of clouds and same visible brush strokes, but a different hour.

SKY: the last minutes of dusk over an empty steppe. Deep violet-blue night coming down from the top, long torn clouds dragged by the wind, their bellies lit from below by a dying ember-red sun already under the horizon. The lowest quarter glows dull orange and dusty red. Vast, lonely, threatening.

COMPOSITION: the clouds run in long horizontal bands across the whole width, no single focal point, the brightest area low and slightly right of centre. Shot as with a 35 mm lens at f/11, everything sharp.

LIGHT AND PALETTE: warm 2200 K glow against cold shadow. #2C263A, #68545C, #9C422C, #E8803C, #F8D6A0 only in small touches.

AVOID: land, hills, horizon line, buildings, birds, sun disc, moon, stars, rain, people, text, frame, pink candy colours.
```

### Colinas de la estepa (`colinas`)

Lejanía de la caravana, por delante del cielo.

Referencias:

1. [`ref-6-decorado`](referencias/ref-6-decorado.jpg)
2. [`ref-8-cielo`](referencias/ref-8-cielo.jpg)

Formato 21:9. Comprobar: Todo lo de encima de las colinas, magenta liso.

```text
Create a wide 21:9 image: a layer of distant hills for a 2D side-scrolling game.

IMAGES 1 AND 2 ARE THE STYLE. Match their dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush.

SCENE: a long line of low, bare, wind-worn steppe hills at dusk, running across the whole width. Two or three overlapping ridges: the far one hazy and mauve-brown, the near one dark umber with dry grass, a few thorn bushes, one broken standing stone and a half-buried ancient wall. The skyline is gentle, between 35% and 55% of the image height, and at the left and right edges it ends at the same height, 45%, so the strip can be repeated.

LIGHT: the last ember light, about 2200 K, from behind and to the right: only a thin warm line on the crests, the slopes nearly in shadow.

PALETTE: #7A4A42, #3E2C36, #563630, #241B22.

BACKGROUND: everything ABOVE the skyline is one flat, uniform, solid magenta, exactly #FF00FF, like a chroma-key screen, with a clean painted edge against the hills: no clouds, no gradient, no haze over it. Never use magenta, pink or purple in the hills.

AVOID: sky, clouds, sun, trees taller than a bush, tents, castles, people, animals, roads, text, frame.
```

### Tiendas, carros y hogueras (`campamento`)

Piezas sueltas con las que montaré el campamento.

Referencias:

1. [`ref-6-decorado`](referencias/ref-6-decorado.jpg)

Formato 16:9. Comprobar: Seis piezas completas; la hoguera, sin llama.

```text
Create a wide 16:9 image: a sheet of 6 separate scenery props for a 2D side-scrolling game.

IMAGE 1 IS THE STYLE. Match its dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush, and its strict frontal view.

PROPS, a raiders' camp on the eastern steppe that has just robbed a caravan. Two rows of three, wide empty gaps, nothing touching. All seen straight from the side at ground level, standing on an invisible flat ground, and all at the same scale:

TOP ROW:
1. A large round nomad tent of dark patched felt and hides, low domed roof, ropes, a half-open dark entrance flap, a crow skull hung over it.
2. A smaller, sagging, dirty rust-red tent open at the front, with stolen rugs and jars inside.
3. A high-wheeled covered wagon in profile, torn pale canvas over hoops, two arrows stuck in it, no horses.

BOTTOM ROW:
4. An open wagon in profile loaded with crates, rolled carpets, sacks and a small chest, no horses.
5. A dead, wind-twisted thorn tree with bare branches, a scrap of cloth caught in it.
6. A camp-fire place: ring of stones, charred logs and an iron pot on a tripod, with NO flame and NO smoke.

LIGHT: dusk, dim, with a warm 2200 K edge light from the right. Lens feel 100 mm, f/11, everything sharp. PALETTE: #5D2E2A, #54402E, #A8764E, #1B1213.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: people, horses, animals, flames, smoke, ground, grass, sky, cast shadows on the background, extra props, text, numbers, boxes, tepee poles, wheels cut off.
```

### Suelo de tierra (`suelo-estepa`)

Suelo de la caravana.

Referencias:

1. [`ref-7-suelo`](referencias/ref-7-suelo.jpg)

Formato 21:9. Comprobar: Las rodadas van de lado a lado, no hacia el fondo.

```text
Create a wide 21:9 image: a ground texture for a 2D side-scrolling game, filling the whole picture from edge to edge.

IMAGE 1 IS THE STYLE AND THE VIEWPOINT. Match its dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush, and its low frontal view of the ground.

GROUND: the trampled earth of a caravan trail on a dry steppe at dusk: packed dirt and dust, small stones, short tufts of dead yellow grass, shallow old wheel ruts running horizontally from the left edge to the right edge.

COMPOSITION: seen from the front and slightly above, rows parallel to the image, details a little smaller at the top edge and larger at the bottom edge. No vanishing point and no converging lines. Even light and even detail along the whole width, no single eye-catching object, so that the strip can be repeated side by side.

PALETTE: #4B332C, #6A4634, #221818, a few dry-grass touches of #9A7A4A. Dark, muted, low contrast, because the characters walk on it.

AVOID: walls, horizon, sky, people, tracks of a single person, objects standing up, vignette, text, frame, cobblestones, puddles, green grass.
```

## Las mazmorras

### Cultista de Set (`cultista`)

Mazmorras y torre.

Referencias:

1. [`ref-2-nueve-piezas-ligero`](referencias/ref-2-nueve-piezas-ligero.jpg)
2. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: El verde, oscuro y apagado.

```text
Create a square 1:1 image: a cut-out puppet parts sheet for a 2D game character.

IMAGE 1 IS THE TEMPLATE. Keep its layout exactly: 9 separate pieces, each one in the same position, at the same size, at the same angle and seen from the same side as in image 1. The new sheet will be animated with the same skeleton, so the pieces must line up. Repaint every piece as a DIFFERENT character; do not keep the face, clothes or colours of image 1.

IMAGE 2 IS THE FINISHED GAME. Match its painting style only (dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush). Do not copy its people or its scenery.

NEW CHARACTER: a CULTIST of a forbidden serpent god in an ancient eastern land: gaunt, silent, fanatical, in worn dark bottle-green robes with tarnished bronze.

TOP ROW, left to right:
1. HEAD with neck, face in profile looking RIGHT: gaunt sallow face half lost in the shadow of a deep dark-green cowl, thin lips, shaved brows, a small serpent tattooed on the cheek.
2. TORSO only, from the base of the neck to the waist, NO arms, NO head: narrow chest in a dark-green robe crossed at the front, a cord with a small bronze serpent amulet.
3. HIPS and skirt only, NO legs, dressed up to its top edge, no bare skin at the waist: rope belt with hanging knotted cords, robe skirt split at the front, ending just above the knee.
4. BACK PIECE alone: the long back panel of the robe with a hanging cowl, dark green, hem worn and muddy, hanging straight down.

BOTTOM ROW, left to right, each limb hanging straight down, rounded at both ends:
5. UPPER ARM, shoulder to elbow: wide dark-green sleeve.
6. FOREARM with a CLOSED FIST, holding nothing: narrow bandages from wrist to elbow, thin pale bare fist.
7. FOREARM with an OPEN hand: narrow bandages from wrist to elbow, thin pale bare hand with long fingers.
8. THIGH, hip to knee: leg wrapped in the same dark-green robe cloth.
9. LOWER LEG with the foot pointing RIGHT: bandaged shin and plain rope sandal.

LIGHT: soft even light from above, seen as through a long 100 mm lens at f/11 with everything sharp, thin sickly pale edge light so the dark cloth reads against a dark background. PALETTE: #1F2A22, #2F4A33, #93A07C.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: assembled full figure, extra, missing or duplicated pieces, pieces touching each other or cut by the edge, weapons, text, letters, numbers, arrows, boxes, grid lines, cast shadows, blood, likeness of any real actor, dagger, bright saturated green.
```

### Muerto viviente (`muerto`)

Mazmorras y torre. Usa la plantilla de ocho piezas.

Referencias:

1. [`ref-1-ocho-piezas`](referencias/ref-1-ocho-piezas.jpg)
2. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: Ocho piezas: este no lleva capa.

```text
Create a square 1:1 image: a cut-out puppet parts sheet for a 2D game character.

IMAGE 1 IS THE TEMPLATE. Keep its layout exactly: 8 separate pieces, each one in the same position, at the same size, at the same angle and seen from the same side as in image 1. The new sheet will be animated with the same skeleton, so the pieces must line up. Repaint every piece as a DIFFERENT character; do not keep the face, clothes or colours of image 1.

IMAGE 2 IS THE FINISHED GAME. Match its painting style only (dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush). Do not copy its people or its scenery.

NEW CHARACTER: a RISEN DEAD MAN, a long-buried temple guard raised by sorcery: dried brown skin tight over the bones, sunken belly, scraps of grave cloth. Eerie and sad, like an old engraving, not gory.

TOP ROW, left to right:
1. HEAD with neck, face in profile looking RIGHT: a dried mummy-like head, skin tight over the skull, empty dark eye sockets with a very faint pale green point deep inside, bare teeth, a few strands of grey hair.
2. TORSO only, from the base of the neck to the waist, NO arms, NO head: narrow dried chest with ribs showing through the skin, wound in torn grave bandages, a corroded bronze collar.
3. HIPS and skirt only, NO legs: a cracked old belt and torn grey-brown shroud hanging to mid-thigh.

BOTTOM ROW, left to right, each limb hanging straight down, rounded at both ends:
4. UPPER ARM, shoulder to elbow: very thin dried arm with loose bandages.
5. FOREARM with a CLOSED FIST, holding nothing: thin bony forearm, clenched bony hand with long dark nails.
6. FOREARM with an OPEN hand: thin bony forearm, open claw-like bony hand with long dark nails.
7. THIGH, hip to knee: thin dried leg with torn bandages.
8. LOWER LEG with the foot pointing RIGHT: bony shin with hanging bandages, bare dried foot.

The limbs are much thinner than in image 1, but each joint stays in the same place.

LIGHT: soft even light from above, seen as through a long 100 mm lens at f/11 with everything sharp, thin cold pale-green edge light. PALETTE: #4B4A3D, #8C8A72, #28241F.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: assembled full figure, extra, missing or duplicated pieces, pieces touching each other or cut by the edge, weapons, text, letters, numbers, arrows, boxes, grid lines, cast shadows, blood, likeness of any real actor, gore, wounds, organs, slime, maggots.
```

### Sacerdote de Set (`sacerdote`)

Jefe de las mazmorras.

Referencias:

1. [`ref-4-nueve-piezas-jefe`](referencias/ref-4-nueve-piezas-jefe.jpg)
2. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: El tocado de cobra entero, sin cortar por arriba.

```text
Create a square 1:1 image: a cut-out puppet parts sheet for a 2D game character.

IMAGE 1 IS THE TEMPLATE. Keep its layout exactly: 9 separate pieces, each one in the same position, at the same size, at the same angle and seen from the same side as in image 1. The new sheet will be animated with the same skeleton, so the pieces must line up. Repaint every piece as a DIFFERENT character; do not keep the face, clothes or colours of image 1.

IMAGE 2 IS THE FINISHED GAME. Match its painting style only (dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush). Do not copy its people or its scenery.

NEW CHARACTER: the HIGH PRIEST of a forbidden serpent god in an ancient eastern land: tall, heavy, cold, completely sure of himself. Ceremonial dark green, old gold, snake skin. NOT Egyptian: no nemes headcloth, no ankh.

TOP ROW, left to right:
1. HEAD with neck, face in profile looking RIGHT: shaved head, heavy-lidded cruel face painted with thin dark-green lines, wearing a tall bronze head-dress shaped like a rearing cobra with a spread hood.
2. TORSO only, from the base of the neck to the waist, NO arms, NO head: broad chest in a dark-green ceremonial robe under a wide collar of overlapping gold scales, a large serpent pectoral.
3. HIPS and skirt only, NO legs, dressed up to its top edge, no bare skin at the waist: wide snakeskin girdle with a gold clasp, layered robe skirt open at the front, ending just above the knee.
4. BACK PIECE alone: a long heavy dark-green mantle with a border of gold scales, hanging straight down.

BOTTOM ROW, left to right, each limb hanging straight down, rounded at both ends:
5. UPPER ARM, shoulder to elbow: wide dark-green sleeve with a gold band.
6. FOREARM with a CLOSED FIST, holding nothing: coiled gold serpent bracelet from wrist to elbow, pale fist with two heavy rings.
7. FOREARM with an OPEN hand: coiled gold serpent bracelet from wrist to elbow, pale open hand with two heavy rings.
8. THIGH, hip to knee: leg wrapped in dark-green ceremonial cloth.
9. LOWER LEG with the foot pointing RIGHT: ankle-length underskirt over a gilded sandal.

LIGHT: soft even light from above, seen as through a long 100 mm lens at f/11 with everything sharp, thin sickly green-gold edge light. PALETTE: #1C2B22, #3D5A34, #B7A660.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: assembled full figure, extra, missing or duplicated pieces, pieces touching each other or cut by the edge, weapons, text, letters, numbers, arrows, boxes, grid lines, cast shadows, blood, likeness of any real actor, staff, pharaoh, ankh, bright saturated green.
```

### Muro de celdas (`celdas`)

Primera mitad de las mazmorras.

Referencias:

1. [`ref-6-decorado`](referencias/ref-6-decorado.jpg)

Formato 21:9. Comprobar: Media columna igual en cada borde. Antorcha sin llama.

```text
Create a wide 21:9 image: a scenery strip for a 2D side-scrolling game, seen strictly from the front.

IMAGE 1 IS THE STYLE. Match its dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush. Same flat, frontal, stage-like view and same level of detail, but a completely different place.

PLACE: the dungeons under an old eastern city of thieves: huge worn blocks of brown-grey stone, damp, soot and mould, rusty iron.

COMPOSITION: orthographic, like a very long 100 mm lens at f/11, no vanishing point, no ceiling visible, no side walls. The wall runs parallel to the picture across the whole width and fills it to the top edge. A straight horizontal base line sits at 90% of the height; below it, only a plain strip of dark floor. A standing man would be one third of the image height. The left and right edges each cut exactly through the middle of an identical plain round column, the same height and colour on both sides, so that several strips placed side by side join into whole columns.

FROM LEFT TO RIGHT between the two half columns:
- Left: a broad pointed-horseshoe arch, 60% of the image height, closed by thick rusty iron bars, black darkness and a little straw behind them.
- Centre: a plain stretch of blocks with an empty iron torch bracket at two thirds of the height, soot above it, two hanging chains.
- Right: a second barred arch like the first, its door slightly open, an old skull in the straw.

LIGHT: dim torch light, about 2200 K, as a soft warm pool on the stone around the bracket; everything else falls into cold brown-black shadow. The lower third stays dark and quiet, because the characters fight in front of it.

PALETTE: #181619, #46403C, #6E5646, rust #7A4A2C.

AVOID: people, animals, monsters, visible flames, sky, windows, perspective lines, strong focal point, text, letters, frame, border, castle battlements, coats of arms, modern prison.
```

### Muro de celdas, variante (`celdas-2`)

Alterna con el anterior para que no se note la repetición.

Referencias:

1. la lámina `celdas`, ya generada
2. [`ref-6-decorado`](referencias/ref-6-decorado.jpg)

Formato 21:9. Comprobar: La misma piedra y las mismas columnas que la primera.

```text
Create a wide 21:9 image: a scenery strip for a 2D side-scrolling game, seen strictly from the front.

IMAGE 1 IS THE STYLE. Match its dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush. Same flat, frontal, stage-like view and same level of detail, but a completely different place. It must look like the same building as image 1, painted the same day: same stone, same columns at the edges, same light. Image 2 is only a second example of the technique.

PLACE: the NEXT stretch of the same dungeons.

COMPOSITION: orthographic, like a very long 100 mm lens at f/11, no vanishing point, no ceiling visible, no side walls. The wall runs parallel to the picture across the whole width and fills it to the top edge. A straight horizontal base line sits at 90% of the height; below it, only a plain strip of dark floor. A standing man would be one third of the image height. The left and right edges each cut exactly through the middle of an identical plain round column, the same height and colour on both sides, so that several strips placed side by side join into whole columns.

FROM LEFT TO RIGHT between the two half columns:
- Left: a plain wall of blocks with a rusted iron ring and long chains with open shackles, deep scratches in the stone.
- Centre: one very wide, very low arch with thick bars, 45% of the image height, a dark flooded cell behind it reflecting a little light.
- Right: an empty iron torch bracket, then a narrow iron-bound wooden door in a stone frame, as tall as a man and a half.

LIGHT: dim torch light, about 2200 K, as a soft warm pool around the bracket; the rest in cold brown-black shadow. The lower third stays dark and quiet, because the characters fight in front of it.

PALETTE: #181619, #46403C, #6E5646, rust #7A4A2C.

AVOID: people, animals, monsters, visible flames, sky, windows, perspective lines, strong focal point, text, letters, frame, border, castle battlements, coats of arms, skeletons hanging.
```

### Templo de Set (`templo`)

Final de las mazmorras, donde espera el sacerdote.

Referencias:

1. la lámina `celdas`, ya generada
2. [`ref-6-decorado`](referencias/ref-6-decorado.jpg)

Formato 21:9. Comprobar: Una sola serpiente, centrada.

```text
Create a wide 21:9 image: a scenery strip for a 2D side-scrolling game, seen strictly from the front.

IMAGE 1 IS THE STYLE. Match its dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush. Same flat, frontal, stage-like view and same level of detail, but a completely different place. Image 1 is the previous stretch of the level: keep its scale and its half columns at the edges, now in the darker stone. Image 2 is only a second example of the technique.

PLACE: a hidden temple of a serpent god, dug deeper under the same dungeons: older, greenish black stone, smoother and more solemn.

COMPOSITION: orthographic, like a very long 100 mm lens at f/11, no vanishing point, no ceiling visible, no side walls. The wall runs parallel to the picture across the whole width and fills it to the top edge. A straight horizontal base line sits at 90% of the height; below it, only a plain strip of dark floor. A standing man would be one third of the image height. The left and right edges each cut exactly through the middle of an identical plain round column, the same height and colour on both sides, so that several strips placed side by side join into whole columns.

FROM LEFT TO RIGHT between the two half columns:
- Left: a tall narrow niche with a stone brazier on a pedestal, unlit.
- Centre: an enormous carved relief of one coiled serpent with its head raised, 70% of the image height, worn by centuries, traces of old gold on the scales, two dull green stones for eyes.
- Right: the same niche and unlit brazier, mirrored.

LIGHT: a faint cold green glow, dim, rising from below the relief, and almost nothing else. The lower third stays dark and quiet, because the characters fight in front of it.

PALETTE: #141A17, #2C3A30, #46503C, old gold #8A7A44.

AVOID: people, animals, monsters, visible flames, sky, windows, perspective lines, strong focal point, text, letters, frame, border, Egyptian hieroglyphs, pharaohs, bright neon green.
```

### Suelo de losas (`suelo-losas`)

Suelo de las mazmorras.

Referencias:

1. [`ref-7-suelo`](referencias/ref-7-suelo.jpg)

Formato 21:9. Comprobar: Losas en filas horizontales.

```text
Create a wide 21:9 image: a ground texture for a 2D side-scrolling game, filling the whole picture from edge to edge.

IMAGE 1 IS THE STYLE AND THE VIEWPOINT. Match its dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush, and its low frontal view of the ground.

GROUND: old dungeon paving: large, worn, uneven rectangular slabs of brown-grey stone laid in horizontal rows, cracked corners, damp shine, dirt and a little straw in the joints.

COMPOSITION: seen from the front and slightly above, rows parallel to the image, details a little smaller at the top edge and larger at the bottom edge. No vanishing point and no converging lines. Even light and even detail along the whole width, no single eye-catching object, so that the strip can be repeated side by side.

PALETTE: #16141A, #2E2A2C, #54463E, damp highlights #6E6258. Dark, muted, low contrast, because the characters walk on it.

AVOID: walls, horizon, sky, people, tracks of a single person, objects standing up, vignette, text, frame, round cobblestones, blood.
```

## La Torre del Elefante

### Yara, el hechicero (`yara`)

Jefe final de la etapa.

Referencias:

1. [`ref-4-nueve-piezas-jefe`](referencias/ref-4-nueve-piezas-jefe.jpg)
2. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: El negro se distingue de las sombras: tiene un filo de luz.

```text
Create a square 1:1 image: a cut-out puppet parts sheet for a 2D game character.

IMAGE 1 IS THE TEMPLATE. Keep its layout exactly: 9 separate pieces, each one in the same position, at the same size, at the same angle and seen from the same side as in image 1. The new sheet will be animated with the same skeleton, so the pieces must line up. Repaint every piece as a DIFFERENT character; do not keep the face, clothes or colours of image 1.

IMAGE 2 IS THE FINISHED GAME. Match its painting style only (dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush). Do not copy its people or its scenery.

NEW CHARACTER: an ancient SORCERER, lord of a jewelled tower in a decadent eastern city: tall, thin, ageless, elegant and inhuman. Black silk, dull silver, a few green jewels. He frightens because he is calm.

TOP ROW, left to right:
1. HEAD with neck, face in profile looking RIGHT: long hollow face, high cheekbones, pale skin, thin black beard to a point, long straight black hair falling behind the neck, narrow silver circlet with one green jewel.
2. TORSO only, from the base of the neck to the waist, NO arms, NO head: slim chest in a high-collared black silk robe embroidered with fine silver signs that are not letters, a long silver chain.
3. HIPS and skirt only, NO legs, dressed up to its top edge, no bare skin at the waist: wide black sash with a silver clasp, layered black silk skirt open at the front, ending just above the knee.
4. BACK PIECE alone: a very long black silk mantle with a stiff high collar and a dark grey-green lining, hanging straight down.

BOTTOM ROW, left to right, each limb hanging straight down, rounded at both ends:
5. UPPER ARM, shoulder to elbow: wide black silk sleeve with thin silver edging.
6. FOREARM with a CLOSED FIST, holding nothing: narrow sleeve with silver cuff, thin pale fist with one green ring.
7. FOREARM with an OPEN hand: narrow sleeve with silver cuff, thin pale hand with long elegant fingers and one green ring.
8. THIGH, hip to knee: leg wrapped in black silk.
9. LOWER LEG with the foot pointing RIGHT: black silk hem over a soft black slipper with a slightly upturned toe.

LIGHT: soft even light from above, seen as through a long 100 mm lens at f/11 with everything sharp, thin cold silver-green edge light, strong enough for the black silk to read against a dark background. PALETTE: #1A1922, #2F3F3A, #A9B8B0.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: assembled full figure, extra, missing or duplicated pieces, pieces touching each other or cut by the edge, weapons, text, letters, numbers, arrows, boxes, grid lines, cast shadows, blood, likeness of any real actor, staff, pointed wizard hat, white beard, skulls, bright saturated green.
```

### Salón de la torre (`salon`)

Primera mitad de la torre.

Referencias:

1. [`ref-6-decorado`](referencias/ref-6-decorado.jpg)

Formato 21:9. Comprobar: Media columna igual en cada borde. Sin ventanas: en el relato la torre no las tiene.

```text
Create a wide 21:9 image: a scenery strip for a 2D side-scrolling game, seen strictly from the front.

IMAGE 1 IS THE STYLE. Match its dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush. Same flat, frontal, stage-like view and same level of detail, but a completely different place.

PLACE: a silent hall inside a sorcerer's windowless tower in an ancient eastern city. Unbelievable riches, dusty and dim: smooth dark stone inlaid with lapis lazuli and ivory, tarnished silver.

COMPOSITION: orthographic, like a very long 100 mm lens at f/11, no vanishing point, no ceiling visible, no side walls. The wall runs parallel to the picture across the whole width and fills it to the top edge. A straight horizontal base line sits at 90% of the height; below it, only a plain strip of dark floor. A standing man would be one third of the image height. The left and right edges each cut exactly through the middle of an identical plain round column, the same height and colour on both sides, so that several strips placed side by side join into whole columns.

FROM LEFT TO RIGHT between the two half columns:
- Left: a tall ivory door carved with fantastic beasts, 60% of the image height, closed, in a silver frame.
- Centre: a smooth wall with a wide inlaid band of lapis lazuli and jewels at two thirds of the height, a long dark-green silk hanging, and a slim silver brazier on a tall foot, unlit.
- Right: a deep pointed niche with a big silver vase and an open chest of dull jewels.

LIGHT: very dim, a cold greenish light of about 6500 K around the brazier, small glints on the jewels, the rest in blue-black shadow. The lower third stays dark and quiet, because the characters fight in front of it.

PALETTE: #16181E, #2C3440, #40585A, ivory #B8A888, jewel touches of red and green.

AVOID: people, animals, monsters, visible flames, sky, windows, perspective lines, strong focal point, text, letters, frame, border, bright gold palace, European castle, stained glass.
```

### Santuario del elefante (`santuario`)

Variante que se alterna con el salón.

Referencias:

1. la lámina `salon`, ya generada
2. [`ref-6-decorado`](referencias/ref-6-decorado.jpg)

Formato 21:9. Comprobar: El ídolo tiene dos brazos y los ojos cerrados.

```text
Create a wide 21:9 image: a scenery strip for a 2D side-scrolling game, seen strictly from the front.

IMAGE 1 IS THE STYLE. Match its dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush. Same flat, frontal, stage-like view and same level of detail, but a completely different place. It must look like the same building as image 1: same stone, same columns at the edges, same light. Image 2 is only a second example of the technique.

PLACE: the NEXT hall of the same tower: a forgotten shrine.

COMPOSITION: orthographic, like a very long 100 mm lens at f/11, no vanishing point, no ceiling visible, no side walls. The wall runs parallel to the picture across the whole width and fills it to the top edge. A straight horizontal base line sits at 90% of the height; below it, only a plain strip of dark floor. A standing man would be one third of the image height. The left and right edges each cut exactly through the middle of an identical plain round column, the same height and colour on both sides, so that several strips placed side by side join into whole columns.

FROM LEFT TO RIGHT between the two half columns:
- Left: a plain smooth wall with a silver wall lamp, unlit.
- Centre: a huge pointed niche, 70% of the image height, holding a colossal ancient idol of green-black stone: a seated human body with the head of an elephant, broken tusks, wide sad ears, eyes closed, sorrowful and noble.
- Right: a dark-green silk hanging and a slim silver brazier on a tall foot, unlit.

LIGHT: very dim and cold, about 6500 K, a faint light falling on the face of the idol, the rest in blue-black shadow. The lower third stays dark and quiet, because the characters fight in front of it.

PALETTE: #16181E, #2C3440, #3E5048, ivory #B8A888.

AVOID: people, animals, monsters, visible flames, sky, windows, perspective lines, strong focal point, text, letters, frame, border, Hindu ornaments, bright colours, garlands, extra arms.
```

### Cámara de Yara (`camara`)

Final de la torre, donde se lucha con Yara.

Referencias:

1. la lámina `salon`, ya generada
2. [`ref-6-decorado`](referencias/ref-6-decorado.jpg)

Formato 21:9. Comprobar: El trono, vacío.

```text
Create a wide 21:9 image: a scenery strip for a 2D side-scrolling game, seen strictly from the front.

IMAGE 1 IS THE STYLE. Match its dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush. Same flat, frontal, stage-like view and same level of detail, but a completely different place. It must look like the same building as image 1: same stone, same columns at the edges. Image 2 is only a second example of the technique.

PLACE: the private chamber of the sorcerer at the top of the same tower: more beautiful and more sinister than the rest.

COMPOSITION: orthographic, like a very long 100 mm lens at f/11, no vanishing point, no ceiling visible, no side walls. The wall runs parallel to the picture across the whole width and fills it to the top edge. A straight horizontal base line sits at 90% of the height; below it, only a plain strip of dark floor. A standing man would be one third of the image height. The left and right edges each cut exactly through the middle of an identical plain round column, the same height and colour on both sides, so that several strips placed side by side join into whole columns.

FROM LEFT TO RIGHT between the two half columns:
- Left: shelves carved in black wood with sealed jars, scrolls and a brass astrolabe.
- Centre: an empty black throne on two low steps under a round wall disc of polished dark silver, 55% of the image height, with thin inlaid circles around it.
- Right: a low table with a large rough red gem on a cushion, and a tall silver brazier, unlit.

LIGHT: a cold green glow, dim, that seems to come from the disc, about 6500 K, and a single deep red glint on the gem. The lower third stays dark and quiet, because the characters fight in front of it.

PALETTE: #121318, #24303A, #2F4A40, silver #8A9698, one red touch #8F211C.

AVOID: people, animals, monsters, visible flames, sky, windows, perspective lines, strong focal point, text, letters, frame, border, skulls, bubbling potions, wizard cliches, readable writing.
```

### Suelo de la torre (`suelo-torre`)

Suelo de la torre.

Referencias:

1. [`ref-7-suelo`](referencias/ref-7-suelo.jpg)

Formato 21:9. Comprobar: Losas en filas horizontales, sin damero.

```text
Create a wide 21:9 image: a ground texture for a 2D side-scrolling game, filling the whole picture from edge to edge.

IMAGE 1 IS THE STYLE AND THE VIEWPOINT. Match its dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush, and its low frontal view of the ground.

GROUND: the floor of a sorcerer's tower: large polished slabs of dark blue-grey marble in horizontal rows, thin tarnished silver lines in the joints, dust, very soft reflections, a few chipped corners.

COMPOSITION: seen from the front and slightly above, rows parallel to the image, details a little smaller at the top edge and larger at the bottom edge. No vanishing point and no converging lines. Even light and even detail along the whole width, no single eye-catching object, so that the strip can be repeated side by side.

PALETTE: #16181E, #2A3038, #46525A, silver touches #7A868A. Dark, muted, low contrast, because the characters walk on it.

AVOID: walls, horizon, sky, people, tracks of a single person, objects standing up, vignette, text, frame, carpet, round cobblestones, mirror reflections, chessboard pattern.
```

## El mapa

### Mapa de Zamora (`mapa-ladron`)

La pantalla donde se elige incursión.

Referencias:

1. [`ref-10-mapa`](referencias/ref-10-mapa.jpg)
2. [`ref-6-decorado`](referencias/ref-6-decorado.jpg)

Formato 16:9. Comprobar: La torre, lisa y sin ventanas. Todo lo demás, donde está en el boceto.

```text
Create a wide 16:9 image: the illustrated map screen of a 2D sword-and-sorcery game.

IMAGE 1 IS THE LAYOUT, a rough sketch. Keep every place exactly where it is, at the same size: the small camp on the hills at the left, the tall tower just right of centre, the walled city around its foot, the glowing cave mouth at the lower left, and the road that joins them. Repaint everything else; do not keep its flat style.

IMAGE 2 IS THE STYLE. Match its dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush.

SCENE: an ancient eastern city of thieves and its surroundings at night, seen from a hill, under a huge storm sky with one torn ember-coloured gap near the horizon.
- THE TOWER replaces the one in image 1: a slender, perfectly round, perfectly smooth cylinder of pale silvery stone, the same width from bottom to top, with NO windows, NO doors, NO battlements, NO roof. Only its flat upper rim is set with a thick band of glittering red, green, blue and gold jewels. It dominates the picture.
- THE CITY: low crowded mud-brick houses, flat roofs, a few small domes, dozens of tiny warm lights, a plain earthen outer wall with one gate.
- THE CAMP: three small nomad tents and one camp-fire.
- THE CAVE: a temple mouth cut into dark rock, two plain columns, a dim cold green light inside.
- THE ROAD: a pale dirt road.
Keep the lower right corner and the sky quiet and dark: buttons go there.

LIGHT: night, cold blue-grey from above, small warm 2200 K lights below. Lens feel 50 mm, f/11, everything sharp. PALETTE: #12141C, #3A2C2E, #6A4A3A, #C9883E, jewels in small touches.

AVOID: European castle, crenellations, pointed roofs, people, text, labels, place names, compass, parchment, borders, frame, bright neon green.
```
