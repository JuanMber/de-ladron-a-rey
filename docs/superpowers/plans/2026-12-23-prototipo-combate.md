# Prototipo de combate: plan de implementación

**Objetivo:** una incursión jugable en el navegador que permita juzgar si el combate pesa.

**Arquitectura:** `src/sim` contiene las reglas puras y deterministas (60 pasos/s, azar con semilla) y emite eventos. `src/render`, `src/audio.ts` y `src/ui` solo leen el estado y esos eventos. `src/main.ts` los une con un bucle de paso fijo.

**Tecnología:** TypeScript, Canvas 2D, Vite (un único HTML), Vitest.

**Diseño:** [2026-12-23-prototipo-combate-design.md](../specs/2026-12-23-prototipo-combate-design.md)

## Reglas globales

- `src/sim` no usa DOM, reloj ni `Math.random`.
- Todo número ajustable está en `src/sim/tuning.ts`.
- Textos del juego en español. Sin nombres de la marca Conan.

## Archivos

| Archivo | Responsabilidad |
|---|---|
| `src/sim/tuning.ts` | `Tuning`, `DEFAULT_TUNING`, `sanitizeTuning(raw: unknown): Tuning` |
| `src/sim/types.ts` | `Fighter`, `World`, `Input`, `SimEvent`, estados |
| `src/sim/fighter.ts` | Crear luchadores, ataques, estamina, recibir golpes |
| `src/sim/morale.ts` | Miedo, duda, huida, rendición |
| `src/sim/ai.ts` | Decisiones de los enemigos y turnos de ataque |
| `src/sim/world.ts` | `createWorld(seed, tuning)`, `step(world, input)`, encuentros, final |
| `src/input.ts` | Teclado, táctil y memoria de pulsaciones |
| `src/render/*` | Cielo y callejón, figuras, partículas, marcadores |
| `src/ui/panel.ts` | Panel de ajustes |
| `src/audio.ts` | Golpes provisionales sintetizados |

## Tareas (cada una: prueba que falla, código, prueba que pasa, commit)

- [ ] **1. Golpes y estamina.** Un golpe acierta solo en sus fotogramas activos, una vez por enemigo, de frente y en la misma línea de profundidad. Congela la acción (`hitstop`) y empuja. Atacar, bloquear y esquivar gastan estamina; a cero quedas agotado y recibes más daño. El tercer golpe ligero seguido separa al enemigo: no hay combo infinito.
- [ ] **2. Defensa y agarre.** El bloqueo solo cubre de frente y se rompe sin estamina. La esquiva tiene invulnerabilidad parcial. El escudo del bruto para golpes ligeros y se rompe con pesados. Agarrar a un enemigo débil permite rematar; si no, se le lanza. El remate no gasta estamina.
- [ ] **3. Moral e IA.** Un remate cerca asusta. Con poca moral dudan; sin moral, el bandido huye y los demás huyen o se rinden. No atacan más enemigos a la vez que `maxAttackers`.
- [ ] **4. Nivel.** Cinco encuentros con cámara fija, reintento desde el encuentro actual, capitán que cae de rodillas y elección entre rematar y perdonar.
- [ ] **5. Pantalla, entrada, sonido y panel.** Comprobado en Chromium con capturas de escritorio y móvil.
- [ ] **6. Equilibrio.** Partidas automáticas con varias semillas: quien solo machaca el golpe ligero pierde; quien lee al enemigo gana.
- [ ] **7. Entrega.** README con controles, compilación en un HTML, prueba automática en GitHub y enlace jugable.

## Casos que el diseño no menciona y tienen su prueba

1. El último enemigo huye o se rinde: el encuentro termina igual.
2. Golpean al héroe mientras agarra: nadie se queda congelado.
3. La pestaña pierde el foco con una tecla pulsada: se suelta y el juego se pausa.
4. Pantallas de 120 Hz o pestaña dormida: la velocidad del juego no cambia.
5. Ajustes guardados corruptos: se usan los originales.
