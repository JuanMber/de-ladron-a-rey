# Informe de juego: la etapa de ladrón

26 de diciembre de 2026. Partida nueva, los cuatro nodos, jugada por una IA con el [modo por turnos](../jugar-por-turnos.md) y
reflejos de persona (14 fotogramas).

**Cómo leerlo.** Es una sola partida, con tácticas sencillas escritas sobre la marcha: algunas muertes son torpeza mía y lo
digo. También tuve ventajas: decidía con el juego parado y ya conocía el juego por dentro, porque lo programé yo. Un jugador
nuevo lo pasará peor en unos sitios y mejor en otros. No juzgo el tacto del mando, la diversión ni la música.
Al acabar comprobé en el código las causas de lo que cito con números.

## La partida

| Nodo | Riesgo en el mapa | Tiempo | Caídas | Dónde |
| --- | --- | --- | --- | --- |
| El callejón | Medio | 2:31 | 1 | el capitán |
| La caravana | Medio | 3:03 | 0 | cerca, en el cuarto tramo |
| Las mazmorras | Alto | 5:53 | 5 | todas, el Sacerdote de Set |
| La Torre del Elefante | Mortal | 4:33 | 2 | Yara |

## Arreglar primero

1. **El Sacerdote de Set es un muro.** Llegué a él sin caer ni una vez y ahí caí cinco. Tres cosas se juntan: la línea de
   serpientes sale hacia ti desde casi cualquier distancia, sus muertos te cortan el paso mientras la esquivas, y entras con una daga y un
   odre. Parte fue mía (rodaba en la dirección de la línea en vez de cruzarla), pero el consejo, «apártate», no dice
   hacia dónde: solo vale arriba o abajo. Yara, dos nodos más «mortal», costó menos.
   *Propuesta:* más descanso entre líneas mientras queden esbirros, un segundo odre y «Apártate hacia arriba o hacia abajo».
   ![La línea de serpientes](img/sacerdote-serpientes.jpg)
2. **El Pergamino de Set decide a Yara.** Me mató dos veces; a la tercera lo leí nada más empezar y cayó en unos doce segundos.
   Las seis serpientes hacen 108 de daño si van todas a él; Yara tiene 195 de vida, o 146 si perdonaste al sacerdote. Es decir,
   un objeto quita más de la mitad del jefe final, o casi tres cuartos.
   *Propuesta:* que contra un jefe muerdan la mitad.
3. **Las mazmorras te quitan el vino y la bolsa sin avisar.** El mapa solo dice «Te quitarán las armas». Había gastado 78 de oro en
   la taberna justo antes y entré con un odre. Al salir te lo devuelven todo, pero no lo sabes.
   *Propuesta:* «Te quitarán las armas, el vino y la bolsa hasta que salgas. Solo escondes una daga y un odre.»
4. **La caravana, cuarto tramo.** Pico brusco: bruto con escudo, arquero, bandido y refuerzos a la vez. Bajé a 36 de vida y me salvó
   el loto, que durmió a tres. Quien no lo lleve lo pasa mal; El Tuerto, después, es más fácil que ese tramo.

## Fallos

- **Las barras se salen del marco.** Vida, aliento y jefe sobresalen por la derecha cuando están llenas (`.bar i, .bar b` en
  `src/style.css`: ancho `100% + 3px`).
  ![Las barras](img/barras.jpg)
- **Rótulos cortados y encimados.** Junto al borde se leen a medias («Polvo de loto ne…») y varios a la vez se tapan.
  ![Rótulos](img/rotulos.jpg)
- **No se distingue preparar un objeto de usarlo.** Los dos sacaban el mismo rótulo. (Primero escribí que salía antes de gastarse; al mirar el
  código vi que no: lo que había visto era el rótulo de prepararlo.)

## Lo que cuesta entender

- **La pelea se va al borde.** En casi todos los tramos acabé pegado a un lado, tapado por tres o cuatro figuras, con el resto de
  la pantalla vacío.
  ![Contra el borde](img/caravana-borde.jpg)
- **El brillo del arma dura 0,3 segundos.** El consejo dice que bloquees cuando brille, pero con reflejos normales queda muy poco, y si
  estás acabando tu golpe ya no llegas. Lo que funciona es cubrirse antes, al ver el gesto.
- **Las flechas cansan.** En la Torre, la mayor parte del daño de los dos primeros tramos vino de un arquero al otro lado de la
  pantalla. Me faltó táctica, pero ir a por él con los demás encima cuesta mucho.
- **Agarrar se pierde.** Pulsado mientras acabas un golpe no hace nada, y no se sabe por qué.
- **Rematar o perdonar, a ciegas.** Las primeras veces nada insinúa qué cambia. Luego el mapa lo cuenta muy bien.
- **El sigilo avisa tarde y mal.** El consejo sale antes de ver a nadie y ya no está cuando hace falta. No se nota cuándo un guardia va a
  darse la vuelta, y acercarse agachado son siete u ocho segundos con una tecla pulsada.
- **«El culto: te quiere muerto»** sale en Memoria sin haberles hecho nada todavía, y no se explica por qué la Guardia retira tu precio.
- **El título enseña controles de otras etapas** (escudo, órdenes de rey) a quien acaba de llegar.

## Lo que funciona

- **La araña de la Torre** es el mejor encuentro de la etapa: el consejo se entiende, la sombra avisa con tiempo y castigarla abajo
  satisface. La pasé sin un rasguño y aun así con tensión.
  ![La araña](img/arana.jpg)
- El capitán se lee bien: gesto, brillo, respuesta. El rojo que hay que esquivar se aprende al primer golpe.
- Los robos por la espalda dan tensión, y el loto y el veneno se notan.
- El mapa recuerda: contratos, precios, el sacerdote que te cuenta cómo cansar a Yara. Da ganas de jugar otra vez decidiendo lo contrario.
- Levantarse es rápido y no castiga: vuelves al tramo con el vino y la bolsa que traías.
- El decorado y los cuerpos que quedan en el suelo dan mucho ambiente.

## Segunda partida, con los arreglos

Mismo día, desde cero y con las mismas decisiones. Lo que ha cambiado:

- **Sacerdote de Set:** más descanso entre líneas de serpientes mientras le queden esbirros, dos tragos en vez de uno y un consejo que dice
  hacia dónde salir.
- **Pergamino de Set:** a los jefes les hace la mitad.
- **Mazmorras:** el mapa avisa de que te quitan las armas, el vino y la bolsa, y de que te lo devuelven.
- **Caravana, cuarto tramo:** el arquero llega más tarde y el cazarrecompensas espera a que quede un solo enemigo.
- **Cámara:** si te arrimas a un lado, el escenario cede un trecho. No lo hace con algo que defender ni ante Yara o Tsotha-lanti: ahí más sitio solo
  les servía a ellos.
- **Barras y rótulos:** dentro del marco, enteros y sin taparse. Al preparar un objeto dice «A mano: Loto»; al recogerlo, «Encuentras: …».

| Nodo | Caídas antes | Caídas ahora |
| --- | --- | --- |
| El callejón | 1 | 0 |
| La caravana | 0 | 15, todas con El Tuerto |
| Las mazmorras | 5 | 0 |
| La Torre del Elefante | 2 | 1 |

Lo de El Tuerto fue mi táctica: 13 caídas yendo a por él con su arquero suelto. Yendo antes a por el arquero cayó al tercer intento.
En esta partida, además, mis tácticas ya conocían al Sacerdote, así que las caídas no bastan para comparar. Por eso medí las dos versiones
con las mismas tácticas:

| Medida | Antes | Ahora |
| --- | --- | --- |
| Combates ganados al Sacerdote | 3 de 8 | 7 de 8 |
| Caídas en el cuarto tramo de la caravana, sin loto (una partida de cada) | 7 | 1 |
| Tiempo pegado al borde en el callejón (50 partidas automáticas) | 24 % | 11 % |
| Combates ganados a Yara sin pergamino | 2 de 8 | 3 de 16 |
| Combates ganados a Yara con pergamino | 3 de 8 | 2 de 8 |

Son pocos combates: valen para ver un cambio grande, como el del Sacerdote, no uno pequeño. De hecho rebajan lo que dije del pergamino: ya antes
ayudaba menos de lo que me pareció en una sola pelea.

Queda por ver: El Tuerto con su arquero es ahora lo más duro de la etapa para quien no lea el consejo del segundo tramo («Ve a por el arquero»).
Lo de «Lo que cuesta entender» sigue igual, salvo el borde.

## Tercera tanda: lo que costaba entender

Cambios hechos después de la segunda partida. Vistos en pantalla y probados con partidas automáticas; la etapa no se ha vuelto a jugar entera.

- **Brillo del arma:** dura medio segundo en vez de 0,3 y se ve desde el principio.
- **Flechas:** más grandes, con estela y brillo en la punta. Una línea avisa de hacia dónde apunta el arquero. En la etapa de ladrón, sin escudo, tira menos
  mientras otros te tienen ocupado.
- **Agarrar:** si lo pulsas mientras acaba un golpe, agarra al terminar. Si no se puede, dice por qué: «Rompe antes su escudo».
- **Sigilo:** una luz en el suelo enseña lo que ve cada centinela, unas ondas a tus pies dicen hasta dónde se te oye y una flecha avisa de que va a darse la
  vuelta. El consejo sale cuando aparece el primero.
- **Rematar o perdonar:** cada botón da una pista de lo que cambia, también con los jefes de las otras dos etapas.
- **El Tuerto:** su consejo es ahora «Primero su arquero. Si no, te tendrán a tiro los dos».

Siguen pendientes «El culto: te quiere muerto» y los controles de otras etapas en el título.
