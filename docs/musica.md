# Música y sonidos

Todo lo que suena está generado con [ElevenLabs](https://elevenlabs.io): la música con Eleven Music (v2.5) y los efectos, voces y ambientes con Sound Effects (v3).

## Cómo se prepara una pista

1. Se genera con el prompt de abajo, siempre instrumental, y se elige la mejor toma.
2. Se buscan dos compases que suenen igual, lejos uno de otro. Al llegar al segundo se vuelve al primero, con un fundido corto entre los dos.
3. Se deja 0,15 s de más tras el punto de vuelta, para que el bucle no chasque.
4. Se iguala a -16,4 LUFS y se guarda en `public/pistas/<nombre>.mp3`, a 112 kbps.
5. Los segundos del bucle se apuntan en `TRACKS`, en `src/audio/music.ts`. Cuánto se oye cada momento está en `LOUD`.

`ascenso` es el final de `tema`.

## Cómo se prepara un efecto

Se recorta, se iguala al mismo volumen y se guarda en `src/audio/sounds/<nombre>-<toma>.mp3`, en mono. Con varias tomas de cada uno no se repite dos veces la misma.
Los ambientes van en `src/audio/ambiente`, con 0,1 s de más a cada lado del bucle. Qué suena con cada golpe está en `src/audio/effects.ts`, y qué se oye en cada lugar, en `src/audio/bed.ts`.

## La intro

La música y la voz van en `public/intro` y suenan a la par. La voz es de un narrador diseñado a medida en ElevenLabs («Narrador de leyenda»: un anciano español, muy grave y rasgado, que cuenta una leyenda junto al fuego), con Eleven v4, y frenada un 4 % para que suene algo más honda: se graba el texto entero de una vez, se corta por los silencios largos
y cada frase se coloca en su segundo, así que `voz.mp3` ya trae las pausas puestas. Los segundos de cada frase y de cada cuadro están en `src/campaign/intro.ts`: si se cambia la voz, hay que ajustarlos.
Con la voz encima, la música baja (`ALONE` y `UNDER`, en `src/audio/reel.ts`). Los cuadros cambian donde la música marca frase, cada 6,67 s.

```text
Prologue of an old Hollywood sword-and-sorcery epic, big live symphony orchestra on a scoring stage, vintage tape sound, music written to sit under a narrator. D minor, 4/4, 72 BPM. 0:00 to 0:16: almost nothing, a very low held string note, distant slow timpani, one lonely French horn calling over an empty sea. 0:16 to 0:34: low strings begin a slow, noble, primitive theme, wordless male choir humming very softly behind. 0:34 to 0:46: the theme climbs, field drums and struck anvil enter, tension rising. 0:46 to 0:58: the whole orchestra opens with French horns in unison over war drums and full choir on open vowels, proud and enormous. 0:58 to 1:06: one last great chord, then it dies away on a single low horn note. Real players. No synthesizers, no pads, no trailer booms, no risers, no drum kit. Original melody.
```

```text
[deep voice] [slowly] Antes de los reyes que recuerdas, hubo otros. El mar se tragó sus ciudades… y nadie lloró por ellos. [long pause] Sobre sus huesos crecieron reinos nuevos: Koth, Zamora, Aquilonia. Todos juran que durarán para siempre. [long pause] Al norte, donde el cielo es de hierro y los dioses no escuchan, nació un niño en mitad de una batalla. [long pause] Creció sin amo. Y un día bajó de las montañas, con una espada vieja y sin una moneda. [long pause] Iba a ser ladrón. [long pause] Iba a ser mercenario. [long pause] Y en un salón de piedra, muy lejos, le esperaba un trono que nadie le había prometido. [long pause] [softly] Pero esta noche, en Zamora… todavía no es nadie.
```

## Prompts de la música

### tema (80 s)

```text
Main title of an old Hollywood barbarian epic, big live symphony orchestra on a scoring stage, vintage tape sound, wide and natural. Pounding timpani and low strings in a heavy march ostinato from the first second; twelve French horns blaring a savage, noble, instantly hummable melody in unison; trombones answer; violins soar over it in the second half; a large mixed choir shouts and sings open vowels at the climax; ends on a huge held chord. D minor, 4/4, 76 BPM. Real players, brass with bite and breath, concert percussion only. No organ, no synthesizers, no pads, no trailer booms, no drum kit. Original melody.
```

### mapa-ladron (75 s)

```text
Symphonic film score, grand early-1980s orchestral tradition, live in a stone hall. Solo oboe sings a sly, warm, sinuous melody with small oriental ornaments, over plucked harp and lute-like strings, soft goblet drum and frame drum, and a low cello drone. Nocturnal, cunning, a little dangerous, never touristy. D Phrygian dominant, 4/4, 84 BPM. Starts at full presence with no intro, steady tempo and intensity until the end, no fade-out. Purely acoustic orchestra: no synthesizers, no electric guitar, no drum kit, no singer. Original melody.
```

### mapa-mercenario (75 s)

```text
Symphonic film score, grand early-1980s orchestral tradition, live in a stone hall. A slow medieval dance in 3/4: two French horns carry a proud, lonely northern melody, solo violin answers, harp and low strings accompany, soft timpani on the first beat of each bar. Cold, windswept, noble. D Dorian, 96 BPM. Starts at full presence with no intro, steady tempo and intensity until the end, no fade-out. Purely acoustic orchestra: no synthesizers, no electric guitar, no drum kit, no singer. Original melody.
```

### mapa-rey (75 s)

```text
Symphonic film score, grand early-1980s orchestral tradition, live in a stone hall. French horns and cellos carry a broad, stately, weary melody over warm low brass chords, violins singing above, soft timpani and a distant field drum. Majestic, watchful, melancholic: a crown that weighs. D minor, 4/4, 76 BPM. Starts at full presence with no intro, steady tempo and intensity until the end, no fade-out. Purely acoustic orchestra: no synthesizers, no electric guitar, no drum kit, no singer. Original melody.
```

### camino-ladron (50 s)

```text
Orchestral underscore from an old Hollywood barbarian epic: a warrior stalks through a dark ancient city at night. Symphony orchestra only: cellos and double basses in a slow prowling staccato ostinato, soft timpani and low skin drum, solo English horn and then French horns with a dark, mysterious modal melody, violas in tremolo. Brooding, dangerous, archaic. D Phrygian, 4/4, 84 BPM. Even medium-soft level from start to end, no climax, no fade-out. Concert hall, real players. No guitar, no bass guitar, no flute jazz, no lounge, no drum kit, no synthesizers.
```

### camino-mercenario (60 s)

```text
Mercenaries marching across the northern steppe at dawn, old Hollywood epic, live orchestra on a scoring stage, vintage tape sound. Steady soft field drum and timpani, low strings in a marching ostinato, violas and cellos singing a melancholy modal folk melody, French horns joining in quietly. Weathered, determined, medium soft and even. D Dorian, 4/4, 88 BPM. Melody present from the first bars to the end, no silence, no climax, no fade-out. Real players. No synthesizers, no pads, no drum kit. Original melody.
```

### camino-rey (60 s)

```text
Symphonic film score, early-1980s orchestral tradition, live in a stone hall. Restrained march of a king towards battle: field drum played softly, pizzicato basses, cellos and violas with a grave melody, muted horns answering. Solemn, tense, dignified. D minor, 4/4, 90 BPM. No intro, steady and restrained until the end, no climax, no fade-out. Purely acoustic: no synthesizers, no electric guitar, no drum kit, no singer. Original.
```

### acecho (64 s)

```text
Dark, mysterious nocturne for small live orchestra with an ancient eastern colour: a haunting, simple, memorable minor melody of eight bars, played low and breathy by a solo alto flute, answered by cor anglais, and repeated by solo cello with the flute above. Under it a quiet steady pulse of frame drum and darbuka played with the fingertips, plucked oud and low harp notes, and soft tremolo violas. Serious, dangerous, seductive, held breath. D harmonic minor with flattened second, 4/4, 84 BPM. The melody is always present and in front. Same quiet level from the first bar to the last, no intro, no climax, no fade-out. Warm 1980s film score recording with real acoustic players in a stone room. Not comic, not playful, not cartoonish. No clarinet, no bassoon, no marimba, no synthesizers, no pads, no drum kit, no voices. Original melody.
```

### pelea-ladron (75 s)

```text
Symphonic film score, grand early-1980s orchestral tradition, live in a stone hall. Quick, cunning battle music: short driving spiccato low strings, goblet drums, frame drums and tambourine in constant motion, low trombone stabs, a trumpet and oboe tune with oriental ornaments. Breathless, agile, dangerous. D Phrygian dominant, 4/4, 116 BPM. Starts at full intensity with no intro, relentless steady rhythm until the end, no breaks, no fade-out. Purely acoustic orchestra: no synthesizers, no electric guitar, no drum kit, no trailer booms, no singer. Original melody.
```

### pelea-mercenario (75 s)

```text
Battlefield music for a company of mercenaries, old Hollywood epic, big live symphony orchestra on a scoring stage, vintage tape sound. Field drums and timpani in a relentless march, low strings hammering, French horns in unison with a broad fierce northern melody, trombones answering, violins racing above. Muddy, heroic, brutal. D minor, 4/4, 108 BPM. Full force from the first beat to the end, no breaks, no fade-out. Real players. No synthesizers, no trailer booms, no drum kit. Original melody.
```

### pelea-rey (75 s)

```text
Symphonic film score, grand early-1980s orchestral tradition, live in a stone hall. Furious, glorious battle music: galloping low strings, trumpets and French horns together on a heroic modal melody, trombones, timpani and field drums, rushing violins in answer, a mixed choir on open vowels in the climaxes. D minor, 4/4, 120 BPM. Starts at full intensity with no intro, relentless gallop until the end, no breaks, no fade-out. Purely acoustic orchestra: no synthesizers, no electric guitar, no drum kit, no trailer booms, no words. Original melody.
```

### silencio (40 s)

```text
The moment before a duel in an old Hollywood epic, live orchestra on a scoring stage, vintage tape sound. Slow heartbeat of soft timpani, tremolo double basses and cellos, two low French horns holding dark chords, a lonely English horn phrase now and then. Dread and stillness. D minor, 4/4, 60 BPM. Soft and even until the end, no climax, no fade-out. Real acoustic players. No synthesizers, no pads, no wind noise.
```

### jefe-callejon (65 s)

```text
Vintage 1981 orchestral film score, analog tape recording of a real live orchestra in a large church. A bossy, arrogant little military march for a duel: trombones with a short strutting motif, sharp trumpets answering, snare drum and timpani, stabbing low strings. Menacing and pompous. D Phrygian dominant, 4/4, 118 BPM. Full intensity from the first beat, steady until the end, no breaks, no fade-out. No synthesizers, no trailer drums, no sub booms, no drum kit, no singer. Original melody.
```

### jefe-caravana (76 s)

```text
Ferocious desert battle music for a 1980s barbarian epic, live symphony orchestra with ancient eastern instruments. One savage, simple, memorable eight-bar melody with augmented-second ornaments, screamed in unison by shawms and French horns, repeated by massed violins in octaves, then by the whole brass section. Driving hand percussion never stops: darbuka, big davul drums, riqq and frame drums over galloping cellos and timpani; low trombones snarl between phrases. Menacing, dusty, bloodthirsty. D Phrygian dominant, 4/4, 132 BPM. The melody is always loud and in front. Full intensity from the first beat to the last, no intro, no breakdown, no fade-out. Raw analog recording of real players in a big hall. Not a parade, not jaunty. No snare drum march, no synthesizers, no drum kit, no trailer booms, no singer. Original melody.
```

### jefe-mazmorras (65 s)

```text
Loud savage battle music against the priest of a serpent cult, old Hollywood epic, big live symphony orchestra and men's choir on a scoring stage, vintage tape sound. Pounding skin drums and timpani, male choir barking open vowels in half steps, snarling low brass answering, stabbing strings, cymbal crashes. Sinister ritual turned into a fight. D Phrygian, 4/4, 108 BPM. Full force from the first beat to the end, no breaks, no fade-out. Real players. No synthesizers, no pads, no drones, no trailer booms, no drum kit, no words. Original.
```

### jefe-torre (65 s)

```text
Vintage 1981 orchestral film score, analog tape recording of a real live orchestra in a large church. Duel with a sorcerer full of illusions: swirling tremolo violins and harp arpeggios, uneasy chromatic oboe melody, low horns and trombones closing in, timpani and frame drum pushing forward. Glittering, treacherous, urgent. D Phrygian dominant, 4/4, 108 BPM. Full intensity from the first beat, steady until the end, no breaks, no fade-out. No synthesizers, no trailer drums, no sub booms, no drum kit, no singer. Original melody.
```

### jefe-aldea (65 s)

```text
Furious duel with a proud northern huntress, old Hollywood epic, big live symphony orchestra on a scoring stage, vintage tape sound. Violins and violas in a fast biting folk-dance melody, French horns calling over them, trumpets stabbing, low strings hammering, orchestral snare drum, tambourine and timpani. Sharp, elegant, fierce. D minor, 6/8, 132 BPM. Full force from the first beat to the end, no breaks, no fade-out. Real players, concert percussion only. No drum kit, no bass guitar, no synthesizers, no trailer booms. Original melody.
```

### jefe-puente (65 s)

```text
Single combat with a mighty armoured knight, old Hollywood epic, big live symphony orchestra on a scoring stage, vintage tape sound. Heavy relentless march: timpani, field drums and struck anvil on every beat, trumpets and trombones in a proud knightly theme, French horns answering, strings in driving eighth notes. Massive, chivalrous, violent. D minor, 4/4, 108 BPM. Full force from the first beat to the end, no breaks, no fade-out. Real players. No synthesizers, no pads, no trailer booms, no drum kit. Original melody.
```

### jefe-foso (65 s)

```text
Vintage 1981 orchestral film score, analog tape recording. A giant beast in a pit: almost only drums, many large skin hand drums, log drums and timpani in an uneven 5/4 pattern, trombones and tuba growling two low notes, scraping double basses, brutal short horn blasts like an animal. Primitive, uneven, terrifying. 138 BPM. Full intensity from the first beat, steady until the end, no breaks, no fade-out. No synthesizers, no trailer drums, no sub booms, no drum kit, no singer. Original.
```

### jefe-fortaleza (65 s)

```text
Vintage 1981 orchestral film score, analog tape recording of a real live orchestra in a large church. Last stand against a ruthless general in a storm-swept fortress: relentless snare and field drums, low strings in hammering eighth notes, trombones and trumpets with a cold, imperious theme, violins in fast repeated notes, cymbal crashes. Grim, disciplined, towering. D minor, 4/4, 112 BPM. Full intensity from the first beat, steady until the end, no breaks, no fade-out. No synthesizers, no trailer drums, no sub booms, no drum kit, no singer. Original melody.
```

### jefe-alcoba (65 s)

```text
Desperate night fight against assassins in a royal bedchamber, old Hollywood epic, big live symphony orchestra on a scoring stage, vintage tape sound. Racing low strings, slashing violin chords, muted trumpets stinging, trombones and French horns in a bitter, treacherous theme, timpani and orchestral snare drum pushing hard. Violent and urgent. D minor, 4/4, 126 BPM. Full force from the first beat to the end, no quiet parts, no breaks, no fade-out. Real players. No synthesizers, no pads, no trailer booms, no drum kit. Original melody.
```

### jefe-shamar (65 s)

```text
Battle against a colossal living statue of iron, old Hollywood epic, big live symphony orchestra on a scoring stage, vintage tape sound. Hammering anvils and huge skin drums like a forge, full low brass section in a crushing theme, dissonant trumpet and horn shouts, strings in violent repeated notes, cymbal crashes. Monstrous and unstoppable, everyone playing at once. D minor with flattened fifth, 4/4, 104 BPM. Full force from the first beat to the end, no quiet parts, no solos, no fade-out. Real players. No synthesizers, no pads, no trailer booms, no drum kit. Original melody.
```

### jefe-shamu (76 s)

```text
Apocalyptic orchestral and choral boss battle built on one simple, catchy, instantly hummable doom theme: a slow heavy eight-bar melody in long notes chanted by a huge unison male choir on open vowels, doubled by trombones and tuba, repeated again and again, then taken by the full mixed choir in harmony with French horns soaring above. Under it a fast stabbing string ostinato, pounding timpani and skin bass drum in a relentless war march, tolling church bell on the downbeats. Cold, grandiose, terrifying. D minor with flattened second, 4/4, 112 BPM. Melody always loud and in front. Full intensity from the first beat to the last, no intro, no breakdown, no fade-out. Early-1980s epic film score sound, real live orchestra and choir in a large church. No synthesizers, no drum kit, no trailer booms, no words. Original melody.
```

### jefe-trono (90 s)

```text
Vintage 1981 orchestral film score, analog tape recording of a real live orchestra and choir in a large church. Final duel for a throne: galloping low strings, timpani and field drums from the first beat; a sour, pompous trumpet theme with crooked wrong notes; then French horns in unison take the melody over and make it noble and heroic; then the whole orchestra and choir on open vowels in triumph, the drums never stopping. D minor, 4/4, 124 BPM. No intro, no breaks, no fade-out. No synthesizers, no trailer drums, no sub booms, no drum kit, no words. Original melody.
```

### victoria-ladron (10 s)

```text
Short triumphant victory fanfare, old Hollywood adventure epic, full live symphony orchestra. Trumpets and French horns in unison burst in on the first beat with a bold rising phrase over rolling timpani, tambourine and cymbal crash, ending on a huge bright held D major chord with a final timpani blow. Complete and resolved in eight seconds. No synthesizers, no drum kit.
```

### victoria-mercenario (10 s)

```text
Short triumphant victory fanfare, old Hollywood adventure epic, full live symphony orchestra. Trumpets and French horns in unison burst in on the first beat with a bold rising phrase over rolling timpani, tambourine and cymbal crash, ending on a huge bright held D major chord with a final timpani blow. Complete and resolved in eight seconds. No synthesizers, no drum kit.
```

### victoria-rey (12 s)

```text
Short royal fanfare of victory, vintage 1981 orchestral film score, live orchestra on analog tape: trumpets and French horns, field drums, timpani, choir on an open vowel joining the last chord, ending on a grand D major chord with cymbals. Complete musical phrase with a clear final cadence. No synthesizers.
```

### caida (11 s)

```text
Short funeral phrase for a fallen warrior, vintage 1981 orchestral film score, live orchestra on analog tape: solo cello and low horns descending slowly, one soft timpani stroke, ending on a dark held D minor chord. Sorrowful, dignified. Clear final cadence. No synthesizers.
```
