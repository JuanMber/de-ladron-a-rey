# Equilibrio: lo medido y lo que queda por decidir

**Todo lo de aquí lo han jugado jugadores automáticos, no personas.** Sirven para encontrar atascos, comparar y descartar. No dicen si algo
divierte, ni cuánto le costará a alguien. Se repite con `npm run medir -- <qué> <quién> <partidas> <semilla> [niveles] [cambios]`.

| Quién juega | Cómo |
|---|---|
| Atento | Reacciona en 0,23 s, bloquea, esquiva y cumple objetivos |
| Novato | Mira cada 0,4 s, esquiva tarde lo que sale del suelo y a veces falla |
| Lento | Igual, cada 0,6 s |
| De un solo truco | Repite siempre lo mismo |

Salvo que se diga, cada incursión empieza con el equipo del principio de su etapa, sin compras. Con muestras de 5 a 20 partidas, una diferencia
de una caída no significa nada: solo se saca algo de las grandes.

## Cuánto avisan los golpes

El aviso es lo que tarda en llegar el golpe desde que se ve venir; el hueco, lo que queda abierto después. A una persona le cuesta alrededor de un
cuarto de segundo reaccionar a algo que espera, y más si tiene que elegir.

| Golpe | Quién | Aviso | Hueco | Quita |
|---|---|---|---|---|
| Puñalada | Bandidos, cultistas, Sacerdote de Set | 0,35 s | 0,43 s | 9 |
| Mordisco | Lobos | 0,40 s | 0,50 s | 8 |
| Tajo, que puede encadenar un barrido | Siete de los doce jefes | 0,45 s | 0,27 s | 14 |
| Ejecución, aro rojo | Los mismos y el campeón del puente | 0,83 s | 0,90 s | 32 |
| Mazazo, aro rojo | Brutos, el simio | 0,80 s | 0,83 s | 28 |
| Rayo | Yara, Tsotha-lanti | 0,73 s | 0,67 s | 15 |
| Fuego del suelo | Yara, Tsotha-lanti | 0,83 s | 1,10 s | 20 cada uno |

Ningún golpe llega antes de 0,35 s. Los que tumban avisan más del doble. No hay motivo para tocar los avisos en general.

## Lo que se ha encontrado

**1. Siempre se cae en el jefe.** En las peleas corrientes, el novato casi nunca cae. En el jefe, hasta 10 veces. La subida no es de una
incursión a otra, sino de un tramo al siguiente.

**2. A Yara y a Tsotha-lanti el novato casi nunca les gana.** Yara, 0 de 20 partidas; Tsotha, 4 de 20. Lanzan un conjuro cada dos segundos y medio y desaparecen si te acercas: quien atiende a todos los avisos apenas encuentra cuándo pegar. En las
demás peleas, tras dos caídas los enemigos vienen de uno en uno; con un jefe delante no hay ninguna ayuda. → `respiro`

**3. El capitán del callejón es el primer muro.** 5 caídas de media en la primera incursión, casi todas por su ejecución y su tajo. → `aviso`

**4. Repetir el golpe pesado es lo más rentable.** Sin defenderse nunca, gana el 57 % de las partidas. Quien además se defiende y solo pega
fuerte acaba el callejón en 152 s, contra 218 s de quien mezcla los golpes, sin caer más. Los otros siete trucos (solo ligero, rodar y cortar, saltar,
agarrar, empellón, molinete, cubrirse) no ganan ni un tercio: no hay más abusos claros. → `pesado`

**5. El final es más fácil que el camino.** El novato cae 0,1 veces en el trono y 0,4 en Shamar; en el puente, 11. Parte es buscado: de rey mandas
una tropa. Pero el último jefe, el de toda la historia, es de los que menos resisten. → `final`

**6. La caja de rey no tiene en qué gastarse, si solo se compra lo necesario.** Comprando vino y arreglos se llega al trono con unas 1.200 monedas. Los
jugadores automáticos no reparten tierras ni pagan sobornos, así que no se sabe si a la gente le sobra. **Mirar en la prueba, sin tocar nada.**

**7. Siete jefes comparten los mismos tres golpes:** tajo, barrido y ejecución. Los distingue lo que añaden: lobos, flechas, refuerzos, un demonio, la
puerta que atrancas. Quien aprende al capitán ya sabe medio Ascalante. No se ha tocado: darles golpes propios sería contenido nuevo. **Preguntar si se
nota.**

## Equipo

- **Armas.** Con cualquiera de las seis se acaba. El mandoble es la más rápida (143 s de media) y la que más golpes encaja; la daga, la más lenta
  (178 s). Ninguna domina.
- **Armaduras.** Entre no llevar nada y llevar la mejor hay menos de una caída por incursión para quien juega bien. Lo que protege, pesa, y se nota en el tiempo. Ninguna domina.
- **Vino.** Es lo que más ayuda a quien empieza: el novato gana el 56 % sin odres, el 64 % con dos y el 94 % con cinco. Que se compre depende de que se
  descubra la taberna: es lo más importante que hay que mirar entre incursión e incursión.
- **Objetos.** El veneno es el que más ayuda (del 74 % al 92 %, y a Yara de 1 de cada 5 a 4 de cada 5). El loto y el polvo de Xuthal, usados a ciegas, no
  ayudan al novato. Son 5 partidas por casilla: orienta, no demuestra.
- **Tropas.** «Cargad» es la mejor orden casi siempre: contra Tsotha, el novato pasa de ganar entre 2 y 4 de cada 10 a ganar entre 8 y 10. Los cimmerios a la carga
  son lo más seguro y los dragones pierden menos hombres. «Aguantad» sirve en la alcoba y en Shamar. Hay una respuesta buena en cada sitio, y no es la misma.

## Lo que está por decidir

El juego normal no lleva ninguno. Se prueban con `?beta&prueba=…`, y con `?ajustes` se mueven a mano en «Por decidir».

| Cambio | Qué hace | Medido con el novato | Qué se espera | Cuándo probarlo |
|---|---|---|---|---|
| `respiro` | Desde la segunda caída ante un jefe, descansa un 30 % más y pega un 12 % menos por caída, con tope en la cuarta | Yara, de 0 a 4 de 8; Tsotha, de 2 de 10 a 6 de 8; Brenna, de 7,4 a 2,8 caídas; el puente, de 10,5 a 3,9 | Que nadie se quede atascado. Quien no cae dos veces no nota nada | Si alguien deja el juego en un jefe |
| `aviso` | El final del callejón avisa un 20 % más | De 6,0 a 2,7 caídas. Con un 40 % no mejora más | Que la primera incursión enseñe en vez de echar | Si más de la mitad cae cuatro veces o más con el capitán |
| `pesado` | El golpe pesado cansa un 35 % más | Solo pesado, sin defenderse: callejón, de 0,7 a 4,4 caídas. A quien se defiende le cuesta entre 10 y 30 s más, sin más caídas | Que haya motivo para mezclar golpes | Si varios acaban pulsando solo ese botón |
| `final` | Arpello aguanta y pega el doble | De 0,1 a 1,1 caídas; el atento sigue en 0,1 | Que el último jefe parezca el último | Con quien haya llegado de verdad al trono |

**Mi recomendación:** `respiro` es la que probaría primero, porque es la única que evita que alguien no pueda seguir. `pesado` es la más dudosa: puede que a
la gente le guste pegar fuerte, y eso no se mide con máquinas.

Descartado al medirlo: subir el daño de todos los enemigos de la etapa de rey. Con un 30 % más, el trono apenas cambiaba (0,1 a 0,5 caídas) y la
alcoba pasaba a ser imposible para el novato (de 6 de 8 a 1 de 8).
