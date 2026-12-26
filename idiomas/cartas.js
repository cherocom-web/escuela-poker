// Nombres de cartas y jugadas: a partir de unas pocas palabras por idioma salen todas las combinaciones que dice el motor.
import { SINGULAR as S, PLURAL as P, SUIT_NAMES } from '../poker.js';
/** one, many y to llevan los 13 valores del dos al as; to es la forma de «al rey». */
export function cartas({ suits, one, card, pair, two, trips, straight, flush, full, quads, sflush, high, words }) {
  const d = { ...words }, put = (k, v) => { d[k] = v; d[k[0].toLowerCase() + k.slice(1)] = v[0].toLowerCase() + v.slice(1); };
  for (const [k, v] of Object.entries(words)) put(k, v);
  S.forEach((s, a) => {
    SUIT_NAMES.forEach((n, i) => { d[`${s} de ${n}`] = card(one[a], suits[i]); });
    put(`Escalera de color al ${s}`, sflush(a)); put(`Póker de ${P[a]}`, quads(a)); put(`Color al ${s}`, flush(a)); put(`Escalera al ${s}`, straight(a));
    put(`Trío de ${P[a]}`, trips(a)); put(`Pareja de ${P[a]}`, pair(a)); put(`Carta alta, ${s}`, high(a));
    P.forEach((p, b) => { if (a !== b) { put(`Full de ${P[a]} y ${p}`, full(a, b)); if (a > b) put(`Doble pareja, ${P[a]} y ${p}`, two(a, b)); } });
  });
  return d;
}
