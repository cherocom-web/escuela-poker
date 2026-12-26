// Cómo deciden los bots de póker. Solo usan lo que vería cualquiera en su silla: sus cartas, la mesa y lo que han hecho los demás.
import { score, equity, deckWithout } from '../poker.js';
import { MANO, R } from '../iniciales.js';

export const LEVELS = [1, 2, 3];
const at = c => 12 - (c >> 2), PCT = new Map(MANO.map(m => [m.id, m.pct]));
/** Puesto de una mano inicial: 1 es de las mejores, 100 de las peores. */
export function handPct([a, b]) {
  const i = Math.min(at(a), at(b)), j = Math.max(at(a), at(b));
  return PCT.get(R[i] + R[j] + (i === j ? '' : (a & 3) === (b & 3) ? 's' : 'o'));
}

/** Parte del bote contra rivales que han mostrado algo: wide es cuántas manos de cada 100 jugarían y push, cuántas veces han apostado. */
export function readEquity(hero, board, rivals, n = 260) {
  const deck = deckWithout([...hero, ...board]), size = deck.length; let share = 0;
  for (let k = 0; k < n; k++) {
    const used = new Set(), draw = () => { let c; do c = deck[Math.floor(Math.random() * size)]; while (used.has(c)); return c; };
    const hand = ({ wide, push }) => {
      let top = null, val = -1;
      for (let t = 0; t <= push; t++) {
        let h; for (let tries = 0; tries < 60; tries++) { const a = draw(); let b; do b = draw(); while (b === a); h = [a, b]; if (wide >= 100 || handPct(h) <= wide) break; }
        const v = push && board.length ? score([...h, ...board]) : 0; if (v > val) { val = v; top = h; }
      }
      top.forEach(c => used.add(c)); return top;
    };
    const vs = rivals.map(hand), b = board.slice(); while (b.length < 5) { const c = draw(); used.add(c); b.push(c); }
    const mine = score([...hero, ...b]); let ties = 1, lost = false;
    for (const v of vs) { const s = score([...v, ...b]); if (s > mine) { lost = true; break; } if (s === mine) ties++; }
    if (!lost) share += 1 / ties;
  }
  return share / n;
}

/** Devuelve [acción, cantidad]. */
export function decide(t, i, level = 2) {
  const s = t.seats[i], L = t.legal(i), pot = t.pot(), rivals = t.contenders().filter(o => o !== s), n = rivals.length, r = Math.random();
  const to = f => Math.max(L.minTo, Math.min(L.maxTo, Math.round((t.currentBet + (pot + L.toCall) * f) / t.sb) * t.sb));
  const raise = (f, other) => L.canRaise ? ['raise', to(f)] : other, stay = L.toCall ? ['call'] : ['check'], out = L.toCall ? ['fold'] : ['check'];
  const odds = L.toCall / (pot + L.toCall || 1);

  // Fácil: paga de más, casi nunca sube y nunca va de farol
  if (level === 1) {
    const eq = equity(s.cards, t.board, n, 120) + (r - .5) * .16;
    if (eq > .85 && Math.random() < .5) return raise(.4, stay);
    return eq > odds - .06 ? stay : out;
  }
  // Normal: hace cuentas, pero supone que los demás llevan cualquier cosa
  if (level === 2) {
    const eq = equity(s.cards, t.board, n, 300) + (Math.random() - .5) * .1, strong = Math.min(.72, 1.55 / (n + 1));
    if (!L.toCall) return (eq > strong ? r < .8 : r < .08) ? raise(.5 + r * .3, stay) : stay;
    if (eq > strong + .08 && r < .45) return raise(.7, stay);
    return eq - .14 * Math.min(1, L.toCall / (t.bb * 12)) > odds + .02 ? stay : out;
  }
  // Difícil: elige manos según su puesto y se fija en quién ha subido o apostado
  const seen = rivals.map(o => ({ wide: o.pfr ? (t.street === 'preflop' && t.currentBet > t.bb * 6 ? 9 : 24) : o.vpip ? 50 : 100, push: Math.min(3, o.push || 0) }));
  const eq = readEquity(s.cards, t.board, seen);
  if (t.street === 'preflop') {
    const p = handPct(s.cards), behind = t.seats.filter((o, k) => o?.inHand && !o.folded && o !== s && !o.acted).length;
    if (t.currentBet <= t.bb) {
      const open = n === 1 ? 72 : [46, 40, 40, 28, 21, 17][Math.min(5, behind)];
      return p <= open ? raise(p <= open * .9 || !L.toCall ? 1 : .8, stay) : out;
    }
    if (p <= (n === 1 ? 10 : 4.5) && r < .85) return raise(1, stay);
    return eq > odds + (n > 1 ? .07 : .05) && p <= 60 ? stay : out;
  }
  const fair = 1 / (n + 1), last = t.street === 'river';
  if (!L.toCall) {
    if (eq > fair + (n > 1 ? .2 : .1)) return r < .85 ? raise(.55 + Math.random() * .25, stay) : stay;
    const bluff = n > 2 ? 0 : s.pfr && t.street === 'flop' ? .5 : last ? .16 : eq > .3 ? .3 : .08;
    return r < bluff ? raise(.55, stay) : stay;
  }
  if (eq > .74 && r < .7) return raise(.8, stay);
  return eq > odds + .02 ? stay : out;
}
