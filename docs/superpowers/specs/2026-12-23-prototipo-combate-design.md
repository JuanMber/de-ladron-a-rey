# Prototipo de combate: «El callejón de la torre»

Aprobado por Juan el 23 de diciembre de 2026. Parte de [documento-de-diseno.md](../../documento-de-diseno.md), sección 9.

## Para qué

Responder a una pregunta antes de construir el mapa: **¿el combate pesa?**
Si no pesa, se ajusta o se replantea aquí, donde es barato.

## Qué incluye

- **Escenario:** callejón nocturno que acaba al pie de una torre. 3-5 minutos.
- **Protagonista:** ladrón bárbaro original, sin nombre, con espada.
- **Controles:** golpe ligero, golpe pesado, bloqueo, esquiva, agarre y remate. Todos gastan estamina menos el remate.
- **Enemigos:** guardia básico; bandido rápido que huye si se asusta; bruto con escudo que se rompe.
- **Mini-jefe:** capitán de la guardia. Al vencerlo se elige entre rematarlo o perdonarlo.
- **Moral:** los remates asustan a los enemigos cercanos, que dudan, huyen o se rinden.
- **Peso:** anticipación visible, pausa al impactar, retroceso y sacudida de cámara, con un panel para ajustarlos mientras se juega.
- **Arte:** siluetas sobre cielo de tormenta. Sin arte final.
- **Dónde:** navegador, con teclado y con controles táctiles en el móvil.

## Qué no incluye

Mapa, botín, reputación, las etapas de mercenario y rey, magia, armas alternativas, vino y demás objetos, sonido final.

**Sería un fracaso** que se gane machacando un botón, o que los golpes parezcan atravesar aire.

## Enfoques

| Enfoque | A favor | En contra |
|---|---|---|
| **Navegador (elegido por Juan)** | Se prueba con un enlace; ajustes en minutos | Si se pasa a Godot, el código se reescribe |
| Godot | El trabajo sirve para el juego final y Steam | Cada prueba es más lenta y hay que instalarlo |

## Decisiones técnicas (de Claude, corregibles)

- TypeScript y Canvas 2D, sin motor de juego. Vite para compilar y Vitest para las pruebas.
- Las reglas del combate (`src/sim`) no saben nada de la pantalla. Avanzan a 60 pasos por segundo y se prueban solas. Así los tiempos, daños y reglas se pueden llevar a Godot.
- Todos los números ajustables viven en un solo archivo, que es el que edita el panel.
- Profundidad de beat'em up clásico: se camina también hacia el fondo y hacia delante del callejón.
- Morir reinicia el encuentro actual, no el nivel entero.
- Se compila en un único HTML para poder compartirlo con un enlace.
