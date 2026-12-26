import { tx } from './i18n.js';
// Las 169 manos iniciales. Lo usan las pantallas de estudio y los bots.
import { MANOS } from './manos.js';

export const R = 'AKQJT98765432';
export const show = c => c === 'T' ? '10' : c;
export const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Las 169 manos iniciales, con su sitio en la cuadrícula y el orden en que conviene jugarlas. */
export const MANO = MANOS.map(([al, top], k) => {
  const i = Math.floor(k / 13), j = k % 13, hi = Math.min(i, j), lo = Math.max(i, j), gap = lo - hi, pair = i === j, suited = i < j;
  const plus = pair ? 70 : (suited ? 45 : lo > 4 ? -50 : 0) + (gap === 1 ? 45 : gap === 2 ? 25 : gap === 3 ? 8 : 0) + (suited && lo <= 4 ? 20 : 0) - (suited && hi > 1 && lo > 7 && gap > 3 ? 60 : 0);
  return { k, hi: R[hi], lo: R[lo], pair, suited, n: pair ? 6 : suited ? 4 : 12, al: al / 1000, top: top / 1000, id: R[hi] + R[lo] + (pair ? '' : suited ? 's' : 'o'), pts: al + top + plus,
    say: pair ? tx`Pareja ${show(R[hi])}-${show(R[hi])}` : `${show(R[hi])}-${show(R[lo])} ${suited ? tx('del mismo palo') : tx('de distinto palo')}` };
});
{ let c = 0; for (const m of MANO.slice().sort((a, b) => b.pts - a.pts)) { c += m.n; m.pct = c / 1326 * 100; } }
export const POS = [[tx('Entre los primeros en hablar'), 15], [tx('Puesto intermedio'), 20], [tx('Justo antes del botón'), 28], [tx('Botón'), 42], [tx('Ciega pequeña'), 34]];
/** Combinaciones de dos cartas entre las mejores n de cada 100. */
export function range(n) {
  const out = []; for (const m of MANO) if (m.pct <= n) { const a = 12 - R.indexOf(m.hi), b = 12 - R.indexOf(m.lo); for (let s = 0; s < 4; s++) for (let t = 0; t < 4; t++) if (m.pair ? s < t : m.suited ? s === t : s !== t) out.push([a * 4 + s, b * 4 + t]); }
  return out;
}
