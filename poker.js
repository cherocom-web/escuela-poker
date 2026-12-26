// Lógica de cartas compartida por servidor y navegador.
// Carta = entero 0..51 · valor = c >> 2 (0 = dos … 12 = as) · palo = c & 3 (picas, corazones, diamantes, tréboles)
export const RANKS = ['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
export const SUITS = ['♠','♥','♦','♣'];
export const SUIT_NAMES = ['picas','corazones','diamantes','tréboles'];
export const PLURAL = ['doses','treses','cuatros','cincos','seises','sietes','ochos','nueves','dieces','jotas','reinas','reyes','ases'];
export const SINGULAR = ['dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez','jota','reina','rey','as'];
export const HANDS = ['Carta alta','Pareja','Doble pareja','Trío','Escalera','Color','Full house','Póker','Escalera de color'];

export const cardName = c => `${SINGULAR[c >> 2]} de ${SUIT_NAMES[c & 3]}`;
export function parse(text) {
  return text.trim().split(/\s+/).map(t => {
    const r = RANKS.indexOf(t.slice(0, -1).toUpperCase().replace('T', '10'));
    const s = 'shdc'.indexOf(t.slice(-1).toLowerCase());
    if (r < 0 || s < 0) throw new Error('Carta no válida: ' + t);
    return r * 4 + s;
  });
}

function straightTop(mask) {
  for (let r = 12; r >= 4; r--) if (((mask >> (r - 4)) & 31) === 31) return r;
  return (mask & 0b1000000001111) === 0b1000000001111 ? 3 : -1;
}
function pack(cat, a = 0, b = 0, c = 0, d = 0, e = 0) {
  return ((((cat * 13 + a) * 13 + b) * 13 + c) * 13 + d) * 13 + e;
}
function top(mask, n) {
  const out = [];
  for (let r = 12; r >= 0 && out.length < n; r--) if (mask >> r & 1) out.push(r);
  return out;
}

/** Puntúa la mejor jugada de 5 cartas entre 5, 6 o 7. Más alto gana; igual es empate. */
export function score(cards) {
  const count = new Uint8Array(13), sm = [0, 0, 0, 0], sn = [0, 0, 0, 0];
  let mask = 0;
  for (const c of cards) {
    const r = c >> 2, s = c & 3;
    count[r]++; sm[s] |= 1 << r; sn[s]++; mask |= 1 << r;
  }
  let flush = -1;
  for (let s = 0; s < 4; s++) if (sn[s] >= 5) flush = s;
  if (flush >= 0) {
    const st = straightTop(sm[flush]);
    if (st >= 0) return pack(8, st);
  }
  let quad = -1, t1 = -1, t2 = -1, p1 = -1, p2 = -1;
  for (let r = 12; r >= 0; r--) {
    if (count[r] === 4) { if (quad < 0) quad = r; }
    else if (count[r] === 3) { if (t1 < 0) t1 = r; else if (t2 < 0) t2 = r; }
    else if (count[r] === 2) { if (p1 < 0) p1 = r; else if (p2 < 0) p2 = r; }
  }
  if (quad >= 0) return pack(7, quad, top(mask & ~(1 << quad), 1)[0]);
  if (t1 >= 0 && (t2 >= 0 || p1 >= 0)) return pack(6, t1, Math.max(t2, p1));
  if (flush >= 0) return pack(5, ...top(sm[flush], 5));
  const st = straightTop(mask);
  if (st >= 0) return pack(4, st);
  if (t1 >= 0) return pack(3, t1, ...top(mask & ~(1 << t1), 2));
  if (p2 >= 0) return pack(2, p1, p2, top(mask & ~(1 << p1) & ~(1 << p2), 1)[0]);
  if (p1 >= 0) return pack(1, p1, ...top(mask & ~(1 << p1), 3));
  return pack(0, ...top(mask, 5));
}
export const category = s => Math.floor(s / 371293);

export function describe(s) {
  const cat = category(s);
  const a = Math.floor(s / 28561) % 13, b = Math.floor(s / 2197) % 13;
  switch (cat) {
    case 8: return a === 12 ? 'Escalera real' : `Escalera de color al ${SINGULAR[a]}`;
    case 7: return `Póker de ${PLURAL[a]}`;
    case 6: return `Full de ${PLURAL[a]} y ${PLURAL[b]}`;
    case 5: return `Color al ${SINGULAR[a]}`;
    case 4: return `Escalera al ${SINGULAR[a]}`;
    case 3: return `Trío de ${PLURAL[a]}`;
    case 2: return `Doble pareja, ${PLURAL[a]} y ${PLURAL[b]}`;
    case 1: return `Pareja de ${PLURAL[a]}`;
    default: return `Carta alta, ${SINGULAR[a]}`;
  }
}
/** Nombre de la mano aunque todavía solo haya dos cartas. */
export function describeCards(cards) {
  if (cards.length >= 5) return describe(score(cards));
  const [a, b] = cards.map(c => c >> 2);
  return a === b ? `Pareja de ${PLURAL[a]}` : `Carta alta, ${SINGULAR[Math.max(a, b)]}`;
}

export function deckWithout(used) {
  const u = new Set(used), d = [];
  for (let c = 0; c < 52; c++) if (!u.has(c)) d.push(c);
  return d;
}

/** Parte del bote que ganarías contra rivales con cartas al azar (simulación). */
export function equity(hero, board, rivals, iterations = 10000) {
  const deck = deckWithout([...hero, ...board]);
  const need = 5 - board.length, draw = need + rivals * 2;
  let share = 0;
  for (let i = 0; i < iterations; i++) {
    for (let k = 0; k < draw; k++) {
      const j = k + Math.floor(Math.random() * (deck.length - k));
      const t = deck[k]; deck[k] = deck[j]; deck[j] = t;
    }
    const b = board.concat(deck.slice(0, need));
    const mine = score(hero.concat(b));
    let ties = 1, lost = false;
    for (let v = 0; v < rivals; v++) {
      const s = score([deck[need + v * 2], deck[need + v * 2 + 1], ...b]);
      if (s > mine) { lost = true; break; }
      if (s === mine) ties++;
    }
    if (!lost) share += 1 / ties;
  }
  return share / iterations;
}

/** Parte exacta del bote contra una mano conocida, contando todas las cartas que pueden salir. */
export function exactEquity(hero, villain, board) {
  const deck = deckWithout([...hero, ...villain, ...board]);
  let share = 0, n = 0;
  const see = b => {
    const x = score(hero.concat(b)), y = score(villain.concat(b));
    share += x > y ? 1 : x === y ? .5 : 0; n++;
  };
  if (board.length === 5) see(board);
  else if (board.length === 4) for (const c of deck) see([...board, c]);
  else for (let i = 0; i < deck.length; i++) for (let j = i + 1; j < deck.length; j++) see([...board, deck[i], deck[j]]);
  return share / n;
}
