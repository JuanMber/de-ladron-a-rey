# Movimientos especiales y magia robada

Fecha: 25 de diciembre de 2026.

## Movimientos

Se hacen combinando botones que ya existían. La sección «Dibujo» dice qué piezas propias usan.

| Movimiento | Teclado | Móvil | Desde | Cuesta |
|---|---|---|---|---|
| Tajo al rodar | Espacio y enseguida J | Esquivar y enseguida Ligero | Ladrón | 20 de estamina, además de la voltereta |
| Salto con mazazo | Espacio y enseguida K | Esquivar y enseguida Pesado | Ladrón | 56 de estamina, además de la voltereta |
| Molinete | L y K a la vez | Bloquear y Pesado | Mercenario | 42 de estamina |
| Grito de guerra | F | Grito | Rey | Toda la furia |

- El salto pasa por encima de los tajos, no de las flechas. Tumba y rompe el escudo de un bruto de un golpe. Al caer se tarda en recuperar la guardia: si fallas, te castigan.
- El molinete alcanza a los dos lados, pero pega menos que un golpe pesado.
- La furia solo la tiene el rey. Sube al pegar, al bloquear justo a tiempo y, sobre todo, al rematar.
- El grito quiebra la moral de los débiles, echa atrás a quien esté encima y hace que los tuyos peguen más durante nueve segundos. A un jefe no le asusta.

Cada movimiento se enseña al despejar un encuentro, con sitio para probarlo, y la pausa los recuerda todos.

## Magia robada

Conan no tiene hechizos propios. Los roba o los compra, los gasta una vez y paga por ellos. En la bolsa caben dos.

| Objeto | Qué hace | Precio | Desde |
|---|---|---|---|
| Veneno para la hoja | Doce golpes que siguen doliendo. Los muertos no lo notan | 25 | Ladrón |
| Polvo de loto negro | Una nube que duerme a hombres y lobos. A un jefe solo lo marea | 45 | Ladrón |
| Pergamino de Set | Serpientes a los pies de los enemigos | 70 | Mercenario |
| Pergamino del fuego verde | Barre la pantalla y tumba a todos | 90 | Rey |
| Vino dorado de Xuthal | Cura del todo y devuelve lo que se llevaron los pergaminos | No se vende | Solo se encuentra |

- **El precio de un pergamino:** 20 de vida máxima hasta el final de la incursión. De rey, además, el pueblo lo ve y se aleja.
- **Encontrarlos:** en cada nodo los lleva alguien, la primera vez. Al caer, lo suelta.
- **Huir** conserva lo que llevabas y no gastaste; lo encontrado se pierde.
- **Las mazmorras** te quitan la bolsa al entrar. A la salida la recuperas.
- Sin nadie cerca, la nube y los pergaminos no se gastan. Si te golpean antes de acabar el gesto, tampoco.

## Equilibrio

Las partidas automáticas abusan de la voltereta y del salto en el callejón: no deben ganar más de tres de cada ocho veces sin morir. En la primera versión el salto ganaba solo; por eso cuesta más de media barra y se recupera despacio.

## Dibujo

Los cinco objetos salen de la lámina `objetos`: en la mano, en el suelo, en el marcador y en la tienda.

Los movimientos usan piezas propias, en una lámina por etapa (`heroe-2`, `veterano-2`, `rey-2`):

- **Cara gritando:** en el grito de guerra, en la caída del salto y en el remate. En el grito, el brazo del arma pasa por detrás de la cabeza para no tapar la boca.
- **Cabeza y espalda vistas por detrás:** en la media vuelta del molinete, con la capa por encima. El ladrón no las usa, porque no tiene molinete.
- **Cuerpo encogido:** en la voltereta, girando con el arma empuñada.

La cadera «por detrás» de las tres láminas salió de frente. No se guarda: en el molinete sigue la de siempre, que la capa tapa. De rey en la alcoba, sin capa, se ve la hebilla durante unas centésimas.
