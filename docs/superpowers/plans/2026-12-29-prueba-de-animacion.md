# Prueba de animación: plan

**Objetivo:** una sala donde comparar al héroe de ahora con uno renovado, a velocidad normal y a cámara lenta, para decidir con los ojos si la fase de animación merece la pena antes de tocar a nadie más.

**Enfoque:** la simulación no cambia. Dos `View` leen el mismo `World`: una con el movimiento de `antes` y otra con el de `ahora`. Lo nuevo vive detrás de una opción que en el juego público sigue en `antes` hasta que Juan lo apruebe.

**Tecnología:** la de siempre (TypeScript, Canvas 2D, Vite, Vitest). Sin motor ni bibliotecas nuevas.

**Encargo:** los seis puntos del comentario sobre el movimiento, resumidos en la tabla de abajo.

## Qué hay de cierto en cada punto

Medido fotograma a fotograma en el callejón (60 por segundo), versión `f0f599e`.

| Punto | Lo que se ve hoy | Veredicto |
|---|---|---|
| 1. Poses intermedias | En el golpe pesado, la postura se queda casi quieta unos 10 fotogramas con la espada en alto (del 14 al 24) y otros 10 tras dar (del 32 al 41). Al descargar, cadera, tronco y brazo arrancan en el mismo fotograma | Cierto. Es lo que más delata a la marioneta |
| 2. Andar | De lado, el pie apoyado no patina (0,1 px). Hacia el fondo, sí: 63 px en un paso, porque anda de perfil mientras sube | Cierto a medias: falta el fondo |
| 2. Frenar y girar | Al parar, los dos pies saltan a la vez. Girar son 3 fotogramas en los que la figura se estrecha | Cierto |
| 3. Encadenar | No vuelve a la postura neutra: cada golpe nace de donde está el cuerpo. Pero el camino es siempre el mismo, y entre el cuerpo y el ovillo de la voltereta hay un corte de un fotograma | Cierto a medias |
| 4. Músculos y ropa | La capa ya ondea por tiras. El tronco, el faldón y el pelo son rígidos | Cierto |
| 5. Personalidad | Hay unas 25 maneras de estar y de andar (`stance.ts`). Los golpes sí se comparten: guardia, capitán y otros usan el mismo tajo | Cierto en los golpes |
| 6. Escenario | Ya hay luz de antorcha sobre el cuerpo, filo de luz y reflejo en el suelo mojado. No hay salpicaduras al pisar. Corregido al construirlo: la sombra de cada pie ya existía (`View.shadow`), y se aclara al levantarlo | Cierto a medias |

## Límites

- Nada de `src/sim` cambia: daño, alcance, ventanas de cancelación y duración de cada golpe se quedan como están.
- En el fotograma del contacto, la punta de la espada está donde estaba (menos de 10 unidades de diferencia): el golpe que se ve es el que da.
- Los avisos de los enemigos no se tocan en la prueba.
- Con el movimiento reducido activado (`calm`), ni faldón con inercia ni salpicaduras.
- El juego público no cambia sin aprobación. La sala solo existe en la versión de prueba (`VITE_PRUEBA`).
- Nada de interpolar imágenes con IA. Si hace falta arte nuevo, se dice antes el coste.
- `index.html` no puede pasar de 16 MiB; hoy ocupa 15,52 MB.

## Lo que más fácil se rompe

1. Atacar en pleno giro: el golpe sale hacia el lado nuevo desde su primer fotograma.
2. Cancelar un golpe a medias con la voltereta: el cuerpo sigue desde donde estaba, sin salto.
3. Recibir un golpe a mitad de una secuencia: la sacudida se suma y la secuencia se abandona limpia.
4. Las dificultades cambian la duración de la preparación: la secuencia se ajusta y el contacto no se mueve.
5. La pausa del impacto: la secuencia se detiene con ella y no se adelanta.

## Archivos

| Archivo | Qué hace |
|---|---|
| `src/render/motion.ts` (nuevo) | Un paso de animación de una figura; sale de `View.step` para poder medirlo sin lienzo |
| `src/render/clips.ts` (nuevo) | Secuencias de poses y su lectura por fases |
| `src/render/steps.ts` (nuevo) | Pisadas: arrancar, frenar, girar y andar hacia el fondo |
| `src/render/cloth.ts` (nuevo) | Tronco y faldón por tiras |
| `src/ui/lab.ts` (nuevo) | La sala |
| `pose.ts`, `body.ts`, `puppet.ts`, `view.ts`, `fx.ts`, `main.ts` | Enganches |
| `test/motion.test.ts` (nuevo) | Las medidas de este plan, como pruebas |

---

### Tarea 1: la sala y la vara de medir

**Interfaces que deja:**
- `type Motion = 'antes' | 'ahora'`; `ViewOptions.motion?: Motion` (sin él, `antes`).
- `advance(a: Anim, w: World, f: Fighter, time: number, motion: Motion, struck: boolean): void` en `motion.ts`.
- `film(motion: Motion, keys: Script, frames: number): Shot[]` en `test/motion.test.ts`; `Shot` lleva la postura, la punta del arma y los dos pies en el mundo.
- `openLab(root: HTMLElement): () => void` en `lab.ts`; devuelve cómo cerrarla.

- [x] Prueba «lo de antes no cambia»: golpe pesado desde parado; cadera 86,0 en el fotograma 23 del golpe, 59,0 en el 27 y 54,4 en el 33.
- [x] Sacar `advance` de `View.step` sin cambiar nada; pasa la prueba y toda la batería.
- [x] Sala: dos lienzos, el mismo mundo y la misma tecla para los dos. En vertical, uno encima del otro.
- [x] Velocidad: normal, mitad, un cuarto y fotograma a fotograma.
- [x] Ocho secuencias en bucle: andar y frenar, girar, ir al fondo, tres tajos, golpe pesado, parar y contraatacar, voltereta y tajo, encajar un golpe. Un guardia de prácticas da pie a las que lo necesitan: sin pelea, cubrirse es ir agachado.
- [x] «A mando»: los dos hacen a la vez lo que se pulsa, uno al lado del otro. Para jugar entero con uno u otro, un botón en el título de la versión de prueba.
- [x] «A» y «B» en orden al azar, con un botón que dice cuál es cuál. No se guarda ni se envía nada.
- [x] Botón «Sala de movimiento» en el título de la versión de prueba.

### Tarea 2: el golpe pesado, con peso

**Interfaces que deja** (`clips.ts`):
- `interface Clip { keys: readonly { at: number; pose: Pose }[]; early?: Partial<Record<keyof Pose, number>> }`. Fases: 0 empieza, 1 contacto, 2 deja de dar, 3 acaba.
- `phaseOf(t: number, windup: number, active: number, total: number): number`
- `poseAt(clip: Clip, phase: number, from: Pose): Pose`. `from` es la postura que tenía al empezar; `early` adelanta unas partes a otras, nunca retrasa el arma.

- [x] Pruebas del golpe pesado en `ahora`:
  - nunca más de 3 fotogramas seguidos con la punta del arma quieta (menos de 0,5 unidades) antes del contacto;
  - la cadera avanza al menos 3 fotogramas antes de que caiga la espada;
  - la punta en el contacto, a menos de 10 unidades de la de `antes`, en las tres dificultades;
  - durante la pausa del impacto la fase no avanza.
- [x] Secuencia de siete poses: guardia, carga sobre la pierna de atrás, espada arriba con la cadera ya girando, descarga, golpe, el peso se pasa de largo, y se empuja con el pie de delante para volver.
- [x] Mirarla a un cuarto de velocidad y corregir a ojo antes de seguir.

### Tarea 3: pisar, frenar, girar y andar al fondo

**Interfaces que deja:** `Pose` gana `f1z` y `f2z` (0 por defecto); `plant(p, moved, depth?)`; `strideTo(f: Fighter, from: Pose, dir: { x: number; z: number }): Pose` en `steps.ts`.

- [x] Pruebas en `ahora`:
  - el pie apoyado se mueve menos de 2 px, de lado, al fondo y en diagonal;
  - al arrancar, andar y frenar nunca están los dos pies en el aire;
  - al girar, la cabeza llega antes que el tronco, y todo acaba en 8 fotogramas;
  - un ataque en pleno giro sale hacia el lado nuevo desde su primer fotograma.
- [x] Arranque: el cuerpo se vence hacia delante antes de alargar el paso. Frenado: un paso corto y el tronco atrás.
- [x] La velocidad del héroe no cambia: la zancada se abre y se cierra al arrancar, al frenar y sin aliento.

### Tarea 4: encadenar

**Usa:** `poseAt` con `from`. **Deja:** secuencias para los tres tajos, `roll` y la salida de la voltereta.

- [x] Pruebas en `ahora`:
  - entre un fotograma y el siguiente, la mano salta menos de 45 unidades al pasar de voltereta a tajo, de guardia a tajo y de un golpe cancelado a voltereta. Medido: 92 → 41, 33 → 11 y 24 → 31. El último ya cumplía y sube un poco, porque ahora se agacha antes de rodar;
  - en el tajo de salida de la voltereta el brazo no tapa la cara más de 4 fotogramas (hoy, unos 15).
- [x] Voltereta: agacharse antes del ovillo y salir de él sobre una rodilla, para que el cambio de dibujo no se note.
- [x] Parar y contraatacar: la espada cae desde la guardia alta, sin volver a armarse por detrás.

### Tarea 5: cuerpo y ropa, sin arte nuevo

**Interfaces que deja** (`cloth.ts`): `twist(ctx, plate, angle: number, bands?: number): void`; `interface Hang { x: number; v: number }`; `sway(h: Hang, pull: number): Hang`.

- [x] Pruebas: el faldón parado vuelve a su sitio en menos de 40 fotogramas; con `calm` no se mueve.
- [x] Tronco en ocho tiras (con seis se veían escalones): los hombros giran respecto a la cadera al cargar y al descargar. Faldón en cinco tiras, con inercia.
- [x] Medir en `Shamu`: pintar una escena cuesta como mucho un 10 % más que antes. Si no, menos tiras.
- [ ] (No ha hecho falta por ahora) Si a ojo no basta, proponer una lámina con el tronco girado y el pelo suelto, con su coste, y esperar respuesta. El pelo va pegado a la cabeza: sin esa pieza, moverlo deformaría la cara.

### Tarea 6: pisar el suelo

- [x] Sombra bajo cada pie: ya existía. Solo se le ha enseñado a seguir al pie también hacia el fondo.
- [x] Salpicadura corta al apoyar, solo donde el suelo está mojado (`wet` de 0,5 o más) y como mucho tres gotas por paso.
- [x] Prueba: ni una gota en la caravana; ninguna con `calm`.

### Tarea 7: enseñarla y decidir

- [x] Toda la batería, tipos limpios y la sala vista en 1280×800, 844×390 y 390×844.
- [x] El paquete público no contiene «Sala de movimiento».
- [x] Actualizar la versión de prueba privada.

**Cómo se prueba con personas** (Juan, su amigo y dos o tres jugadores):
1. Ver las ocho secuencias sin saber cuál es cuál y decir A, B o igual.
2. Repetir a cámara lenta y apuntar lo que chirríe.
3. Jugar cinco minutos «a mando» cambiando de versión: ¿responde igual de rápido?

**Se sigue adelante si** la nueva gana en al menos cinco de las ocho para la mayoría y nadie nota los mandos más lentos. La secuencia que pierda se rehace o se queda como estaba.

**Resultado (29-12-2026):** el nuevo gana en las ocho escenas para Juan, que lo aprueba para el juego. Nadie más ha votado todavía.

## Segunda parte: el resto del héroe y los soldados

Todo va en `todo`; `ahora` (lo que hay en el juego) y `antes` no cambian ni un fotograma: comprobado comparando 24 incursiones enteras.

- [x] Héroe: salto, golpe de escudo, molinete, grito, agarrar y rematar, soltar de un empujón, beber, encajar, caer, levantarse y morir.
- [x] Soldados (`guard`, `soldier`, `merc`): andar pisando, y un ataque propio para cada uno. También cuando son aliados.
- [x] El golpe llega en el mismo fotograma y al mismo sitio; el aviso se sigue leyendo.
- [x] Quien recibe acusa el golpe en el fotograma en que llega, no después de la pausa.
- [x] La sala compara `ahora` con `todo` en once escenas nuevas.
- [x] Pintar tres soldados a la vez cuesta lo mismo que antes.
- [x] Aprobado por Juan: pasa al juego.

## Tercera parte: los demás enemigos

`ahora` pasa a ser lo que hay en el juego (héroe y soldados) y `todo` suma a los demás, jefes incluidos.

- [x] Un golpe propio por enemigo y ataque (`folk.ts`). El contacto sale de la postura de siempre: mismo fotograma, mismo sitio.
- [x] Cada uno anda a su manera: el muerto arrastra una pierna, el bandido va agachado, el bruto pesa.
- [x] Encajar, caer, levantarse y morir, a la altura de cada uno.
- [x] El aviso se sigue leyendo: el arma se queda casi quieta antes de dar.
- [x] La sala compara los dos en doce escenas nuevas.
- [x] Aprobado por Juan: pasa al juego.

## Cuarta parte: las criaturas

`ahora` es lo que hay en el juego, con todos los enemigos de dos piernas. `todo` suma las criaturas y el cuerpo sin cabeza. Sin arte nuevo y sin tocar `src/sim`.

- [x] Un motor común (`wild.ts`): patas que pisan y se quedan donde pisan, paso según lo que avanza, golpes contados por poses y un cuerpo que tarda en seguirlas.
- [x] Lobo: galope, mordisco y salto encogiéndose antes. Araña: ocho patas en ola, picotazo, seda, caída y subida por el hilo.
- [x] Serpiente: la cola avanza por su propio rastro; mordisco y coletazo. Demonio del anillo: sale del suelo y se hunde donde estaba.
- [x] Demonio de hierro: el peso de cada paso, martillo, puño y derrumbe. Cabeza cortada y cuerpo sin cabeza.
- [x] Lo que hay en el juego no cambia ni un fotograma, y pintar dos lobos a la vez cuesta un 2 % más.
- [x] La sala compara los dos en doce escenas nuevas.
- [x] Que Juan lo apruebe para el juego.

## Quinta parte: andar y correr

Juan ve mejor lo nuevo en general, pero el lobo se desliza al correr, y algún otro personaje al avanzar. Medido, eran tres cosas:

- [x] **Lobo, araña y demonio de hierro:** la pata que iba por el aire frenaba al acercarse al suelo y nunca pisaba. La prueba de «no patina» no lo veía: solo miraba las apoyadas. Ahora otra exige que cada pata pise en cada ciclo.
- [x] **Lobo:** galope con el lomo que se encoge y se estira (`bowed`, en `limbs.ts`). Hacia atrás no galopa.
- [x] **A dos piernas:** cada cual con el paso de su velocidad (`TREADS`, en `stance.ts`). El pie se despega por el talón y pasa bajo el cuerpo, en vez de llegar pronto y esperar. Quien va deprisa, corre.
- [x] **En la melé:** el juego hace andar y parar en fotogramas alternos, y el paso empezaba de cero cada vez. `paced`, en `steps.ts`, mira hacia dónde va de verdad.
- [x] Seis escenas nuevas en la sala. Todo en `todo`; lo que hay en el juego no cambia.
- [x] Que Juan lo apruebe para el juego, con las criaturas.

Ya en el juego: `ahora` es todo lo aprobado y `todo` desaparece. La sala compara con `antes`.

## Sexta parte: el reflejo de la hoja

- [x] La luz del sitio, o la del fuego cercano, corre por la hoja al girarla (`gleam.ts`). Solo en el metal; quieta, la mitad.
- [x] No se confunde con el aviso: un enemigo que arma el golpe no lleva reflejo hasta que el golpe ha pasado, y el resto del tiempo brilla menos que el héroe.
- [x] Sin reflejo con el movimiento reducido, con los destellos quitados y en calidad baja.
- [x] Seis escenas en la sala. Pintarlo cuesta un 1 % más con ocho figuras.
- [x] Que Juan lo apruebe para el juego.
