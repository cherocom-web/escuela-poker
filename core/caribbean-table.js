import { randomInt } from './random.js';
import { TURN_MS } from './table.js';
import { BlackjackTable } from './blackjack-table.js';
import { score, category, cardName } from '../poker.js';
import { best, simple, settle, plays, nameOf, sorted } from '../caribe.js';

function newDeck() {
  const d = Array.from({ length: 52 }, (_, i) => i);
  for (let i = 51; i > 0; i--) { const j = randomInt(i + 1); [d[i], d[j]] = [d[j], d[i]]; }
  return d;
}
const low = s => s[0].toLowerCase() + s.slice(1);

/** Mesa de póker caribeño. De la de blackjack hereda los asientos y el turno de apuestas contra la banca. */
export class CaribbeanTable extends BlackjackTable {
  constructor(o, hooks) { super(o, hooks); this.hole = []; }
  get maxBet() { return this.bb * 20; }
  // Quien apuesta tiene que poder pagar también la segunda apuesta, que es el doble
  canBet(s) { return s && !s.away && !s.leaving && s.stack >= this.minBet * 3; }
  place(s, n) { s.stack -= n; Object.assign(s, { bet: n, ante: n, raise: 0, inHand: true, cards: [], done: false, folded: false, result: '', last: `Apuesta ${n}` }); }
  startHand() { if (!this.live && this.street !== 'betting') { this.hole = []; for (const s of this.seats) if (s) Object.assign(s, { cards: [], done: false, folded: false, result: '', ante: 0, raise: 0 }); } super.startHand(); }

  deal() {
    if (this.dead || this.street !== 'betting') return;
    this.shoe = this.deck?.() ?? newDeck(); this.street = 'playing';
    const five = () => Array.from({ length: 5 }, () => this.draw());
    for (const s of this.seats) if (s?.inHand) { s.cards = sorted(five()); s.last = ''; }
    this.hole = five(); this.dealer = [this.hole[0]];
    this.note(`Mano ${this.handNo}. La banca enseña: ${cardName(this.dealer[0])}.`); this.advance();
  }
  legal(i) { return this.street === 'playing' && this.toAct === i ? { raise: this.seats[i].ante * 2 } : null; }
  act(i, type, amount) {
    const s = this.seats[i];
    if (type === 'bet') {
      if (Number(amount) * 3 > s.stack) throw new Error('Guarda fichas para la segunda apuesta, que es el doble');
      return super.act(i, type, amount);
    }
    const L = this.legal(i); if (!L) throw new Error('Ahora no es tu turno');
    if (type !== 'raise' && type !== 'fold') throw new Error('Acción desconocida');
    if (!s.bot) { s.moves++; if (best(s.cards, this.dealer[0]) === type) s.movesOk++; }
    if (type === 'raise') { s.stack -= L.raise; s.raise = L.raise; s.bet += L.raise; s.done = true; s.last = 'Sigue'; this.note(`${s.name} pone la segunda apuesta: ${L.raise}.`); } else this.fold(s);
    this.advance();
  }
  fold(s) { s.done = s.folded = true; s.last = 'Se retira'; this.note(`${s.name} se retira.`); }
  advance() {
    this.toAct = -1; clearTimeout(this.timer);
    for (let i = 0; i < this.size; i++) {
      const s = this.seats[i]; if (!s?.inHand || s.done) continue;
      if (s.leaving || s.away) { this.fold(s); continue; }
      this.toAct = i;
      if (s.bot) this.schedule(700 + randomInt(500), () => this.toAct === i && this.act(i, this.level === 1 && randomInt(3) === 0 ? 'raise' : this.level === 3 ? best(s.cards, this.dealer[0]) : simple(s.cards)));
      else { this.deadline = Date.now() + TURN_MS; this.schedule(TURN_MS + 500, () => this.timeout(i)); }
      return this.changed();
    }
    this.street = 'dealer'; this.schedule(1100, () => this.dealerStep()); this.changed();
  }
  timeout(i) { const s = this.seats[i]; if (!s || this.toAct !== i) return; if (++s.timeouts >= 2) s.away = true; this.act(i, 'fold'); }
  dealerStep() { if (!this.dead && this.street === 'dealer') { this.dealer = sorted(this.hole); this.finish(); } }
  finish() {
    clearTimeout(this.timer); this.toAct = -1; this.street = 'done';
    const ok = plays(score(this.dealer)), text = ok ? `La banca juega con ${low(nameOf(this.dealer))}` : 'La banca no juega: no llega a as y rey', players = [];
    this.note(text + '.');
    for (const s of this.seats) {
      if (!s?.inHand) continue;
      const r = s.folded ? { net: -1, result: 'Se retira' } : settle(s.cards, this.dealer);
      s.net = r.net * s.ante; s.result = r.result; s.stack += s.bet + s.net; s.won = Math.max(0, s.net);
      s.last = s.net > 0 ? `Gana ${s.net}` : s.net < 0 ? `Pierde ${-s.net}` : 'Empate'; this.note(`${s.name}: ${s.last.toLowerCase()}.`);
      players.push({ pid: s.pid, name: s.name, bot: !!s.bot, net: s.net, bet: s.bet, moves: s.moves, movesOk: s.movesOk, special: category(score(s.cards)) >= 3, cards: s.cards, folded: s.folded, result: s.result });
    }
    this.result = { text };
    this.hooks.onRound?.(this, { no: this.handNo, at: Date.now(), dealer: this.dealer.slice(), text, log: this.log.slice(), players });
    this.schedule(7000, () => { this.street = 'waiting'; this.startHand(); }); this.changed();
  }

  summary() { return { ...super.summary(), game: 'caribe' }; }
  /** Las cartas de los demás y las tapadas de la banca no se envían hasta el final. */
  view(pid) {
    const v = super.view(pid);
    return { ...v, seats: this.seats.map((s, i) => s && ({ name: s.name, bot: !!s.bot, stack: s.stack, bet: s.bet, ante: s.ante || 0, raise: s.raise || 0, away: s.away, inHand: s.inHand, folded: !!s.folded, last: s.last, net: s.net || 0, result: s.result || '',
      count: s.cards.length, cards: i === v.you || this.street === 'done' && !s.folded ? s.cards : null })) };
  }
}
