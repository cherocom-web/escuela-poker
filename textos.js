// Las palabras del motor de juego, en el idioma de quien mira la pantalla.
import * as P from './poker.js'; import * as B from './blackjack.js'; import * as C from './caribe.js'; import { tr } from './i18n.js';
export const cardName = c => tr(P.cardName(c)), describeCards = c => tr(P.describeCards(c)), describeTotal = (c, bust) => tr(B.describeTotal(c, bust)), nameOf = c => tr(C.nameOf(c));
export const HANDS = P.HANDS.map(tr), PAYS = C.PAYS.map(([n, m]) => [tr(n), m]), MOVES = Object.fromEntries(Object.entries(B.MOVES).map(([k, v]) => [k, tr(v)]));
/** Encuestas, preguntas y eventos de ejemplo se traducen; lo que escriben las personas, no. */
export const seeded = (x, s) => x.by === 'Escuela' || x.sample ? tr(s) : s;
