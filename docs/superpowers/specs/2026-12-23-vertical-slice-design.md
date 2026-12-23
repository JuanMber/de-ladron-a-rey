# Vertical slice: el mapa con 4 nodos

Pedido por Juan el 23 de diciembre de 2026. Parte de [documento-de-diseno.md](../../documento-de-diseno.md), secciones 4 a 6 y 9. Los detalles que el documento no fija son decisiones de Claude, corregibles.

> Los nombres de este documento cambiaron al decidir que es un juego de fans de Conan: Karsum es Zamora, la Corona es Aquilonia, los Clanes son los de Cimmeria, la Sierpe es Set y el hechicero es Yara.

## Para qué

Comprobar el segundo pilar en juego: **el mapa recuerda**. Lo que haces en una incursión tiene que notarse en la siguiente, sin convertir el mapa en gestión.

## El mapa

Una pantalla: la ciudad de Karsum y su comarca. Cada nodo enseña riesgo, botín, quién lo controla y qué ha cambiado por tu culpa.

| Nodo | Tipo | Controla | Jefe | Lo propio |
|---|---|---|---|---|
| El callejón de la torre | Asalto | La Guardia | Capitán | El prototipo, tal cual |
| La caravana | Robo en el camino | Los Cuervos | El Tuerto | Campamento dormido, arqueros |
| Las mazmorras | Fuga | El culto de la Sierpe | Sacerdote serpiente | Empiezas solo con una daga; muertos que se levantan |
| La torre | Matar al hechicero | El culto de la Sierpe | El hechicero | Se abre tras 2 incursiones. Final de la etapa |

Las incursiones hechas se pueden repetir por la mitad del oro y sin botín a elegir.

## Reputación

La Guardia y Los Cuervos llevan dos cuentas: **miedo** y **favor**. De ahí sale lo que se ve:

| Estado | Cuándo | Efecto |
|---|---|---|
| Te temen | miedo 3 o más | Los suyos se quiebran antes, pero te cobran más |
| Precio a tu cabeza | favor -3 o menos | Un cazarrecompensas se suma a tus incursiones y te cobran mucho más |
| Te contratan | favor 3 o más | Te cobran menos y te pagan un extra por golpear a otros |
| Indiferentes | el resto | Nada |

Rematar da miedo; dejar vivos a los rendidos y perdonar al jefe da favor; asaltar a uno alegra al otro.

## Consecuencias directas

- Perdonar al capitán: un guardia te devuelve tu arma en las mazmorras. Rematarlo: la Guardia pelea sin mando.
- Perdonar al Tuerto: sus Cuervos se llevan a parte de la guardia del callejón. Rematarlo: los bandidos pelean sin jefe.
- Perdonar al sacerdote: te cuenta cómo cansar al hechicero (menos vida). Rematarlo: menos muertos en la torre.

## Botín

Al acabar eliges 1 de 3: arma, armadura, oro, vino o fama. Armas con identidad: hacha (lenta, rompe escudos), lanza (alcance), daga (rápida, corta). Se gastan y se rompen; siempre queda la espada vieja. El oro compra vino, reparaciones y sobornos en el propio mapa.

## Etapa de ladrón

- **Sigilo ligero:** hay guardias que aún no te han visto. Agachado (mantener bloqueo fuera de combate) no haces ruido. Por la espalda les robas la bolsa y los duermes: más oro, sin muertos. Si te ven, pelea normal.
- **Vino:** cura, pero si abusas te emborrachas.

## Fuera de esta entrega

Trepar, la recompensa de aliado, las etapas de mercenario y rey, y arte o sonido final.

## Cómo se construye

- `src/campaign`: reglas del mapa, puras y con pruebas. Convierte la campaña en la preparación de una incursión y su resultado en cambios.
- `src/sim`: los niveles pasan a ser datos (`levels.ts`). Se añaden proyectiles, peligros en el suelo, sigilo, armas, vino y enemigos nuevos.
- `src/render`: un decorado por nodo.
- La partida se guarda en el navegador; si lo guardado está roto, se empieza de cero.

## Cómo sabremos que está bien

- Partidas automáticas: leer al enemigo termina los cuatro nodos; machacar no termina ninguno.
- Dos partidas con decisiones opuestas dejan mapas distintos.
