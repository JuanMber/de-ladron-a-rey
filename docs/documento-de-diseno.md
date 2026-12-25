# Documento de diseño — Juego de Conan (título provisional)

*Beat'em up 2D con mapa de conquistas. Versión 1, 22 de diciembre de 2026.*

## 1. La idea en una frase

De ladrón a rey: un beat'em up 2D de espada y brujería donde cada nivel es una incursión corta sobre un mapa de reinos que reacciona a lo que haces, y tu personaje envejece por tres etapas —ladrón, mercenario y rey— que cambian cómo se juega.

Referencias: Golden Axe (combate y fantasía), Castlevania (atmósfera y jefes), y la estructura de mapa con consecuencias de los juegos de conquista por turnos ligeros.

## 2. Aviso de derechos (decisión previa a producir)

La marca Conan tiene dueño (Conan Properties). Vender un juego llamado «Conan» sin licencia es un riesgo legal real, aunque los relatos originales de Robert E. Howard sean antiguos.

Opciones:
- **A. Bárbaro original (recomendada para vender):** mismo espíritu de espada y brujería, nombre, mundo y personajes propios. Todo lo de este documento funciona igual cambiando nombres.
- **B. Fan game gratuito:** usar Conan tal cual, sin cobrar. Sirve para aprender y para portfolio, no para vender.
- **C. Buscar licencia:** solo si el proyecto crece mucho; no es el punto de partida.

**Decidido por Juan el 23 de diciembre de 2026: opción B, juego de fans gratuito.** Consecuencias:

- No se vende, no lleva anuncios y no pide dinero. La sección 8 queda sin efecto.
- El aviso de juego no oficial se ve en la pantalla de título y en el README.
- Que sea gratis no da permiso: la marca sigue teniendo dueño y puede pedir que se retire. Por eso el título del juego y el del repositorio no llevan la palabra «Conan».
- Los nombres salen solo de los relatos de Howard. Nada de películas, cómics, otros juegos ni autores posteriores. Ejemplo: «Arenjun», el nombre de la ciudad de los ladrones, lo añadió L. Sprague de Camp, así que no se usa.

| De Howard | Inventado para el juego |
|---|---|
| Conan, Crom, el loto negro, el vino dorado de Xuthal, Zamora, el Maul, la Torre del Elefante, Yara, Set, Aquilonia, Cimmeria, Tarantia, Numedides, Ascalante, los Dragones Negros, Próspero, los arqueros bosonios, Shamar, la llanura de Shamu, Strabonus de Koth, Tsotha-lanti, Arpello de Pellia | El capitán, Los Cuervos y El Tuerto, el sacerdote de Set, La Compañía del Lobo, Brenna la Loba, el general Ulmar, Murtagh Dos Hachas, el caballero de bronce, el simio gris |

Licencias: en el relato, Conan no mata a Yara con la espada ni hay un culto de Set en la ciudad; aquí sí. La guerra de la frontera también es inventada. La etapa de rey mezcla dos relatos, «El fénix en la espada» y «La ciudadela escarlata»: los personajes son suyos, pero lo que ocurre aquí no sigue su orden ni su final.

## 3. Pilares de diseño

1. **Crom no ayuda.** El jugador no tiene magia propia ni dioses que lo curen. Se cura con vino, comida y saqueo. La magia es del enemigo y siempre da miedo: Conan solo puede robarla, gastarla una vez y pagar por ello.
2. **Combate que pesa.** Nada de combos infinitos: golpes con peso, movimientos especiales que se pagan con estamina o con furia, escudos que se rompen, enemigos que huyen, se rinden o te temen. La brutalidad es un sistema, no solo animación.
3. **Incursiones cortas.** Sesiones de 10-15 minutos por nivel, pensadas para jugar una y cerrar, o encadenar varias.
4. **El mapa recuerda.** Saquear un reino, perdonar a un capitán o matar a un hechicero cambia precios, contratos y enemigos en las siguientes incursiones.
5. **Arte pintado tipo Frazetta.** Musculoso, cielos enormes, siluetas claras. Debe reconocerse en una miniatura de Steam a un metro.

## 4. Estructura del juego

### El mapa de conquistas
- Un mapa de reinos (8-12 territorios) con nodos de incursión: robar un tesoro, escapar de una mazmorra, asaltar una caravana, matar a un hechicero, defender una aldea, tomar una fortaleza.
- Cada nodo muestra riesgo, botín y quién lo controla. Al completarlo eliges botín y reputación.
- Los reinos tienen estado: te temen, te contratan o te han puesto precio a la cabeza. Eso cambia enemigos, precios y contratos disponibles.
- No es gestión pesada: una pantalla, decisiones claras, y a luchar.

### Las tres etapas
- **Ladrón:** rápido, sigilo ligero, trepar, robar sin matar da más botín. Niveles urbanos y mazmorras.
- **Mercenario:** combate frontal, armas pesadas, escudo, compañeros ocasionales. Batallas y asaltos.
- **Rey:** defiendes lo conquistado, comandas tropas aliadas en pantalla y los jefes vienen a por ti. Final de campaña.

Cada etapa dura unas 2-3 horas; campaña total orientativa de 6-9 horas, rejugable por rutas del mapa.

### Una incursión, paso a paso
1. Eliges nodo en el mapa (riesgo/botín claros).
2. Nivel 2D de desplazamiento lateral con 3-5 encuentros y un mini-jefe o jefe.
3. Botín: eliges 1 de 3 recompensas (arma, armadura, reputación, oro, aliado).
4. El mapa se actualiza con las consecuencias.

## 5. Combate

- **Ataque ligero / pesado, bloqueo, esquiva, agarre y remate.** Pocos botones, mucha lectura del enemigo.
- **Estamina** para que no se pueda machacar: atacar, bloquear y esquivar cuestan; quedarse sin estamina deja vendido.
- **Moral enemiga:** rematar y aterrorizar hace que los siguientes enemigos duden, huyan o se rindan. Perdonar da reputación en algunos reinos.
- **Armas con identidad:** espada equilibrada, hacha lenta que rompe escudos, lanza con alcance, daga rápida para la etapa de ladrón. Se rompen o se pierden; el botín importa.
- **Movimientos especiales:** tajo al rodar y salto con mazazo desde el principio, molinete de mercenario y grito de guerra de rey. Los tres primeros gastan estamina; el grito, la furia que se junta peleando bien.
- **Magia robada, con precio.** Una bolsa para dos cosas de un solo uso: veneno para la hoja, polvo de loto negro, vino dorado de Xuthal y dos pergaminos. Leer un pergamino quita vida máxima hasta el final de la incursión y, de rey, el favor del pueblo. Detalle en [su diseño](superpowers/specs/2026-12-25-movimientos-y-magia-design.md).
- **Objetos mundanos:** vino (cura, pero emborracha si abusas), antorcha, cuerda.
- **Jefes hechiceros:** la magia enemiga es espectáculo y peligro: serpientes gigantes, muertos que se levantan, ilusiones. Matar al hechicero deshace su magia.

## 6. Enemigos (primera lista)

- Guardia de ciudad, bandido, cultista, mercenario rival, arquero, bruto con escudo, bestia (lobo, simio), muerto viviente menor.
- Mini-jefes: capitán de la guardia, jefe bandido, sacerdote serpiente.
- Jefes por etapa: el hechicero de la torre (ladrón), el general rival (mercenario), el usurpador (rey).

## 7. Arte y sonido

- 2D pintado, personajes grandes en pantalla, fondos con parallax y cielos dramáticos.
- Estilo elegido: óleo oscuro de portada de revista pulp, con pincelada visible. Zamora es una ciudad oriental, sin almenas ni castillos; la Torre del Elefante, un cilindro liso con el borde de joyas. Personajes por piezas sobre un esqueleto.
- Paleta cálida y sucia: bronce, cuero, sangre seca, tormenta. Nada de fantasía limpia y brillante.
- Animación por huesos o frame a frame según presupuesto; priorizar peso en los golpes (anticipación, impacto, pausa de golpe).
- Música: percusión tribal, cuernos, coros graves. Silencio antes de los jefes.

## 8. Por qué puede venderse

- Hay hambre de espada y brujería adulta en 2D y poca oferta de calidad; Golden Axe y Castlevania tienen público nostálgico activo.
- La estructura de incursiones cortas + mapa con consecuencias da rejugabilidad sin exigir un metroidvania enorme de producir.
- Arte pintado reconocible en miniatura: clave en Steam.
- Alcance controlable para un equipo pequeño: 12-18 niveles cortos, reutilización inteligente de enemigos con variantes por reino.

Precio orientativo si sale comercial: 14,99-19,99 € en Steam, con demo de la primera incursión.

## 9. Alcance y producción

- **Prototipo (siguiente paso):** una sola incursión jugable —un callejón/torre, 3 enemigos, 1 mini-jefe— para probar si el combate pesa. Sin mapa todavía.
- **Vertical slice:** mapa con 4 nodos, etapa de ladrón completa, botín y reputación funcionando.
- **Juego completo:** tres etapas, 8-12 territorios, jefes finales, cooperativo local solo si el prototipo lo pide y el alcance lo permite.

Tecnología sugerida: Godot (2D sólido, gratuito, exporta a Steam) o el stack web que Juan ya usa si se quiere primero en navegador. Decidido el 23 de diciembre de 2026: navegador.

## 10. Riesgos

- Derechos de Conan (ver sección 2): los dueños de la marca pueden pedir que se retire el juego aunque sea gratuito.
- Animación 2D de calidad: es el coste principal. Mitigación: personajes grandes pero pocos, reutilización, arte pintado con animación por huesos.
- Combate que no pese: se valida en el prototipo antes de construir el mapa.
- Alcance: el mapa tienta a meter gestión; mantenerlo en una pantalla de decisiones.

## 11. Decisiones tomadas

1. Juego de fans de Conan, gratuito.
2. Navegador, no Godot.
3. El juego se llama «De ladrón a rey» y el protagonista es Conan.
