# Primer jugador de fuera: qué contó y qué se ha hecho

Jugó 19 minutos al callejón, en ordenador, enviando pulsaciones en tandas y con retraso. Pasó tres peleas y se quedó en la cuarta.

## Lo que se ha encontrado detrás de cada queja

| Lo que contó | Lo que pasaba | Qué se ha hecho |
|---|---|---|
| El vino cura mucho sin gastarse, u otras veces no hace nada | Al caer, Espacio pulsaba «Levantarse» solo: volvía con toda la vida y el vino intacto sin saber que había muerto. Y un trago pedido en mitad de un golpe se perdía a los 10 fotogramas | Espacio ya no levanta a nadie: Intro o el botón. El trago pedido espera 40 fotogramas. Se lee «Vino: +45 de vida», «Te cortan el trago» (no se gasta) o «Estás entero» |
| La pantalla de muerte a veces no se ve | Si la ventana perdía el foco al caer, salía la pausa encima | Caído no se puede pausar, y la pantalla sale antes |
| El héroe medio fuera por la izquierda | El tope usaba el destino de la cámara, no su posición mientras se desliza | Corregido, también al caer |
| Rompí el escudo, morí y empezó todo de cero | La pelea se reinicia entera | El escudo roto sigue roto. A partir de la segunda caída vienen de uno en uno, salvo con un jefe |
| Sin aliento justo al romper el escudo | Dos golpes pesados y una esquiva gastan 82 de 100 | Romper un escudo devuelve 40 de aliento |
| Huir reinicia la etapa | Era así | Se vuelve a la misma pelea. El botín se pierde; el vino bebido, también |
| No sé quién me pega | Cuerpos superpuestos y golpes a la vez | Aro claro a tus pies, de brasa al que arma el golpe (rojo si tumba), flecha si viene por la espalda, borde rojo por donde te dieron, y al caer se lee quién dio el último golpe |
| Daño en ráfaga | Dos enemigos podían armar el golpe a la vez | Sin escudo propio, esperan su compás. Los jefes no |
| Espacio + K llegó tarde | El consejo salía antes de la pelea y lo tapaba el siguiente | Está en el consejo del bruto, y sale otra vez si insistes con el golpe ligero |
| No sé cuánto queda | No se decía | «Pelea 3 de 5» bajo la vida |
| Afilar deshabilitado sin motivo; la pausa no lista los mandos; Ajustes a la vista | Era así | El motivo destaca, la pausa lista todos los mandos y Ajustes solo sale con `?ajustes` en la dirección |
| El héroe y el bruto se confunden | Los dos, musculosos y sin camiseta. Los hombres de los clanes, igual con el mercenario | Láminas nuevas: el bruto, con zalea clara y barba pelirroja; los clanes, de verde y con la cara pintada |

## Medido con jugadores automáticos

150 intentos por pelea. «Tandas de 45» mira y decide cada 0,75 s, no vigila su aliento ni su espalda.

| Gana la pelea al primer intento | Sin el compás | Con el compás |
|---|---|---|
| 3ª, tandas de 45 | 81 % | 89 % |
| 4ª, tandas de 45 | 71 % | 82 % |
| 3ª y 4ª, quien lee al enemigo | 100 % | 100 % |

Machacar el golpe ligero con diez reintentos gana 1 de 60 partidas (antes, 0 de 60). La mayor parte del daño en la 3ª y la 4ª la hace el bruto, no las dagas.

## Segunda sesión

Otros 17 minutos, siguiendo su partida. Pasó las peleas 1 a 3 y rompió el escudo de la 4ª, pero no llegó al capitán. La dificultad le parece «un reto justo, no extrema»: no se ha tocado.

| Lo que contó | Lo que pasaba | Qué se ha hecho |
|---|---|---|
| El héroe aún se corta por el borde izquierdo | De pie cabía justo. Tumbado cae hacia atrás y quedaba a 62 píxeles del borde: casi todo el cuerpo, fuera | La cámara se asoma más allá del borde: 112 píxeles de pie y 196 tumbado, a los dos lados. El sitio para pelear es el mismo |
| Arrinconado y tapado, no sé si bloqueo, estoy agachado o tirado | Los cuerpos de delante se pintan encima | El héroe se trasluce a través de quien lo tapa, y junto a la vida se lee «En guardia», «En el suelo», «Aturdido»... |
| Pulso Q y no pasa nada | El trago esperaba 40 fotogramas y se perdía callado si seguías aturdido o en el suelo | En el suelo y aturdido, espera a que te levantes. Si aun así se pasa, se dice. Si te lo cortan, un aviso grande explica que no se ha gastado |
| ¿Qué hace estar borracho? | Solo desvía al andar, y no se decía | Se explica la primera vez, y el marcador cuenta los segundos que quedan |
| El que «espera» me mató por la espalda dos veces | El turno le puede llegar en cualquier momento, y solo se le marcaba al armar el golpe | Aro fino en cuanto le toca y viene a por ti. Uno de cada cinco golpes sale de alguien que ya estaba encima: esos pasan directos al aro encendido. La pausa explica los tres aros |
| Sin oro en las peleas, la taberna es un escaparate | Solo se cobraba al terminar la incursión | Cada pelea ganada paga: unas 30 monedas entre las cuatro primeras. Quien se rinde da el doble y quien huye, nada. Son tuyas aunque huyas, y cada pelea paga una vez. A las partidas empezadas se les abona lo ya peleado |
| No sé para qué sirven el soborno o el loto | El soborno salía como «No tienen nada contra ti», sin más | La taberna dice cuándo sirve cada cosa |
| «Has caído» a veces no se ve | La pantalla contaba fotogramas de juego. Con el navegador a tirones, a uno por segundo, tardaba 9,2 segundos | También cuenta el reloj: 1,1 segundos en el mismo caso |

Medido con los jugadores automáticos, 60 intentos por pelea y tres maneras de jugar: el porcentaje de victorias es el mismo que antes en las cinco peleas.

## Tercera sesión

Otros 14 minutos, otra vez hasta la pelea 4. Da por resueltos el vino, los aros y la taberna. Lo que le frena es su latencia entre Espacio y K, no el juego.

| Lo que contó | Lo que pasaba | Qué se ha hecho |
|---|---|---|
| El bruto volvió a tener el escudo que ya le había roto | Error: solo se recordaba dentro de la misma visita. Al huir se guardaba la pelea, pero no el escudo | Se guardan los escudos rotos y las caídas de la pelea a medias. Siguen ahí al huir, al cerrar la página y al volver |
| (Visto al buscar lo anterior) | Cerrar la página a media incursión perdía todo lo hecho desde que entraste | Se guarda al ganar una pelea, al romper un escudo, al caer y al cerrar. Cuenta como haber huido |
| «Has caído» no se ve aunque los botones existen | Llegaba siempre, pero tarde: de 0,9 a 1,6 segundos después de caer. Los botones ya estaban en la página, ocultos. Y si pulsabas pausa justo al recibir el golpe mortal, la tapaba la pausa | Sale en unos 0,4 segundos y oscurece toda la escena. Con el golpe mortal dado ya no se puede pausar |
| El montón pegado al borde, con cuerpos cortados y sin saber dónde estoy | La cámara solo hacía sitio al héroe | Con alguien encima se abre más, y caben también los que te rodean. Tapado, llevas una punta blanca encima y tu aro se pinta por delante de todos |
| No noto la borrachera | Solo desviaba un poco los pies al andar | La escena se mece y se ve doble, el héroe se bambolea y el rótulo del vino también. Quien pide menos movimiento en su sistema solo ve el rótulo |

La dificultad sigue sin tocarse.

## Lo que queda

- Espacio + K sigue siendo difícil enviando pulsaciones en tandas. Lo considera cosa suya, y con un teclado delante la ventana es la misma de siempre.
- El capitán es ahora el muro: decidiendo cada 0,75 s se le gana el 16 % de los intentos. Nadie de fuera ha llegado aún a él.
- La música no se le quedó. Van rehechas las tres pistas más flojas (el sigilo, el jefe de la caravana y el de Shamu), con una melodía más clara. Falta que las oiga.
