# Jugar por turnos

El combate va a 60 fotogramas por segundo y pide reaccionar en décimas. Una IA que mira la pantalla y decide tarda
segundos. En este modo el juego espera: solo avanza cuando le das una orden, y se para en cuanto pasa algo que pide decidir.

```bash
npm run dev
```

Abre `http://localhost:5173/?turnos`. El mapa, la taberna y los botones se usan con el ratón, como siempre. Dentro de una
incursión, en la consola del navegador:

```js
turnos.mirar()                              // lo que se ve, en palabras
turnos.jugar('derecha 60')                  // un segundo hacia la derecha
turnos.jugar('ir:3 40, golpe 28, golpe 28') // acércate al enemigo 3 y pégale dos veces
```

## Órdenes

Una orden es lo que se pulsa y cuántos fotogramas dura (60 son un segundo; si no se dice, 30; como mucho, 600). Varias
palabras se pulsan a la vez y la coma encadena órdenes.

| Palabra | Hace |
| --- | --- |
| `izquierda` `derecha` `arriba` `abajo` | moverse; `arriba` y `abajo` cambian la profundidad |
| `ir:N` `huir:N` | acercarse al enemigo N y quedar mirándolo, o alejarse de él |
| `golpe` `pesado` | ataque ligero y pesado |
| `bloquear` `esquivar` | guardia y voltereta |
| `agarrar` | agarrar, rematar o robar, según el momento |
| `beber` `bolsa` | vino y el objeto preparado; `bloquear bolsa` pasa al siguiente |
| `orden` `grito` | lo propio de las etapas de rey y mercenario |
| `esperar` | nada |

Al derribar a un jefe, `agarrar` lo remata y `bloquear` lo perdona.

## Lo que devuelve

`frames` (los que han pasado), `why` (por qué se ha parado), `warnings` y `state` (lo que se ve ahora). Se para al recibir
daño, al cambiar de tramo y con estos avisos:

| Aviso | Qué pasa |
| --- | --- |
| `amaga` | un enemigo levanta el arma |
| `brilla` | el golpe sale ya: bloquea. Si es `red`, tumba: esquiva |
| `vuela` | viene un proyectil. Si es `red`, no se bloquea |
| `suelo` | el suelo va a morder donde estás |

Los avisos llegan 14 fotogramas tarde, lo que tarda una persona. Se cambia con el segundo argumento:
`turnos.jugar('derecha 60', { reflexes: 20 })`. Con `{ alert: false }` no se para por avisos, solo por daño.

Solo cuenta lo que se ve: ni lo que está fuera de la pantalla ni quien se esconde, y la vida ajena solo un rato después de
cada golpe.

## Para que juegue una IA sola

Sirve cualquiera que maneje un navegador y ejecute código en la página: Claude Code con Playwright, por ejemplo. Un encargo
que funciona:

> Abre `http://localhost:5173/?turnos`, lee `docs/jugar-por-turnos.md` y juega la etapa del ladrón. No mires el código ni toques
> `window.juego`. Haz una captura en cada tramo y cada vez que caigas. Al acabar, di por nivel dónde has muerto y por qué,
> qué no has entendido y qué sobra.

Lo que no puede juzgar: si el mando responde bien, si divierte y si la música acompaña. Eso lo dice una persona jugando.

Informes hechos así: [etapa de ladrón](informes/etapa-de-ladron.md).
