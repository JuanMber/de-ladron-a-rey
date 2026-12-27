# Informe de la beta

27 de diciembre de 2026. Fase 7.

**El juego está listo para enseñárselo a la primera persona, no para darlo por terminado.** Se acaba entero, no se ha encontrado ningún error que lo pare y un
jugador que reacciona bien apenas cae. Lo que no se sabe es si alguien nuevo lo entiende y quiere seguir: **aún no lo ha probado nadie con este recorrido.**

- [Cómo pasar la prueba](guia.md), de 15 a 20 minutos
- [Ficha para recoger impresiones](ficha.md)
- [Equilibrio: lo medido y lo que queda por decidir](equilibrio.md)

## Los doce niveles

Jugados por máquinas con el equipo del principio de cada etapa: 12 partidas el atento y 20 el novato, que reacciona tarde y falla. Se corta a las 25 caídas o a los diez
minutos de incursión. Los tiempos son la mediana.

| | Lo suyo | Jefe | Atento: tiempo y caídas | Novato: acaban y caídas | |
|---|---|---|---|---|---|
| El callejón | Aprender y robarle la bolsa al capitán | El capitán: tajo, barrido y ejecución | 3:47, 0,1 | 20 de 20, 5,2 | Primer muro |
| La caravana | Robar la paga sin que den la voz | El Tuerto: además, cuchillos y dos bandidos | 2:15, 0,5 | 20 de 20, 1,4 | Bien |
| Las mazmorras | Sin armas: llaves, tus cosas y un motín | El Sacerdote de Set: serpientes por el suelo y muertos | 2:31, 0,6 | 20 de 20, 0,5 | Bien |
| La Torre del Elefante | Apagar los fuegos a oscuras | Yara: rayos, fuego del suelo, copias y saltos | 2:30, 0,1 | 0 de 20, 9,4 | **Muro** |
| La aldea | Que no arda el granero | La Loba: los tres golpes y dos tandas de lobos | 3:07, 0,0 | 15 de 20, 7,0 | Duro |
| El puente | Elegir bando; tirar gente al río | El campeón del otro bando, con refuerzo | 3:18, 0,6 | 6 de 20, 10,8 | **Muro** sin compras |
| El foso | Rondas, público y un cautivo | El simio: cuatro golpes suyos y rompe el suelo | 1:56, 0,0 | 20 de 20, 0,3 | Bien |
| La fortaleza | Catapultas, puerta y muralla | Ulmar: carga y lluvia de flechas | 4:02, 0,0 | 20 de 20, 3,6 | Bien, tras el arreglo |
| La alcoba real | Atrancar puertas y armarse | Ascalante y el demonio, que salta | 1:53, 0,0 | 16 de 20, 3,5 | Duro |
| Shamar | Estandarte y puerta | El gigante de hierro y Strabonus | 2:33, 0,0 | 20 de 20, 0,4 | Fácil |
| La llanura de Shamu | Cerrar la fosa y el altar | Tsotha: como Yara, y sigue sin cabeza | 2:54, 0,0 | 4 de 20, 6,7 | **Muro** sin «Cargad» |
| La sala del trono | Liberar, perdonar, desenmascarar | Arpello, y luego la serpiente | 2:00, 0,0 | 20 de 20, 0,1 | Demasiado fácil |

Con compras y botín, en 12 vidas enteras, el puente baja a 1 caída y la alcoba y el trono a ninguna. Yara sigue sin caer nunca (0 de 12) y Tsotha, solo 4 veces de 12: a
esos dos no los arregla el equipo.

**Identidad.** Cada incursión tiene algo suyo que hacer. Solo la aldea y Shamar comparten idea, defender algo que arde, y de rey se hace mandando. Donde
se parecen es en los jefes: siete comparten tajo, barrido y ejecución.

**Ritmo.** No sube de forma continua. Dentro de cada etapa hay un pico (Yara, la Loba y el campeón del puente, Tsotha) y después de Tsotha baja: el trono es
más fácil que el callejón. No hay tramos corrientes que se atasquen; el atasco está siempre en un jefe.

**Recompensas.** Las doce pagan y nueve dan a elegir una de tres cosas. Ningún arma ni prenda gana siempre. Si *satisfacen* solo lo dice la ficha, en las preguntas 6 y 7.

## Defectos

| | Qué pasaba | Estado |
|---|---|---|
| 1 | **La puerta de la fortaleza se rehacía entera con cada caída.** Quien la golpeaba sin usar la catapulta no pasaba nunca: 0 de 20 partidas del jugador lento | Corregido: guarda los golpes al caer, al huir y al cerrar, como ya hacían los escudos rotos. Ahora, 8 de 8. El cartel de la caída recuerda la catapulta |
| 2 | Al probar con alguien en tu navegador se pisaba tu partida | Corregido: `?beta` guarda aparte |
| 3 | El novato casi nunca vence a Yara ni a Tsotha, y ante un jefe el juego no ayuda | **Por decidir:** `respiro` |
| 4 | El capitán es un muro en la primera incursión | **Por decidir:** `aviso` |
| 5 | Repetir el golpe pesado rinde más que pelear variado | **Por decidir:** `pesado` |
| 6 | El último jefe es de los más fáciles | **Por decidir:** `final` |
| 7 | De rey sobra el oro si no se reparte | Mirar en la prueba |
| 8 | Siete jefes con los mismos tres golpes | Mirar en la prueba. Arreglarlo sería contenido nuevo |

Pendientes de la fase 6: que el puente cueste a quien es torpe se confirma (n.º 3), y la fortaleza era el n.º 1. Robar la caravana en silencio
sigue pagando más, y es a propósito. Shamar y el trono siguen siendo las escenas más pesadas: no se ha tocado nada del dibujo ni se ha vuelto a medir.

## Qué ha cambiado

- **Partida de prueba** (`?beta`): una por persona, separada de la normal, y todas empiezan por el principio.
- **Anotaciones** de tiempos, caídas y abandono, apagadas hasta que se encienden. No guardan nombres, fechas ni datos del aparato, y no se envían.
- **La puerta de la fortaleza** conserva los golpes.
- **Cuatro cambios listos para probar**, apagados en el juego normal.
- `npm run medir`, para repetir todas las cuentas.

Quien juegue sin `?beta` solo notará lo de la puerta. **No se ha tocado ningún otro número.**

## Qué se ha comprobado y qué no

**Hecho y visto funcionar**

| | |
|---|---|
| Pruebas automáticas | 529, todas bien. En la última pasada, tres se quedaron sin tiempo porque la máquina estaba ocupada; repetidas a solas, bien |
| Las doce incursiones, enteras, con pulsaciones de teclado en un navegador | Se terminan, llegan al botín y vuelven al mapa sin errores |
| La primera lección, paso a paso, con teclado | Bien, y no se repite |
| Mando, compras, ajustes, turnos, huir y seguir | Bien. El mando era simulado |
| Partida de prueba, en pantalla de ordenador y de móvil | La normal queda intacta, «Otra persona» abre una nueva, no se hace ninguna petición fuera |
| Los cuatro cambios por decidir | Solo se ponen con `?beta&prueba=…` |
| El archivo compilado | Arranca y guarda por separado |

**Sin hacer**

- **Ninguna persona ha probado este recorrido.** No hay ni una impresión recogida.
- Teléfonos y tabletas reales, y mandos físicos. Se ha imitado su pantalla y sus botones, nada más.
- Safari y Firefox en esta fase. Solo se ha usado Chromium.
- Fluidez en aparatos modestos. Esta máquina dibuja sin tarjeta gráfica y no sirve para juzgarla.
- Si la música cansa, si pegar da gusto o si la historia interesa.

## Cuándo está listo

Son propuestas mías; cámbialas si quieres ser más o menos exigente. Con **ocho personas** que no conozcan el juego, al menos tres de ellas en móvil:

| | Listo si |
|---|---|
| Empezar | Las 8 empiezan sin ayuda |
| Controles | 7 de 8 bloquean y esquivan un golpe rojo antes de acabar el callejón |
| Objetivo | 7 de 8 cuentan bien qué estaban haciendo |
| Justicia | 6 de 8 saben decir por qué cayeron la última vez |
| Atascos | Ningún sitio necesita pista para más de 1 de 8 |
| Primer jefe | 6 de 8 vencen al capitán en cuatro caídas o menos |
| Ganas | 5 de 8 siguen jugando tras el «hasta aquí» o dicen que seguirían |
| Fallos | Ninguno que pare la partida o la pierda |

Con menos de ocho personas no se da nada por listo, pero con tres ya se ven los defectos gordos. Si algo falla en la misma pregunta con dos personas
seguidas, para, arréglalo y sigue con gente nueva.

Aparte, falta una vuelta completa en un iPhone, en un Android y con un mando de verdad.
