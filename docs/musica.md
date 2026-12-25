# Música: prompts para Lyria

Cada pista se genera en la aplicación de Gemini, con Lyria. La que falte la toca la orquesta del juego (`src/audio/score.ts`).

1. Abre un chat nuevo en Gemini, elige crear música y, si tienes plan de pago, el modelo Pro: llega a tres minutos. Sin él salen 30 segundos, que también sirven.
2. Adjunta la imagen de la pista y pega el prompt tal cual, en inglés. Si Gemini no te deja adjuntarla, borra la frase «Take the mood of the place from the attached picture».
3. Genera dos o tres versiones y quédate con la que más te mueva. Para cambiar algo, pídelo en el mismo chat con una frase.
4. Descarga solo el audio y ponle el nombre indicado.
5. Adjúntala en nuestro chat. El recorte, el bucle, el volumen y el paso de una pista a otra los hago yo.

El prompt describe el estilo sin nombrar películas ni autores, y pide melodía propia.

## Empieza por aquí

### Tema principal (`tema`)

Suena en la portada y al cerrar cada etapa. Es la que marca el estilo: elige aquí la melodía que más te guste.

Comprobar: La melodía se puede tararear a la segunda vez, y al final se queda en alto.

```text
Symphonic film score for an ancient sword-and-sorcery epic, in the grand orchestral tradition of the early 1980s, played live in a large stone hall. Savage, noble and melancholic. Modal, folk-like melodies in long arches, carried by the orchestra rather than by effects. Take the mood of the place from the attached picture.

Mood: a barbarian boy who will wear a crown; solitary at first, then unstoppable.

Instrumentation: eight French horns in unison for the main theme, low strings, trombones, timpani and big war drums, full mixed choir on open vowels, cymbals only at the peak.

Tempo and key: about 76 BPM, 4/4, D minor with a natural seventh.

Structure: [0:00] low strings and one distant horn state the theme alone. [0:20] war drums enter and all the horns take the same theme. [0:45] the full orchestra and choir sing it once more, broader and higher. [1:10] a last held chord, proud and unresolved.

Instrumental: no lyrics, no words, no solo singer, no narration. If a choir sings, it sings only open vowels. No synthesizers, no electric guitar, no drum kit, no trailer booms or risers, no sound effects. An original melody that does not quote any existing score.
```

## Los tres mapas

### Zamora (`mapa-ladron`)

Mientras eliges incursión de ladrón.

Comprobar: Se oye el oboe, y no parece música de anuncio de viajes.

```text
Symphonic film score for an ancient sword-and-sorcery epic, in the grand orchestral tradition of the early 1980s, played live in a large stone hall. Savage, noble and melancholic. Modal, folk-like melodies in long arches, carried by the orchestra rather than by effects. Take the mood of the place from the attached picture.

Mood: a thief looks at a sleeping desert city and counts its towers; sly, warm, a little dangerous.

Instrumentation: solo oboe for the melody, plucked harp and lute-like strings, frame drum and goblet drum played softly, a low cello drone.

Tempo and key: about 84 BPM, 4/4, D Phrygian dominant.

Structure: one flowing melody of eight bars, repeated with small ornaments, over a constant drone. Begin at full presence on the first beat with no intro, keep the tempo and the intensity steady until the end, and stop on the downbeat without fading out.

Instrumental: no lyrics, no words, no solo singer, no narration. If a choir sings, it sings only open vowels. No synthesizers, no electric guitar, no drum kit, no trailer booms or risers, no sound effects. An original melody that does not quote any existing score.
```

### La frontera (`mapa-mercenario`)

Mientras eliges incursión de mercenario.

Comprobar: Va de tres en tres, como una danza lenta, y suena a norte.

```text
Symphonic film score for an ancient sword-and-sorcery epic, in the grand orchestral tradition of the early 1980s, played live in a large stone hall. Savage, noble and melancholic. Modal, folk-like melodies in long arches, carried by the orchestra rather than by effects. Take the mood of the place from the attached picture.

Mood: cold rivers, smoke over the hills and a long road walked for money; proud and lonely.

Instrumentation: two French horns for the melody, solo violin answering, harp, low strings, a soft timpani on the first beat.

Tempo and key: about 96 BPM, 3/4, D Dorian.

Structure: a slow medieval dance: horn theme, violin answer, horn theme again with fuller strings. Begin at full presence on the first beat with no intro, keep the tempo and the intensity steady until the end, and stop on the downbeat without fading out.

Instrumental: no lyrics, no words, no solo singer, no narration. If a choir sings, it sings only open vowels. No synthesizers, no electric guitar, no drum kit, no trailer booms or risers, no sound effects. An original melody that does not quote any existing score.
```

### Aquilonia (`mapa-rey`)

Mientras eliges incursión de rey.

Comprobar: Suena a corona que pesa, no a desfile.

```text
Symphonic film score for an ancient sword-and-sorcery epic, in the grand orchestral tradition of the early 1980s, played live in a large stone hall. Savage, noble and melancholic. Modal, folk-like melodies in long arches, carried by the orchestra rather than by effects. Take the mood of the place from the attached picture.

Mood: a king alone above his city at dusk; majestic, weary, watchful.

Instrumentation: French horns and cellos for the melody, warm low brass chords, violins above, soft timpani and a distant field drum.

Tempo and key: about 76 BPM, 4/4, D minor.

Structure: broad stately theme, a gentler middle phrase in the violins, then the theme again with brass. Begin at full presence on the first beat with no intro, keep the tempo and the intensity steady until the end, and stop on the downbeat without fading out.

Instrumental: no lyrics, no words, no solo singer, no narration. If a choir sings, it sings only open vowels. No synthesizers, no electric guitar, no drum kit, no trailer booms or risers, no sound effects. An original melody that does not quote any existing score.
```

## Las peleas

### Pelea en Zamora (`pelea-ladron`)

Combates de la etapa de ladrón.

Comprobar: El ritmo no para nunca y no tapa: los golpes tienen que oírse encima.

```text
Symphonic film score for an ancient sword-and-sorcery epic, in the grand orchestral tradition of the early 1980s, played live in a large stone hall. Savage, noble and melancholic. Modal, folk-like melodies in long arches, carried by the orchestra rather than by effects. Take the mood of the place from the attached picture.

Mood: a knife fight in a narrow alley; quick, cunning, breathless.

Instrumentation: short driving low strings, goblet drums, frame drums and tambourine, low trombone stabs, a trumpet and oboe tune with oriental ornaments.

Tempo and key: about 116 BPM, 4/4, D Phrygian dominant.

Structure: a repeating low-string rhythm under short melodic phrases, with the drums always going. Begin at full presence on the first beat with no intro, keep the tempo and the intensity steady until the end, and stop on the downbeat without fading out.

Instrumental: no lyrics, no words, no solo singer, no narration. If a choir sings, it sings only open vowels. No synthesizers, no electric guitar, no drum kit, no trailer booms or risers, no sound effects. An original melody that does not quote any existing score.
```

### Pelea en la frontera (`pelea-mercenario`)

Combates de la etapa de mercenario.

Comprobar: Pesa más que la anterior y se oye hierro.

```text
Symphonic film score for an ancient sword-and-sorcery epic, in the grand orchestral tradition of the early 1980s, played live in a large stone hall. Savage, noble and melancholic. Modal, folk-like melodies in long arches, carried by the orchestra rather than by effects. Take the mood of the place from the attached picture.

Mood: shield walls meeting in the mud; heavy, brutal, stubborn.

Instrumentation: big war drums and timpani, a struck anvil on the off beats, low strings in a hammering rhythm, French horns for the melody.

Tempo and key: about 106 BPM, 4/4, D Dorian.

Structure: a marching pulse with a broad horn melody over it, the drums relentless. Begin at full presence on the first beat with no intro, keep the tempo and the intensity steady until the end, and stop on the downbeat without fading out.

Instrumental: no lyrics, no words, no solo singer, no narration. If a choir sings, it sings only open vowels. No synthesizers, no electric guitar, no drum kit, no trailer booms or risers, no sound effects. An original melody that does not quote any existing score.
```

### Pelea del rey (`pelea-rey`)

Combates de la etapa de rey.

Comprobar: Hay galope en las cuerdas y la melodía va en los metales.

```text
Symphonic film score for an ancient sword-and-sorcery epic, in the grand orchestral tradition of the early 1980s, played live in a large stone hall. Savage, noble and melancholic. Modal, folk-like melodies in long arches, carried by the orchestra rather than by effects. Take the mood of the place from the attached picture.

Mood: a king leading his last loyal men against an army; furious and glorious.

Instrumentation: galloping low strings, trumpets and French horns together on the melody, trombones, timpani, field drums, choir on open vowels in the climaxes.

Tempo and key: about 120 BPM, 4/4, D minor.

Structure: a galloping rhythm from start to end, a heroic brass theme, a rising answer in the violins, the theme again with choir. Begin at full presence on the first beat with no intro, keep the tempo and the intensity steady until the end, and stop on the downbeat without fading out.

Instrumental: no lyrics, no words, no solo singer, no narration. If a choir sings, it sings only open vowels. No synthesizers, no electric guitar, no drum kit, no trailer booms or risers, no sound effects. An original melody that does not quote any existing score.
```

## Los jefes

### Jefes humanos (`jefe-hombre`)

El capitán, el Tuerto, Brenna, el campeón, Ulmar, Ascalante y Strabonus.

Comprobar: Suena a un hombre que se cree mejor que tú, no a un monstruo.

```text
Symphonic film score for an ancient sword-and-sorcery epic, in the grand orchestral tradition of the early 1980s, played live in a large stone hall. Savage, noble and melancholic. Modal, folk-like melodies in long arches, carried by the orchestra rather than by effects. Take the mood of the place from the attached picture.

Mood: a duel with a proud commander, both of them certain to win; menacing and martial.

Instrumentation: low trombones and tuba for the theme, snarling horns, timpani, field drums and a struck anvil, tense violins in fast repeated notes.

Tempo and key: about 112 BPM, 4/4, D minor.

Structure: a short arrogant brass motif answered by the drums, repeated each time a little higher. Begin at full presence on the first beat with no intro, keep the tempo and the intensity steady until the end, and stop on the downbeat without fading out.

Instrumental: no lyrics, no words, no solo singer, no narration. If a choir sings, it sings only open vowels. No synthesizers, no electric guitar, no drum kit, no trailer booms or risers, no sound effects. An original melody that does not quote any existing score.
```

### Brujos y espectros (`jefe-magia`)

El sacerdote de Set, Yara y Tsotha-lanti.

Comprobar: Da mal cuerpo, y el coro no dice palabras.

```text
Symphonic film score for an ancient sword-and-sorcery epic, in the grand orchestral tradition of the early 1980s, played live in a large stone hall. Savage, noble and melancholic. Modal, folk-like melodies in long arches, carried by the orchestra rather than by effects. Take the mood of the place from the attached picture.

Mood: a serpent cult chanting under the earth while something wakes up; hypnotic and evil.

Instrumentation: deep male choir on open vowels moving by half steps, low trembling strings, contrabassoon, gong, a slow ritual drum, small bells.

Tempo and key: about 92 BPM, 4/4, D with flattened second and raised fourth.

Structure: a chant that circles the same three notes while the orchestra thickens around it. Begin at full presence on the first beat with no intro, keep the tempo and the intensity steady until the end, and stop on the downbeat without fading out.

Instrumental: no lyrics, no words, no solo singer, no narration. If a choir sings, it sings only open vowels. No synthesizers, no electric guitar, no drum kit, no trailer booms or risers, no sound effects. An original melody that does not quote any existing score.
```

### El simio gris (`jefe-bestia`)

El foso, y las criaturas que aparecen cuando un jefe se transforma.

Comprobar: Casi todo es tambor.

```text
Symphonic film score for an ancient sword-and-sorcery epic, in the grand orchestral tradition of the early 1980s, played live in a large stone hall. Savage, noble and melancholic. Modal, folk-like melodies in long arches, carried by the orchestra rather than by effects. Take the mood of the place from the attached picture.

Mood: a huge beast let loose in an arena; primitive, uneven, terrifying.

Instrumentation: many large hand drums and war drums, low trombones growling two or three notes, scraping double basses, blasts of horn like an animal.

Tempo and key: about 138 BPM, 5/4, D minor with a flattened fifth.

Structure: almost only drums in an uneven five-beat pattern, with short brutal brass cries. Begin at full presence on the first beat with no intro, keep the tempo and the intensity steady until the end, and stop on the downbeat without fading out.

Instrumental: no lyrics, no words, no solo singer, no narration. If a choir sings, it sings only open vowels. No synthesizers, no electric guitar, no drum kit, no trailer booms or risers, no sound effects. An original melody that does not quote any existing score.
```

### Arpello, el usurpador (`trono`)

El último combate del juego.

Comprobar: Empieza torcida y acaba siendo tuya.

```text
Symphonic film score for an ancient sword-and-sorcery epic, in the grand orchestral tradition of the early 1980s, played live in a large stone hall. Savage, noble and melancholic. Modal, folk-like melodies in long arches, carried by the orchestra rather than by effects. Take the mood of the place from the attached picture.

Mood: the usurper sits on your throne and wears your crown; first mocking and crooked, then triumphant.

Instrumentation: a sour trumpet melody over galloping low strings, trombones, timpani and field drums, full choir on open vowels at the end.

Tempo and key: about 124 BPM, 4/4, D minor.

Structure: [0:00] a pompous theme with wrong notes in it. [0:30] the French horns take it over and put the notes right. [0:50] the whole orchestra and choir with the corrected theme. Begin at full presence on the first beat with no intro, keep the tempo and the intensity steady until the end, and stop on the downbeat without fading out.

Instrumental: no lyrics, no words, no solo singer, no narration. If a choir sings, it sings only open vowels. No synthesizers, no electric guitar, no drum kit, no trailer booms or risers, no sound effects. An original melody that does not quote any existing score.
```
