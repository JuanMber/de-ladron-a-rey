# Fase 5: progresión, decisiones y consecuencias

Dos personas pueden llegar al trono de Aquilonia con historias distintas. Todo sale de lo que ya había (botín, perdones,
reputación, tropas): no hay árbol de habilidades ni recursos nuevos.

## Reglas

1. Lo que se anuncia es lo que pasa. Las tarjetas no llevan textos de consecuencias escritos a mano: `foresee` aplica la decisión a una copia y compara.
2. Ninguna decisión deja sin salida. El oro nunca hace falta para entrar en una incursión y siempre quedan al menos cuatro hombres (en la alcoba, los tres del relevo).
3. Un eco se lee en el mapa antes de entrar, se ve en la pelea y queda en la crónica. Se paga una sola vez.
4. No hay buenos ni malos: matar y perdonar dan cosas distintas.

## Ecos entre etapas (`src/campaign/echoes.ts`)

| Lo que hiciste | Dónde vuelve | Si perdonaste | Si mataste |
|---|---|---|---|
| Capitán de Zamora | Aldea | — | Los lobos se quiebran antes |
| Capitán de Zamora | Sala del trono | Pelea a tu lado en la tercera pelea | Su hijo va a por ti en la segunda |
| El Tuerto | Alcoba | Los Cuervos avisan: menos hombres | Un Cuervo viene a cobrarse la deuda |
| El Tuerto | Desde mercenario | — | El mercader cobra un 20 % menos |
| Sacerdote de Set | Shamu | Tsotha-lanti aguanta un 20 % menos | Un cultista más |
| Presos de las mazmorras, sueltos | Aldea | Uno pelea a tu lado | — |
| Brenna la Loba | Shamar y pueblo | Se la puede contratar | Un lobo más con Koth; el pueblo, algo mejor |
| Granero salvado | Coronación | El pueblo te mira algo mejor | — |
| Campeón del puente | Shamar | Pelea a tu lado en la tercera pelea | Koth se quiebra antes |
| Cautivo del foso, vivo | De rey | Dos guerreros cimmerios más | — |

Quien empieza de mercenario o de rey trae un pasado concreto, y se le dice cuál. Sus ecos salen de ese pasado y de nada más.

## Equipo

Una prenda por sitio; se cambian desde la Taberna o el Consejo, gratis.

| Sitio | Ligera | Media | Pesada |
|---|---|---|---|
| Cuerpo | Jubón: +25 de vida | Cota: +55, rodar cansa un 35 % más | Coraza: +85, rodar cansa un 50 % más y se anda más despacio |
| Hombros | Capa: tardan más en verte, rodar cansa un 20 % menos | Piel de lobo: se quiebran antes, rodar cansa un 15 % más | Estandarte: un hombre más |
| Brazo | Brazales: bloquear cansa un 35 % menos con cualquier arma | | Escudo grande: un 58 % menos, solo con escudo, y se anda más despacio |

## Tropas

| Tropa | Mejor orden | A cambio |
|---|---|---|
| Dragones Negros | Aguantad: casi no caen | Pegan poco; la pelea dura más |
| Arqueros bosonios | Aguantad: las flechas hieren más del doble | Cuando los alcanzan, caen |
| Guerreros cimmerios | Cargad: los que más pegan | Plantados aguantan mal; van dos |

Quien cae falta también en la siguiente. Vuelven dos por incursión, o todos pagando. Un compañero que cae descansa una incursión, menos el Veterano.

## Economía (`src/campaign/balance.ts`)

- Volver a una incursión paga la mitad, un cuarto y luego una décima parte, contratos y bolsas incluidos. El favor de repaso sirve para hacer las paces, no para pasar de cero.
- Los sobornos cuestan más cuanto peor te quieren. De rey, cobrar a unos y devolvérselo después nunca da oro.
- De rey se cobra una vez por incursión: al pueblo o a los nobles. Dar tierras o grano a un bando molesta al otro.
- **Enterrar una bolsa:** 50 ahora, 90 en la etapa siguiente, si quien manda donde la escondes no ha puesto precio a tu cabeza.
- **Apostar por ti en el foso:** 40 para cobrar 100, si no caes ni una vez.
- Una prenda repetida se vende por 40.

## Guardado

Sigue siendo la versión 1. Los campos nuevos (`wearing`, `visits`, `crossed`, `resting`, `fallen`, `buried`, `bet`, `deeds`, `chronicle`) tienen
valor por defecto. En una partida anterior, la crónica se reconstruye con lo terminado y cómo acabó, y cada cosa terminada cuenta como una visita.
