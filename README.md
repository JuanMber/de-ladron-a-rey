# De ladrón a rey

Juego de fans de Conan, gratuito y no oficial. Se juega en el navegador.

Beat'em up 2D de espada y brujería. Cada nivel es una incursión corta sobre un
mapa de reinos que reacciona a lo que haces, y Conan envejece por tres
etapas (ladrón, mercenario y rey) que cambian cómo se juega.

- [Documento de diseño](docs/documento-de-diseno.md)
- [Diseño del prototipo de combate](docs/superpowers/specs/2026-12-23-prototipo-combate-design.md)
- [Diseño del vertical slice](docs/superpowers/specs/2026-12-23-vertical-slice-design.md)
- [Diseño de la etapa de mercenario](docs/superpowers/specs/2026-12-23-mercenario-design.md)
- [Diseño de la etapa de rey](docs/superpowers/specs/2026-12-25-rey-design.md)
- [Fase 5: progresión, decisiones y consecuencias](docs/superpowers/specs/2026-12-27-trayectoria-design.md)
- [Fase 6: pulido, accesibilidad y control de calidad](docs/superpowers/specs/2026-12-27-pulido-design.md)
- [Fase 7: la beta](docs/beta/informe.md)
- [Movimientos especiales y magia robada](docs/superpowers/specs/2026-12-25-movimientos-y-magia-design.md)

## Estado: las tres etapas se juegan enteras

Tres etapas, cada una con su mapa de cuatro nodos y su manera de pelear.

**Ladrón, en Zamora.** Vas solo y por la espalda.

| Nodo | Controla | Jefe | Lo propio |
|---|---|---|---|
| El callejón de la torre | La Guardia | Capitán de la guardia | Róbale la bolsa antes de que le avisen |
| La caravana | Los Cuervos | El Tuerto | Robar la paga sin que nadie dé la voz |
| Las mazmorras | El culto de Set | Sacerdote de Set | Entras sin armas: roba las llaves, recupera lo tuyo y monta un motín |
| La Torre del Elefante | Yara | Yara | Apaga los fuegos verdes y róbale el Corazón mientras sueña; cierra la etapa |

**Mercenario, entre Aquilonia y Cimmeria, diez años después.** Vas de frente, con escudo y con gente.

| Nodo | Tipo | Jefe | Lo propio |
|---|---|---|---|
| La aldea | Defensa | Brenna la Loba | Parar las antorchas y apagar el fuego; si arde el granero, pierdes |
| El puente | Batalla | El campeón del otro bando | Eliges para qué reino luchas; por los boquetes se cae al río |
| El foso | Arena | El simio gris | Cuatro rondas, un público que paga y un cautivo; se entra solo |
| La fortaleza | Asalto | El general Ulmar | Disparas sus catapultas, echas abajo la puerta y tomas la muralla; cierra la etapa |

**Rey, en Aquilonia, años después.** Mandas: tu tropa pelea contigo y quien cae no vuelve.

| Nodo | Tipo | Jefe | Lo propio |
|---|---|---|---|
| La alcoba real | Emboscada | Ascalante | Solo y sin escudo: atrancas las puertas y te armas a medio asalto, hasta que llega tu guardia |
| Las puertas de Shamar | Defensa | Strabonus, rey de Koth | Llevar el estandarte y mandar aguantar; si arde la puerta, pierdes |
| La llanura de Shamu | Batalla | Tsotha-lanti | Levanta a los caídos, también a los tuyos: cierra la fosa y apaga su altar |
| La sala del trono | Asalto final | Arpello de Pellia | Libera a tus leales, perdona a quien se rinda y desenmascara al usurpador; cierra la historia |

- **Reputación:** cada bando te teme, te contrata o pone precio a tu cabeza. Cambia su moral, los precios, los contratos y si te sigue un cazarrecompensas.
- **Jefes:** rematarlos o perdonarlos cambia otros nodos. Los que perdonas pueden acabar luchando contigo.
- **Ecos:** lo que haces de ladrón vuelve de mercenario y de rey: quien te debe la vida pelea a tu lado, y quien te la guarda viene a cobrar. El mapa avisa antes.
- **Memoria:** cómo te mira cada bando y qué significa hoy, las cuentas pendientes y la crónica de tu vida.
- **Botín:** una de tres cosas la primera vez que terminas cada nodo, con lo que ganas y lo que pierdes. Las armas se gastan.
- **Ropa:** una prenda para el cuerpo, una para los hombros y una para el brazo. Lo que más protege, más pesa.
- **Sigilo** (ladrón): por la espalda se roba sin matar, y paga más.
- **Escudo, armas pesadas, compañeros y tropas** (mercenario).
- **Órdenes y reservas** (rey): eliges tropa, le das tres órdenes y cuentas los hombres que quedan. Los que caen faltan en la siguiente, y el pueblo también los cuenta.
- **Movimientos especiales:** tajo al rodar, salto con mazazo, molinete (desde mercenario) y grito de guerra (rey). La pausa los recuerda.
- **Magia robada:** la bolsa lleva dos objetos de un solo uso, comprados o quitados a quien los llevaba. Los pergaminos cuestan vida hasta el final de la incursión.
- **Entre etapas:** unas estampas cuentan cómo pasas de una vida a otra. Se saltan con un botón, Esc o B en el mando.
- **Final:** un capítulo por etapa con lo que hiciste. Lo que no has jugado se cuenta como pasado, no como tuyo, y se dice qué habría en otra vida.

La primera vez que se empieza de ladrón sale una intro de poco más de un minuto. Se salta en cualquier momento con cualquier tecla, un clic, un toque o un botón del mando, y se puede volver a ver desde el título.

La partida se guarda en el navegador. Desde el título se puede empezar directamente de
mercenario o de rey. Faltan por decisión: trepar, antorcha y cuerda. Las tres etapas
están pintadas enteras, con sus criaturas (`docs/superpowers/specs/2026-12-25-criaturas-design.md`).

## Jugar

Necesitas [Node.js](https://nodejs.org) 22 o superior.

```bash
npm install
npm run dev
```

| Acción | Tecla | Mando (nombres de Xbox) |
|---|---|---|
| Moverse | WASD o flechas | Palanca izquierda o cruceta |
| Golpe ligero / pesado | J / K | X / Y |
| Bloquear; de ladrón y fuera de la pelea, ir agachado | L | LB |
| Empellón con el escudo, de mercenario | L y J a la vez | LB y X |
| Molinete, desde mercenario | L y K a la vez | LB y Y |
| Agarrar; otra vez para rematar o lanzar. Por la espalda, robar. Cerca de una puerta, un cofre o una palanca, usarlos | I | B |
| Esquivar | Espacio | A |
| Tajo al rodar / salto con mazazo | Espacio y enseguida J / K | A y enseguida X / Y |
| Beber vino | Q | LT |
| Usar lo de la bolsa / cambiar cuál va primero | E / L y E a la vez | RT / LB y RT |
| Grito de guerra, de rey y con la furia llena | F | R3 o Ver |
| Dar órdenes, de rey: Conmigo, Cargad, Aguantad | O | RB |
| Ajustes del combate, con `?ajustes` en la dirección | T | |
| Pausa | Esc o P | Menú |

En los menús, el mando mueve el foco con la cruceta; A pulsa, B vuelve y LB y RB cambian de pestaña.

Vale cualquier mando o joystick que vea el navegador: se conecta y se pulsa un botón. Los que el navegador no sabe colocar (USB genéricos, palancas
arcade) empiezan con un reparto razonable, y en Ajustes, «Mando o joystick», se dice cuál es cada botón; se guarda por modelo en ese navegador.
Una página que mete el juego en un marco puede prohibir los mandos; el juego lo avisa en el título.

En el móvil aparecen mandos táctiles. Tumbado, la escena llena la pantalla y los mandos quedan dentro; el botón de las esquinas, arriba a la
derecha, quita además las barras del navegador. Safari no lo permite en el iPhone: allí hay que añadir el juego a la pantalla de inicio, y la partida
que se abre desde ese icono es otra. Quien prefiera la escena entera, con los mandos fuera, puede quitar «Llenar la pantalla» en Ajustes.

## Que juegue una IA

Con `?turnos` en la dirección, el combate espera a que le digas qué hacer. Cómo se usa: [`docs/jugar-por-turnos.md`](docs/jugar-por-turnos.md).
Primer informe hecho así: [la etapa de ladrón](docs/informes/etapa-de-ladron.md).

## Probarlo con gente

Con `?beta` en la dirección se juega una partida de prueba: se guarda aparte de la normal, una por persona, y puede anotar tiempos, caídas y dónde se
deja. Lo anotado se queda en el navegador y no se envía. Todo está en [`docs/beta`](docs/beta/informe.md): el recorrido, la ficha, lo medido y lo que falta
por decidir.

`npm run medir` pone a jugar a jugadores automáticos y cuenta dónde caen (`medidas/`). Compara; no dice si divierte.

## Ajustar el combate

Con el juego en marcha, pulsa T y mueve los deslizadores: los cambios se notan al
momento y se guardan en tu navegador. «Copiar» te da los valores para fijarlos en
[`src/sim/tuning.ts`](src/sim/tuning.ts), donde están todos los números: tiempos,
daños, estamina, vida y miedo.

Lo que hace que un golpe pese está en ese mismo archivo, en cuatro sitios:

- `DEFAULT_TUNING`, con deslizador: la pausa y el empuje («Peso»), cuánto se recuerda una pulsación adelantada y cuándo
  se puede uno cubrir o rodar tras un golpe («Respuesta»), y cuánto reaccionan los cuerpos, los destellos y las
  partículas («Efectos», que son adorno: a cero, el combate sale igual).
- `IMPACT`: la pausa y la sacudida de cada cosa: ligero, pesado, bloqueo, escudo, remate.
- `FEEL`: cómo se dobla el cuerpo, cuándo empieza a caer el arma, el tamaño de los destellos y el giro. Solo lo lee el dibujo.
- `ATTACKS`: los tiempos de cada golpe. `windup` es la carga, `active` el contacto y `recovery` la recuperación, en fotogramas.

Cómo se reparten, cómo avisan y cómo enseñan los enemigos está en el mismo archivo, en otros cuatro:

- `TACTICS`: la manera de cada cual. `front` espera de frente, `flank` busca la espalda, `pack` muerde y cambia de lado,
  `press` no devuelve el terreno y `wall` nunca rodea.
- `CROWD`: el sitio de cada cuerpo (`room`, `spread`, `shove`), las filas y calles donde esperan (`file`, `lane`, `next`), cuándo
  rodean (`crossAt`, `needs`) y los fotogramas entre dos golpes de enemigos distintos con escudo (`gap`, `gapSides`). Sin escudo manda `RULES.beat`.
- `TELL`: lo que delata al que viene, al que espera y al que ya se puede rematar. Solo lo lee el dibujo.
- `LEARNING`: la primera pelea, que enseña (`read`, `windup`, `damage`, `floor`, `patience`), y el tiempo de más con que avisan
  las tres primeras peleas de la primera incursión (`novice`). No toca nada más del juego.

Los textos de las lecciones, los consejos y las causas de cada golpe están en [`src/ui/hints.ts`](src/ui/hints.ts).

## Ajustar el aspecto

Quien juega tiene «Ajustes» en el título y en la pausa: volumen de música, efectos y ambiente, sacudidas de cámara, destellos y acercamientos,
calidad gráfica y si la escena llena la pantalla.
En automática, el juego pasa a la sencilla si va a tirones. Se guarda aparte de la partida.

Los números del dibujo están en [`src/render/look.ts`](src/render/look.ts):

- `MOODS`: el aire de cada nivel: tinte, contraluz, de qué lado viene y cuánto refleja el suelo.
- `LIGHT`: cuánto alumbran los fuegos a las figuras y el grosor del filo de luz.
- `SHADE`: las sombras de los pies.
- `LENS`: cuánto se adelanta la cámara, lo suave que va y los acercamientos.
- `PACE`: cuándo se rinde la calidad automática.
- `INK` y `FONT`: colores y letra de lo que se escribe sobre la escena. Los de la interfaz son las variables del principio de `src/style.css`.

La luz sobre las figuras está en `light.ts`; la niebla, el humo, las telas que se mueven y la hierba del primer plano, en `air.ts`; la cámara, en `lens.ts`,
que solo cambia lo que se ve y no toca las reglas. Las miniaturas de la interfaz salen de las láminas de siempre (`thumbs.ts`).

## Objetivos de una incursión

Cada nivel de [`levels.ts`](src/sim/levels.ts) puede llevar `goals`: los `main` hay que cumplirlos, los demás son por gusto y se cobran aparte.
Cómo va cada uno se mira en [`goals.ts`](src/sim/goals.ts), lo que se hace con las manos y lo que arde está en
[`chores.ts`](src/sim/chores.ts), y lo que se dice, en [`src/ui/goals.ts`](src/ui/goals.ts). Un nivel sin `goals` se juega como siempre.

Lo que un nivel puede pedir, y ya funciona:

- `spots`: carros y cofres que se registran, con su tiempo (`need`), su pelea (`of`) y su oro.
- `shade`: tramos junto a los carros donde, agachado, no te ven.
- `asleep` en una pelea: cómo están si nadie ha dado la voz antes. Con `dozes` duermen: no ven, pero oyen.
- `ward`: lo que se defiende. Arde (`fire`) hasta que se apaga. Con `road`, las peleas del camino, y `runs`, los que corren con la antorcha.
- `escort`: el estandarte, adónde va y en qué pelea se clava. Con `hunts`, los que van a por él.
- `runs` sin `ward`: el que echa a correr a dar el aviso. Con `unless` en una pelea, `asleep` no vale si ese aviso llegó.
- `gaps`: boquetes por los que se cae al río ([`river.ts`](src/sim/river.ts)). Quien cae se lleva sus monedas; los jefes, tú y los tuyos no caéis.
- **Series de los jefes** ([`patterns.ts`](src/sim/patterns.ts)): todos los jefes pelean en series fijas y en orden. Cada golpe puede llegar tarde (`hold`) o ser un amago (`feint`); si no te da, el jefe queda vendido (`open`). Encima, cada uno tiene su truco ([`tricks.ts`](src/sim/tricks.ts)): lo que hace falta para abrirlo (`key`) es distinto en cada pelea. `VITE_PRUEBA=1 npx vite build` hace una versión con botones para ir directo a ellos, que no guarda partida.
- **Movimiento** ([`motion.ts`](src/render/motion.ts)): golpes contados por poses, pies que pisan de verdad ([`steps.ts`](src/render/steps.ts)) y tronco y faldón que se doblan ([`cloth.ts`](src/render/cloth.ts)). Los golpes del héroe y los soldados están en [`clips.ts`](src/render/clips.ts); los de los demás enemigos de dos piernas, jefes incluidos, en [`folk.ts`](src/render/folk.ts). Cada uno da el paso que pide su velocidad (`TREADS`, en [`stance.ts`](src/render/stance.ts)). El del juego es `ahora`; `antes` es el viejo, que queda para comparar. Las criaturas tienen esqueleto propio y su movimiento va aparte, en [`wild.ts`](src/render/wild.ts). Solo cambia el dibujo: la simulación ni se entera. La versión de prueba trae la «Sala de movimiento» ([`lab.ts`](src/ui/lab.ts)), que pone lo último que ha entrado, o lo que esté a prueba, al lado de lo que había, sin decir cuál es cuál. Ahora, el reflejo de las hojas ([`gleam.ts`](src/render/gleam.ts)).
- **Trucos de los comunes** ([`knacks.ts`](src/sim/knacks.ts)): cada enemigo común tiene uno, con las mismas piezas que las series de los jefes. Hay un libro por etapa: el de ladrón (`KNACKS`), los que suma la gente de armas en la de mercenario (`WAR`) y los que cambian de final en la de rey (`CROWN`); `knackOf` da el que toca. Salen por cuenta (`tricks`), nunca en la lección ni en la primera pelea; desde la etapa de mercenario, además, de uno en uno y ninguno con un jefe delante. Cada uno lleva su consejo: `knackTip` al caer y `knackBrief` la primera vez que te alcanza.
- **Dificultad** ([`rigor.ts`](src/campaign/rigor.ts)): tres juegos de cambios sobre los ajustes de `tuning.ts`. Normal no cambia nada. Se guarda aparte de la partida y solo toca a los enemigos, no a tus compañeros.
- `calls`: el que pide flechas con el cuerno. Al tercer toque, además, llega ayuda.
- el objetivo `publico`: la grada, que premia la variedad y tira regalos ([`arena.ts`](src/sim/arena.ts)). `captive`: quien pelea a la fuerza y, si vive, vuelve a tu lado.
- `keys` en un enemigo y `kind` en un `spot`: celdas (`cell`) y la puerta de tus cosas (`gear`), que piden llaves; un fuego de brujo (`fire`) o el
  Corazón (`heart`), que también se tocan en plena pelea. Con `riot`, en qué pelea aparecen los presos soltados ([`jail.ts`](src/sim/jail.ts)).
- Un fuego de brujo encendido levanta a los muertos de su pelea una y otra vez; apagado, deja sombra. Con `dark` en una pelea, `asleep` pide
  que no quede ninguno ([`heist.ts`](src/sim/heist.ts)).
- Un `spot` también puede ser una catapulta (`engine`) o la escalera de la muralla (`stair`), en [`assault.ts`](src/sim/assault.ts); una puerta que
  atrancar (`bar`), la armadura (`armour`), una fosa abierta (`grave`), una puerta con leales detrás (`loyal`) o el escudo que enseña la verdad
  (`mirror`), en [`palace.ts`](src/sim/palace.ts). Con `when`, solo durante su pelea (`fight`) o desde que empieza (`after`).
- `via` en un enemigo: por dónde entra. Si eso se ha cerrado, no viene. `volley` en una pelea: caen flechas siempre, o mientras quede en pie quien se diga.
- `spare` en el objetivo `hombres`: cuántas bajas se perdonan.

Cómo queda la pared cuando algo ya está hecho (una reja abierta, una mesa vacía) son los `swaps` de cada sala ([`hall.ts`](src/render/hall.ts)).

Los números están en `RULES`: `wardBurn` a `menDouse` para el fuego, `shadeDepth` para la sombra, `wallEvery` a `bearerHp` para la muralla y el estandarte,
`gapDepth` a `hornCalls` para el puente, `crowdHits` a `captiveHp` para la arena, `flameRises` a `heartStuns` para la torre, y `rockFlight` a `mirrorStuns` para la fortaleza y la etapa de rey.

## Código

- `src/campaign`: las reglas del mapa: reputación, botín, precios y consecuencias. Los números están en [`balance.ts`](src/campaign/balance.ts); lo que vuelve de una
  etapa a otra, en [`echoes.ts`](src/campaign/echoes.ts); la historia que se guarda, en `chronicle.ts`; lo que se avisa antes de decidir, en `foresee.ts`; y las estampas y el final, en `saga.ts`.
- `src/sim`: las reglas del combate, sin nada de pantalla. Los niveles son datos en [`levels.ts`](src/sim/levels.ts).
- `src/sim/tactics.ts`, `lessons.ts`: el reparto de los enemigos alrededor del héroe, y la primera pelea, que enseña a pelear.
- `src/render`, `src/ui`: lo que se ve y se toca. Las tres etapas están pintadas al óleo; lo propio de la de rey está en `crown.ts`. Quién va vestido de qué en cada nivel lo decide `rigOf`, en `rigs.ts`.
- `src/pad.ts`, `src/ui/padNav.ts`, `src/ui/padSetup.ts`: el mando o el joystick, en la pelea, en los menús y al configurar sus botones.
- `src/render/crowd.ts`: quién se pinta delante cuando se junta mucha gente, para que nunca se te pierda de vista.
- `src/render/pose.ts`, `body.ts`: la postura de cada momento, y lo que el cuerpo le añade: la sacudida, los pies que no patinan y el giro.
- `src/render/art`: las láminas pintadas. Cada personaje es una lámina con sus piezas sueltas (`rigs.ts` dice dónde está
  cada una) que `puppet.ts` monta sobre el esqueleto de `pose.ts`. Se preparan con `tools/arte.py`, que necesita Pillow y numpy.
- `docs/laminas`: los prompts de cada lámina, por etapas, con sus imágenes de referencia.
- `src/audio`: la mezcla (`mixer`), los golpes y voces (`effects`), la música (`music`) y el ambiente de cada lugar (`bed`). Cada etapa
  tiene sus pistas y cada jefe, la suya. El volumen de cada canal está en `LEVELS`, en `mixer.ts`.
- `public/pistas`: la música. Va fuera de `index.html` porque pesa 18 MB, y se pide según hace falta.
- `public/intro`: los cuadros, los clips, la música y la voz de la intro, también fuera de `index.html`. Cada cuadro tiene un clip que le da vida; si no llega a tiempo o se pide menos movimiento, se mueve el cuadro. Qué se ve, se dice y suena en cada segundo está en `src/campaign/intro.ts`; la pinta `src/render/cinema.ts` y la lleva `src/ui/film.ts`.
- `docs/musica.md`: cómo se hacen las pistas y los efectos, con los prompts de la música.
- `test`: pruebas de las reglas y partidas automáticas. Comprueban que leer al enemigo termina todos los nodos y que machacar un botón no basta.

```bash
npm test        # pruebas
npm run build   # deja el juego en dist: index.html, la música en pistas/ y la intro en intro/
```

## Derechos

Juego de fans sin ánimo de lucro: no se vende, no lleva anuncios y no pide dinero.
No tiene relación con los dueños de la marca Conan (Conan Properties International)
ni cuenta con su permiso. Conan y su mundo son creación de Robert E. Howard.

El juego toma nombres solo de los relatos de Howard, no de películas, cómics, otros
juegos ni autores posteriores. Las láminas al óleo (`src/render/art`) están generadas con inteligencia
artificial en [Higgsfield](https://higgsfield.ai), en [Gemini](https://gemini.google.com) y en [fal](https://fal.ai), y recortadas y montadas aquí. La música, los efectos y las voces
están generados con [ElevenLabs](https://elevenlabs.io) y montados aquí; sus condiciones, en [`docs/licencia-sonido.md`](docs/licencia-sonido.md). Qué es de
Howard y qué es inventado está en la [sección 2 del documento de diseño](docs/documento-de-diseno.md).
