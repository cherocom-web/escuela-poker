// Lógica de blackjack compartida por servidor y navegador. Usa las mismas cartas 0..51 que poker.js.
// Reglas: la banca se planta en 17, recibe su segunda carta al final, blackjack paga 3 a 2,
// se dobla con dos cartas (también tras separar) y los ases separados reciben una sola carta.
export const MOVES = { hit: 'Pedir', stand: 'Plantarse', double: 'Doblar', split: 'Separar' };
export const value = c => { const r = c >> 2; return r === 12 ? 11 : r >= 8 ? 10 : r + 2; };
const add = (t, soft, v) => { t += v; if (v === 11) { if (soft) t -= 10; soft = true; } if (t > 21 && soft) { t -= 10; soft = false; } return [t, soft]; };

export function total(cards) {
  let t = 0, soft = false;
  for (const c of cards) [t, soft] = add(t, soft, value(c));
  return { total: t, soft };
}
export const isBlackjack = cards => cards.length === 2 && total(cards).total === 21;
export const describeTotal = (cards, bust = 'te pasas') => { if (isBlackjack(cards)) return 'Blackjack'; const { total: t, soft } = total(cards); return t > 21 ? `${t}, ${bust}` : soft && t < 21 ? `${t - 10} o ${t}` : String(t); };

// ---------- valor de cada jugada (seis barajas, descontando las cartas a la vista) ----------
const DRAW = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11], models = new Map();
function model(seen, up) {
  const key = seen.slice().sort((a, b) => a - b).join() + '|' + up;
  let m = models.get(key); if (m) return m;
  const left = Object.fromEntries(DRAW.map(v => [v, v === 10 ? 96 : 24])); let n = 312;
  for (const v of [...seen, up]) { left[v]--; n--; }
  const P = v => left[v] / n, memo = new Map(), cached = (k, f) => { let v = memo.get(k); if (v === undefined) memo.set(k, v = f()); return v; };
  const d = { 17: 0, 18: 0, 19: 0, 20: 0, 21: 0, bj: 0, bust: 0 };
  (function go(t, soft, cards, p) {
    if (t > 21) d.bust += p; else if (t >= 17) d[cards === 2 && t === 21 ? 'bj' : t] += p;
    else for (const v of DRAW) { const [x, so] = add(t, soft, v); go(x, so, cards + 1, p * P(v)); }
  })(up, up === 11, 1, 1);
  const stand = t => cached('s' + t, () => { if (t > 21) return -1; let ev = d.bust - d.bj; for (let x = 17; x <= 21; x++) ev += d[x] * Math.sign(t - x); return ev; });
  const hit = (t, soft) => cached(`h${t}${soft}`, () => DRAW.reduce((s, v) => { const [x, so] = add(t, soft, v); return s + P(v) * (x > 21 ? -1 : Math.max(stand(x), x < 21 ? hit(x, so) : -1)); }, 0));
  const dbl = (t, soft) => 2 * DRAW.reduce((s, v) => s + P(v) * stand(add(t, soft, v)[0]), 0);
  const split = v => 2 * DRAW.reduce((s, w) => {
    const [t, so] = add(v, v === 11, w);
    return s + P(w) * (v === 11 ? stand(t) : Math.max(stand(t), t < 21 ? hit(t, so) : -1, dbl(t, so)));
  }, 0);
  m = { d, stand, hit, dbl, split };
  if (models.size > 3000) models.clear();
  models.set(key, m); return m;
}
/** Cómo acaba la banca según su carta: probabilidad de 17…21, de blackjack y de pasarse. */
export const dealerOdds = up => model([], up).d;

/** Jugadas posibles ordenadas de mejor a peor. ev = fichas ganadas o perdidas de media por ficha apostada. */
export function evaluate(cards, dealerCard, { canDouble = cards.length === 2, canSplit = canPair(cards) } = {}) {
  const { total: t, soft } = total(cards), m = model(cards.map(value), value(dealerCard));
  const out = [{ move: 'stand', ev: m.stand(t) }];
  if (t < 21) out.push({ move: 'hit', ev: m.hit(t, soft) });
  if (canDouble) out.push({ move: 'double', ev: m.dbl(t, soft) });
  if (canSplit) out.push({ move: 'split', ev: m.split(value(cards[0])) });
  return out.sort((a, b) => b.ev - a.ev);
}
export const canPair = cards => cards.length === 2 && value(cards[0]) === value(cards[1]);

/** Resultado medio de jugar siempre bien, por ficha apostada. Negativo: ventaja de la banca. */
export function perfectPlay() {
  let ev = 0; const card = v => v === 11 ? 48 : (v - 2) * 4, left = v => v === 10 ? 96 : 24;
  for (const a of DRAW) for (const b of DRAW) for (const u of DRAW) {
    const p = left(a) / 312 * (left(b) - (a === b)) / 311 * (left(u) - (u === a) - (u === b)) / 310, h = [card(a), card(b)];
    ev += p * (isBlackjack(h) ? 1.5 * (1 - model([a, b], u).d.bj) : evaluate(h, card(u))[0].ev);
  }
  return ev;
}
