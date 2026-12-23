# De ladrón a rey

*Título provisional.*

Beat'em up 2D de espada y brujería. Cada nivel es una incursión corta sobre un
mapa de reinos que reacciona a lo que haces, y tu personaje envejece por tres
etapas (ladrón, mercenario y rey) que cambian cómo se juega.

- [Documento de diseño](docs/documento-de-diseno.md)
- [Diseño del prototipo](docs/superpowers/specs/2026-12-23-prototipo-combate-design.md)

## Estado: prototipo de combate

Una incursión, «El callejón de la torre», para responder a una pregunta: ¿el
combate pesa? Cinco encuentros con guardias, bandidos y brutos, y un capitán al
que se remata o se perdona. Aún no hay mapa, botín ni reputación.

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
| Bloquear | L |
| Agarrar; otra vez para rematar o lanzar | I |
| Esquivar | Espacio |
| Ajustes del combate | T |
| Pausa | Esc o P |

En el móvil aparecen mandos táctiles.

## Ajustar el combate

Con el juego en marcha, pulsa T y mueve los deslizadores: los cambios se notan al
momento y se guardan en tu navegador. «Copiar» te da los valores para fijarlos en
[`src/sim/tuning.ts`](src/sim/tuning.ts), donde están todos los números: tiempos,
daños, estamina, vida y miedo.

## Código

- `src/sim`: las reglas del combate, sin nada de pantalla. Se pueden llevar a otro motor.
- `src/render`, `src/audio.ts`, `src/ui`: lo que se ve, se oye y se toca. Arte y sonido provisionales.
- `test`: pruebas de las reglas y partidas automáticas. Comprueban que machacar un botón no gana y que leer al enemigo sí.

```bash
npm test        # pruebas
npm run build   # deja el juego en un solo archivo: dist/index.html
```

## Decisiones pendientes

- Bárbaro original vendible o fan game gratuito de Conan.
- Tras el prototipo: seguir en navegador o pasar a Godot.
- Nombre del juego y del protagonista, si es original.
