/**
 * Banco de medidas: jugadores automáticos juegan muchas veces lo mismo y se apunta dónde caen, por qué golpe y cuánto tardan.
 * No dice si algo divierte ni cómo juega una persona: sirve para comparar una pelea con otra, o antes con después.
 */
import { battles, lives, type Row } from './vidas';
import { gearTable, itemTable, trickTable, troopTable } from './equipo';
import { windows } from './ventanas';

const [what = 'niveles', who = 'novato', n = '20', from = '1', only, changes = '{}'] = process.argv.slice(2);
const count = Number(n);
const seed = Number(from);
const show = (rows: readonly Row[]): void => { for (const r of rows) console.log(JSON.stringify(r)); };

if (what === 'niveles') show(lives(who, count, seed, JSON.parse(changes)));
else if (what === 'peleas') show(battles(who, count, seed, only, JSON.parse(changes)));
else if (what === 'armas') show(gearTable(who, count, seed, only));
else if (what === 'abusos') show(trickTable(count, seed, only, who === 'todos' ? '' : who, JSON.parse(changes)));
else if (what === 'objetos') show(itemTable(who, count, seed, only));
else if (what === 'tropas') show(troopTable(who, count, seed, only));
else if (what === 'ventanas') show(windows());
else { console.error('niveles | peleas | armas | objetos | abusos | tropas | ventanas'); process.exit(1); }
