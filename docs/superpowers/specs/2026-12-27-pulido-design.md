# Fase 6: pulido, accesibilidad y control de calidad

No añade niveles, enemigos ni sistemas. Cierra lo que fallaba y deja igual lo que funcionaba.

## Reglas

1. La mano dice lo que va a hacer antes de hacerlo, y si no puede, por qué: lejos, más al fondo, con alguien encima o falta algo.
2. Con dos cosas al alcance manda lo urgente: quien está en el suelo o al alcance de un remate va antes que un cofre, y un enemigo encima impide trajinar.
3. A quien juega se le ve siempre. Los tuyos se apartan y, si no pueden, se pintan detrás.
4. Los números que se ven son los de la tropa. Caen de ella solo los suyos, no los que se te unen por el camino.
5. No se cuenta como tuyo lo que no has jugado.
6. Nada que se pueda leer impide seguir: toda estampa se salta y la partida se guarda antes.

## Interacciones (`src/sim/chores.ts`, `src/render/chores.ts`)

`handAt` decide qué hace la mano y `hitchAt` por qué no puede. La simulación, el rótulo, los turnos y los mandos preguntan a las mismas dos funciones:
lo que se lee es lo que pasa. El motivo sale en gris, sin tecla.

## Multitud (`CROWD` en `tuning.ts`, `tactics.ts`, `src/render/crowd.ts`)

- `yieldTo`: los aliados que pelean cuerpo a cuerpo te dejan sitio. Los arqueros no: moverlos les quitaba el tiro. Con el jefe de rodillas no actúa,
  porque entonces se apartan de otra manera.
- `crowd.ts` ordena por profundidad y pone delante a quien juega cuando coinciden.
- Los rótulos se apartan entre sí, del consejo, del marcador y de lo que se recorta al llenar la pantalla.

## Mapa y órdenes (`src/ui/campaign.ts`, `src/sim/allies.ts`)

- La tropa o el contrato se eligen al pie, encima de «Entrar», en todas las pantallas.
- Los objetivos van en dos carteles: lo que hay que hacer y lo que se puede hacer además. Lo secundario se pliega.
- `forces(w)` da los que están en pie, en reserva y caídos; `ranksAt` da lo mismo antes de entrar.
- `Stats.others` separa a los caídos que no eran de la tropa elegida.

## Estampas, resumen y final (`src/campaign/saga.ts`, `src/ui/story.ts`)

- `opening(c)` cuenta cómo empieza cada etapa y `ending(c)`, cómo acaba todo. Usan los decorados y mapas del juego: no hay arte nuevo.
- `Campaign.start` es la primera etapa jugada de verdad. Lo anterior sale como «lo que se cuenta de ti».
- Las partidas de antes no lo llevaban. `startIn` lo deduce: su pasado es calcado al que se regala y no tiene ni una decisión apuntada. Ante la duda, es tuyo.
- `settle` devuelve también `chosen` (lo que decidiste) y `owed` (lo que volverá en otra etapa).
- `otherwise(c)` propone hasta tres cosas que esta vida no vio.

## Mando, sonido y pantalla

- `src/pad.ts` lee el mando y lo traduce a las mismas pulsaciones que el teclado. Los textos nombran los botones de lo último que se tocó.
- `src/ui/padNav.ts` mueve el foco por cercanía. No hay menús aparte para el mando.
- Quien cae machacando un botón no se levanta sin querer: hace falta un respiro o pulsar Menú.
- `src/audio/volume.ts`: música, efectos y ambiente por separado, y el silencio general encima. Se guarda en `ladron-rey:sonido`, aparte de la partida.
- «Llenar la pantalla» recorta la escena por arriba, que es cielo, y mete los mandos dentro. En el mapa y por turnos no actúa.

## Comprobaciones

`test/lives.test.ts` juega cuatro vidas enteras, de Zamora al final: distintas tropas, contratos, compras, perdones y huidas, guardando y abriendo la
partida a cada paso. Exige que las doce terminen, que ningún objetivo se quede sin resolver, que las cuentas cuadren y que nadie acabe sin salida.
