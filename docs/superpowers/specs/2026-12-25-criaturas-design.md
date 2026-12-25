# Criaturas: que no todos sean señores con espada

Estado: todo en el juego, criaturas y posturas.

## El problema

Casi todo el reparto usa la misma plantilla de nueve piezas, el mismo esqueleto y las mismas posturas. Cambia la ropa, no la silueta. Solo el lobo, el simio y la sierpe se distinguen de lejos.

## La regla

Los humanos siguen siendo humanos: lo sobrenatural asusta porque es raro. Cada criatura tiene **su propio esqueleto**, sale una vez y se vence de una manera distinta. Todas vienen de relatos de Howard.

| Criatura | Dónde | De dónde sale | Qué la hace distinta al jugar |
|---|---|---|---|
| El demonio del anillo | La alcoba, cuando cae Ascalante | *The Phoenix on the Sword* | Encorvado y muy rápido. Salta de sombra en sombra; se le pega cuando aterriza. |
| El demonio de hierro | Shamar, contra la puerta | *The Devil in Iron* | La espada rebota. Se agrieta con golpes pesados o haciendo que falle contra la muralla; entonces sangra hierro. |
| Tsotha-lanti sin cabeza | Shamu, al rematarlo | *The Scarlet Citadel* | El cuerpo sigue peleando a ciegas y la cabeza vuela y lanza conjuros. No necesita lámina. |
| Arpello sin máscara | El trono, a media vida | Los hombres serpiente de *The Shadow Kingdom* | De cintura para abajo es una serpiente: barre con la cola, se yergue y muerde. |
| La araña | La Torre del Elefante, antes de Yara | *The Tower of the Elephant* | Baja del techo, escupe seda que frena y se retira por la pared. |

## Los humanos, sin láminas nuevas

Posturas y proporciones propias por tipo: bandidos agachados, cultistas encorvados, guardias rectos, muertos que arrastran una pierna, brutos de piernas cortas. Las posturas están en `src/render/stance.ts`; las proporciones (`legs`, `reach`, `head.size`), en `src/render/rigs.ts`.

## Tsotha-lanti sin cabeza

Reglas en `src/sim/severed.ts`. La cabeza vuela fuera de alcance y baja para conjurar o lanzarse: ahí se le pega. El cuerpo no ve, va a donde oye ruido; quieto o en guardia, no te encuentra. Si se tumba el cuerpo, la cabeza baja a levantarlo. Muerta la cabeza, el cuerpo cae de rodillas y se le remata.

## Las otras cuatro

Reglas en `src/sim/beasts.ts`; números en `src/sim/tuning.ts`; pruebas en `test/beasts.test.ts`. Cada una tiene su dibujo (`fiend.ts`, `iron.ts`, `naga.ts`, `spider.ts` en `src/render`) y todas comparten las herramientas de `limbs.ts`.

- **El demonio del anillo.** Al caer Ascalante, se queda de rodillas y llega el demonio. En las sombras es una mancha con dos brasas y no se le toca. Sale, salta y al aterrizar queda agotado algo más de un segundo. Por debajo de media vida encadena dos saltos. Vencido, se decide sobre Ascalante.
- **El demonio de hierro.** Golpea la puerta mientras nadie le estorbe. Entero, los golpes ligeros rebotan y te frenan; los pesados lo agrietan, y también fallar su mazazo pegado a la muralla. Abierto recibe daño unos siete segundos, y luego el hierro se cierra.
- **Arpello.** A media vida se quita la máscara y su guardia huye. Las escamas dejan pasar el 60 % del daño; con la cabeza en el suelo tras fallar el mordisco, entra el 150 %. La cola barre a los dos lados y se puede parar. Con Tsotha-lanti vivo, además levanta muertos.
- **La araña.** Espera en el techo. Su sombra te sigue y enrojece antes de caer. Abajo muerde o escupe seda; enredado andas a menos de la mitad y rodar te suelta. Al rato vuelve a trepar.

El demonio del anillo, el de hierro y la araña son jefes de paso (`passing`): mueren sin pedir clemencia, y vencerlos devuelve algo de vida y deja un trago de vino.
