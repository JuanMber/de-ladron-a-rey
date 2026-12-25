# De ladrón a rey

Juego de fans de Conan, gratuito y no oficial. Se juega en el navegador.

Beat'em up 2D de espada y brujería. Cada nivel es una incursión corta sobre un
mapa de reinos que reacciona a lo que haces, y Conan envejece por tres
etapas (ladrón, mercenario y rey) que cambian cómo se juega.

- [Documento de diseño](docs/documento-de-diseno.md)
- [Diseño del prototipo de combate](docs/superpowers/specs/2026-12-23-prototipo-combate-design.md)
- [Diseño del vertical slice](docs/superpowers/specs/2026-12-23-vertical-slice-design.md)
- [Diseño de la etapa de mercenario](docs/superpowers/specs/2026-12-23-mercenario-design.md)

## Estado: etapas de ladrón y mercenario

Dos etapas, cada una con su mapa de cuatro nodos y su manera de pelear.

**Ladrón, en Zamora.** Vas solo y por la espalda.

| Nodo | Controla | Jefe | Lo propio |
|---|---|---|---|
| El callejón de la torre | La Guardia | Capitán de la guardia | Asalto directo |
| La caravana | Los Cuervos | El Tuerto | Campamento dormido, arqueros |
| Las mazmorras | El culto de Set | Sacerdote de Set | Entras sin armas; muertos que se levantan |
| La Torre del Elefante | Yara | Yara | Se abre tras dos incursiones; cierra la etapa |

**Mercenario, entre Aquilonia y Cimmeria, diez años después.** Vas de frente, con escudo y con gente.

| Nodo | Tipo | Jefe | Lo propio |
|---|---|---|---|
| La aldea | Defensa | Brenna la Loba | Oleadas; si arde el granero, pierdes |
| El puente | Batalla | El campeón del otro bando | Eliges para qué reino luchas |
| El foso | Arena | El simio gris | Lobos y fieras; se entra solo |
| La fortaleza | Asalto | El general Ulmar | Derribas la puerta bajo las flechas; cierra la etapa |

- **Reputación:** cada bando te teme, te contrata o pone precio a tu cabeza. Cambia su moral, los precios, los contratos y si te sigue un cazarrecompensas.
- **Jefes:** rematarlos o perdonarlos cambia otros nodos. Los que perdonas pueden acabar luchando contigo.
- **Botín:** una de tres cosas la primera vez que terminas cada nodo. Las armas se gastan.
- **Sigilo** (ladrón): por la espalda se roba sin matar, y paga más.
- **Escudo, armas pesadas, compañeros y tropas** (mercenario).

La partida se guarda en el navegador. Desde el título se puede empezar directamente de
mercenario. Faltan por decisión: trepar, antorcha, cuerda y veneno, y la etapa de rey.

## Jugar

Necesitas [Node.js](https://nodejs.org) 22 o superior.

```bash
npm install
npm run dev
```

| Acción | Tecla |
|---|---|
| Moverse | WASD o flechas |
| Golpe ligero / pesado | J / K |
| Bloquear; de ladrón y fuera de la pelea, ir agachado | L |
| Empellón con el escudo, de mercenario | L y J a la vez |
| Agarrar; otra vez para rematar o lanzar. Por la espalda, robar | I |
| Esquivar | Espacio |
| Beber vino | Q |
| Ajustes del combate | T |
| Pausa | Esc o P |

En el móvil aparecen mandos táctiles.

## Ajustar el combate

Con el juego en marcha, pulsa T y mueve los deslizadores: los cambios se notan al
momento y se guardan en tu navegador. «Copiar» te da los valores para fijarlos en
[`src/sim/tuning.ts`](src/sim/tuning.ts), donde están todos los números: tiempos,
daños, estamina, vida y miedo.

## Código

- `src/campaign`: las reglas del mapa: reputación, botín, precios y consecuencias.
- `src/sim`: las reglas del combate, sin nada de pantalla. Los niveles son datos en [`levels.ts`](src/sim/levels.ts).
- `src/render`, `src/ui`: lo que se ve y se toca. La etapa de ladrón (sus cuatro niveles y el mapa), la aldea, el puente y el foso ya están pintados al óleo. Lo demás sigue con dibujo provisional hecho por código.
- `src/render/art`: las láminas pintadas. Cada personaje es una lámina con sus piezas sueltas (`rigs.ts` dice dónde está
  cada una) que `puppet.ts` monta sobre el esqueleto de `pose.ts`. Se preparan con `tools/arte.py`, que necesita Pillow y numpy.
- `docs/laminas`: los prompts de cada lámina, por etapas, con sus imágenes de referencia.
- `src/audio`: la mezcla (`mixer`), los golpes y voces (`effects`), la música compuesta sobre la marcha (`music`) y el
  ambiente de cada lugar (`bed`). El volumen de cada canal está en `LEVELS`, en `mixer.ts`.
- `test`: pruebas de las reglas y partidas automáticas. Comprueban que leer al enemigo termina todos los nodos y que machacar un botón no basta.

```bash
npm test        # pruebas
npm run build   # deja el juego en un solo archivo: dist/index.html
```

## Derechos

Juego de fans sin ánimo de lucro: no se vende, no lleva anuncios y no pide dinero.
No tiene relación con los dueños de la marca Conan (Conan Properties International)
ni cuenta con su permiso. Conan y su mundo son creación de Robert E. Howard.

El juego toma nombres solo de los relatos de Howard, no de películas, cómics, otros
juegos ni autores posteriores. La música y las voces se hacen aquí, y
el dibujo provisional también. Las láminas al óleo (`src/render/art`) están generadas con inteligencia
artificial en [Higgsfield](https://higgsfield.ai) y en [Gemini](https://gemini.google.com), y recortadas y montadas aquí. Las grabaciones de
golpes, pasos y metal son de [Kenney](https://kenney.nl), de dominio público (CC0). Qué es de
Howard y qué es inventado está en la [sección 2 del documento de diseño](docs/documento-de-diseno.md).
