# Láminas: prompts

Cada lámina se genera en la aplicación de Gemini subiendo sus referencias **en el orden indicado** y pegando el prompt.
Las referencias están en [`referencias/`](referencias). El fondo magenta lo quita `tools/arte.py`.

Al guardar, el nombre del archivo es el que va entre paréntesis en cada título.

# Lo que cambia al cumplir un objetivo

Ya en el juego. Es la primera lámina hecha con [fal](https://fal.ai) (`google/nano-banana-3/edit`, 2K, 16:9), en vez de en la aplicación de Gemini.
Se pinta encima de los propios muros del juego, y `tools/retoques.py` devuelve cada trozo a su sitio.

### Retoques (`retoques`)

Referencia: [`ref-28-retoques`](referencias/ref-28-retoques.jpg)

Comprobar: los seis cuadros, en el mismo sitio y con el mismo encuadre que en la referencia.

```text
Edit this sheet of six painted panels from a 2D game. Keep the same layout, framing, scale, black gutters and dark oil-painting style with visible brushwork. Change only this:

1. Top left: remove the suit of armour. Leave the empty wooden stand: same side posts and top beam with hooks, and in the middle a plain wooden post with a short crossbar, like a T. The brown stone wall continues behind it.
2. Top centre: the double door is barred. One thick squared oak beam, slightly lighter than the door, lies horizontally across both leaves just above the ring handles, from jamb to jamb, held by two forged iron brackets.
3. Top right: remove the cloth from the shield. The same shield stays in the same place and tilt, fully visible, polished bright bronze and steel. The cream cloth lies in a low crumpled heap on the floor to its left. The stone wall continues behind.
4. Bottom left: one big rough grey stone slab, cracked, lies flat over the pit and covers it completely. The earth around stays the same.
5. Bottom centre: paint one large boulder for the catapult, centred on the flat magenta: irregular round grey-brown rock with chipped facets, clean outline, no shadow on the background.
6. Bottom right: no change.

The background of the bottom panels stays flat magenta #FF00FF. No text.
```

# Iconos

Ya en el juego. Hecha con fal (`google/nano-banana-3/edit`, 2K, 16:9), con la lámina `objetos` sobre magenta como referencia de estilo.
La recorta `tools/iconos.py`.

### Iconos (`iconos`)

Comprobar: ocho cosas, una por casilla y sin tocarse. Que se reconozcan a 30 píxeles.

```text
The image shows five item icons of a 2D sword-and-sorcery game. Create a new 16:9 sheet with EIGHT NEW icons in exactly that style: dark oil painting with visible brushwork, muted earthy colours, crisp dark outline, soft light from the upper left. Do not repeat the objects of the reference.

Layout: a regular grid, 4 columns by 2 rows, on one flat solid magenta #FF00FF background. One object centred in each cell, all about the same visual size, with wide magenta margins so that nothing touches its neighbours. No grid lines, no cast shadows.

Top row, left to right:
1. One wineskin: a plump brown leather wine bag with a stitched seam, a wooden stopper and a leather cord.
2. Three wineskins of the same kind, tied together in a bundle.
3. A few coins: three thick, worn, hand-struck gold coins, stacked loosely, large and simple.
4. A generous heap of the same gold coins.

Bottom row, left to right:
5. A whetstone: a grey rectangular sharpening stone, with the short blade of a dagger lying diagonally across it.
6. Taxes: a small open iron-bound wooden strongbox full of gold coins.
7. Land grant: a folded parchment deed with a big red wax seal and a heavy iron key on top.
8. Granary: an open burlap sack full of golden grain, with three ears of wheat.

Simple bold shapes that can be recognised at 30 pixels. No text, no letters, no numbers, no people, no pink tint on the objects.
```

# El bruto y los clanes, vestidos

Ya en el juego.

### El bruto vestido (`bruto`)

Sustituye al bruto en las tres etapas, porque se confundía con el héroe. La imagen 1 es él mismo, tal como está ahora: sirve para que cada pieza caiga en su sitio.

Referencias:

1. [`ref-26-bruto-actual`](referencias/ref-26-bruto-actual.jpg)
2. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: Nada de piel desnuda salvo la cara y las manos. Lana clara, casi crema, que se lea de lejos. Barba pelirroja. Nueve piezas sueltas, con el escudo redondo en su sitio. Sin pelos finos flotando sobre el magenta.

```text
Create a square 1:1 image: a cut-out puppet parts sheet for a 2D game character.

IMAGE 1 IS THE TEMPLATE. Keep its layout exactly: 9 separate pieces, each one in the same position, at the same height, at the same angle and seen from the same side as in image 1. The new sheet will be animated with the same skeleton, so the pieces must line up. Take ONLY the layout from it. In image 1 this man is half naked; in the new sheet he is a DIFFERENT man, FULLY DRESSED in thick shaggy sheepskin. No bare chest, no bare stomach, no bare arms: skin is visible only on his face and his hands.

IMAGE 2 IS THE FINISHED GAME. Match its painting style only (dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush). Do not copy its people or its scenery.

NEW CHARACTER: a BRUTE for hire in an ancient age of swords, a giant hill shepherd who found out that breaking men pays better than sheep: about forty, enormous, heavy, round-shouldered, thick rather than muscular, slow and unstoppable. He fights against a bare-chested, black-haired, brown-skinned hero in dark streets, and must never be mistaken for him, not even as a silhouette: he is PALE, ROUND and WOOLLY, almost the shape of a bear.

TOP ROW, left to right:
1. HEAD with neck, face in profile looking RIGHT: broad heavy face, small eyes under a thick brow, a flat nose broken more than once, a big bushy dark-red beard that covers the jaw and the front of the neck, no hair on the temples; a plain dented iron skullcap with a rim of pale sheepskin. The neck is wrapped in pale wool.
2. TORSO only, from the base of the neck to the waist, NO arms, NO head: a huge barrel-shaped sleeveless coat of dirty cream-coloured sheepskin with the wool on the outside, in thick heavy matted locks, closed in front from the neck to the waist, tied by two wide dark leather straps that cross on a battered iron plate. The armhole is lined with wool, no skin.
3. HIPS and skirt only, NO legs, dressed up to its top edge, no bare skin at the waist, no thighs showing below: a very wide dark leather belt with an iron buckle over the same cream sheepskin, which hangs in heavy uneven points to mid-thigh.
4. SHIELD alone: the same tall oval view of a round wooden shield with an iron rim and an iron boss as in image 1, same place, same size, same angle.

BOTTOM ROW, left to right, each limb hanging straight down, rounded at both ends:
5. UPPER ARM, shoulder to elbow: a very thick sleeve of the same cream sheepskin, wool on the outside, tied with one leather cord. No bare skin.
6. FOREARM with a CLOSED FIST, holding nothing: a sleeve of dark brown hide bound with leather cords and two iron bands, a cuff of cream wool, a huge bare weathered fist.
7. FOREARM with an OPEN hand: the same sleeve, bands and cuff, a huge bare weathered hand.
8. THIGH, hip to knee: very thick, loose trousers of dark brown wool, patched with a piece of cream sheepskin at the knee.
9. LOWER LEG with the foot pointing RIGHT: a short heavy leather boot wrapped up to the knee in cream sheepskin, bound with crossed leather cords.

WOOL: paint it as big, heavy, solid clumps with deep umber shadows between them, never as fine loose hairs. The outline of each piece is short and clean, with nothing thin floating over the background. It is dirty, smoke-stained cream, never pure white.

LIGHT: soft even light from above, seen as through a long 100 mm lens at f/11 with everything sharp, thin warm torch edge light (about 2500 K). The wool is clearly the lightest thing on him, so that he reads at a glance against a dark street. PALETTE: #B9A98A cream wool, #7A6A52 wool in shadow, #4A3426 leather and hide, #6B6E72 iron, #8A3F22 beard, #A9744E skin.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. A clear strip of magenta separates every piece from the next one. Never use magenta, pink or purple inside the painting itself.

AVOID: assembled full figure, extra, missing or duplicated pieces, pieces touching each other or cut by the edge, bare torso, bare shoulders, bare arms, visible abdominal muscles, black hair, black beard, weapons, text, letters, numbers, arrows, boxes, grid lines, cast shadows, blood, likeness of any real actor, wolf pelt, animal head, horns, cape, cloak, Viking costume, Santa Claus, cute or comic look, white wool, modern or fantasy-game armour, giant shoulder pads, glowing eyes.
```

### Hombre de los clanes, vestido (`clan-vestido`)

Sustituye al de ahora en el puente y en el foso, porque se confundía con el Conan mercenario. La imagen 1 es él mismo, tal como está: sirve para que cada pieza caiga en su sitio.

Referencias:

1. [`ref-27-clan-actual`](referencias/ref-27-clan-actual.jpg)
2. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: Nada de piel desnuda salvo la cara y las manos. El verde musgo manda sobre todo lo demás. Bigote largo y mentón afeitado, sin barba. El pelo, endurecido con arcilla gris clara. Nueve piezas sueltas.

```text
Create a square 1:1 image: a cut-out puppet parts sheet for a 2D game character.

IMAGE 1 IS THE TEMPLATE. Keep its layout exactly: 9 separate pieces, each one in the same position, at the same height, at the same angle and seen from the same side as in image 1. The new sheet will be animated with the same skeleton, so the pieces must line up. Take ONLY the layout from it. In image 1 this man is half naked, with a black beard and a brown kilt; in the new sheet he is a DIFFERENT man, FULLY DRESSED in thick green wool. No bare chest, no bare stomach, no bare arms, no bare legs: skin is visible only on his face and his hands.

IMAGE 2 IS THE FINISHED GAME. Match its painting style only (dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush). Do not copy its people or its scenery.

NEW CHARACTER: a WARRIOR of the wild northern hill clans, in an ancient age of swords: tall, rangy, sombre, silent, about thirty, painted for war, wrapped in the heavy checked wool of his people. He fights beside and against a hero of his own blood who is bare-chested, black-bearded and dressed in dark red, and must never be mistaken for him, not even as a silhouette: he is GREEN, WRAPPED and PAINTED, like something that has just walked out of a wet forest.

TOP ROW, left to right:
1. HEAD with neck, face in profile looking RIGHT: long bony face, hollow cheeks, pale grey eyes, a long drooping dark moustache and a clean-shaven chin, NO beard; the whole upper half of the face, from the brow to the cheekbones, painted with dull grey-blue clay; the hair stiffened with pale grey clay and swept straight back in thick hard locks like the quills of a boar, dark only at the roots. Bare-headed. The neck is wrapped in a roll of green checked wool.
2. TORSO only, from the base of the neck to the waist, NO arms, NO head: a thick moss-green wool tunic, closed up to the neck, and over it a long heavy plaid of moss green with thin rust-orange lines, wound across the chest from the shoulder to the opposite hip and held by one large plain round bronze brooch. The armhole is filled with green cloth, no skin.
3. HIPS and skirt only, NO legs, dressed up to its top edge, no bare skin at the waist, no thighs showing below: a wide hide belt with a rough iron buckle over the same moss-green checked wool, which hangs in heavy folds to mid-thigh, with a frayed edge.
4. BACK PIECE alone: the loose end of the same plaid worn as a cloak, moss green with thin rust-orange lines, with a strip of brown bear fur at the shoulder, damp and frayed at the hem, hanging straight down.

BOTTOM ROW, left to right, each limb hanging straight down, rounded at both ends:
5. UPPER ARM, shoulder to elbow: a thick loose moss-green wool sleeve with one plain bronze arm-ring over the cloth. No bare skin.
6. FOREARM with a CLOSED FIST, holding nothing: the same green sleeve bound from elbow to wrist with crossed strips of brown hide, a big bare fist with a smear of grey-blue clay on the knuckles.
7. FOREARM with an OPEN hand: the same sleeve and strips, a big bare hand.
8. THIGH, hip to knee: loose trousers of dark grey-green checked wool. No bare skin.
9. LOWER LEG with the foot pointing RIGHT: the same trousers tucked into a shin wrap of brown fur and cord, over a soft hide shoe. The knee is covered.

CLOTH: heavy, coarse, hand-woven, with big simple folds. The checks are large and faded, and they read as one single green mass from far away. Moss green covers at least two thirds of him; rust orange appears only as thin lines.

LIGHT: soft even light from above, seen as through a long 100 mm lens at f/11 with everything sharp, thin cool edge light of a misty morning (about 6000 K). The green wool stays clearly lighter than pure black, so that he reads against dark pines and brown timber. PALETTE: #6E7A48 moss green, #434B30 green in shadow, #A3562A rust lines, #A9A595 clay hair, #6F8494 face clay, #5A4230 hide and fur, #A9744E skin.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. A clear strip of magenta separates every piece from the next one. The outline of each piece is short and clean, with no thin hairs or threads floating over the background. Never use magenta, pink or purple inside the painting itself.

AVOID: assembled full figure, extra, missing or duplicated pieces, pieces touching each other or cut by the edge, bare torso, bare shoulders, bare arms, bare thighs, bare knees, visible abdominal muscles, full beard, loose black hair, red clothes, blue clothes, hood, helmet, horned helmet, Viking costume, bagpipes, modern Scottish costume, mohawk, weapons, text, letters, numbers, arrows, boxes, grid lines, cast shadows, blood, likeness of any real actor, neon green, giant shoulder pads, glowing eyes.
```

# Las tres etapas

## La magia robada

Ya en el juego.

### Venenos, vino y pergaminos (`objetos`)

Los cinco objetos de la bolsa. Se ven en la mano, en el suelo y en la tienda, así que tienen que leerse en pequeño.

Referencias:

1. [`ref-5-armas`](referencias/ref-5-armas.jpg)
2. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: Cinco objetos, ni uno más, separados y enteros. Los dos pergaminos, a medio abrir y distintos entre sí: uno con una serpiente, otro con una llama. Ninguna letra.

```text
Create a square 1:1 image: a sheet of 5 separate small objects for a 2D sword-and-sorcery game.

IMAGE 1 IS THE STYLE AND THE BACKGROUND. Same dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush. Same firm dark outline around each object, same flat magenta background. Do not copy its weapons or its rows.
IMAGE 2 IS THE FINISHED GAME, where these objects will be seen very small in the hero's hand. Match its painting style only. Do not copy its people or its scenery.

LAYOUT: exactly 5 objects, each standing upright, seen straight from the front, each about one third of the image wide. TOP ROW, three objects. BOTTOM ROW, two objects. Wide empty magenta gaps between all of them; nothing touches anything else and nothing touches the edge of the image.

TOP ROW, left to right:
1. GOLDEN WINE: a squat ancient drinking cup of green jade, with a short thick stem and a worn gold rim, filled to the brim with thick golden wine that glows softly from inside. The cup is complete, foot included.
2. BLACK LOTUS POWDER: a small round leather pouch, dark purple, tied at the neck with a cord; one black lotus flower with thick pointed petals, violet at the edges, is tucked into the knot. A little violet dust on the leather.
3. BLADE POISON: a small round-bellied flask of thick cloudy glass, two thirds full of sickly green liquid, with a dark wooden stopper and a turn of bronze wire around the neck.

BOTTOM ROW, left to right:
4. SCROLL OF THE SERPENT: an old papyrus scroll held upright, half unrolled between its two dark wooden rods, which end in small bronze knobs. In the middle of the papyrus, ONE large, simple, dark green coiled snake painted as a bold sign.
5. SCROLL OF THE GREEN FIRE: a different scroll, same size and same upright position, darker and scorched, with burnt uneven edges and black iron rods. In the middle, ONE large, simple green flame painted as a bold sign.

SHAPES: bold, simple, chunky silhouettes, as readable as a coin when reduced to 40 pixels tall. Few big details, no small ones. All five objects have the same visual weight and height.

LIGHT: soft warm key light from the upper left (about 3000 K), deep brown shadow on the right side, one small highlight on glass and metal. The glow stays INSIDE the objects: no halo, no rays, no smoke around them.

PALETTE: #4F7A5E jade, #E0A83C golden wine, #4A2E52 purple leather, #7FA23A poison, #C8AE7C papyrus, #3E2A1C wood, #4FA86A green ink.

BACKGROUND: one perfectly flat, uniform pure magenta #FF00FF, from edge to edge. No floor, no table, no cast shadows, no gradient. No magenta or bright pink on the objects.

NEGATIVE: no text, no letters, no hieroglyphs, no numbers, no labels, no watermark, no frame, no icons in boxes, no hands, no people, no skulls, no extra objects, no loose petals, no smoke, no halo, no glossy mobile-game look, no 3D render, no photo.
```

## Los movimientos de Conan

Ya en el juego.

### Conan ladrón en movimiento (`heroe-2`)

Para la voltereta, el tajo al rodar y el salto con mazazo de la primera etapa.

Referencias:

1. [`ref-1-ocho-piezas`](referencias/ref-1-ocho-piezas.jpg)
2. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: Cinco piezas sueltas, sin tocarse. Que sea él, con la misma ropa que en la imagen 1. En las piezas 2, 3 y 4 no se ve ni la cara ni el pecho. El cuerpo encogido es redondo, sin brazos ni piernas estirados.

```text
Create a square 1:1 image: a second sheet of cut-out puppet parts for a 2D game character who already exists.

IMAGE 1 IS THIS EXACT MAN, on his first parts sheet. Same person, same skin, same hair, same clothes, same materials, same colours, same painting. The new pieces will replace some of those pieces for a moment while he moves, so they must look cut from the same painting. Do NOT copy its layout and do NOT repeat its pieces: paint the 5 NEW pieces listed below.
IMAGE 2 IS THE FINISHED GAME. Match its painting style only (dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush). Do not copy its people or its scenery.

THE CHARACTER: a young barbarian thief of an ancient age of swords, about twenty-five, lean, fast and very strong, almost naked.

LAYOUT: exactly 5 separate pieces, with wide empty gaps between them. Nothing touches anything else and nothing touches the edge of the image.

TOP ROW, left to right:
1. SHOUTING HEAD with neck, face in profile looking RIGHT, same size and same angle as the head in image 1: clean-shaven, black fringe thrown back by the movement. The mouth is wide open in a war cry, teeth visible, jaw dropped, brow clenched, the tendons of the neck standing out. Raw fury, not pain and not fear.
2. THE SAME HEAD SEEN FROM BEHIND, same size: a mane of rough black hair falling to the shoulders, thick bare neck. NO face visible.
3. TORSO SEEN FROM DIRECTLY BEHIND, from the base of the neck to the waist, NO arms, NO head, same size as the torso in image 1: a wide, powerful bare back, deep line of the spine, strong shoulder blades, crossed by the same single worn leather strap as in image 1.

BOTTOM ROW, left to right:
4. HIPS SEEN FROM DIRECTLY BEHIND, NO legs, same size as the hips in image 1: the same wide dark leather belt and the same torn dark brown loincloth with ragged points, seen from the back, dressed up to the top edge.
5. THE WHOLE MAN TUCKED INTO A TIGHT BALL, in the middle of a forward roll, seen from the side and rolling towards the RIGHT: chin on his chest, back fully rounded, knees pulled up against the chest, arms wrapped tight around the shins, boots tucked in under him. Bare back and bare thighs, the ragged loincloth caught between them, the same tall dark boots. One compact, almost circular shape, about as tall as the torso and hips together. He holds NO weapon.

LIGHT: soft even light from above, seen as through a long 100 mm lens at f/11 with everything sharp, thin warm copper edge light (about 2800 K). Everything clearly lighter than pure black, so he reads against a dark background. PALETTE: #B8794F skin, #3A2A20 dark cloth, #5A4030 leather.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: standing full figure, loose arms or legs, extra, missing or duplicated pieces, pieces touching each other or cut by the edge, motion blur, speed lines, weapons, shield, text, letters, numbers, arrows, boxes, grid lines, cast shadows, blood, likeness of any real actor, a different man, different clothes, beard, cloak, armour.
```

### Conan mercenario en movimiento (`veterano-2`)

Para el molinete, la voltereta y el salto de la segunda etapa. La imagen 1 es tu lámina del mercenario.

Referencias:

1. [`ref-19-rey`](referencias/ref-19-rey.jpg)
2. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: Cinco piezas sueltas, sin tocarse. Que sea él, con la misma ropa que en la imagen 1. En las piezas 2, 3 y 4 no se ve ni la cara ni el pecho. El cuerpo encogido es redondo, sin brazos ni piernas estirados.

```text
Create a square 1:1 image: a second sheet of cut-out puppet parts for a 2D game character who already exists.

IMAGE 1 IS THIS EXACT MAN, on his first parts sheet. Same person, same skin, same hair, same clothes, same materials, same colours, same painting. The new pieces will replace some of those pieces for a moment while he moves, so they must look cut from the same painting. Do NOT copy its layout and do NOT repeat its pieces: paint the 5 NEW pieces listed below.
IMAGE 2 IS THE FINISHED GAME. Match its painting style only (dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush). Do not copy its people or its scenery.

THE CHARACTER: a barbarian captain of mercenaries of an ancient age of swords, about thirty-five, heavy, hard and dangerous.

LAYOUT: exactly 5 separate pieces, with wide empty gaps between them. Nothing touches anything else and nothing touches the edge of the image.

TOP ROW, left to right:
1. SHOUTING HEAD with neck, face in profile looking RIGHT, same size and same angle as the head in image 1: the same short thick black beard and the same scar on the cheekbone. The mouth is wide open in a war cry, teeth visible, jaw dropped, brow clenched, the tendons of the neck standing out. Raw fury, not pain and not fear.
2. THE SAME HEAD SEEN FROM BEHIND, same size: long black hair pushed back, falling over a very thick neck. NO face visible.
3. TORSO SEEN FROM DIRECTLY BEHIND, from the base of the neck to the waist, NO arms, NO head, same size as the torso in image 1: a huge bare scarred back, crossed by the two straps of the same dark leather harness, which meet between the shoulder blades. NO cloak: the cloak is added later.

BOTTOM ROW, left to right:
4. HIPS SEEN FROM DIRECTLY BEHIND, NO legs, same size as the hips in image 1: the same very wide leather belt and the same skirt of studded brown leather strips over dark red wool, seen from the back.
5. THE WHOLE MAN TUCKED INTO A TIGHT BALL, in the middle of a forward roll, seen from the side and rolling towards the RIGHT: chin on his chest, back fully rounded, knees pulled up against the chest, arms wrapped tight around the shins, boots tucked in under him. Bare scarred back with the two harness straps, the strips of the skirt folded over the thighs, the same boots with bronze-edged shin guards. NO cloak. One compact, almost circular shape, about as tall as the torso and hips together. He holds NO weapon.

LIGHT: soft even light from above, seen as through a long 100 mm lens at f/11 with everything sharp, thin warm copper edge light (about 2800 K). Everything clearly lighter than pure black, so he reads against a dark background. PALETTE: #B8794F skin, #8A2A20 red, #5A4030 leather, #A98548 bronze.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: standing full figure, loose arms or legs, extra, missing or duplicated pieces, pieces touching each other or cut by the edge, motion blur, speed lines, weapons, shield, text, letters, numbers, arrows, boxes, grid lines, cast shadows, blood, likeness of any real actor, a different man, different clothes, grey hair, cloak, cape, crown, breastplate.
```

### El rey Conan en movimiento (`rey-2`)

Para el grito de guerra, el molinete y la voltereta de la última etapa. La imagen 1 es tu lámina del rey.

Referencias:

1. [`ref-25-rey-actual`](referencias/ref-25-rey-actual.jpg)
2. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: Cinco piezas sueltas, sin tocarse. Que sea él, con la misma ropa que en la imagen 1. En las piezas 2, 3 y 4 no se ve ni la cara ni el pecho. El cuerpo encogido es redondo, sin brazos ni piernas estirados.

```text
Create a square 1:1 image: a second sheet of cut-out puppet parts for a 2D game character who already exists.

IMAGE 1 IS THIS EXACT MAN, on his first parts sheet. Same person, same skin, same hair, same clothes, same materials, same colours, same painting. The new pieces will replace some of those pieces for a moment while he moves, so they must look cut from the same painting. Do NOT copy its layout and do NOT repeat its pieces: paint the 5 NEW pieces listed below.
IMAGE 2 IS THE FINISHED GAME. Match its painting style only (dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush). Do not copy its people or its scenery.

THE CHARACTER: a barbarian who took a kingdom with his own hands, about forty-five, massive and sombre, in the plain dented war gear of a fighting king.

LAYOUT: exactly 5 separate pieces, with wide empty gaps between them. Nothing touches anything else and nothing touches the edge of the image.

TOP ROW, left to right:
1. SHOUTING HEAD with neck, face in profile looking RIGHT, same size and same angle as the head in image 1: the same full square black beard with a little grey, the same narrow plain band of old gold around the brow. The mouth is wide open in a war cry, teeth visible, jaw dropped, brow clenched, the tendons of the neck standing out. Raw fury, not pain and not fear.
2. THE SAME HEAD SEEN FROM BEHIND, same size: long black hair pushed back, a little grey at the temples, the same narrow plain gold band around the head, very thick neck. NO face visible.
3. TORSO SEEN FROM DIRECTLY BEHIND, from the base of the neck to the waist, NO arms, NO head, same size as the torso in image 1: the back plate of the same dark blued steel cuirass, shaped to a huge back, with worn bright edges, hammer marks and an old-gold border, two dark leather side straps. NO cloak: the cloak is added later.

BOTTOM ROW, left to right:
4. HIPS SEEN FROM DIRECTLY BEHIND, NO legs, same size as the hips in image 1: the same very wide leather belt and the same war skirt of dark leather strips with steel plates at their ends over deep red wool, seen from the back.
5. THE WHOLE MAN TUCKED INTO A TIGHT BALL, in the middle of a forward roll, seen from the side and rolling towards the RIGHT: chin on his chest, back fully rounded, knees pulled up against the chest, arms wrapped tight around the shins, boots tucked in under him. The rounded blued steel back plate outside, the plated strips of the skirt over the bare thighs, the same steel shin guards, the gold band on his brow. NO cloak. One compact, almost circular shape, about as tall as the torso and hips together. He holds NO weapon.

LIGHT: soft even light from above, seen as through a long 100 mm lens at f/11 with everything sharp, thin warm copper edge light (about 2800 K). Everything clearly lighter than pure black, so he reads against a dark background. PALETTE: #B8794F skin, #7E1F1A red, #4A5260 blued steel, #A98548 old gold.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: standing full figure, loose arms or legs, extra, missing or duplicated pieces, pieces touching each other or cut by the edge, motion blur, speed lines, weapons, shield, text, letters, numbers, arrows, boxes, grid lines, cast shadows, blood, likeness of any real actor, a different man, different clothes, white beard, cloak, cape, crown with points, jewels, helmet, golden armour.
```

# Etapa de rey

## Los lugares del rey

Ya en el juego.

### Galería del palacio (`palacio`)

Se repite en la alcoba, de noche, y en la sala del trono, encendida.

Referencias:

1. [`ref-13-muro`](referencias/ref-13-muro.jpg)
2. [`ref-6-decorado`](referencias/ref-6-decorado.jpg)

Formato 21:9. Comprobar: Media columna igual en cada borde. Los dos braseros, apagados: el fuego lo pongo yo. Un solo león.

```text
Create a wide 21:9 image: a scenery strip for a 2D side-scrolling game, seen strictly from the front.

IMAGE 1 IS THE STYLE. Match its dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush. Same flat, frontal, stage-like view and same level of detail, but a completely different place. Take from image 1 only the scale, the flat view and the half column at each edge: this is a palace, not a dungeon. Image 2 is a second example of the technique.

PLACE: a gallery in the royal palace of the proudest kingdom of the west, in an ancient age of swords. Solid, noble and old: smooth warm grey-brown stone, plain round columns with a band of old gold, deep blue cloth. Rich, but built by soldiers.

COMPOSITION: orthographic, like a very long 100 mm lens at f/11, no vanishing point, no ceiling visible, no side walls. The wall runs parallel to the picture across the whole width and fills it to the top edge. A straight horizontal base line sits at 90% of the height; below it, only a plain strip of dark floor. A standing man would be one third of the image height. The left and right edges each cut exactly through the middle of an identical plain round column, the same height and colour on both sides, so that several strips placed side by side join into whole columns.

FROM LEFT TO RIGHT between the two half columns:
- Left: a tall double door of dark polished oak with old-gold nails, 60% of the image height, closed, in a plain carved stone frame.
- Centre: a smooth wall with a long deep-blue banner hanging straight down, 60% of the image height, with one simple golden lion painted on it by hand; on each side of it, a tall slim bronze brazier on a foot, unlit.
- Right: a round-arched niche, 55% of the image height, with the weathered stone statue of an ancient bearded king leaning on his sword, and a stone bench beside it.

LIGHT: soft and dim, warm, about 2800 K, falling on the stone around the two braziers; everything else sinks into deep brown shadow. The lower third stays dark and quiet, because the characters fight in front of it.

PALETTE: #2A2622, #5C5044, #8A7A62 warm stone, #2F4668 royal blue, #A98548 old gold.

AVOID: people, animals, monsters, visible flames, sky, windows, perspective lines, strong focal point, text, letters, frame, border, dungeon, chains, prison bars, green cloth, coats of arms with shields, readable writing, gothic pointed arches, stained glass, baroque gilding, marble white palace.
```

### La alcoba del rey (`alcoba`)

Donde te despiertan los conjurados.

Referencias:

1. la lámina `palacio`, ya generada
2. [`ref-6-decorado`](referencias/ref-6-decorado.jpg)

Formato 21:9. Comprobar: La cama, vacía y deshecha. La chimenea, con brasas y sin llama.

```text
Create a wide 21:9 image: a scenery strip for a 2D side-scrolling game, seen strictly from the front.

IMAGE 1 IS THE STYLE. Match its dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush. Same flat, frontal, stage-like view and same level of detail, but a completely different place. It must look like the same building as image 1: same stone, same columns at the edges, at night. Image 2 is only a second example of the technique.

PLACE: the private bedchamber of the king, in the same palace. The room of a warrior who never got used to soft things: few objects, all heavy and good.

COMPOSITION: orthographic, like a very long 100 mm lens at f/11, no vanishing point, no ceiling visible, no side walls. The wall runs parallel to the picture across the whole width and fills it to the top edge. A straight horizontal base line sits at 90% of the height; below it, only a plain strip of dark floor. A standing man would be one third of the image height. The left and right edges each cut exactly through the middle of an identical plain round column, the same height and colour on both sides, so that several strips placed side by side join into whole columns.

FROM LEFT TO RIGHT between the two half columns:
- Left: a heavy wooden rack with an empty suit of dark blued steel armour on a stand and an old battle axe hung on the wall above it.
- Centre: a huge low bed of dark carved oak seen from the side, 45% of the image width, with a deep-blue canopy hanging from the wall, thrown-back furs and tangled dark red blankets, as if somebody had just jumped out of it.
- Right: a wide stone fireplace with old embers and no flames, a big bear skin nailed above it, and a small table with an overturned wine cup.

LIGHT: midnight: cold blue moonlight of about 7500 K from above and from the left, and a weak ember glow of about 1900 K at the mouth of the fireplace. The lower third stays dark and quiet, because the characters fight in front of it.

PALETTE: #1C202C, #3A4256, #6A5A4A, #5E2A26 dark red, #8A6A3C old gold.

AVOID: people, animals, monsters, visible flames, sky, windows, perspective lines, strong focal point, text, letters, frame, border, people in the bed, body under the blankets, window, curtains closed, children's room, romantic candles, roses.
```

### La sala del trono (`trono`)

El final del juego: aquí está Arpello.

Referencias:

1. la lámina `palacio`, ya generada
2. [`ref-6-decorado`](referencias/ref-6-decorado.jpg)

Formato 21:9. Comprobar: El trono, vacío y en el centro. En el relieve de detrás, un rey contra una serpiente con cara humana: anuncia lo que es Arpello.

```text
Create a wide 21:9 image: a scenery strip for a 2D side-scrolling game, seen strictly from the front.

IMAGE 1 IS THE STYLE. Match its dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush. Same flat, frontal, stage-like view and same level of detail, but a completely different place. It must look like the same building as image 1: same stone, same columns at the edges, same day. Image 2 is only a second example of the technique.

PLACE: the end of the throne hall in the same palace: the most solemn place of the kingdom, with something quietly wrong in it.

COMPOSITION: orthographic, like a very long 100 mm lens at f/11, no vanishing point, no ceiling visible, no side walls. The wall runs parallel to the picture across the whole width and fills it to the top edge. A straight horizontal base line sits at 90% of the height; below it, only a plain strip of dark floor. A standing man would be one third of the image height. The left and right edges each cut exactly through the middle of an identical plain round column, the same height and colour on both sides, so that several strips placed side by side join into whole columns.

FROM LEFT TO RIGHT between the two half columns:
- Left: a deep-blue banner with a simple golden lion, 60% of the image height, slashed by a long cut and half torn down, and an unlit tall bronze brazier.
- Centre: an empty massive throne of dark stone and old gold, its arms carved as two lions, on five wide low steps, 60% of the image height in all; on the wall behind it, a very large round relief of old carved stone, worn by the centuries, where a king fights a gigantic coiled serpent with a human face.
- Right: the same kind of banner, whole, with an unlit tall bronze brazier, and under it a pile of new, showy, ivory and pale gold cloth covering an old war shield.

LIGHT: warm brazier light of about 2600 K on the steps and on the stone relief, deep shadow above and at both sides. The lower third stays dark and quiet, because the characters fight in front of it.

PALETTE: #2A2622, #5C5044, #8A7A62 warm stone, #2F4668 royal blue, #A98548 old gold.

AVOID: people, animals, monsters, visible flames, sky, windows, perspective lines, strong focal point, text, letters, frame, border, people, skulls, pointed gothic throne, iron spikes, throne made of swords, readable writing, coats of arms with shields.
```

### Shamar a lo lejos (`shamar`)

La ciudad que defiendes, al fondo.

Referencias:

1. la lámina `castillo`, ya generada
2. [`ref-6-decorado`](referencias/ref-6-decorado.jpg)

Formato 16:9. Comprobar: Una ciudad entera, no un castillo. Cortada recta por abajo.

```text
Create a wide 16:9 image: one single distant CITY for a 2D side-scrolling game, cut out on a flat background.

IMAGE 1 IS THE KIND OF IMAGE: one distant place, seen from the plain, cut out on flat magenta. IMAGE 2 IS THE STYLE. Match their dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush. A completely different place.

SUBJECT: a rich old walled trading city on a low rise above a river, seen from the fields, far away and slightly from below. A long pale stone wall with square towers and plain battlements; behind it, packed roofs of dull blue slate and warm tile climbing towards one broad temple with a low bronze dome and two slender bell-less towers. A few tiny warm windows. Two thin scars of fire on the wall. A place worth defending.

COMPOSITION: the city and its rise are centred, 88% of the image width and 60% of the image height. The rise widens downwards and is cut straight by the bottom edge of the image. Free magenta at the left, at the right and above. 100 mm lens feel, f/11.

LIGHT: dusk before a siege: dim cold light, about 6000 K, on the left faces, and a dying ember line, about 2200 K, on the right edges and on the dome. Hazy and low in contrast, because it is far away. PALETTE: #6A6058, #3E4C5E slate, #8A5A42, #9A7A48 bronze, tiny lights #FFB45C.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: sky, clouds, smoke, big flames, hills around it, trees, people, army, flags with emblems, fairy-tale castle, onion domes, minarets, cross, clock, dragons, text, frame.
```

### La muralla y la puerta (`muralla`)

La puerta que se defiende en Shamar, entera y quemada.

Referencias:

1. [`ref-14-piezas`](referencias/ref-14-piezas.jpg)
2. [`ref-13-muro`](referencias/ref-13-muro.jpg)

Formato 16:9. Comprobar: Las dos puertas, del mismo tamaño y con los bronces en el mismo sitio. Las dos, cerradas.

```text
Create a wide 16:9 image: a sheet of 4 separate pieces of a city wall for a 2D side-scrolling game.

IMAGE 1 IS THE KIND OF SHEET: separate objects in strict front view on flat magenta, with wide empty gaps. IMAGE 2 SHOWS HOW TO PAINT STONE AND IRON. Match their dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush. Do not repeat any object from either image.

All pieces seen perfectly flat from the front, with no perspective, all of the same pale old stone.

TOP ROW, left to right:
1. A long straight section of CITY WALL, three and a half times as wide as it is tall: big worn blocks of pale warm-grey stone, plain square battlements along the top. Its left and right ends are cut perfectly straight and vertical, in the middle of a battlement, so that the piece can be repeated side by side.
2. A square WALL TOWER with plain battlements, one and a half times as tall as the wall, with one narrow dark slit.

BOTTOM ROW, left to right:
3. The CITY GATE, closed and whole: two thick square stone posts joined by a heavy flat stone lintel with plain battlements, and between them a big double door of honey-brown oak with three broad bronze bands. The gate is slightly wider than it is tall, 45% of the image height.
4. THE SAME GATE, same size, same stones and same bronze bands in the same places, now BURNT AND BATTERED: charred black planks, two splintered holes with darkness behind, one band bent, soot on the stone. It is still closed and its outline is complete.

LIGHT: dusk, dim, cold light from above and a warm 2200 K edge light from the left. Lens feel 100 mm, f/11, everything sharp. PALETTE: #8A7C6A pale stone, #4E463E, #7A5230 oak, #8C6A3A bronze.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: arch, open door, light behind the holes, flames, smoke, banners, emblems, perspective, ground, grass, people, weapons, text, numbers, cast shadows on the background, extra pieces, anything cut by the edge.
```

### El campamento de Koth (`campamento-koth`)

En Shamar y en la llanura. Azafrán y bronce, como sus soldados.

Referencias:

1. [`ref-14-piezas`](referencias/ref-14-piezas.jpg)

Formato 16:9. Comprobar: Seis piezas. El ariete mira a la derecha. Nada de lobos ni de tela roja.

```text
Create a wide 16:9 image: a sheet of 6 separate scenery props for a 2D side-scrolling game.

IMAGE 1 IS THE STYLE AND THE KIND OF SHEET. Match its dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush, its strict side view and its wide empty gaps on flat magenta. Paint DIFFERENT props; do not repeat any object from image 1.

PROPS, the siege camp of the army of a rich, greedy southern kingdom, dusty and tired. Saffron-yellow cloth, brown leather, dull bronze. Exactly 6, nothing touching anything else. All seen straight from the front at ground level, no perspective, standing on an invisible flat ground, and all at the same scale:

TOP ROW, left to right:
1. A big round royal PAVILION of stained saffron-yellow canvas with a broad dark border, one tall centre pole with a plain bronze ball on top, its entrance half open on darkness.
2. A roofed BATTERING RAM in profile on four solid wooden wheels, under a low roof of wet hides, with a huge bronze bull's head at its RIGHT end.
3. A low four-wheeled WAGON in profile, loaded with big clay oil jars packed in straw, no animals.

BOTTOM ROW, left to right:
4. A battle STANDARD: a tall pole with a pair of big bronze bull horns on top and a long narrow torn saffron-yellow cloth, no drawing on it.
5. A rack of six tall SPEARS and two round plain bronze shields leaning on it.
6. A wide low bronze FIRE BOWL on three legs, full of charcoal, NO flame.

LIGHT: dusk: dim cold light from above with a warm 2300 K edge light from the right. Lens feel 100 mm, f/11, everything sharp. PALETTE: #B98528 saffron, #5C4030, #8C6A3A dull bronze, #2A2020.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: people, animals, flames, smoke, ground, grass under the props, sky, cast shadows on the background, extra or missing props, anything cut by the edge, text, numbers, boxes, wolf, wolf pelt, red cloth, blue cloth, cannons, gunpowder, wheels cut off.
```

### La llanura de los muertos (`campo-muertos`)

Lo que hay en Shamu: Tsotha-lanti eligió el sitio por sus muertos.

Referencias:

1. [`ref-14-piezas`](referencias/ref-14-piezas.jpg)

Formato 16:9. Comprobar: Seis piezas separadas. Sin cruces ni lápidas modernas, y sin nada que brille.

```text
Create a wide 16:9 image: a sheet of 6 separate scenery props for a 2D side-scrolling game.

IMAGE 1 IS THE STYLE AND THE KIND OF SHEET. Match its dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush, its strict side view and its wide empty gaps on flat magenta. Paint DIFFERENT props; do not repeat any object from image 1.

PROPS, an ancient battlefield where a sorcerer raises the dead. Everything here is old, half buried, and faintly wrong. Exactly 6, nothing touching anything else. All seen straight from the front at ground level, no perspective, standing on an invisible flat ground, and all at the same scale:

TOP ROW, left to right:
1. A ring fragment of three black STANDING STONES leaning towards each other, with worn carved serpents that are not letters, half sunk in the ground.
2. A sorcerer's ALTAR: a low slab of green-veined black stone on two carved blocks, with a wide shallow bowl of green old copper on it, empty, and long black vulture feathers tied at its corners.
3. A broken ancient WAR CHARIOT in profile, bronze plates green with age, one wheel fallen flat, no animals.

BOTTOM ROW, left to right:
4. A low mound of earth bristling with rusted spears, split shields and old helmets, three times as wide as it is tall.
5. A DEAD TREE, bare and twisted, bent by the wind to the right, with torn strips of grave cloth hanging from its branches.
6. An open GRAVE seen from the front as a low broken heap of soil and slabs with a dark gap in the middle, twice as wide as it is tall.

LIGHT: a red storm sunset: dim, with a warm 2300 K edge light from the right and a faint cold green-grey light, about 6500 K, in the hollows. Lens feel 100 mm, f/11, everything sharp. PALETTE: #3A3436, #5A5048, #5E7A68 green copper, #6A3A2E.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: people, animals, flames, smoke, ground, grass under the props, sky, cast shadows on the background, extra or missing props, anything cut by the edge, text, numbers, boxes, skeletons standing, corpses, skull piles, gore, crosses, modern tombstones, glowing runes, bright saturated green, birds.
```

### Mapa de Aquilonia (`mapa-aquilonia`)

La pantalla donde se elige incursión en la etapa de rey.

Referencias:

1. [`ref-24-mapa-rey`](referencias/ref-24-mapa-rey.jpg)
2. [`ref-17-mapa-pintado`](referencias/ref-17-mapa-pintado.jpg)

Formato 16:9. Comprobar: Cada lugar, donde está en el boceto. La torre sola y la sala de la cúpula se distinguen bien: son dos botones.

```text
Create a wide 16:9 image: the illustrated map screen of a 2D sword-and-sorcery game.

IMAGE 1 IS THE LAYOUT, a rough sketch. Keep every place exactly where it is, at the same size: the great city behind its long wall, with ONE lone tall tower standing apart at its left and ONE broad domed hall between two slender towers in its middle; below it, the small walled river town with a dark gate; the river at its right, leaving through the bottom edge; the small yellow tents in front of the town; and the reddish plain with the dead tree and the standing stones at the far left. Repaint everything; do not keep its flat style.

IMAGE 2 IS THE STYLE: the map of an earlier chapter, already finished. The new one must look painted by the same hand on the same day. Match its dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush. Do not copy its places.

SCENE: the heart of the proudest kingdom of the west, at sunset on the eve of war, seen from a hill, under a vast sky where the last gold light is being closed by dark storm clouds.
- THE CAPITAL: old, rich, solid: pale warm stone, dull blue slate roofs, a bronze dome, many tiny warm windows. It dominates the picture.
- THE LONE TOWER: the king's private tower, tall and plain, with a single lit window near the top.
- THE DOMED HALL: the throne hall, its tall door open and glowing.
- THE RIVER TOWN: a pale stone wall, one gate, crowded roofs; in front of it, a few tiny saffron-yellow army tents.
- THE PLAIN: dark reddish earth, one dead tree, a few leaning black stones, a few tiny torn standards, and a thin greenish mist close to the ground.
- THE REST: broad fertile fields, hedges, dark woods, pale dirt roads that join the places, blue mountains far away.
Keep the right third of the image, the lower right corner and the sky quiet and dark: buttons go there.

LIGHT: sunset, 3000 K gold from low on the left, cold blue-grey shadow above. Lens feel 50 mm, f/11, everything sharp. PALETTE: #20222C, #5C5044, #A98548, #3E4C5E slate, plain #5A3028, water #6F7B80.

AVOID: fairy-tale castle, onion domes, minarets, big flames, people, text, labels, place names, compass, parchment, borders, frame.
```

## Las criaturas

Ya en el juego.

### El demonio del anillo (`demonio`)

En la alcoba, cuando cae Ascalante. Se mueve encorvado, casi a cuatro patas, y es más alto que el rey si se yergue.

Referencias:

1. [`ref-20-demonio`](referencias/ref-20-demonio.jpg)
2. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: Siete piezas: dos cabezas iguales, una con la boca cerrada y otra abierta. El cuerpo, sin brazos, patas ni cuello. Que parezca un babuino seco y antiguo, no un gorila ni un lobo.

```text
Create a square 1:1 image: a cut-out puppet parts sheet of a DEMON for a 2D sword-and-sorcery game.

IMAGE 1 IS THE TEMPLATE, a rough grey sketch. Keep its layout exactly: 7 separate pieces, each one in the same position, at the same size, at the same angle and seen from the same side. The pieces will be animated with a skeleton, so the joints must line up. Replace the crude grey shapes with real anatomy and real surfaces; do not keep the thick black outlines or the flat grey.

IMAGE 2 IS THE FINISHED GAME. Match its painting style only (dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush). Do not copy its people or its scenery.

CREATURE: a thing called up out of the ancient dark by a sorcerer's serpent ring, to kill in the night: something like a GIGANTIC MUMMIFIED BABOON, dead for three thousand years and terribly awake. Dry leathery skin stretched over long bones, the colour of old papyrus; patches of thin dusty grey-brown mane; remains of rotten burial linen; and far more intelligence in its face than any animal should have. It is seen in strict profile looking RIGHT.

TOP ROW, left to right:
1. HEAD AND NECK with the mouth CLOSED: long heavy dog-like baboon muzzle with deep ridges along it, shrunken lips, a thick bony brow, a small sunken eye like a dull ember, and a ragged dry mane behind the skull and down the neck.
2. THE SAME HEAD AND NECK with the mouth OPEN in a scream: dry black gums, huge yellow baboon fangs. Same head, same size, same neck.

MIDDLE:
3. BODY only, hunched: a great humped back and shoulders at the upper RIGHT, visible dry ribs, a hollow belly, narrow bony hips at the lower LEFT, a few loose bands of old burial linen. NO head, NO neck, NO arms, NO legs, NO tail. Closed and rounded all around.

BOTTOM ROW, left to right, each limb hanging straight down, rounded at the top:
4. UPPER ARM: very long, thin, sinewy.
5. FOREARM with a huge open HAND: long bony fingers with thick dark curved nails.
6. THIGH: lean and dry, partly wrapped in old linen.
7. LOWER LEG with a long grasping baboon foot pointing RIGHT.
Seven pieces in all: two heads, one body and four limb pieces.

LIGHT: soft even light from above, seen as through a long 100 mm lens at f/11 with everything sharp, cold moonlight edge (about 7000 K) along the back and the arms, strong enough to read against a dark blue room. PALETTE: #8A7458 dry skin, #5A4E42, #B09A74 linen, eye #C2502A.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself. The outline is short and clean, with nothing thin or hair-like floating over the magenta.

AVOID: a whole assembled creature, extra, missing or duplicated pieces, pieces touching each other or cut by the edge, cute or cartoon look, modern fantasy-game monster, horns, wings, text, numbers, arrows, grid lines, cast shadows, blood, gore, gorilla, wolf, werewolf, human face, wet flesh, smooth skin, jewellery, bright glowing eyes.
```

### El demonio de hierro (`hierro`)

En Shamar, contra la puerta. El doble de ancho que un hombre y una cabeza y media más alto. La espada no lo corta: primero hay que agrietarlo.

Referencias:

1. [`ref-21-hierro`](referencias/ref-21-hierro.jpg)
2. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: Ocho piezas. Los dos cuerpos, iguales: uno entero y otro agrietado, con hierro al rojo dentro. La cabeza, pequeña para ese cuerpo.

```text
Create a square 1:1 image: a cut-out puppet parts sheet of a living IRON GIANT for a 2D sword-and-sorcery game.

IMAGE 1 IS THE TEMPLATE, a rough grey sketch. Keep its layout exactly: 8 separate pieces, each one in the same position, at the same size, at the same angle and seen from the same side. The pieces will be animated with a skeleton, so the joints must line up. Replace the crude grey shapes with real anatomy and real surfaces; do not keep the thick black outlines or the flat grey.

IMAGE 2 IS THE FINISHED GAME. Match its painting style only (dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush). Do not copy its people or its scenery.

CREATURE: an ancient demon who took the shape of a man and made his flesh of living iron, asleep for ages and now chained to the will of a sorcerer to break the gates of a city. Not a machine and not a suit of armour: one solid colossal body of dark iron that moves like flesh, with the calm, cruel, beautiful face of an archaic statue. Enormous shoulders, a small head, arms down to the knees. The iron is black-brown, pitted, streaked with old rust, with worn bright edges and faint bands of carved serpents.

TOP ROW, left to right:
1. HEAD in profile looking RIGHT, small, smooth, bald, with a short thick iron neck: the serene face of an ancient bronze-age statue, straight nose, closed mouth, tight rows of short iron curls as a beard, a dark eye socket with a faint ember in it.
2. WHOLE BODY from the base of the neck to the hips, one single block, NO head, NO arms, NO legs, turned slightly to the right: vast rounded iron chest and shoulders, heavy belly, a plain wide iron girdle, short iron plates to the top of the thighs.
3. THE SAME BODY, same size and same shapes, now CRACKED: a few deep jagged cracks across the chest, with dull orange-hot metal inside them. Its outline is complete.

BOTTOM ROW, left to right, each limb hanging straight down:
4. UPPER ARM: a huge smooth mass of iron muscle, wide and round at the shoulder.
5. FOREARM with a gigantic CLOSED FIST, as big as a man's chest.
6. FOREARM with a gigantic OPEN HAND.
7. THIGH: short and thick as a tree trunk.
8. LOWER LEG with a broad heavy bare iron foot pointing RIGHT.

LIGHT: soft even light from above, seen as through a long 100 mm lens at f/11 with everything sharp, warm torch edge light (about 2300 K) on every rim, so that the dark iron reads against a night wall. PALETTE: #4A4442 iron, #7A5A44 rust, #B4A898 worn edge, cracks #E0782C.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself. The outline is short and clean, with nothing thin or hair-like floating over the magenta.

AVOID: a whole assembled creature, extra, missing or duplicated pieces, pieces touching each other or cut by the edge, cute or cartoon look, modern fantasy-game monster, horns, wings, text, numbers, arrows, grid lines, cast shadows, blood, gore, robot, steampunk, rivets, bolts, gears, visor, helmet, knight armour, joints with gaps, skin, cloth, big glowing eyes.
```

### Arpello sin máscara (`serpiente`)

Segunda mitad del último combate: la cara de Arpello era prestada. De cintura para abajo, una serpiente.

Referencias:

1. [`ref-22-sierpe`](referencias/ref-22-sierpe.jpg)
2. la lámina `arpello`, ya generada
3. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: Siete piezas. La cola, recta y entera, sin enroscar: la curva la hago yo. Que se reconozca la coraza dorada de Arpello, rota.

```text
Create a square 1:1 image: a cut-out puppet parts sheet of a SERPENT-MAN for a 2D sword-and-sorcery game.

IMAGE 1 IS THE TEMPLATE, a rough grey sketch. Keep its layout exactly: 7 separate pieces, each one in the same position, at the same size, at the same angle and seen from the same side. The pieces will be animated with a skeleton, so the joints must line up. Replace the crude grey shapes with real anatomy and real surfaces; do not keep the thick black outlines or the flat grey.

IMAGE 2 IS WHO HE WAS UNTIL A MOMENT AGO: take from it only the pale gold armour, the ivory silk and the crown. Do not copy its layout, its face or its legs. IMAGE 3 IS THE FINISHED GAME. Match its painting style only (dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush). Do not copy its people or its scenery.

CREATURE: one of the last of the serpent people, who were old before mankind and who sit on human thrones wearing human faces. This one wore the face of the golden usurper of image 2, and the mask has just fallen. Above the waist, a tall lean body with a man's shoulders and arms, covered in fine scales; below the waist, no legs, only one immense snake. Remains of his false splendour still hang on him: the split pale gold cuirass and torn ivory silk of image 2.

TOP ROW, left to right:
1. SERPENT HEAD with a wide cobra-like hood and neck, in profile looking RIGHT, mouth CLOSED: flat noble skull, heavy brow scale, a cold intelligent pale-green eye with a vertical pupil, thin lipless mouth. A dented old-gold crown band, without points, is stuck around the brow.
2. THE SAME HEAD, HOOD AND CROWN with the mouth wide OPEN: long curved ivory fangs, a dark red mouth, a short forked tongue that stays close to the jaw. Same size, same neck.
3. TORSO from the base of the neck to the waist, NO head, NO arms: lean scaled chest under a cracked, half-torn pale gold cuirass, a loose rag of ivory silk; at the waist it narrows and ends in broad belly scales.

MIDDLE ROW, left to right, each hanging straight down, rounded at the top:
4. UPPER ARM: lean, scaled, with one bent pale gold plate at the shoulder.
5. FOREARM with a long OPEN clawed hand.
6. FOREARM with a CLOSED clawed fist, holding nothing.

BOTTOM, across almost the whole width:
7. THE TAIL: one single, perfectly STRAIGHT, horizontal snake body, very thick and rounded at its LEFT end, tapering evenly to a fine point at the RIGHT. Dark patterned scales on its upper side, a pale row of broad belly scales along its lower side. It is NOT coiled, NOT curved.

LIGHT: soft even light from above, seen as through a long 100 mm lens at f/11 with everything sharp, warm brazier edge light (about 2600 K) from the left, with deep green-brown shadow. PALETTE: #5E6A48 scales, #3A3F2E, #B8AE86 belly, #C9A765 pale gold, #D6C6A2 ivory, eye #A8C46A.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself. The outline is short and clean, with nothing thin or hair-like floating over the magenta.

AVOID: a whole assembled creature, extra, missing or duplicated pieces, pieces touching each other or cut by the edge, cute or cartoon look, modern fantasy-game monster, horns, wings, text, numbers, arrows, grid lines, cast shadows, blood, gore, human face, hair, legs, feet, coiled tail, bright saturated green, naga woman, jewels, second tail.
```

### La araña de la torre (`arana`)

Para la etapa de ladrón: la guardiana del tesoro en la Torre del Elefante. Baja del techo antes de llegar a Yara.

Referencias:

1. [`ref-23-arana`](referencias/ref-23-arana.jpg)
2. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: Cinco cosas: el cuerpo sin patas, dos colmillos, dos trozos de pata y un capullo. Las ocho patas salen de repetir esos dos trozos.

```text
Create a square 1:1 image: a cut-out puppet parts sheet of a giant SPIDER for a 2D sword-and-sorcery game.

IMAGE 1 IS THE TEMPLATE, a rough grey sketch. Keep its layout exactly: 6 separate pieces, each one in the same position, at the same size, at the same angle and seen from the same side. The pieces will be animated with a skeleton, so the joints must line up. Replace the crude grey shapes with real anatomy and real surfaces; do not keep the thick black outlines or the flat grey.

IMAGE 2 IS THE FINISHED GAME. Match its painting style only (dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush). Do not copy its people or its scenery.

CREATURE: the guardian of a sorcerer's treasure room: a black SPIDER as big as a pig, centuries old, patient and heavy, with scars and dust on its shell. Swollen velvety abdomen, hard glossy armoured front, short stiff grey bristles. Realistic, like an old natural history engraving painted in oil. Seen in strict profile looking RIGHT.

TOP ROW, left to right:
1. BODY only: the huge round abdomen on the LEFT, joined by a narrow waist to the smaller armoured front part on the RIGHT, with a cluster of four small dull red eyes. NO legs, NO fangs.
2 and 3. TWO matching FANGS, thick, black, shiny and curved, with their points down.

BOTTOM ROW, left to right, each piece vertical:
4. UPPER LEG segment: long, rounded at the top, narrower at the bottom, armoured, with short bristles.
5. LOWER LEG segment: longer and thinner, ending at the bottom in a hard sharp claw.
6. A hanging COCOON: something the size of a man tightly wrapped in old grey silk, with a short thick rope of silk at the top. Only the vague shape of shoulders can be guessed.

LIGHT: soft even light from above, seen as through a long 100 mm lens at f/11 with everything sharp, thin cold silver-green edge light (about 6500 K) on every rim, strong enough for the black shell to read against a dark blue wall. PALETTE: #2E2C34 shell, #5A5860 rim, #6E685E silk, eyes #8F2A20.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself. The outline is short and clean, with nothing thin or hair-like floating over the magenta.

AVOID: a whole assembled creature, extra, missing or duplicated pieces, pieces touching each other or cut by the edge, cute or cartoon look, modern fantasy-game monster, horns, wings, text, numbers, arrows, grid lines, cast shadows, blood, gore, web, whole spider with legs, tarantula pet, human face, long loose hairs, bright glowing eyes, corpse, face inside the cocoon.
```

## El rey y los soldados

Ya en el juego.

### El rey Conan (`rey`)

Sustituye al veterano en la etapa de rey. La primera imagen es él mismo, tu lámina del mercenario. En la alcoba, donde pelea sin armadura, pondré esta cabeza sobre el cuerpo que ya tenemos.

Referencias:

1. [`ref-19-rey`](referencias/ref-19-rey.jpg)
2. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: Que sea él, con más años y algo de gris en las sienes. Aro de oro liso, sin puntas. Los brazos y los muslos, desnudos y enormes. Nueve piezas sueltas.

```text
Create a square 1:1 image: a cut-out puppet parts sheet for a 2D game character.

IMAGE 1 IS THE SAME MAN, TEN YEARS YOUNGER, AND ALSO THE TEMPLATE. Keep its layout exactly: 9 separate pieces, each one in the same position, at the same size, at the same angle and seen from the same side as in image 1. The new sheet will be animated with the same skeleton, so the pieces must line up. Keep his identity: the same face, the same blue eyes, the same skin, the same scar on the cheekbone, the same long black hair. Repaint every piece to show ten more years, and give him the new clothes described below. Do not return image 1 unchanged.

IMAGE 2 IS THE FINISHED GAME. Match its painting style only (dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush). Do not copy its people or its scenery.

THE CHARACTER NOW: a barbarian who took a civilised kingdom with his own hands and wears its crown without ever having been tamed by it, in an ancient age of swords. About forty-five, at the height of his strength, massive, sombre and watchful: even broader and heavier than in image 1. War gear of a fighting king: plain, costly, dented by real use. He should look like a lion that has learned to sit on a throne.

TOP ROW, left to right:
1. HEAD with neck, face in profile looking RIGHT: clearly the same man, older; deeper lines at the brow and beside the mouth, a full thick black beard cut square, a little grey only at the temples and in the beard at the chin, long black hair pushed back behind the ear, a very thick neck; around the brow one narrow plain band of old gold, smooth, with NO points and NO jewels.
2. TORSO only, from the base of the neck to the waist, NO arms, NO head: a heavy breastplate of dark blued steel shaped to a huge chest, with bright worn edges, hammer marks and two old sword cuts, a border of old gold, and on the breastbone one round old-gold disc with a simple lion's head in relief; tall enough to cover the stomach; dark red wool at the neck.
3. HIPS and skirt only, NO legs, dressed up to its top edge, no bare skin at the waist: very wide dark leather belt with a heavy round old-gold buckle, over a war skirt of thick dark leather strips with steel plates at their ends, and deep red wool showing under them, to mid-thigh.
4. BACK PIECE alone: a very long heavy royal cloak of deep blood-red wool with a worn old-gold border, and a big thick collar made from the tawny mane of a lion, hanging straight down.

BOTTOM ROW, left to right, each limb hanging straight down, rounded at both ends:
5. UPPER ARM, shoulder to elbow: enormous bare muscular arm with old scars, and one broad old-gold arm-ring.
6. FOREARM with a CLOSED FIST, holding nothing: very thick bare forearm, a long bracer of dark blued steel with an old-gold rim, big scarred bare fist.
7. FOREARM with an OPEN hand: the same bracer, big scarred bare hand.
8. THIGH, hip to knee: massive bare thigh with long old scars.
9. LOWER LEG with the foot pointing RIGHT: tall dark leather boot with a full shin guard of dark blued steel and an old-gold rim.

LIGHT: soft even light from above, seen as through a long 100 mm lens at f/11 with everything sharp, thin warm copper edge light (about 2800 K). Skin, steel and clothes must stay clearly lighter than pure black, so he reads against a dark background. PALETTE: #B8794F skin, #7E1F1A red, #4A5260 blued steel, #A98548 old gold, #9A7446 lion mane.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: assembled full figure, extra, missing or duplicated pieces, pieces touching each other or cut by the edge, weapons, shield, text, letters, numbers, arrows, boxes, grid lines, cast shadows, blood, likeness of any real actor, a different man, frail old man, white beard, braided beard, tall crown, crown with points, helmet, armoured arms, sleeves, trousers, giant shoulder pads, clean shiny new armour, golden armour.
```

### Dragón Negro (`dragon`)

Tu guardia personal: la tropa que siempre acude. Su escudo lo saco yo del que ya tenemos, pintado de negro.

Referencias:

1. [`ref-4-nueve-piezas-jefe`](referencias/ref-4-nueve-piezas-jefe.jpg)
2. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: Se le ve la cara. El acero negro se distingue del fondo por los bordes gastados. Sin dragones dibujados ni cuernos.

```text
Create a square 1:1 image: a cut-out puppet parts sheet for a 2D game character.

IMAGE 1 IS THE TEMPLATE. Keep its layout exactly: 9 separate pieces, each one in the same position, at the same size, at the same angle and seen from the same side as in image 1. The new sheet will be animated with the same skeleton, so the pieces must line up. Repaint every piece as a DIFFERENT character; do not keep the face, clothes or colours of image 1.

IMAGE 2 IS THE FINISHED GAME. Match its painting style only (dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush). Do not copy its people or its scenery.

NEW CHARACTER: a BLACK DRAGON: one of the picked household guards of a king, in an ancient age of swords: tall, hard, loyal, about thirty-five, a veteran chosen man by man. Black steel, worn silver edges, dark red cloth. He should look like the last door between the king and his enemies.

TOP ROW, left to right:
1. HEAD with neck, face in profile looking RIGHT: strong weathered face with a short dark beard and a steady look, clearly visible; an open-faced helmet of black steel with cheek guards, bright worn edges and one low ridge of small overlapping steel scales running from front to back like the spine of a lizard; a mail curtain behind the neck; the ridge is whole and inside the image.
2. TORSO only, from the base of the neck to the waist, NO arms, NO head: black steel breastplate with bright worn edges and scratches, plain, over fine grey mail, with dark red cloth at the neck.
3. HIPS and skirt only, NO legs, dressed up to its top edge, no bare skin at the waist: broad black leather belt with a plain silver buckle, a skirt of overlapping black steel plates over grey mail and dark red cloth, to mid-thigh.
4. BACK PIECE alone: a mid-length heavy black wool cloak with a narrow dark red border, hanging straight down.

BOTTOM ROW, left to right, each limb hanging straight down, rounded at both ends:
5. UPPER ARM, shoulder to elbow: shoulder guard of three overlapping black steel plates with worn silver edges, over a grey mail sleeve.
6. FOREARM with a CLOSED FIST, holding nothing: black steel forearm guard with worn silver edges, black leather glove, closed fist.
7. FOREARM with an OPEN hand: black steel forearm guard with worn silver edges, black leather glove, open hand.
8. THIGH, hip to knee: grey mail over dark cloth with a black steel thigh plate.
9. LOWER LEG with the foot pointing RIGHT: black steel greave with worn silver edges over a black leather boot.

LIGHT: soft even light from above, seen as through a long 100 mm lens at f/11 with everything sharp, cold silver edge light (about 6000 K) on every black steel edge. The clothes must stay clearly lighter than pure black, so they read against a dark background. PALETTE: #3E4048 black steel, #A9ADB2 worn silver, #6E2420 dark red, #5B5F66 mail.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: assembled full figure, extra, missing or duplicated pieces, pieces touching each other or cut by the edge, weapons, text, letters, numbers, arrows, boxes, grid lines, cast shadows, blood, likeness of any real actor, spear, shield, dragon emblem, dragon head, horns, wings, plume, closed visor, gold, samurai, knight in full plate, modern or fantasy-game armour, giant shoulder pads, glowing eyes.
```

### Soldado de Koth (`koth`)

Sustituye al mercenario del Lobo en Shamar y en la llanura. Es el enemigo que más se ve en la etapa.

Referencias:

1. [`ref-4-nueve-piezas-jefe`](referencias/ref-4-nueve-piezas-jefe.jpg)
2. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: El azafrán manda sobre el metal, para no confundirlo con tus Dragones. El pico del yelmo, entero.

```text
Create a square 1:1 image: a cut-out puppet parts sheet for a 2D game character.

IMAGE 1 IS THE TEMPLATE. Keep its layout exactly: 9 separate pieces, each one in the same position, at the same size, at the same angle and seen from the same side as in image 1. The new sheet will be animated with the same skeleton, so the pieces must line up. Repaint every piece as a DIFFERENT character; do not keep the face, clothes or colours of image 1.

IMAGE 2 IS THE FINISHED GAME. Match its painting style only (dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush). Do not copy its people or its scenery.

NEW CHARACTER: a FOOT SOLDIER in the invading army of a rich, greedy southern kingdom, in an ancient age of swords: wiry and strong, about thirty, dark-skinned, tired, cruel, badly paid. Saffron-yellow cloth, brown leather and dull bronze: far more yellow cloth than metal, so that he can be told at a glance from soldiers in black steel.

TOP ROW, left to right:
1. HEAD with neck, face in profile looking RIGHT: lean dark-skinned face with a hooked nose, a short curled black beard and narrow eyes, clearly visible; a simple conical bronze helmet, dented, with a saffron-yellow cloth wound around its base and hanging behind the neck; the point of the helmet is whole and inside the image.
2. TORSO only, from the base of the neck to the waist, NO arms, NO head: thick saffron-yellow quilted coat, stained by smoke and dust, with a small square of overlapping dull bronze scales tied over the chest by two brown leather straps.
3. HIPS and skirt only, NO legs, dressed up to its top edge, no bare skin at the waist: wide brown leather belt with a plain bronze buckle, the saffron-yellow quilted coat continuing to mid-thigh, split at the front, with a frayed dark brown border.
4. BACK PIECE alone: a short rough brown wool cloak with a saffron-yellow edge, dusty and torn at the hem, hanging straight down.

BOTTOM ROW, left to right, each limb hanging straight down, rounded at both ends:
5. UPPER ARM, shoulder to elbow: loose saffron-yellow quilted sleeve with a small brown leather shoulder cap.
6. FOREARM with a CLOSED FIST, holding nothing: brown leather bracer with three bronze strips, bare dark-skinned closed fist.
7. FOREARM with an OPEN hand: brown leather bracer with three bronze strips, bare dark-skinned open hand.
8. THIGH, hip to knee: loose dark brown wool trousers.
9. LOWER LEG with the foot pointing RIGHT: brown leather boot wrapped in cloth strips, with a small bronze shin plate.

LIGHT: soft even light from above, seen as through a long 100 mm lens at f/11 with everything sharp, thin warm torch edge light (about 2500 K). The clothes must stay clearly lighter than pure black, so they read against a dark background. PALETTE: #B98528 saffron, #5C4030 leather, #8C6A3A dull bronze, #8E5C40 skin.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: assembled full figure, extra, missing or duplicated pieces, pieces touching each other or cut by the edge, weapons, text, letters, numbers, arrows, boxes, grid lines, cast shadows, blood, likeness of any real actor, sword, spear, shield, crown, turban without helmet, black armour, blue clothes, red clothes, emblem, shiny new metal, caricature, modern or fantasy-game armour, giant shoulder pads, glowing eyes.
```

## Los cuatro jefes

Ya en el juego.

### Ascalante (`ascalante`)

Jefe de la alcoba real. Pelea de noche, contra piedra azul: por eso va de color zorro.

Referencias:

1. [`ref-4-nueve-piezas-jefe`](referencias/ref-4-nueve-piezas-jefe.jpg)
2. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: La cabeza descubierta, sin capucha. Más delgado que la referencia. El color rojizo no se confunde con el rojo del héroe.

```text
Create a square 1:1 image: a cut-out puppet parts sheet for a 2D game character.

IMAGE 1 IS THE TEMPLATE. Keep its layout exactly: 9 separate pieces, each one in the same position, at the same size, at the same angle and seen from the same side as in image 1. The new sheet will be animated with the same skeleton, so the pieces must line up. Repaint every piece as a DIFFERENT character; do not keep the face, clothes or colours of image 1.

IMAGE 2 IS THE FINISHED GAME. Match its painting style only (dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush). Do not copy its people or its scenery.

NEW CHARACTER: an OUTLAWED COUNT who leads a night conspiracy to murder a king, in an ancient age of swords: about forty, lean, quick, well born and ruined, with the cold patience of a fox. He wears what is left of rich clothes, made for moving in silence. He should look like the cleverest man in the room, and the least trustworthy.

TOP ROW, left to right:
1. HEAD with neck, face in profile looking RIGHT: bare head with no hat, hood or helmet; narrow handsome sharp-boned face, long straight nose, short reddish-fair hair combed back, a thin trimmed moustache and a small pointed beard, pale watchful eyes, a faint mocking half smile, one thin old scar from the ear to the jaw; a high dark leather collar around the neck.
2. TORSO only, from the base of the neck to the waist, NO arms, NO head: slim athletic chest in a close-fitting sleeveless jerkin of dark brown leather over a fox-coloured russet quilted doublet, once expensive, worn at the seams; a narrow plain steel gorget at the throat and one empty dark leather strap across the chest.
3. HIPS and skirt only, NO legs, dressed up to its top edge, no bare skin at the waist: narrow dark leather belt with a tarnished silver buckle, a short split skirt of russet quilted cloth with dark leather edges, to mid-thigh.
4. BACK PIECE alone: a long light travelling cloak of tawny russet wool with a dull ochre lining and a narrow collar of red fox fur, worn hem, hanging straight down.

BOTTOM ROW, left to right, each limb hanging straight down, rounded at both ends:
5. UPPER ARM, shoulder to elbow: close-fitting russet quilted sleeve with a small dark leather shoulder cap.
6. FOREARM with a CLOSED FIST, holding nothing: russet sleeve ending in a long dark leather glove with a narrow steel strip, gloved closed fist.
7. FOREARM with an OPEN hand: russet sleeve ending in a long dark leather glove with a narrow steel strip, gloved open hand with long fingers.
8. THIGH, hip to knee: slim leg in close dark brown cloth with a leather strap.
9. LOWER LEG with the foot pointing RIGHT: tall soft dark brown leather boot, close to the leg, made to walk without noise.

LIGHT: soft even light from above, seen as through a long 100 mm lens at f/11 with everything sharp, thin cold moonlight edge (about 7000 K) on one side only. The clothes must stay clearly lighter than pure black, so they read against a dark background. PALETTE: #9A5A2C russet, #4A3428 leather, #B08A4A ochre, #A9A6A0 worn steel.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: assembled full figure, extra, missing or duplicated pieces, pieces touching each other or cut by the edge, weapons, text, letters, numbers, arrows, boxes, grid lines, cast shadows, blood, likeness of any real actor, dagger, hood, mask, helmet, crown, blood-red clothes, musketeer, feathered hat, lace, pirate, heavy plate armour, modern or fantasy-game armour, giant shoulder pads, glowing eyes.
```

### Strabonus, rey de Koth (`strabonus`)

Jefe de las puertas de Shamar. Lleva el escudo de bronce que ya tenemos, así que no hay que pintarlo.

Referencias:

1. [`ref-4-nueve-piezas-jefe`](referencias/ref-4-nueve-piezas-jefe.jpg)
2. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: La corona entera, con sus puntas dentro de la imagen. Se le ve la cara. El hierro se distingue del negro.

```text
Create a square 1:1 image: a cut-out puppet parts sheet for a 2D game character.

IMAGE 1 IS THE TEMPLATE. Keep its layout exactly: 9 separate pieces, each one in the same position, at the same size, at the same angle and seen from the same side as in image 1. The new sheet will be animated with the same skeleton, so the pieces must line up. Repaint every piece as a DIFFERENT character; do not keep the face, clothes or colours of image 1.

IMAGE 2 IS THE FINISHED GAME. Match its painting style only (dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush). Do not copy its people or its scenery.

NEW CHARACTER: the KING of a rich, greedy southern kingdom in an ancient age of swords, who has come in person to burn a city: about fifty-five, very broad and heavy, thick-necked, proud, miserly and brutal. Black iron scales and saffron yellow. He should look like a bull that wears a crown.

TOP ROW, left to right:
1. HEAD with neck, face in profile looking RIGHT: heavy dark-skinned face with a broad hooked nose, deep lines and small hard black eyes; a thick square black beard streaked with grey, set in tight rows of curls; a plain rounded black iron helmet that leaves the whole face open, and fixed around it a low crown of dull old gold with short thick points; a curtain of iron mail behind the neck; every point of the crown is whole and inside the image.
2. TORSO only, from the base of the neck to the waist, NO arms, NO head: enormous barrel chest in a coat of overlapping black iron scales with worn bright edges, a wide saffron-yellow sash from the shoulder, and a heavy flat collar of dull old gold plates.
3. HIPS and skirt only, NO legs, dressed up to its top edge, no bare skin at the waist: very wide black belt with a square old-gold clasp, a skirt of black iron scales over saffron-yellow cloth, to mid-thigh.
4. BACK PIECE alone: a very long heavy saffron-yellow cloak with a broad black border and a thick collar of black bear fur, dusty from the march, hanging straight down.

BOTTOM ROW, left to right, each limb hanging straight down, rounded at both ends:
5. UPPER ARM, shoulder to elbow: large shoulder guard of overlapping black iron scales over a thick saffron-yellow sleeve.
6. FOREARM with a CLOSED FIST, holding nothing: heavy black iron forearm guard with an old-gold rim, thick bare closed fist with two plain gold rings.
7. FOREARM with an OPEN hand: heavy black iron forearm guard with an old-gold rim, thick bare open hand with two plain gold rings.
8. THIGH, hip to knee: massive thigh in saffron-yellow quilted cloth with a panel of black iron scales in front.
9. LOWER LEG with the foot pointing RIGHT: black iron greave with an old-gold rim over a heavy black leather boot.

LIGHT: soft even light from above, seen as through a long 100 mm lens at f/11 with everything sharp, warm torch edge light (about 2300 K) on every iron scale. The clothes must stay clearly lighter than pure black, so they read against a dark background. PALETTE: #33323A iron, #C08A2C saffron, #8A6A34 old gold, #8E5C40 skin.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: assembled full figure, extra, missing or duplicated pieces, pieces touching each other or cut by the edge, weapons, text, letters, numbers, arrows, boxes, grid lines, cast shadows, blood, likeness of any real actor, sword, shield, tall crown, royal ermine, closed helmet, turban, blue clothes, red clothes, shiny new gold, fat clown, caricature, modern or fantasy-game armour, giant shoulder pads, glowing eyes.
```

### Tsotha-lanti (`tsotha`)

Jefe de la llanura de Shamu. Claro sobre cielo rojo, y lo contrario de Yara: calvo, viejo y de color hueso.

Referencias:

1. [`ref-4-nueve-piezas-jefe`](referencias/ref-4-nueve-piezas-jefe.jpg)
2. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: Calvo y sin barba, con orejas normales. La túnica de color hueso, nunca blanca pura ni rosada. El bastón no se pinta: ya lo tenemos.

```text
Create a square 1:1 image: a cut-out puppet parts sheet for a 2D game character.

IMAGE 1 IS THE TEMPLATE. Keep its layout exactly: 9 separate pieces, each one in the same position, at the same size, at the same angle and seen from the same side as in image 1. The new sheet will be animated with the same skeleton, so the pieces must line up. Repaint every piece as a DIFFERENT character; do not keep the face, clothes or colours of image 1.

IMAGE 2 IS THE FINISHED GAME. Match its painting style only (dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush). Do not copy its people or its scenery.

NEW CHARACTER: a terrible old SORCERER of an ancient age of swords, who raises the dead from battlefields: very tall, gaunt, bald, dry as a mummy and full of cold energy, with something of a vulture in his face and his shoulders. Bone-coloured robes, black feathers, green old copper. He enjoys his work.

TOP ROW, left to right:
1. HEAD with neck, face in profile looking RIGHT: long narrow completely bald head, smooth-shaven, with no beard, no moustache and no eyebrows; great curved beak of a nose, sunken cheeks, thin lips in a slight smile, deep-set burning dark eyes, yellowish parchment skin with old spots, normal round human ears, one plain ring of green old copper in the ear; long thin sinewy neck rising out of a ragged ruff of short black vulture feathers.
2. TORSO only, from the base of the neck to the waist, NO arms, NO head: narrow bony chest in a heavy robe of old bone-coloured linen, crossed in front, stained by dust and smoke, with a flat breastplate of green old copper shaped like two spread wings, hanging from a cord.
3. HIPS and skirt only, NO legs, dressed up to its top edge, no bare skin at the waist: wide sash of black cloth knotted in front, layered bone-coloured linen skirt open at the front, with a ragged grey hem, ending just above the knee.
4. BACK PIECE alone: a very long mantle: thick black vulture feathers over the shoulders that thin out into heavy ash-grey cloth with a torn hem, hanging straight down.

BOTTOM ROW, left to right, each limb hanging straight down, rounded at both ends:
5. UPPER ARM, shoulder to elbow: wide loose sleeve of bone-coloured linen with a border of black feathers.
6. FOREARM with a CLOSED FIST, holding nothing: narrow linen sleeve bound with thin black cords and a cuff of green old copper, bony spotted closed fist with long nails.
7. FOREARM with an OPEN hand: narrow linen sleeve bound with thin black cords and a cuff of green old copper, bony spotted open hand with very long thin fingers and long nails.
8. THIGH, hip to knee: thin leg wrapped in bone-coloured linen bands.
9. LOWER LEG with the foot pointing RIGHT: ragged bone-coloured linen hem over a bare bony ankle and a flat black leather sandal.

LIGHT: soft even light from above, seen as through a long 100 mm lens at f/11 with everything sharp, thin cold green-grey edge light (about 6500 K), with warm umber shadows in the folds. The linen is old bone and ochre, never pure white, and never pinkish. PALETTE: #B8A684 bone, #2A272B feathers, #5E7A68 green copper, #A88A62 skin.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: assembled full figure, extra, missing or duplicated pieces, pieces touching each other or cut by the edge, weapons, text, letters, numbers, arrows, boxes, grid lines, cast shadows, blood, likeness of any real actor, staff, long hair, beard, pointed ears, pointed wizard hat, hood, crown, skulls, bird head, bird mask, real wings, bandaged face, pure white clothes, bright saturated green, modern or fantasy-game armour, giant shoulder pads, glowing eyes.
```

### Arpello de Pellia (`arpello`)

Jefe final del juego. Armadura limpia y dorada, sin una sola batalla encima.

Referencias:

1. [`ref-4-nueve-piezas-jefe`](referencias/ref-4-nueve-piezas-jefe.jpg)
2. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: La corona entera, con sus puntas dentro de la imagen. Dorado pálido y capa clara: que no se parezca al capitán ni al caballero de bronce.

```text
Create a square 1:1 image: a cut-out puppet parts sheet for a 2D game character.

IMAGE 1 IS THE TEMPLATE. Keep its layout exactly: 9 separate pieces, each one in the same position, at the same size, at the same angle and seen from the same side as in image 1. The new sheet will be animated with the same skeleton, so the pieces must line up. Repaint every piece as a DIFFERENT character; do not keep the face, clothes or colours of image 1.

IMAGE 2 IS THE FINISHED GAME. Match its painting style only (dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush). Do not copy its people or its scenery.

NEW CHARACTER: the USURPER: a powerful prince who has put on the crown of a king he believes dead, in an ancient age of swords. About thirty-five, tall, strong, handsome, vain and dangerous. Everything he wears is new, polished and expensive, and none of it has ever been in a real battle. He should look magnificent and false.

TOP ROW, left to right:
1. HEAD with neck, face in profile looking RIGHT: bare head with no helmet; handsome strong clean-shaven face with a square jaw, a haughty half-closed eye and a disdainful mouth, thick dark blond hair in careful waves down to the neck; on it a heavy old royal crown of dark gold with tall plain points, a little too big for him and tilted; every point of the crown is whole and inside the image.
2. TORSO only, from the base of the neck to the waist, NO arms, NO head: broad muscular chest in a smooth polished cuirass of pale gold, engraved with fine leaves and without a single scratch, a heavy chain of flat gold links from shoulder to shoulder, ivory silk at the neck.
3. HIPS and skirt only, NO legs, dressed up to its top edge, no bare skin at the waist: ivory silk sash with gold fringe over a belt of gold plates, pale gold plates over an ivory pleated skirt to mid-thigh.
4. BACK PIECE alone: a very long magnificent cloak of heavy ivory silk with a wide pale gold border and a deep collar of white fur, spotless, hanging straight down.

BOTTOM ROW, left to right, each limb hanging straight down, rounded at both ends:
5. UPPER ARM, shoulder to elbow: layered pale gold shoulder guard with an engraved rim over an ivory silk sleeve.
6. FOREARM with a CLOSED FIST, holding nothing: polished pale gold forearm guard, ivory leather glove, closed fist with one big dark jewel ring.
7. FOREARM with an OPEN hand: polished pale gold forearm guard, ivory leather glove, open hand with one big dark jewel ring.
8. THIGH, hip to knee: polished pale gold thigh plate over ivory cloth.
9. LOWER LEG with the foot pointing RIGHT: full polished pale gold greave with an engraved rim and armoured shoe.

LIGHT: soft even light from above, seen as through a long 100 mm lens at f/11 with everything sharp, warm brazier edge light (about 2700 K), deep umber shadows in the folds and in the engraving so the pale clothes keep their form; ivory, never pure white. PALETTE: #C9A765 pale gold, #D6C6A2 ivory, #6A5230 shadow gold, #B8825A skin.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: assembled full figure, extra, missing or duplicated pieces, pieces touching each other or cut by the edge, weapons, text, letters, numbers, arrows, boxes, grid lines, cast shadows, blood, likeness of any real actor, sword, helmet, crest, plume, old man, scars, dirt, red cloak, blue cloak, lion emblem, heraldry, fairy-tale prince, pure white, roman emperor, laurel wreath, modern or fantasy-game armour, giant shoulder pads, glowing eyes.
```

# Etapa de mercenario

## El héroe veterano

Ya en el juego.

### El héroe, diez años después (`veterano`)

Sustituye al héroe joven en los cuatro niveles de la etapa de mercenario. La primera imagen es él mismo, ya ensanchado, con un hueco para la capa.

Referencias:

1. [`ref-18-veterano`](referencias/ref-18-veterano.jpg)
2. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: Que sea él, con barba corta y sin canas. Nueve piezas sueltas, sin tocarse, y la capa roja entera. El faldellín, sin piel por encima del cinturón.

```text
Create a square 1:1 image: a cut-out puppet parts sheet for a 2D game character.

IMAGE 1 IS THE SAME MAN, TEN YEARS YOUNGER, AND ALSO THE TEMPLATE. Keep its layout exactly: 9 separate pieces, each one in the same position, at the same size, at the same angle and seen from the same side as in image 1. The new sheet will be animated with the same skeleton, so the pieces must line up. Keep his identity: the same face, the same blue eyes, the same skin and the same long black hair. Repaint every piece to show what ten years of war have done to him, and give him the new clothes described below. Do not return image 1 unchanged.

IMAGE 2 IS THE FINISHED GAME. Match its painting style only (dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush). Do not copy its people or its scenery.

THE CHARACTER NOW: a barbarian wanderer of an ancient age of swords, about thirty-five, once a thief and now a captain of mercenaries. Harder, heavier, calm and dangerous. Dense, real muscle, thicker neck, wider shoulders and deeper chest than in image 1: the body of a man who has worn armour and marched for years, not a bodybuilder. He should look like someone soldiers follow without being told to.

TOP ROW, left to right:
1. HEAD with neck, face in profile looking RIGHT: clearly the same man; a short, thick black beard cut close to the jaw, black hair a little longer and pushed back from the face so the eye is clear, weathered skin, one old thin scar across the cheekbone, a heavy steady brow, thick neck. No grey hair, no headband, no helmet.
2. TORSO only, from the base of the neck to the waist, NO arms, NO head: bare powerful chest and stomach crossed by several old pale scars, a broad worn dark leather war harness with two straps that cross at a plain round bronze disc on the breastbone.
3. HIPS and skirt only, NO legs, dressed up to its top edge, no bare skin at the waist: very wide dark leather belt with a heavy plain bronze buckle, over a mercenary's war skirt of thick brown leather strips with small bronze studs, and dark red wool showing under them, to mid-thigh.
4. BACK PIECE alone: a long heavy cloak of deep blood-red wool, dusty, frayed at the hem, with a narrow collar of dark fur and no embroidery, hanging straight down.

BOTTOM ROW, left to right, each limb hanging straight down, rounded at both ends:
5. UPPER ARM, shoulder to elbow: huge bare muscular arm with two old scars and one plain bronze arm-ring.
6. FOREARM with a CLOSED FIST, holding nothing: thick bare forearm, a wide dark leather bracer with worn steel strips, big scarred bare fist.
7. FOREARM with an OPEN hand: the same bracer, big scarred bare hand.
8. THIGH, hip to knee: massive bare thigh with one long old scar.
9. LOWER LEG with the foot pointing RIGHT: tall worn brown leather boot with a plain bronze-edged shin guard strapped over it.

LIGHT: soft even light from above, seen as through a long 100 mm lens at f/11 with everything sharp, thin warm copper edge light (about 2800 K). Skin and clothes must stay clearly lighter than pure black, so he reads against a dark background. PALETTE: #B8794F skin, #8A2A20 red, #5A4030 leather, #A98548 bronze.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: assembled full figure, extra, missing or duplicated pieces, pieces touching each other or cut by the edge, weapons, shield, text, letters, numbers, arrows, boxes, grid lines, cast shadows, blood, likeness of any real actor, a different man, old man, grey beard, long braided beard, crown, headband, full armour, breastplate, giant shoulder pads, clean shiny new clothes.
```

## La aldea

Ya en el juego.

### Mercenario de la Compañía del Lobo (`mercenario`)

El enemigo más común de la etapa: sale en los cuatro niveles.

Referencias:

1. [`ref-3-nueve-piezas-fuerte`](referencias/ref-3-nueve-piezas-fuerte.jpg)
2. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: Se le ve la cara entera bajo la piel de lobo.

```text
Create a square 1:1 image: a cut-out puppet parts sheet for a 2D game character.

IMAGE 1 IS THE TEMPLATE. Keep its layout exactly: 9 separate pieces, each one in the same position, at the same size, at the same angle and seen from the same side as in image 1. The new sheet will be animated with the same skeleton, so the pieces must line up. Repaint every piece as a DIFFERENT character; do not keep the face, clothes or colours of image 1.

IMAGE 2 IS THE FINISHED GAME. Match its painting style only (dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush). Do not copy its people or its scenery.

NEW CHARACTER: a hardened SELL-SWORD of a mercenary company that fights under the sign of the wolf, in a brutal ancient northern borderland: strong, about thirty-five, cold and professional, in worn grey iron and wolf fur.

TOP ROW, left to right:
1. HEAD with neck, face in profile looking RIGHT: hard square face, broken nose, short dark stubble, a smear of black war paint across the eyes, the pelt of a grey wolf worn over the crown so that the upper wolf snout makes a short visor and the fur falls behind the neck; the man's face is completely visible.
2. TORSO only, from the base of the neck to the waist, NO arms, NO head: dented grey iron breastplate over a dark quilted jacket, one leather strap across the chest.
3. HIPS and skirt only, NO legs, dressed up to its top edge, no bare skin at the waist: broad iron-studded belt, dark grey wool skirt with hanging leather strips to mid-thigh.
4. BACK PIECE alone: a rough mid-length cloak of grey wolf fur, hanging straight down.

BOTTOM ROW, left to right, each limb hanging straight down, rounded at both ends:
5. UPPER ARM, shoulder to elbow: dark quilted sleeve with one small plain iron shoulder plate.
6. FOREARM with a CLOSED FIST, holding nothing: scratched iron bracer, bare scarred fist.
7. FOREARM with an OPEN hand: scratched iron bracer, bare scarred hand.
8. THIGH, hip to knee: thick dark grey wool trousers.
9. LOWER LEG with the foot pointing RIGHT: worn leather boot with an iron shin plate.

LIGHT: soft even light from above, seen as through a long 100 mm lens at f/11 with everything sharp, thin cold steel-coloured edge light (about 6000 K). The clothes must stay clearly lighter than pure black, so they read against a dark background. PALETTE: #4C4F55, #6E4838, #AAB0B4, #2B2A2E.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: assembled full figure, extra, missing or duplicated pieces, pieces touching each other or cut by the edge, weapons, text, letters, numbers, arrows, boxes, grid lines, cast shadows, blood, likeness of any real actor, modern or fantasy-game armour, giant shoulder pads, glowing eyes, werewolf.
```

### Lobo de guerra (`lobo`)

Ataca en los cuatro niveles. La primera imagen es un boceto mío que solo marca dónde va cada pieza.

Referencias:

1. [`ref-11-lobo`](referencias/ref-11-lobo.jpg)
2. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: Ocho piezas: dos cabezas iguales, una con la boca cerrada y otra abierta. El cuerpo, sin patas ni cuello.

```text
Create a square 1:1 image: a cut-out puppet parts sheet of an ANIMAL for a 2D game.

IMAGE 1 IS THE TEMPLATE, a rough grey sketch. Keep its layout exactly: 8 separate pieces, each one in the same position, at the same size, at the same angle and seen from the same side. The pieces will be animated with a skeleton, so the joints must line up. Replace the crude grey shapes with real wolf anatomy and real fur; do not keep the thick black outlines or the flat grey.

IMAGE 2 IS THE FINISHED GAME. Match its painting style only (dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush). Do not copy its people or its scenery.

ANIMAL: a big lean WAR WOLF of the northern hills, seen in strict profile looking RIGHT: scarred, underfed, dangerous. Coarse charcoal-grey coat, paler grey throat and belly, a ragged ridge of longer fur along the back.

TOP ROW, left to right:
1. HEAD AND NECK with the mouth CLOSED, amber eye, one torn ear.
2. THE SAME HEAD AND NECK with the mouth OPEN in a snarl, wet dark gums, yellowish fangs. Same wolf, same size, same neck.
3. BUSHY TAIL, its root at the upper left, its tip at the lower right.

MIDDLE:
4. BODY only: deep chest on the RIGHT, lean belly, hindquarters on the LEFT. NO head, NO neck, NO legs, NO tail. Fur rounded and closed all around.

BOTTOM ROW, left to right, each leg piece vertical, rounded at the top:
5. FRONT LEG, shoulder to elbow.
6. FRONT LEG, elbow to paw, paw pointing RIGHT.
7. HIND LEG, thigh to knee.
8. HIND LEG, knee to paw, with the bent hock of a real wolf, paw pointing RIGHT.

LIGHT: soft even light from above, seen as through a long 100 mm lens at f/11 with everything sharp, thin cold edge light (about 6000 K) along the back, strong enough to read against a dark background. PALETTE: #2D2F35, #5A5C62, #A4ADB8, eye #E0A83C.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself. The outline of the fur is short and clean, with no long loose hairs over the magenta.

AVOID: a whole assembled wolf, extra, missing or duplicated legs, pieces touching each other or cut by the edge, collar, armour, cute or dog-like face, glowing eyes, werewolf, text, numbers, arrows, grid lines, cast shadows, blood.
```

### Incendiario (`incendiario`)

Corre hacia el granero con una antorcha.

Referencias:

1. [`ref-2-nueve-piezas-ligero`](referencias/ref-2-nueve-piezas-ligero.jpg)
2. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: Sin antorcha ni llamas: la antorcha ya la tengo de la lámina de armas.

```text
Create a square 1:1 image: a cut-out puppet parts sheet for a 2D game character.

IMAGE 1 IS THE TEMPLATE. Keep its layout exactly: 9 separate pieces, each one in the same position, at the same size, at the same angle and seen from the same side as in image 1. The new sheet will be animated with the same skeleton, so the pieces must line up. Repaint every piece as a DIFFERENT character; do not keep the face, clothes or colours of image 1.

IMAGE 2 IS THE FINISHED GAME. Match its painting style only (dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush). Do not copy its people or its scenery.

NEW CHARACTER: an ARSONIST who burns villages for a mercenary company in a brutal ancient northern borderland: thin, nervous, quick, blackened with soot, dressed in wet leather and rags against the heat.

TOP ROW, left to right:
1. HEAD with neck, face in profile looking RIGHT: thin sooty face, wide bright eyes, no eyebrows, an old burn scar on the cheek, a stained cloth tied over mouth and chin, a scorched brown leather hood.
2. TORSO only, from the base of the neck to the waist, NO arms, NO head: narrow chest in a scorched brown leather jerkin with small burnt holes, a strap with three little clay oil flasks.
3. HIPS and skirt only, NO legs, dressed up to its top edge, no bare skin at the waist: rope belt with hanging rags and a small pitch pot, ragged skirt to mid-thigh with a singed hem.
4. BACK PIECE alone: a short scorched brown cape with burnt, uneven lower edge, hanging straight down.

BOTTOM ROW, left to right, each limb hanging straight down, rounded at both ends:
5. UPPER ARM, shoulder to elbow: rolled dirty linen sleeve.
6. FOREARM with a CLOSED FIST, holding nothing: forearm bound with sooty rags, blackened bare fist.
7. FOREARM with an OPEN hand: forearm bound with sooty rags, blackened bare hand.
8. THIGH, hip to knee: patched brown trousers.
9. LOWER LEG with the foot pointing RIGHT: old soft boot bound with rags.

LIGHT: soft even light from above, seen as through a long 100 mm lens at f/11 with everything sharp, thin warm orange edge light (about 2200 K), as from a nearby fire. The clothes must stay clearly lighter than pure black, so they read against a dark background. PALETTE: #4A3A2C, #6A4A32, #8B8275, soot #2A2222.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: assembled full figure, extra, missing or duplicated pieces, pieces touching each other or cut by the edge, weapons, text, letters, numbers, arrows, boxes, grid lines, cast shadows, blood, likeness of any real actor, torch, flames, smoke, gas mask, goggles.
```

### Brenna la Loba (`brenna`)

Jefa de la aldea. Si la perdonas, puede luchar a tu lado.

Referencias:

1. [`ref-2-nueve-piezas-ligero`](referencias/ref-2-nueve-piezas-ligero.jpg)
2. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: Armadura cerrada y práctica. La cara, a la vista.

```text
Create a square 1:1 image: a cut-out puppet parts sheet for a 2D game character.

IMAGE 1 IS THE TEMPLATE. Keep its layout exactly: 9 separate pieces, each one in the same position, at the same size, at the same angle and seen from the same side as in image 1. The new sheet will be animated with the same skeleton, so the pieces must line up. Repaint every piece as a DIFFERENT character; do not keep the face, clothes or colours of image 1.

IMAGE 2 IS THE FINISHED GAME. Match its painting style only (dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush). Do not copy its people or its scenery.

NEW CHARACTER: the SHE-WOLF, a woman of about thirty-five, second in command of a mercenary company in a brutal ancient northern borderland: tall, lean, athletic, proud, the fastest sword of the company. A veteran soldier dressed for war, fully covered in practical armour.

TOP ROW, left to right:
1. HEAD with neck, face in profile looking RIGHT: strong angular weathered face, straight nose, pale grey eyes, a thin scar through one eyebrow, a line of black war paint across the eyes, ash-blond hair in a tight braid behind the neck, the pelt of a pale silver wolf worn over the crown like a hood; her face is completely visible.
2. TORSO only, from the base of the neck to the waist, NO arms, NO head: fine steel mail under a fitted dark blue-grey leather cuirass closed up to the neck, a silver wolf-tooth pin at the shoulder.
3. HIPS and skirt only, NO legs, dressed up to its top edge, no bare skin at the waist: narrow double sword belt, split skirt of mail and dark leather to mid-thigh over cloth.
4. BACK PIECE alone: a long cloak of pale silver wolf fur, hanging straight down.

BOTTOM ROW, left to right, each limb hanging straight down, rounded at both ends:
5. UPPER ARM, shoulder to elbow: mail sleeve with a slim steel shoulder plate.
6. FOREARM with a CLOSED FIST, holding nothing: slim steel bracer over dark leather, gloved fist.
7. FOREARM with an OPEN hand: slim steel bracer over dark leather, gloved open hand.
8. THIGH, hip to knee: dark blue-grey padded trousers.
9. LOWER LEG with the foot pointing RIGHT: tall slim riding boot with a steel knee guard.

LIGHT: soft even light from above, seen as through a long 100 mm lens at f/11 with everything sharp, thin cold silver edge light (about 6500 K). The clothes must stay clearly lighter than pure black, so they read against a dark background. PALETTE: #5D6068, #8A5C46, #C3C8CA, #3C3F47.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: assembled full figure, extra, missing or duplicated pieces, pieces touching each other or cut by the edge, weapons, text, letters, numbers, arrows, boxes, grid lines, cast shadows, blood, likeness of any real actor, bare midriff, cleavage, high heels, bikini armour, pin-up, modern or fantasy-game armour, giant shoulder pads, glowing eyes.
```

### Cielo de la frontera (`cielo-frontera`)

Cielo de la aldea y del puente.

Referencias:

1. [`ref-8-cielo`](referencias/ref-8-cielo.jpg)

Formato 21:9. Comprobar: Solo cielo. Más claro y dorado que el de la caravana.

```text
Create a wide 21:9 image: ONLY sky, a background painting for a 2D game.

IMAGE 1 IS THE STYLE. Match its dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush. Same scale of clouds and same visible brush strokes, but a different hour and a different mood.

SKY: a late autumn afternoon over a land at war. Heavy slate-grey storm clouds piled high at the top, torn open lower down by a wide band of dull harvest gold, with long veils of distant grey haze drifting across it. The lowest quarter is hazy amber. Grand, uneasy, still beautiful.

COMPOSITION: the clouds run in long horizontal bands across the whole width, no single focal point, the brightest area low and slightly left of centre. Shot as with a 35 mm lens at f/11, everything sharp.

LIGHT AND PALETTE: warm 3200 K glow low down against cold grey-blue shadow above. #3A3C4A, #8A7062, #BE683A, #EE9E4E, #FFE2A2 only in small touches.

AVOID: land, hills, horizon line, buildings, birds, sun disc, moon, stars, rain, lightning, flames, people, text, frame, pink candy colours.
```

### Campos y colinas (`campos`)

Lejanía de la aldea, por delante del cielo.

Referencias:

1. [`ref-15-lejania`](referencias/ref-15-lejania.jpg)
2. [`ref-8-cielo`](referencias/ref-8-cielo.jpg)

Formato 21:9. Comprobar: Todo lo de encima de las colinas, magenta liso.

```text
Create a wide 21:9 image: a scenery layer for a 2D side-scrolling game, seen strictly from the front.

IMAGE 1 IS THE LAYOUT: a layer of distant land with flat magenta above it. Paint a different, more fertile country. IMAGE 2 is only a second example of the technique. Match the dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush.

SCENE: a long line of low rolling farmland hills at harvest time in a northern borderland. Two or three overlapping ridges: the far ones hazy blue-grey with dark pine forest on the crests, the near one with a patchwork of ripe wheat strips, stubble, hedges and stone walls, one narrow muddy lane and, very small, three thatched roofs.

COMPOSITION: orthographic, like a very long 100 mm lens at f/11, no vanishing point. The skyline is gentle, between 35% and 55% of the image height, and at both edges it sits at 45%. The land fills everything below it down to the bottom edge. The left and right edges must end at the same height and with the same colours, so that the strip can be repeated side by side.

LIGHT: low autumn sun, about 3000 K, from behind and to the right: a thin golden line on the crests and on the wheat, the slopes in soft shadow.

PALETTE: #B27C54, #8C683C, #465046, #2C2622.

BACKGROUND: everything ABOVE the painted scene is one flat, uniform, solid magenta, exactly #FF00FF, like a chroma-key screen, with a clean painted edge: no clouds, no gradient, no haze, no glow over it. Never use magenta, pink or purple inside the painting.

AVOID: sky, clouds, sun, text, letters, frame, border, trees taller than the hills, castles, people, animals, green summer grass, modern fields.
```

### Granero, cabañas y trigo (`aldea`)

Piezas sueltas para montar la aldea. La primera es el granero que se defiende.

Referencias:

1. [`ref-14-piezas`](referencias/ref-14-piezas.jpg)

Formato 16:9. Comprobar: Seis piezas completas y separadas. El granero, con la puerta en el centro.

```text
Create a wide 16:9 image: a sheet of 6 separate scenery props for a 2D side-scrolling game.

IMAGE 1 IS THE STYLE AND THE KIND OF SHEET. Match its dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush, its strict side view and its wide empty gaps on flat magenta. Paint DIFFERENT props; do not repeat any object from image 1.

PROPS, a poor farming village of a northern borderland in autumn. Exactly 6, nothing touching anything else. All seen straight from the front at ground level, no perspective, standing on an invisible flat ground, and all at the same scale:

TOP ROW, left to right:
1. A big old BARN, the largest prop, one and a half times as wide and as tall as the huts: dark weathered planks, tall steep thatched roof, a wide open doorway in the exact middle showing sheaves of wheat stacked in the dark.
2. A low HUT of mud, stones and crooked beams, heavy thatched roof almost down to the ground, a small dark door and one tiny window.
3. A different, longer HUT with a sagging mossy thatched roof, a lean-to with stacked firewood and a drying rack.

BOTTOM ROW, left to right:
4. A dense clump of ripe standing WHEAT, waist-high to a man, three times as wide as it is tall.
5. A section of rough wattle FENCE between crooked posts, four times as wide as it is tall.
6. A two-wheeled HAY CART in profile, loaded high with sheaves, no animals.

LIGHT: late autumn afternoon, a warm 3000 K edge light from the right, cool brown shadows. Lens feel 100 mm, f/11, everything sharp. PALETTE: #94703C, #5C3C28, #CE9E54, #2A1D18.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: people, animals, flames, smoke, ground, grass under the props, sky, cast shadows on the background, extra or missing props, anything cut by the edge, text, numbers, boxes, chimneys with smoke, crops of other kinds, fantasy cottages, wheels cut off.
```

### Camino de la aldea (`suelo-aldea`)

Suelo de la aldea y de las dos orillas del puente.

Referencias:

1. [`ref-16-tierra`](referencias/ref-16-tierra.jpg)

Formato 21:9. Comprobar: Las rodadas van de lado a lado, no hacia el fondo.

```text
Create a wide 21:9 image: a ground texture for a 2D side-scrolling game, filling the whole picture from edge to edge.

IMAGE 1 IS THE STYLE AND THE VIEWPOINT. Match its dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush, and its low frontal view of the ground.

GROUND: the packed earth of a village lane in autumn: brown mud half dried, scattered straw and wheat chaff, small stones, short tufts of yellowing grass, shallow cart ruts running horizontally from the left edge to the right edge.

COMPOSITION: seen from the front and slightly above, rows parallel to the image, details a little smaller at the top edge and larger at the bottom edge. No vanishing point and no converging lines. Even light and even detail along the whole width, no single eye-catching object, so that the strip can be repeated side by side.

PALETTE: #6A4A34, #86603F, #2C1F1A, straw touches #C69254. Dark, muted, low contrast, because the characters walk on it.

AVOID: walls, horizon, sky, people, tracks of a single person, objects standing up, vignette, text, frame, cobblestones, big puddles, fallen leaves in bright colours.
```

## El puente

Ya en el juego.

### Soldado de la Corona (`soldado`)

El ejército del sur, en el puente y en la fortaleza.

Referencias:

1. [`ref-4-nueve-piezas-jefe`](referencias/ref-4-nueve-piezas-jefe.jpg)
2. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: Sin penacho y sin cruz ni escudo de armas en el pecho.

```text
Create a square 1:1 image: a cut-out puppet parts sheet for a 2D game character.

IMAGE 1 IS THE TEMPLATE. Keep its layout exactly: 9 separate pieces, each one in the same position, at the same size, at the same angle and seen from the same side as in image 1. The new sheet will be animated with the same skeleton, so the pieces must line up. Repaint every piece as a DIFFERENT character; do not keep the face, clothes or colours of image 1.

IMAGE 2 IS THE FINISHED GAME. Match its painting style only (dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush). Do not copy its people or its scenery.

NEW CHARACTER: a FOOT SOLDIER of a rich, disciplined southern kingdom, in an ancient age of swords: solid, tired, about thirty, in good steel and faded royal blue.

TOP ROW, left to right:
1. HEAD with neck, face in profile looking RIGHT: tired square clean-shaven face with short brown hair, plain steel helmet with a straight nose guard and a mail neck guard, NO crest, NO plume; the face is visible.
2. TORSO only, from the base of the neck to the waist, NO arms, NO head: mail shirt under a plain faded blue surcoat, with no emblem, a leather strap across the chest.
3. HIPS and skirt only, NO legs, dressed up to its top edge, no bare skin at the waist: broad leather belt, the blue surcoat continuing over mail to mid-thigh.
4. BACK PIECE alone: a mid-length faded blue wool cloak, hanging straight down.

BOTTOM ROW, left to right, each limb hanging straight down, rounded at both ends:
5. UPPER ARM, shoulder to elbow: mail sleeve with a plain steel shoulder plate.
6. FOREARM with a CLOSED FIST, holding nothing: steel forearm guard, brown leather glove, closed fist.
7. FOREARM with an OPEN hand: steel forearm guard, brown leather glove, open hand.
8. THIGH, hip to knee: brown padded trousers with a thigh guard of leather.
9. LOWER LEG with the foot pointing RIGHT: steel greave over a plain brown boot.

LIGHT: soft even light from above, seen as through a long 100 mm lens at f/11 with everything sharp, thin cold blue-grey edge light (about 6500 K). The clothes must stay clearly lighter than pure black, so they read against a dark background. PALETTE: #2F4D70, #343B45, #A3A89F, #6A4C38.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: assembled full figure, extra, missing or duplicated pieces, pieces touching each other or cut by the edge, weapons, text, letters, numbers, arrows, boxes, grid lines, cast shadows, blood, likeness of any real actor, spear, shield, heraldry, lion, cross, crusader, modern or fantasy-game armour, giant shoulder pads, glowing eyes.
```

### Hombre de los clanes (`clan`)

El otro bando del puente, y luchador del foso.

La sustituye `clan-vestido`, al principio de esta página.

Referencias:

1. [`ref-3-nueve-piezas-fuerte`](referencias/ref-3-nueve-piezas-fuerte.jpg)
2. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: Cabeza descubierta, sin casco ni cuernos.

```text
Create a square 1:1 image: a cut-out puppet parts sheet for a 2D game character.

IMAGE 1 IS THE TEMPLATE. Keep its layout exactly: 9 separate pieces, each one in the same position, at the same size, at the same angle and seen from the same side as in image 1. The new sheet will be animated with the same skeleton, so the pieces must line up. Repaint every piece as a DIFFERENT character; do not keep the face, clothes or colours of image 1.

IMAGE 2 IS THE FINISHED GAME. Match its painting style only (dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush). Do not copy its people or its scenery.

NEW CHARACTER: a WARRIOR of the wild northern hill clans, in an ancient age of swords: huge, sombre, silent, black-haired, grey-eyed, weather-beaten, dressed in hides and rough wool.

TOP ROW, left to right:
1. HEAD with neck, face in profile looking RIGHT: heavy-boned grim face, long wild black hair and a full black beard, pale grey eyes, one thin braid, a stripe of dull blue clay across the cheekbone, bare-headed.
2. TORSO only, from the base of the neck to the waist, NO arms, NO head: broad bare scarred chest crossed by two wide hide straps, a small bone amulet on a cord.
3. HIPS and skirt only, NO legs, dressed up to its top edge, no bare skin at the waist: wide hide belt with a rough iron buckle, kilt of coarse brown and rust checked wool to mid-thigh.
4. BACK PIECE alone: a short heavy cloak of brown bear fur, hanging straight down.

BOTTOM ROW, left to right, each limb hanging straight down, rounded at both ends:
5. UPPER ARM, shoulder to elbow: massive bare scarred arm with a plain bronze arm-ring.
6. FOREARM with a CLOSED FIST, holding nothing: forearm wrapped in hide and cord, big bare fist.
7. FOREARM with an OPEN hand: forearm wrapped in hide and cord, big bare hand.
8. THIGH, hip to knee: massive bare thigh.
9. LOWER LEG with the foot pointing RIGHT: shin wrapped in fur and cord over a soft hide shoe.

LIGHT: soft even light from above, seen as through a long 100 mm lens at f/11 with everything sharp, thin warm edge light (about 3000 K). PALETTE: #7C4A20, #4A3028, #4B3A2A, blue clay #4C5E6E.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: assembled full figure, extra, missing or duplicated pieces, pieces touching each other or cut by the edge, weapons, text, letters, numbers, arrows, boxes, grid lines, cast shadows, blood, likeness of any real actor, axe, horned helmet, viking helmet, kilt with bright tartan, bagpipes, full-body tattoos, orange hair.
```

### El caballero de bronce (`caballero`)

Campeón de la Corona, jefe del puente.

Referencias:

1. [`ref-4-nueve-piezas-jefe`](referencias/ref-4-nueve-piezas-jefe.jpg)
2. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: El penacho entero, sin cortar por arriba. Se le ve la cara.

```text
Create a square 1:1 image: a cut-out puppet parts sheet for a 2D game character.

IMAGE 1 IS THE TEMPLATE. Keep its layout exactly: 9 separate pieces, each one in the same position, at the same size, at the same angle and seen from the same side as in image 1. The new sheet will be animated with the same skeleton, so the pieces must line up. Repaint every piece as a DIFFERENT character; do not keep the face, clothes or colours of image 1.

IMAGE 2 IS THE FINISHED GAME. Match its painting style only (dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush). Do not copy its people or its scenery.

NEW CHARACTER: the BRONZE KNIGHT, champion of a rich southern kingdom in an ancient age of swords: very tall, broad, about forty-five, noble and implacable, in heavy old bronze-gilded plate over blue.

TOP ROW, left to right:
1. HEAD with neck, face in profile looking RIGHT: stern bearded face with a short trimmed grey-brown beard, seen through the open front of a heavy bronze helmet with cheek guards, a tall stiff crest of dark blue horsehair running front to back; the whole crest is inside the image.
2. TORSO only, from the base of the neck to the waist, NO arms, NO head: massive smooth bronze cuirass, dented and scratched, a plain raised ring in the centre, blue cloth at the neck.
3. HIPS and skirt only, NO legs, dressed up to its top edge, no bare skin at the waist: heavy bronze plates over a dark blue skirt to mid-thigh, broad belt with a round clasp.
4. BACK PIECE alone: a very long dark blue cloak with a thin worn gold border, hanging straight down.

BOTTOM ROW, left to right, each limb hanging straight down, rounded at both ends:
5. UPPER ARM, shoulder to elbow: large layered bronze shoulder guard over mail.
6. FOREARM with a CLOSED FIST, holding nothing: heavy bronze forearm guard, armoured closed fist.
7. FOREARM with an OPEN hand: heavy bronze forearm guard, armoured open hand.
8. THIGH, hip to knee: bronze thigh plate over blue cloth.
9. LOWER LEG with the foot pointing RIGHT: full bronze greave and armoured shoe.

LIGHT: soft even light from above, seen as through a long 100 mm lens at f/11 with everything sharp, thin warm gold edge light (about 3000 K). PALETTE: #7A5A2E, #D0A45E, #274A74, #2B2A2C.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: assembled full figure, extra, missing or duplicated pieces, pieces touching each other or cut by the edge, weapons, text, letters, numbers, arrows, boxes, grid lines, cast shadows, blood, likeness of any real actor, spear, shield, closed visor, heraldry, lion, roman legionary, shiny new gold, modern or fantasy-game armour, giant shoulder pads, glowing eyes.
```

### Murtagh, caudillo de los clanes (`murtagh`)

Jefe del puente cuando luchas por la Corona. La del juego es una edición de esta: «Murtagh, de claro», al final.

Referencias:

1. [`ref-3-nueve-piezas-fuerte`](referencias/ref-3-nueve-piezas-fuerte.jpg)
2. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: Que se note mayor y más ancho que el hombre de los clanes.

```text
Create a square 1:1 image: a cut-out puppet parts sheet for a 2D game character.

IMAGE 1 IS THE TEMPLATE. Keep its layout exactly: 9 separate pieces, each one in the same position, at the same size, at the same angle and seen from the same side as in image 1. The new sheet will be animated with the same skeleton, so the pieces must line up. Repaint every piece as a DIFFERENT character; do not keep the face, clothes or colours of image 1.

IMAGE 2 IS THE FINISHED GAME. Match its painting style only (dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush). Do not copy its people or its scenery.

NEW CHARACTER: the WAR CHIEF of the wild northern hill clans, in an ancient age of swords: a giant of about fifty-five, thick as an oak, grieving and furious, with the scars of thirty winters of war.

TOP ROW, left to right:
1. HEAD with neck, face in profile looking RIGHT: broad battered face, long black hair streaked with grey, a huge black beard with grey in it tied with two leather cords, pale grey eyes, a deep old scar from forehead to cheek, a plain iron band around the brow.
2. TORSO only, from the base of the neck to the waist, NO arms, NO head: enormous chest in a sleeveless ox-hide jerkin with sewn iron rings, a thick twisted bronze torque at the neck.
3. HIPS and skirt only, NO legs, dressed up to its top edge, no bare skin at the waist: very wide hide belt with a big bronze disc, heavy kilt of rust and brown checked wool to mid-thigh, a wolf tail hanging from it.
4. BACK PIECE alone: a long, very thick cloak of dark brown bear fur, hanging straight down.

BOTTOM ROW, left to right, each limb hanging straight down, rounded at both ends:
5. UPPER ARM, shoulder to elbow: enormous bare scarred arm with two bronze arm-rings.
6. FOREARM with a CLOSED FIST, holding nothing: wide iron-studded hide bracer, huge bare fist.
7. FOREARM with an OPEN hand: wide iron-studded hide bracer, huge bare hand.
8. THIGH, hip to knee: massive bare scarred thigh.
9. LOWER LEG with the foot pointing RIGHT: heavy fur legging bound with cords over a hide boot.

LIGHT: soft even light from above, seen as through a long 100 mm lens at f/11 with everything sharp, thin warm copper edge light (about 2800 K). PALETTE: #8A3F1A, #553629, #5A4632, #B8B0A0.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: assembled full figure, extra, missing or duplicated pieces, pieces touching each other or cut by the edge, weapons, text, letters, numbers, arrows, boxes, grid lines, cast shadows, blood, likeness of any real actor, axe, horned helmet, viking helmet, crown, orange hair, bright tartan.
```

### Tres escudos (`escudos`)

El del soldado, el del caballero y el que puede ganar el héroe.

Referencias:

1. [`ref-5-armas`](referencias/ref-5-armas.jpg)

Formato 16:9. Comprobar: Tres escudos sin dibujos, letras ni cruces.

```text
Create a wide 16:9 image: a sheet of 3 separate shields for a 2D game.

IMAGE 1 IS THE STYLE. Same dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush, same worn metal, same flat magenta background. Paint shields instead of weapons.

Exactly 3 shields in one row, wide empty gaps between them, each one standing upright, turned slightly to the RIGHT so that it looks like a narrow oval or a narrow rectangle about half as wide as it is tall, all at the same scale, seen from the front face:

1. An infantry shield: tall, slightly curved, rounded top, pointed lower end, wood covered in faded blue leather, plain steel rim, small steel boss, scratches and one axe cut. 70% of the image height.
2. A champion's shield: larger, oval, heavy old bronze with a dark blue band around it, a plain raised ring in the middle, deep dents. 85% of the image height.
3. A mercenary's big round shield: dark red-brown leather over planks, thick iron rim, iron boss, iron rivets, one arrow stump. 65% of the image height.

LIGHT: soft even light from above, thin warm edge light on the right (about 3000 K), seen as through a 100 mm lens at f/11, everything sharp. PALETTE: #2A4665, #7A5A2E, #D0A45E, #4A2A1A.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: heraldry, animals, crosses, letters, hands, arms, people, weapons, straps or back side visible, shields touching each other, extra shields, text, numbers, cast shadows, blood.
```

### Valle del río (`valle`)

Lejanía del puente, con el río por debajo.

Referencias:

1. [`ref-15-lejania`](referencias/ref-15-lejania.jpg)
2. [`ref-8-cielo`](referencias/ref-8-cielo.jpg)

Formato 21:9. Comprobar: El río va recto de lado a lado y ocupa la franja de abajo.

```text
Create a wide 21:9 image: a scenery layer for a 2D side-scrolling game, seen strictly from the front.

IMAGE 1 IS THE LAYOUT: a layer of distant land with flat magenta above it. Paint a different, colder country. IMAGE 2 is only a second example of the technique. Match the dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush.

SCENE: a wide northern river valley between two armies, in autumn. From bottom to top: the RIVER itself, broad, slow, grey-green, flowing horizontally from the left edge to the right edge and filling the lowest 30% of the image; a low far bank of stones and reeds; then cold hills with dark pine forest, grey cliffs and patches of thin mist; far behind, a hazy blue line of mountains.

COMPOSITION: orthographic, like a very long 100 mm lens at f/11, no vanishing point. The skyline is between 35% and 50% of the image height, and at both edges it sits at 45%. The river line is perfectly horizontal. The left and right edges must end at the same height and with the same colours, so that the strip can be repeated side by side.

LIGHT: cold overcast daylight, about 6000 K, with a weak warm touch from the right on the crests and soft pale reflections on the water.

PALETTE: #80807A, #54585C, #5F6A70, #2E3430, pale water touches #A89C8A.

BACKGROUND: everything ABOVE the painted scene is one flat, uniform, solid magenta, exactly #FF00FF, like a chroma-key screen, with a clean painted edge: no clouds, no gradient, no haze, no glow over it. Never use magenta, pink or purple inside the painting.

AVOID: sky, clouds, sun, text, letters, frame, border, bridge, boats, waterfalls, castles, people, animals, tropical colours.
```

### Pretil y pilares del puente (`pretil`)

La piedra del puente, por piezas.

Referencias:

1. [`ref-14-piezas`](referencias/ref-14-piezas.jpg)
2. [`ref-13-muro`](referencias/ref-13-muro.jpg)

Formato 16:9. Comprobar: El pretil largo tiene los extremos rectos. Las telas, lisas.

```text
Create a wide 16:9 image: a sheet of 4 separate pieces of an old stone bridge for a 2D side-scrolling game.

IMAGE 1 IS THE KIND OF SHEET: separate objects in strict front view on flat magenta, with wide empty gaps. IMAGE 2 SHOWS HOW TO PAINT THE STONE. Match their dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush. Do not repeat any object from either image.

PIECES of a huge ancient bridge of grey-brown stone, worn by centuries and by war. All seen straight from the front, no perspective:

TOP ROW, one piece alone:
1. A long, low PARAPET wall, 90% of the image width and 20% of the image height, made of two rows of big blocks with a flat coping on top, chipped and mossy. Its top and bottom are straight horizontal lines. Its left and right ends are cut perfectly vertical, so that copies can be placed side by side.

BOTTOM ROW, left to right:
2. A square stone PILLAR, 55% of the image height and a quarter as wide as it is tall, flat cap, a plain faded BLUE cloth hanging on its front.
3. The SAME pillar, same size and same stone, with a rough RUST-BROWN wool cloth hanging on its front.
4. A BROKEN stretch of the same parapet, twice as wide as it is tall, its top smashed, loose blocks at its foot.

LIGHT: cold overcast daylight, about 6000 K, with a weak warm edge from the right. Lens feel 100 mm, f/11, everything sharp. PALETTE: #807264, #4E4A4A, #2F4D70, #8A4A20.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: arches, water, road, sky, people, heraldry, emblems, symbols or letters on the cloths, statues, lamps, cast shadows on the background, extra pieces, text, numbers.
```

### Los dos campamentos (`ejercitos`)

Una orilla para cada bando.

Referencias:

1. [`ref-14-piezas`](referencias/ref-14-piezas.jpg)

Formato 16:9. Comprobar: Seis piezas: tres azules y tres de los clanes. Sin emblemas.

```text
Create a wide 16:9 image: a sheet of 6 separate scenery props for a 2D side-scrolling game.

IMAGE 1 IS THE STYLE AND THE KIND OF SHEET. Match its dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush, its strict side view and its wide empty gaps on flat magenta. Paint DIFFERENT props; do not repeat any object from image 1.

PROPS, the camps of two enemy armies on the banks of a river: a rich southern kingdom in blue, and wild hill clans in hides. Exactly 6, nothing touching anything else. All seen straight from the front at ground level, no perspective, standing on an invisible flat ground, and all at the same scale:

TOP ROW, left to right:
1. A tall southern army PAVILION, round, of faded blue and cream canvas, straight walls, conical roof, half-open dark entrance.
2. A small plain blue ridge TENT with a wooden rack beside it holding five spears.
3. A tall wooden POLE with a long plain blue banner hanging straight down, no emblem.

BOTTOM ROW, left to right:
4. A low clan SHELTER of brown hides and furs stretched over bent branches, open dark front, antlers over the entrance.
5. A crude clan STANDARD: a rough trunk with a rust-brown wool cloth, crossed bones and black horsehair.
6. A rough standing STONE as tall as a man and a half, mossy, with a few old spiral carvings and two leaning round wooden shields.

LIGHT: cold overcast daylight, about 5500 K, with a weak warm edge light from the right. Lens feel 100 mm, f/11, everything sharp. PALETTE: #3A5270, #C9B796, #6A4428, #2A2423.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: people, animals, flames, smoke, ground, grass under the props, sky, cast shadows on the background, extra or missing props, anything cut by the edge, text, numbers, boxes, heraldry, crosses, lions, tepee poles, viking ships, horned skulls.
```

## El foso

Ya en el juego.

### El simio gris (`simio`)

Jefe del foso. Usa la plantilla de ocho piezas.

Referencias:

1. [`ref-1-ocho-piezas`](referencias/ref-1-ocho-piezas.jpg)
2. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: Ocho piezas, sin ropa ni correas. Es un animal, no un hombre disfrazado.

```text
Create a square 1:1 image: a cut-out puppet parts sheet for a 2D game character.

IMAGE 1 IS THE TEMPLATE. Keep its layout exactly: 8 separate pieces, each one in the same position, at the same size, at the same angle and seen from the same side as in image 1. The new sheet will be animated with the same skeleton, so the pieces must line up. Repaint every piece as a DIFFERENT character; do not keep the face, clothes or colours of image 1.

IMAGE 2 IS THE FINISHED GAME. Match its painting style only (dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush). Do not copy its people or its scenery.

NEW CHARACTER: a gigantic GREY MAN-APE from forgotten northern mountains, as tall as a man and twice as heavy: a real, believable, ancient animal, scarred by years in a fighting pit, with sad intelligent eyes. No clothes at all.

TOP ROW, left to right:
1. HEAD with neck, face in profile looking RIGHT: huge ape head in profile, heavy brow, small deep amber eye, dark wrinkled leathery face, short muzzle with one lower fang showing, mouth closed, high crest of grey fur on the skull, thick furry neck.
2. TORSO only, from the base of the neck to the waist, NO arms, NO head: enormous barrel chest, dark bare leathery skin on the breast, thick shaggy silver-grey fur on the shoulders and sides, old scars, an iron collar with one broken link lying at the base of the neck.
3. HIPS and skirt only, NO legs: massive furry hips and lower belly covered by long shaggy grey fur down to mid-thigh, NO belt, NO cloth, nothing but fur.

BOTTOM ROW, left to right, each limb hanging straight down, rounded at both ends:
4. UPPER ARM, shoulder to elbow: enormous furry arm, much thicker than in image 1.
5. FOREARM with a CLOSED FIST, holding nothing: enormous furry forearm, huge dark leathery clenched fist.
6. FOREARM with an OPEN hand: enormous furry forearm, huge dark leathery open hand with thick fingers and blunt nails.
7. THIGH, hip to knee: very thick short furry thigh.
8. LOWER LEG with the foot pointing RIGHT: thick furry shin, broad bare dark ape foot.

The limbs are much thicker than in image 1 and fill the space around them without touching each other, but each joint stays in the same place. The outline of the fur is short and clean, with no long loose hairs over the magenta.

LIGHT: soft even light from above, seen as through a long 100 mm lens at f/11 with everything sharp, thin cold silver edge light (about 6500 K), strong enough to read against a dark background. PALETTE: #5A5B62, #3A3A40, #AEB4BE, skin #2E2828.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: assembled full figure, extra, missing or duplicated pieces, pieces touching each other or cut by the edge, weapons, text, letters, numbers, arrows, boxes, grid lines, cast shadows, blood, likeness of any real actor, clothes, belt, straps, bracers, boots, armour, human skin, human nose, cartoon gorilla, King Kong pose, genitals.
```

### Empalizada de la arena (`empalizada`)

El cerco del foso: esta pantalla no se desplaza.

Referencias:

1. [`ref-6-decorado`](referencias/ref-6-decorado.jpg)

Formato 21:9. Comprobar: La reja, justo en el centro. Los cuatro braseros, sin llama.

```text
Create a wide 21:9 image: a scenery layer for a 2D side-scrolling game, seen strictly from the front.

IMAGE 1 IS THE STYLE: same flat, frontal, stage-like view and same level of detail, but a completely different place. Match the dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush.

SCENE: the wall of a fighting pit dug in a war camp: a high PALISADE of thick sharpened tree trunks, side by side across the whole width, dark, splintered, held by two long horizontal beams with iron nails, with claw marks and old brown stains. In the exact centre, a low heavy GATE of the same height as a man and a half: a rough timber arch closed by thick rusty iron bars, black darkness behind them. Standing above the points of the stakes, four empty iron FIRE BASKETS on short posts: two on the left and two on the right, evenly spaced.

COMPOSITION: orthographic, like a very long 100 mm lens at f/11, no vanishing point. The points of the stakes form an even line at 45% of the image height, measured from the top. The palisade stands on a straight horizontal base line at 90% of the height; below it, only a plain strip of dark sand. The left and right edges must end at the same height and with the same colours, so that the strip can be repeated side by side.

LIGHT: torch light, about 2200 K, coming from above, warm on the points of the stakes and fading quickly into brown-black shadow near the ground. The lower third stays dark and quiet, because the characters fight in front of it.

PALETTE: #704A32, #523628, #241918, warm touches #EE9C5A.

BACKGROUND: everything ABOVE the painted scene is one flat, uniform, solid magenta, exactly #FF00FF, like a chroma-key screen, with a clean painted edge: no clouds, no gradient, no haze, no glow over it. Never use magenta, pink or purple inside the painting.

AVOID: sky, clouds, sun, text, letters, frame, border, people, spectators, animals, visible flames, smoke, ropes with skulls, fresh blood, castle walls.
```

### El público (`publico`)

Se asoma por detrás de la empalizada y se mece.

Referencias:

1. [`ref-6-decorado`](referencias/ref-6-decorado.jpg)

Formato 21:9. Comprobar: Muchas cabezas pequeñas, ninguna protagonista. Encima, magenta liso.

```text
Create a wide 21:9 image: a scenery layer for a 2D side-scrolling game, seen strictly from the front.

IMAGE 1 IS THE STYLE, only for the technique and the darkness; its place is not used. Match the dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush.

SCENE: a dense, rowdy CROWD watching a fight at night from rough wooden stands, seen from the pit: three rows of people, one above the other, packed shoulder to shoulder from the left edge to the right edge. Sell-swords, camp followers, merchants, hill men, hooded figures, men and women, some with a raised fist or a raised cup, some shouting. They look down towards the viewer. Painted loosely and broadly, as background figures: faces only suggested by two or three strokes, no portrait, nobody stands out. About forty heads in each row across the width.

COMPOSITION: orthographic, like a very long 100 mm lens at f/11, no vanishing point. The crowd fills the whole width and everything from the bottom edge up to 60% of the image height; the bottom edge cuts the lowest row at the chest. The heads of the top row form an uneven line at that height. The left and right edges must end at the same height and with the same colours, so that the strip can be repeated side by side.

LIGHT: torch light from below and in front, about 2200 K: warm orange on some faces and shoulders, everything else in deep brown-black shadow. Darker and less detailed than a foreground.

PALETTE: #3C2622, #96583A, #1D1417, small warm touches #D08A50.

BACKGROUND: everything ABOVE the painted scene is one flat, uniform, solid magenta, exactly #FF00FF, like a chroma-key screen, with a clean painted edge: no clouds, no gradient, no haze, no glow over it. Never use magenta, pink or purple inside the painting.

AVOID: sky, clouds, sun, text, letters, frame, border, modern clothes, big foreground figure, portraits, likeness of any real person, flags, visible flames, empty seats.
```

### Arena (`suelo-arena`)

Suelo del foso.

Referencias:

1. [`ref-16-tierra`](referencias/ref-16-tierra.jpg)

Formato 21:9. Comprobar: Arena pareja, sin rodadas ni un objeto que llame la atención.

```text
Create a wide 21:9 image: a ground texture for a 2D side-scrolling game, filling the whole picture from edge to edge.

IMAGE 1 IS THE STYLE AND THE VIEWPOINT. Match its dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush, and its low frontal view of the ground.

GROUND: the sand of a fighting pit at night: coarse ochre sand trampled by many feet, scuffs, shallow furrows, small stones, a few splinters, some faded brown stains, all spread evenly.

COMPOSITION: seen from the front and slightly above, rows parallel to the image, details a little smaller at the top edge and larger at the bottom edge. No vanishing point and no converging lines. Even light and even detail along the whole width, no single eye-catching object, so that the strip can be repeated side by side.

PALETTE: #8A6240, #54392A, #2A1B17, light touches #CE965E. Dark, muted, low contrast, because the characters walk on it.

AVOID: walls, horizon, sky, people, tracks of a single person, objects standing up, vignette, text, frame, grass, wheel ruts, cobblestones, red blood, bones, weapons.
```

## La fortaleza

Ya en el juego.

### El general Ulmar (`ulmar`)

Jefe final de la etapa.

Referencias:

1. [`ref-4-nueve-piezas-jefe`](referencias/ref-4-nueve-piezas-jefe.jpg)
2. [`ref-9-juego`](referencias/ref-9-juego.jpg)

Formato 1:1. Comprobar: Las orejas del yelmo enteras. Se le ve la cara. El hierro se distingue del negro.

```text
Create a square 1:1 image: a cut-out puppet parts sheet for a 2D game character.

IMAGE 1 IS THE TEMPLATE. Keep its layout exactly: 9 separate pieces, each one in the same position, at the same size, at the same angle and seen from the same side as in image 1. The new sheet will be animated with the same skeleton, so the pieces must line up. Repaint every piece as a DIFFERENT character; do not keep the face, clothes or colours of image 1.

IMAGE 2 IS THE FINISHED GAME. Match its painting style only (dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush). Do not copy its people or its scenery.

NEW CHARACTER: the GENERAL of a mercenary company that fights under the sign of the wolf, in a brutal ancient northern borderland: enormous, about fifty, ruthless, silent, in black iron and dark crimson. He should look like the last man anyone sees.

TOP ROW, left to right:
1. HEAD with neck, face in profile looking RIGHT: a black iron helmet forged like the head of a wolf, two pointed iron ears, its upper jaw with iron fangs coming down over the brow like a visor; under it a pale hard scarred face with a cropped grey beard and cold light eyes, clearly visible; the ears are whole and inside the image.
2. TORSO only, from the base of the neck to the waist, NO arms, NO head: massive black iron cuirass with hammer marks and deep scratches, edges of dull worn steel, a thick crimson cloth at the neck.
3. HIPS and skirt only, NO legs, dressed up to its top edge, no bare skin at the waist: broad black belt with a plain iron clasp, heavy iron plates over a dark crimson skirt to mid-thigh.
4. BACK PIECE alone: a very long heavy dark crimson cloak with a collar of black wolf fur and a torn hem, hanging straight down.

BOTTOM ROW, left to right, each limb hanging straight down, rounded at both ends:
5. UPPER ARM, shoulder to elbow: large layered black iron shoulder guard with worn steel edges.
6. FOREARM with a CLOSED FIST, holding nothing: heavy black iron forearm guard, armoured closed fist.
7. FOREARM with an OPEN hand: heavy black iron forearm guard, armoured open hand.
8. THIGH, hip to knee: black iron thigh plate over crimson cloth.
9. LOWER LEG with the foot pointing RIGHT: full black iron greave and armoured boot.

LIGHT: soft even light from above, seen as through a long 100 mm lens at f/11 with everything sharp, warm ember edge light (about 2500 K) on every black iron edge. The clothes must stay clearly lighter than pure black, so they read against a dark background. PALETTE: #3A383F, #7C1B18, #B0A392, #D99A6A.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: assembled full figure, extra, missing or duplicated pieces, pieces touching each other or cut by the edge, weapons, text, letters, numbers, arrows, boxes, grid lines, cast shadows, blood, likeness of any real actor, sword, closed visor, spikes everywhere, demon, skulls, modern or fantasy-game armour, giant shoulder pads, glowing eyes.
```

### La fortaleza a lo lejos (`castillo`)

Se acerca según avanzas por el campo de asedio.

Referencias:

1. [`ref-6-decorado`](referencias/ref-6-decorado.jpg)

Formato 16:9. Comprobar: La peña llega cortada recta hasta el borde de abajo.

```text
Create a wide 16:9 image: one single distant building for a 2D side-scrolling game, cut out on a flat background.

IMAGE 1 IS THE STYLE. Match its dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush. A completely different place.

SUBJECT: a grim old border FORTRESS on a bare rocky crag, seen from the plain, far away and slightly from below. Thick rough walls of dark stone, four heavy square towers of different heights and one taller central keep, plain broken battlements, narrow slits, a few of them with a tiny warm light. No roofs with points. Scars of old sieges. It has never been taken.

COMPOSITION: the fortress and its crag are centred, 75% of the image width and 80% of the image height. The crag widens downwards and is cut straight by the bottom edge of the image. Free magenta at the left, at the right and above. 100 mm lens feel, f/11.

LIGHT: storm at dusk: cold dim light, about 6000 K, on the left faces, and a thin dying ember line, about 2200 K, on the right edges. Hazy and low in contrast, because it is far away. PALETTE: #4C4344, #2A262C, #8A5A42, tiny lights #FFB45C.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: sky, clouds, rain, lightning, hills around it, trees, people, flags with emblems, fairy-tale castle, pointed blue roofs, dragons, skull shapes, text, frame.
```

### Campamento de asedio (`asedio`)

Lo que hay delante de la muralla.

Referencias:

1. [`ref-14-piezas`](referencias/ref-14-piezas.jpg)

Formato 16:9. Comprobar: Seis piezas. El brasero, sin llama; las estacas apuntan a la derecha.

```text
Create a wide 16:9 image: a sheet of 6 separate scenery props for a 2D side-scrolling game.

IMAGE 1 IS THE STYLE AND THE KIND OF SHEET. Match its dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush, its strict side view and its wide empty gaps on flat magenta. Paint DIFFERENT props; do not repeat any object from image 1.

PROPS, the siege camp of a mercenary company that fights under the sign of the wolf, muddy and wet. Exactly 6, nothing touching anything else. All seen straight from the front at ground level, no perspective, standing on an invisible flat ground, and all at the same scale:

TOP ROW, left to right:
1. A large dark red-brown campaign TENT with sagging wet canvas, a grey wolf pelt nailed over the half-open dark entrance.
2. A CATAPULT in profile, heavy timber, ropes and iron, its long arm lowered, a few round stones beside it.
3. A supply WAGON in profile, loaded with scaling ladders, bundles of arrows and barrels, no horses.

BOTTOM ROW, left to right:
4. A row of five sharpened STAKES planted at an angle in a low bank of mud, all pointing up and to the RIGHT.
5. A tall battle STANDARD: a pole with a wolf skull on top and a long torn dark crimson cloth, no drawing on it.
6. A tall iron FIRE BASKET on three legs, full of charred logs, NO flame.

LIGHT: storm at dusk: dim cold light with a weak warm 2200 K edge light from the right, wet surfaces. Lens feel 100 mm, f/11, everything sharp. PALETTE: #4A2A26, #5B1313, #54402E, #1C1517.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: people, animals, flames, smoke, ground, grass under the props, sky, cast shadows on the background, extra or missing props, anything cut by the edge, text, numbers, boxes, cannons, gunpowder, trebuchet as big as a house, wheels cut off.
```

### El portón (`porton`)

La puerta que hay que tirar, entera y a medio romper.

Referencias:

1. [`ref-14-piezas`](referencias/ref-14-piezas.jpg)
2. [`ref-13-muro`](referencias/ref-13-muro.jpg)

Formato 16:9. Comprobar: Las dos puertas, del mismo tamaño y con los hierros en el mismo sitio.

```text
Create a wide 16:9 image: a sheet of 4 separate pieces of a fortress gate for a 2D side-scrolling game.

IMAGE 1 IS THE KIND OF SHEET: separate objects in strict front view on flat magenta, with wide empty gaps. IMAGE 2 SHOWS HOW TO PAINT STONE AND IRON. Match their dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush. Do not repeat any object from either image.

PIECES, in one row, left to right, all seen perfectly flat from the front, with no perspective, their feet on the same line:

1. A huge GATE DOOR, closed and whole: one flat rectangle, exactly twice as tall as it is wide, 80% of the image height. Thick vertical oak planks almost black with age, three broad horizontal iron bands, big square nails. Its four sides are perfectly straight.
2. THE SAME DOOR, same size, same planks and same iron bands in the same places, now BATTERED: long cracks, splintered holes with darkness behind, one iron band bent and half torn off. Its outer rectangle is still complete.
3. A square stone GATE POST of big rough dark blocks with a flat cap, as tall as the doors and a third as wide as a door.
4. A low heap of BROKEN PLANKS and twisted iron, 20% of the image height.

LIGHT: storm at dusk, dim, with a warm 2200 K edge light from the left. Lens feel 100 mm, f/11, everything sharp. PALETTE: #4A3022, #26242A, #6A4436, #17131A.

BACKGROUND: one flat, uniform, solid magenta, exactly #FF00FF, from edge to edge, like a chroma-key screen: no texture, no gradient, no shadow, no glow, no halo. Never use magenta, pink or purple inside the painting itself.

AVOID: arch, hinges sticking out, door handle, rings, wall around the door, perspective, open door, light behind the holes, people, weapons, text, numbers, cast shadows on the background.
```

### Patio de la fortaleza (`patio`)

Lo que se ve al cruzar el portón.

Referencias:

1. [`ref-13-muro`](referencias/ref-13-muro.jpg)
2. [`ref-6-decorado`](referencias/ref-6-decorado.jpg)

Formato 21:9. Comprobar: Media columna igual en cada borde. Un solo estandarte, en el centro.

```text
Create a wide 21:9 image: a scenery strip for a 2D side-scrolling game, seen strictly from the front.

IMAGE 1 IS THE STYLE. Match its dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush. Same flat, frontal, stage-like view and same level of detail, but a completely different place. Take from image 1 only the scale, the flat view and the half column at each edge. Image 2 is a second example of the technique.

PLACE: the inner courtyard wall of a grim border fortress held by a mercenary company that fights under the sign of the wolf: huge rough blocks of dark grey stone, rain-stained, soot, iron. It must feel like a military building of the north, not like the dungeon in image 1.

COMPOSITION: orthographic, like a very long 100 mm lens at f/11, no vanishing point, no ceiling visible, no side walls. The wall runs parallel to the picture across the whole width and fills it to the top edge. A straight horizontal base line sits at 90% of the height; below it, only a plain strip of dark floor. A standing man would be one third of the image height. The left and right edges each cut exactly through the middle of an identical plain round column, the same height and colour on both sides, so that several strips placed side by side join into whole columns.

FROM LEFT TO RIGHT between the two half columns:
- Left: a low wide arch, 50% of the image height, closed by a heavy iron-bound wooden door, with stacked shields and spears beside it.
- Centre: a tall plain dark crimson banner hanging straight down, 55% of the image height, with a simple pale wolf head painted on it by hand; on each side of it, an empty iron torch bracket at two thirds of the height.
- Right: an open dark arch, 50% of the image height, with the first steps of a stone stair going up inside.

LIGHT: night storm: dim cold light from above, with a soft warm pool of about 2200 K on the stone around the two brackets; everything else falls into blue-black shadow. The lower third stays dark and quiet, because the characters fight in front of it.

PALETTE: #1A181E, #524642, #665448, crimson #5F1614.

AVOID: people, animals, monsters, visible flames, sky, windows, perspective lines, strong focal point, text, letters, frame, border, chains, prison bars, skeletons, coats of arms with shields, readable writing.
```

### La torre del general (`patio-2`)

Final de la fortaleza, donde espera Ulmar.

Referencias:

1. la lámina `patio`, ya generada
2. [`ref-6-decorado`](referencias/ref-6-decorado.jpg)

Formato 21:9. Comprobar: La misma piedra y las mismas columnas que el patio.

```text
Create a wide 21:9 image: a scenery strip for a 2D side-scrolling game, seen strictly from the front.

IMAGE 1 IS THE STYLE. Match its dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush. Same flat, frontal, stage-like view and same level of detail, but a completely different place. It must look like the same building as image 1, painted the same day: same stone, same columns at the edges, same light. Image 2 is only a second example of the technique.

PLACE: the foot of the central keep of the same fortress, where the general waits: the same stone, heavier and more solemn.

COMPOSITION: orthographic, like a very long 100 mm lens at f/11, no vanishing point, no ceiling visible, no side walls. The wall runs parallel to the picture across the whole width and fills it to the top edge. A straight horizontal base line sits at 90% of the height; below it, only a plain strip of dark floor. A standing man would be one third of the image height. The left and right edges each cut exactly through the middle of an identical plain round column, the same height and colour on both sides, so that several strips placed side by side join into whole columns.

FROM LEFT TO RIGHT between the two half columns:
- Left: a tall dark crimson banner with a simple pale wolf head painted by hand, and under it a rack of captured weapons.
- Centre: a great double door of black iron-bound oak, closed, 60% of the image height, in a deep stone frame, with an enormous old wolf skull fixed above it; on each side of the frame, an empty iron torch bracket.
- Right: the same crimson banner, and under it a heavy campaign table with a map, a candle stump and an iron cup.

LIGHT: night storm: dim cold light from above, a soft warm pool of about 2200 K on the stone around the door; the rest in blue-black shadow. The lower third stays dark and quiet, because the characters fight in front of it.

PALETTE: #1A181E, #524642, #665448, crimson #5F1614.

AVOID: people, animals, monsters, visible flames, sky, windows, perspective lines, strong focal point, text, letters, frame, border, throne, chains, human skulls, coats of arms with shields, readable writing.
```

## El mapa de la frontera

Ya en el juego.

### Mapa de la frontera (`mapa-frontera`)

La pantalla donde se elige incursión en esta etapa.

Referencias:

1. [`ref-12-mapa-frontera`](referencias/ref-12-mapa-frontera.jpg)
2. [`ref-17-mapa-pintado`](referencias/ref-17-mapa-pintado.jpg)

Formato 16:9. Comprobar: Cada lugar, donde está en el boceto: sobre ellos van los botones.

```text
Create a wide 16:9 image: the illustrated map screen of a 2D sword-and-sorcery game.

IMAGE 1 IS THE LAYOUT, a rough sketch. Keep every place exactly where it is, at the same size: the fortress on its crag at the top, in the centre, the village and its wheat fields at the far left, the three-arched stone bridge between them, the river that comes down from the crag, passes under the bridge and leaves through the bottom edge, the round fighting pit at the lower left, and the roads that join them. Repaint everything; do not keep its flat style.

IMAGE 2 IS THE STYLE: the map of the previous chapter, already finished. The new one must look painted by the same hand on the same day. Match its dark classical oil technique: visible loaded brushwork, umber shadows, muted earthy colour, like a 1970s pulp paperback cover. Not photographic, not 3D, not smooth digital airbrush. Do not copy its places.

SCENE: a cold northern borderland at war, at dusk, seen from a hill, under a huge storm sky with a torn band of ember light near the horizon.
- THE FORTRESS: grim, old, dark stone, heavy square towers, plain broken battlements, a few tiny warm lights. It dominates the picture.
- THE VILLAGE: five or six low thatched huts and one bigger barn beside strips of ripe wheat.
- THE BRIDGE: ancient grey stone, three arches. On its left bank a few tiny blue army tents; on its right bank a few tiny brown hide tents.
- THE PIT: a ring of sharpened stakes around a floor of pale sand, with rough wooden stands.
- THE ROADS: pale dirt.
- THE REST: bare hills, pine woods, mist in the hollows.
Keep the right third of the image, the lower right corner and the sky quiet and dark: buttons go there.

LIGHT: dusk, cold blue-grey from above, small warm 2200 K lights below. Lens feel 50 mm, f/11, everything sharp. PALETTE: #20222C, #4A3A34, #8C683C, #C07C50, water #6F7B80.

AVOID: fairy-tale castle, pointed blue roofs, big flames, people, text, labels, place names, compass, parchment, borders, frame.
```

# Etapa de ladrón

## La caravana

Ya en el juego.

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

Ya en el juego.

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

Ya en el juego.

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

Ya en el juego.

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

## Segunda tanda: caras, cuadros y cielos

Hechas como ediciones de láminas del juego, a 2K.

### Murtagh, de claro (`murtagh`)

Con pieles oscuras y melena negra se confundía con el héroe. Sustituye a la lámina de arriba.

Referencias: la propia lámina de Murtagh.

Formato 1:1. Comprobar: que cada pieza siga en su sitio.

```text
Edit this cut-out puppet parts sheet. Keep the exact layout: the same 9 separate pieces, each at the same position, size, angle and outline, same dark classical oil painting style with visible brushwork, same flat magenta #FF00FF background. Only recolour and re-dress the character, a huge old war chief of the northern hill clans:
- HEAD: long mane and big braided beard become faded copper red streaked with grey, bone beads instead of cords. Two broad diagonal stripes of pale blue woad war paint across the cheek and brow. Same face, same headband.
- TORSO: the dark leather breastplate becomes a thick sleeveless vest of pale cream and light grey wolf fur, with the same diagonal leather strap across it and the same bronze torque.
- HIPS: same belt and disc, the kilt becomes pale grey-green wool trimmed with light fur.
- CLOAK: pale cream and light grey wolf fur, long and thick.
- UPPER ARM: same bare arm and bronze rings, with two bands of blue woad paint on the shoulder.
- FOREARMS and hands: same bracers but light tan hide with pale fur cuffs.
- THIGH: same bare thigh, unchanged.
- LOWER LEG: same boot, with pale cream fur legging.
No weapons, no text, no extra pieces, no pink or purple in the painting, no shadows on the background.
```

### Caras de dolor y de furia (`caras-1` a `caras-5`)

Cada cabeza del juego, dos veces: arriba con dolor, abajo con furia. `tools/arte.py` las reúne en `caras`. Este es el texto común; en cada hoja cambia el número de cabezas y la línea de las rarezas (la máscara, la cobra, las pieles de lobo y el simio no cambian; el muerto no tiene párpados).

Referencias: una hoja con las cabezas de siempre, cada una repetida arriba y abajo sobre magenta.

Formato 16:9. Comprobar: que la silueta no se mueva y que la cara se lea en pequeño.

```text
Edit this sheet of 10 character heads: 5 characters, each shown twice (top row and bottom row). Keep every head at exactly the same position, size, angle and outline, the same helmet, plume, headband, hair, beards, scars, clothes and colours, the same oil painting style and the same flat magenta #FF00FF background. Change ONLY the facial expression.
- TOP ROW, all 5: PAIN. Just struck hard: eyes squeezed shut, brow crumpled, teeth clenched and bared in a grimace.
- BOTTOM ROW, all 5: FURY. Roaring battle cry: mouth wide open showing teeth, eyes wide and blazing, brows pulled down hard, nose wrinkled.
The withered undead in the second column has no eyelids: in the top row its green eyes go dim and its jaw is twisted to one side, in the bottom row its jaw hangs wide open and its green eyes burn bright.
The expressions must be strong and readable at small size. No blood, no text, no extra heads.
```

### Llegada a Zamora (`cuadro-llegada`)

Abre la etapa de ladrón.

Referencias: las tres edades del héroe y el mapa de Zamora.

Formato 16:9. Comprobar: que el tercio de abajo aguante el texto encima.

```text
Paint a wide story illustration for a sword-and-sorcery game, in the same dark classical oil technique as the images: visible loaded brushwork, deep umber shadows, like a 1970s pulp paperback cover. One single scene, no panels.
SUBJECT: only the LEFTMOST young warrior of image 1 (black square-cut mane, bare torso with one diagonal strap, ragged brown loincloth, boots, old sword). He is seen from behind, three-quarter back view, standing on a rocky rise in the right third of the picture, a small bundle on his shoulder, sword at his side, looking at the city.
PLACE: the walled desert city of image 2 below him at nightfall, hundreds of lit windows, and the tall pale cylindrical tower with a jewelled rim rising in the left-centre against a stormy blue sky with a last orange streak at the horizon.
MOOD: arrival, ambition, a poor man before a rich city. Cold blue dusk, warm small lights.
COMPOSITION: low horizon, everything important in the upper two thirds; the bottom third is dark empty rock and shadow. No text, no logo, no frame, no other people nearby, no likeness of any real actor.
```

### Mercenario (`cuadro-mercenario`)

Abre la etapa de mercenario.

Referencias: las tres edades del héroe y el cielo de la frontera.

Formato 16:9. Comprobar: que el tercio de abajo aguante el texto encima.

```text
Paint a wide story illustration for a sword-and-sorcery game, in the same dark classical oil technique as the images: visible loaded brushwork, deep umber shadows, like a 1970s pulp paperback cover. One single scene, no panels.
SUBJECT: only the MIDDLE warrior of image 1 (bearded, black hair tied back, leather harness with bronze disc, studded leather skirt, red cape, round red wooden shield with iron rim, sword). He walks toward the viewer in the right-centre, shield on his arm, sword resting on his shoulder, tired and hard, ahead of a long column of weary mercenaries with spears and plain torn banners that fades into the mist behind him.
PLACE: a muddy frontier road through bare hills, crows, a burnt farm far away on the left with a thin line of smoke.
MOOD: ten years of war sold by the day. Cold grey dawn, pale mist, one weak band of yellow light on the horizon.
COMPOSITION: figures in the upper two thirds; the bottom third is dark mud and shadow. No text, no logo, no emblem on the banners, no frame, no likeness of any real actor.
```

### La corona (`cuadro-corona`)

Abre la etapa de rey.

Referencias: las tres edades del héroe y la sala del trono.

Formato 16:9. Comprobar: que el tercio de abajo aguante el texto encima.

```text
Paint a wide story illustration for a sword-and-sorcery game, in the same dark classical oil technique as the images: visible loaded brushwork, deep umber shadows, like a 1970s pulp paperback cover. One single scene, no panels.
SUBJECT: only the RIGHTMOST warrior of image 1 (bearded, black mane, thin gold band, steel breastplate with a gold lion disc, red cape, studded leather skirt). He stands on the steps before the throne in the right-centre, front three-quarter view, holding a heavy gold crown in both hands and looking down at it, wary, not triumphant. He has not put it on. His sword leans against the throne.
PLACE: the throne room of image 2, seen wide: stone walls, tall bronze braziers, long banners with a gold lion. On the left, in shadow, a crowd of nobles and soldiers seen from behind, kneeling.
MOOD: the weight of the crown. One shaft of golden light from a high window falls on him, the rest is deep red-brown gloom.
COMPOSITION: important things in the upper two thirds; the bottom third is dark steps and shadow. No text, no logo, no frame, no likeness of any real actor.
```

### El final (`cuadro-final`)

Cierra la historia.

Referencias: las tres edades del héroe.

Formato 16:9. Comprobar: que el tercio de abajo aguante el texto encima.

```text
Paint a wide story illustration for a sword-and-sorcery game, in the same dark classical oil technique as the image: visible loaded brushwork, deep umber shadows, like a 1970s pulp paperback cover. One single scene, no panels.
SUBJECT: the RIGHTMOST warrior of image 1 grown old: grey in the black mane and beard, gold crown on his head, red cape over his shoulders. He stands alone at night on a high palace terrace in the right third, side view facing left, one hand on the stone balustrade, the other holding a notched old plain sword, looking at the horizon.
PLACE: below, the sleeping towers and roofs of a great western city in blue moonlight; far away, bare mountains under a huge starry sky. Behind him, a doorway with warm candle light.
MOOD: nostalgia, he would trade the crown for the open road. Cold blue night against a small warm light on his back.
COMPOSITION: wide empty sky on the left; the bottom third is dark stone and shadow. No text, no logo, no frame, no other people, no likeness of any real actor.
```

### Portada (`portada`)

Detrás del título: la mitad izquierda, oscura y vacía.

Referencias: las tres edades del héroe y el mapa de Zamora.

Formato 16:9. Comprobar: que el título se lea sobre la mitad izquierda.

```text
Paint the wide cover illustration of a sword-and-sorcery game, in the same dark classical oil technique as the images: visible loaded brushwork, deep umber shadows, like a 1970s pulp paperback cover. One single scene, no panels.
SUBJECT: only the LEFTMOST young warrior of image 1 (black square-cut mane, bare torso with one diagonal strap, ragged brown loincloth, boots, long straight sword). He crouches on the edge of a clay rooftop in the right third of the picture, large, front three-quarter view, sword drawn low and ready, hair blown by the wind, staring down to the left like a hunting panther.
PLACE: flat rooftops of the old desert city of image 2 in a night storm; behind him the immense pale cylindrical tower with a jewelled rim, glowing faintly, and a lightning bolt splitting blue-black clouds.
MOOD: danger and appetite. Cold blue storm light, warm orange lamplight from below on his skin.
COMPOSITION: the whole LEFT HALF is quiet and very dark, only dim rooftops and cloud, so that a title can go over it. No text, no letters, no logo, no frame, no other people, no likeness of any real actor.
```

### Cielo del alba (`cielo-alba`)

El amanecer frío del puente; teñido de oro, también la tarde de la aldea.

Referencias: `cielo-frontera`.

Formato 16:9. Comprobar: que no haya tierra ni sol.

```text
Paint a new sky backdrop for a 2D game in exactly the same oil painting style and brushwork as this image. ONLY SKY, no land, no horizon line, no trees, no birds, no sun disc. A cold early dawn over a river: layered pale blue-grey and slate mist clouds, soft and horizontal, a faint silver and very pale yellow glow low in the picture, darker blue-grey at the top. No orange, no red, no brown. Even detail from edge to edge. No text, no frame.
```

### Cielo enfermo (`cielo-enfermo`)

El de la llanura de Shamu.

Referencias: `cielo-frontera`.

Formato 16:9. Comprobar: que no haya tierra ni rayos.

```text
Paint a new sky backdrop for a 2D game in exactly the same oil painting style and brushwork as this image. ONLY SKY, no land, no horizon line, no trees, no birds, no sun disc. A sky sick with sorcery over a battlefield: heavy churning clouds in bruised olive green and dirty black-green, torn open in long gaps that glow a poisonous sulphur yellow-green, brightest low in the picture, darkest at the top. No orange, no red, no blue. Even detail from edge to edge. No text, no frame, no lightning.
```

## La intro

Siete cuadros a 2K para la intro, más la portada, que ya estaba. La cámara se mueve por dentro de cada uno: por eso todos piden tres planos separados, uno muy cerca, otro en medio y otro lejos, y nada importante en el quinto de abajo, que lo tapa la franja del texto.
A cada cuadro le acompaña su mapa de profundidad (`intro-<nombre>-fondo.png`), sacado del propio cuadro con [Depth Anything V2](https://fal.ai/models/fal-ai/image-preprocessors/depth-anything/v2): lo claro está cerca. Sin él, el cuadro se ve igual, pero plano.

Cada plano cobra vida con un clip de [Mischief 2](https://fal.ai/models/tbc/mischief/mischief-2/image-to-video), de 5 s y sin sonido, que sale del propio cuadro (el de la portada, además, acaba en ella para que el nombre salga encima sin salto).
Todos piden lo mismo: que el primer fotograma sea el cuadro tal cual, un solo gesto, una sola idea de cámara y que la pincelada se vea en todo momento. No admite golpes ni heridas: el mercenario ruge, no pega. La cámara tiende a acercarse más de lo que se le pide: a la batalla y a la bajada se les corta el final.
Después se pasan a cámara lenta hasta lo que dura su plano (`ffmpeg`, `minterpolate`), a 1280×720, y van en `public/intro/<nombre>.mp4`.

### La ola (`intro-mar`)

«Antes de los reyes que recuerdas, hubo otros.»

Referencias: una hoja con la portada y tres cuadros de la historia, para el estilo.

Formato 16:9. Comprobar: que los tres planos se distingan.

```text
The image shows four paintings from a sword-and-sorcery game; use it only as a style reference. Paint ONE new wide scene in the same dark classical oil technique: visible loaded brushwork, deep umber shadows, like a 1970s pulp paperback cover.
SUBJECT: a cataclysm. A colossal dark green-black ocean wave, tall as a mountain, curls over an ancient city of pale marble terraces, columns and stepped temples that is already half drowned. Broken colossal statues lean in the foam. The sky is torn open by storm light.
MOOD: awe, the end of an age. Cold teal sea, one crack of sickly yellow light on the horizon.
COMPOSITION: clear depth with three planes: a dark broken statue head and columns in the near foreground at the left, the drowning city in the middle, the giant wave and sky behind. Everything important in the upper two thirds; the bottom fifth is dark water and shadow. No people, no text, no logo, no frame, no panels.
```

### Los reinos (`intro-reinos`)

«Sobre sus huesos crecieron reinos nuevos.»

Referencias: una hoja con la portada y tres cuadros de la historia, para el estilo.

Formato 16:9. Comprobar: que los tres planos se distingan.

```text
The image shows four paintings from a sword-and-sorcery game; use it only as a style reference. Paint ONE new wide scene in the same dark classical oil technique: visible loaded brushwork, deep umber shadows, like a 1970s pulp paperback cover.
SUBJECT: the kingdoms of a barbaric age seen from a high mountain pass at sunset. A long caravan of camels, riders and spearmen with plain banners winds down the pass. Below, a vast plain with rivers and several distant walled cities, each different: one with slender spires and jewelled domes, one with blue and gold towers, one squat and black beside a volcano-dark ridge.
MOOD: splendour, ambition, distance. Burning gold and red light, long violet shadows.
COMPOSITION: clear depth with three planes: dark rocks and a giant weathered carved stone idol, half ruined, in the near foreground at the right; the caravan in the middle; cities, plain and sky behind. Everything important in the upper two thirds; the bottom fifth is dark rock and shadow. No text, no logo, no emblem on the banners, no frame, no panels.
```

### La batalla (`intro-batalla`)

«Nació un niño en mitad de una batalla.»

Referencias: una hoja con la portada y tres cuadros de la historia, para el estilo.

Formato 16:9. Comprobar: que los tres planos se distingan.

```text
The image shows four paintings from a sword-and-sorcery game; use it only as a style reference. Paint ONE new wide scene in the same dark classical oil technique: visible loaded brushwork, deep umber shadows, like a 1970s pulp paperback cover.
SUBJECT: a birth on a battlefield in the snow. A tall northern clan warrior in heavy furs, black hair blowing, seen from behind in silhouette, kneels on one knee and lifts a newborn wrapped tightly in a thick grey wolf fur towards the sky; only the bundle of fur is seen, lit by warm firelight. Around him, planted spears, round shields half buried in snow, dark shapes of clansmen standing guard with axes. Far behind, the battle still goes on in the blizzard as faint shadows and torches.
MOOD: harsh, solemn, proud. Iron grey sky, blue snow, one warm orange fire.
COMPOSITION: clear depth with three planes: big dark planted spears and a shield in the near foreground at the left; the kneeling warrior in the centre-right; blizzard, shadows and grey mountains behind. Everything important in the upper two thirds; the bottom fifth is dark trampled snow and shadow. No gore, no wounds, no text, no logo, no frame, no panels.
```

### La bajada (`intro-montes`)

«Y un día bajó de las montañas.»

Referencias: el héroe en sus tres edades y una hoja con la portada y tres cuadros de la historia, para el estilo.

Formato 16:9. Comprobar: que los tres planos se distingan y que sea el mismo hombre que en el juego.

```text
Paint ONE new wide story illustration for a sword-and-sorcery game, in the same dark classical oil technique as the images: visible loaded brushwork, deep umber shadows, like a 1970s pulp paperback cover. Image 2 is only a style reference.
SUBJECT: only the LEFTMOST young adult warrior of image 1 (black square-cut mane, bare torso with one diagonal strap, ragged brown loincloth, boots, old sword), here with a rough grey wolf fur over his shoulders. He walks down a narrow snowy ridge towards the viewer, small against the landscape, sword in hand, head up, wind in his hair.
PLACE: gloomy northern mountains, black pines, grey peaks lost in cloud, falling snow. Far below on the other side, a thin line of golden light where the southern lands begin.
MOOD: solitude, stubbornness, hunger for the world. Iron grey and cold blue, one thread of gold.
COMPOSITION: clear depth with three planes: dark snow-loaded pine branches and a crag in the near foreground at the right; the warrior on the ridge left of centre, about one third of the picture tall; peaks and clouds behind. Everything important in the upper two thirds; the bottom fifth is dark rock and shadow. No text, no logo, no frame, no other people, no likeness of any real actor.
```

### El ladrón (`intro-ladron`)

«Iba a ser ladrón.»

Referencias: el héroe en sus tres edades y una hoja con la portada y tres cuadros de la historia, para el estilo.

Formato 16:9. Comprobar: que los tres planos se distingan y que sea el mismo hombre que en el juego.

```text
Paint ONE new wide story illustration for a sword-and-sorcery game, in the same dark classical oil technique as the images: visible loaded brushwork, deep umber shadows, like a 1970s pulp paperback cover. Image 2 is a style reference and shows the city and its pale round tower.
SUBJECT: only the LEFTMOST young adult warrior of image 1 (black square-cut mane, bare torso with one diagonal strap, ragged brown loincloth, boots, sword slung on his back). He climbs a rope up the smooth pale wall of the giant round tower at night, muscles straining, looking up. Just above him the jewelled rim of the tower glitters with red, green and gold stones.
PLACE: dizzying height; far below, the flat roofs and tiny lit windows of the desert city, thin clouds, a huge pale moon.
MOOD: vertigo, daring, greed. Cold blue moonlight with glints of jewels.
COMPOSITION: seen from slightly above and to the side, strong diagonal; clear depth: the tower wall and the climber in the right half, close and large; the city far below and the moon behind at the left. Everything important in the upper two thirds; the bottom fifth falls into dark. No text, no logo, no frame, no other people, no likeness of any real actor.
```

### El mercenario (`intro-guerra`)

«Iba a ser mercenario.»

Referencias: el héroe en sus tres edades y una hoja con la portada y tres cuadros de la historia, para el estilo.

Formato 16:9. Comprobar: que los tres planos se distingan y que sea el mismo hombre que en el juego.

```text
Paint ONE new wide story illustration for a sword-and-sorcery game, in the same dark classical oil technique as the images: visible loaded brushwork, deep umber shadows, like a 1970s pulp paperback cover. Image 2 is only a style reference.
SUBJECT: only the MIDDLE warrior of image 1 (bearded, black hair tied back, leather harness with bronze disc, studded leather skirt, red cape, round red wooden shield with iron rim, sword). He charges through the smoke of a great battle, shield forward, sword raised high, shouting, cape flying. Dark armoured enemies recoil before him; behind, a wall of spears, torn plain banners and a burning siege tower.
MOOD: fury, noise, fire. Orange fire and black smoke against a dirty grey sky, sparks in the air.
COMPOSITION: clear depth with three planes: dark silhouettes of spears and helmets in the near foreground at both lower corners; the hero large in the centre-left; spears, tower on fire and smoke behind. Everything important in the upper two thirds; the bottom fifth is dark mud and shadow. No gore, no wounds, no text, no logo, no emblem, no frame, no likeness of any real actor.
```

### El trono (`intro-trono`)

«Le esperaba un trono que nadie le había prometido.»

Referencias: una hoja con la portada y tres cuadros de la historia, para el estilo.

Formato 16:9. Comprobar: que los tres planos se distingan.

```text
The image shows four paintings from a sword-and-sorcery game. Use it as a style reference; the bottom right one shows a throne room. Paint ONE new wide scene in the same dark classical oil technique: visible loaded brushwork, deep umber shadows, like a 1970s pulp paperback cover.
SUBJECT: the same throne room, completely EMPTY and silent. The gilded stone throne with lion heads stands at the top of its steps, and on its seat rests a heavy golden crown, lit by a single shaft of dusty light from a high window. Behind the throne, the round stone relief of a serpent and the two blue banners with a gold lion in half darkness. Dead leaves on the steps, a fallen goblet, two bronze braziers burning low.
MOOD: waiting, omen, temptation. Deep umber and black, one shaft of gold light.
COMPOSITION: symmetrical and frontal, seen from the far end of the hall at floor level; clear depth with three planes: two huge dark pillars in the near foreground at both sides; the steps and the throne in the centre; relief and wall behind. The crown shines and is clearly readable. Everything important in the upper two thirds; the bottom fifth is dark floor. No people, no text, no logo, no frame, no panels.
```
