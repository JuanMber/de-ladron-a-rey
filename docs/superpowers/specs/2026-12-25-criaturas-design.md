# Criaturas: que no todos sean señores con espada

Estado: Tsotha-lanti sin cabeza y las posturas de los humanos ya están en el juego. Las otras cuatro criaturas esperan sus láminas (prompts en `docs/laminas/README.md`).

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
