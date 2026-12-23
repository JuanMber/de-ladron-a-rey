# De ladrón a rey

*Título provisional.*

Beat'em up 2D de espada y brujería. Cada nivel es una incursión corta sobre un
mapa de reinos que reacciona a lo que haces, y tu personaje envejece por tres
etapas (ladrón, mercenario y rey) que cambian cómo se juega.

- [Documento de diseño](docs/documento-de-diseno.md)
- [Diseño del prototipo de combate](docs/superpowers/specs/2026-12-23-prototipo-combate-design.md)
- [Diseño del vertical slice](docs/superpowers/specs/2026-12-23-vertical-slice-design.md)

## Estado: vertical slice, etapa de ladrón

Un mapa con cuatro nodos, y un mapa que recuerda:

| Nodo | Controla | Jefe | Lo propio |
|---|---|---|---|
| El callejón de la torre | La Guardia | Capitán de la guardia | Asalto directo |
| La caravana | Los Cuervos | El Tuerto | Campamento dormido, arqueros |
| Las mazmorras | El culto de la Sierpe | Sacerdote serpiente | Entras sin armas; muertos que se levantan |
| La torre | El culto de la Sierpe | El hechicero | Se abre tras dos incursiones; cierra la etapa |

- **Reputación:** cada bando te teme, te contrata o pone precio a tu cabeza. Cambia su moral, los precios, los contratos y si te sigue un cazarrecompensas.
- **Jefes:** rematarlos o perdonarlos cambia otros nodos.
- **Botín:** una de tres cosas la primera vez que terminas cada nodo. Las armas se gastan.
- **Sigilo:** por la espalda se roba sin matar, y paga más.

La partida se guarda en el navegador. Faltan por decisión: trepar, los aliados como
recompensa, antorcha, cuerda y veneno, y las etapas de mercenario y rey.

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
| Bloquear; fuera de la pelea, ir agachado | L |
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
- `src/render`, `src/audio.ts`, `src/ui`: lo que se ve, se oye y se toca. Arte y sonido provisionales.
- `test`: pruebas de las reglas y partidas automáticas. Comprueban que leer al enemigo termina los cuatro nodos y que machacar un botón no basta.

```bash
npm test        # pruebas
npm run build   # deja el juego en un solo archivo: dist/index.html
```

## Decisiones pendientes

- Bárbaro original vendible o fan game gratuito de Conan.
- Seguir en navegador o pasar a Godot.
- Nombre del juego y del protagonista, si es original.
