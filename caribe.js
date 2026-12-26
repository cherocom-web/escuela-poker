// Reglas del póker caribeño (en la mesa del casino, «Póker sin descarte»). Las comparten servidor y navegador.
import { score, category, describe, parse, deckWithout } from './poker.js';

/** Premios de la segunda apuesta. Los fija el Catálogo de juegos de las Illes Balears (Orden de 30/12/2005, epígrafe 11). */
export const PAYS = [['Escalera real', 100], ['Escalera de color', 25], ['Póker', 20], ['Full', 7], ['Color', 5], ['Escalera', 4], ['Trío', 3], ['Doble pareja', 2], ['Pareja o as y rey', 1]];
const MULT = [1, 1, 2, 3, 4, 5, 7, 20, 25], ROYAL = score(parse('As Ks Qs Js 10s'));
const AK = score(parse('As Kh 4d 3c 2s')), PAIR = score(parse('2s 2h 5d 4c 3s')), AKJ83 = score(parse('As Kh Jd 8c 3s'));
export const payOf = s => s >= ROYAL ? 100 : MULT[category(s)];
/** La banca solo juega con as y rey, o algo mejor. */
export const plays = s => s >= AK;
export const nameOf = cards => { const s = score(cards); return category(s) === 0 && s >= AK ? 'As y rey' : describe(s); };
/** Ordena para leer la mano de un vistazo: primero lo repetido y después de mayor a menor. */
export const sorted = cards => { const n = c => cards.filter(x => x >> 2 === c >> 2).length; return cards.slice().sort((a, b) => n(b) - n(a) || b - a); };

let memo = { key: '' };
/** Resultado medio exacto de poner la segunda apuesta, contando las 178.365 manos posibles de la banca. En primeras apuestas. */
export function analyse(hand, up) {
  const key = hand.slice().sort((a, b) => a - b).join() + '/' + up; if (memo.key === key) return memo;
  const mine = score(hand), win = 1 + 2 * payOf(mine), d = deckWithout([...hand, up]), h = [up, 0, 0, 0, 0]; let sum = 0, play = 0, n = 0;
  for (let a = 0; a < 44; a++) { h[1] = d[a]; for (let b = a + 1; b < 45; b++) { h[2] = d[b]; for (let c = b + 1; c < 46; c++) { h[3] = d[c]; for (let e = c + 1; e < 47; e++) {
    h[4] = d[e]; const s = score(h); n++;
    if (s < AK) sum++; else { play++; if (mine > s) sum += win; else if (mine < s) sum -= 3; }
  } } } }
  return memo = { key, ev: sum / n, plays: play / n, n };
}
/** Mejor decisión. Solo con as y rey hace falta contar: con pareja se sigue siempre y con menos se deja siempre. */
export function best(hand, up) { const s = score(hand); return s >= PAIR ? 'raise' : s < AK ? 'fold' : analyse(hand, up).ev > -1 ? 'raise' : 'fold'; }
/** Regla fácil de recordar para as y rey: seguir si las otras tres cartas son al menos J, 8 y 3. */
export const simple = hand => score(hand) >= AKJ83 ? 'raise' : 'fold';
/** Lo que ganas o pierdes, en primeras apuestas. */
export function settle(hand, dealer) {
  const m = score(hand), d = score(dealer);
  return !plays(d) ? { net: 1, result: 'La banca no juega' } : m > d ? { net: 1 + 2 * payOf(m), result: 'Gana' } : m === d ? { net: 0, result: 'Empate' } : { net: -3, result: 'Pierde' };
}
