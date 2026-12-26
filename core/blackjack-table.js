import { randomInt } from './random.js';
import { Table, TURN_MS } from './table.js';
import { total, value, isBlackjack, canPair, evaluate } from '../blackjack.js';

const DECKS = 6, MAX_HANDS = 4;
function newShoe() {
  const d = Array.from({ length: 52 * DECKS }, (_, i) => i % 52);
  for (let i = d.length - 1; i > 0; i--) { const j = randomInt(i + 1); [d[i], d[j]] = [d[j], d[i]]; }
  return d;
}

/** Mesa de blackjack. Hereda de la de póker los asientos, el chat y los avisos. */
export class BlackjackTable extends Table {
  constructor(o, hooks) { super(o, hooks); this.shoe = newShoe(); this.dealer = []; this.hand = 0; }
  get live() { return this.street === 'playing' || this.street === 'dealer'; }
  get minBet() { return this.bb; }
  get maxBet() { return this.bb * 50; }

  leave(pid) {
    const i = this.seatOf(pid); if (i < 0) return;
    const s = this.seats[i];
    if (this.live && s.inHand) {
      s.leaving = true;
      if (this.toAct === i) { for (const h of s.hands) h.done = true; return this.advance(); }
    } else { this.seats[i] = null; if (this.street === 'betting') this.checkBets(); }
    this.changed();
  }
  rebuy(pid) {
    const s = this.seats[this.seatOf(pid)];
    if (s?.inHand && this.street !== 'done') throw new Error('Espera a que termine la mano');
    super.rebuy(pid);
  }
  canBet(s) { return s && !s.away && !s.leaving && s.stack >= this.minBet; }

  startHand() {
    if (this.dead || this.live || this.street === 'betting') return;
    this.seats.forEach((s, i) => {
      if (!s) return;
      if (s.leaving) { this.seats[i] = null; return; }
      if (s.bot && s.stack < this.bb * 10) s.stack = this.buyIn;
      Object.assign(s, { hands: [], bet: 0, inHand: false, last: '', won: 0, net: 0, moves: 0, movesOk: 0 });
    });
    this.dealer = []; this.result = null; this.toAct = -1; this.log = [];
    if (!this.seats.some(s => !s?.bot && this.canBet(s))) { this.street = 'waiting'; return this.changed(); }
    this.street = 'betting'; this.handNo++;
    for (const s of this.seats) if (s?.bot) this.place(s, this.bb * (1 + randomInt(3)));
    this.deadline = Date.now() + TURN_MS; this.schedule(TURN_MS + 500, () => this.closeBets()); this.changed();
  }
  place(s, n) { s.stack -= n; s.bet = n; s.inHand = true; s.hands = [{ cards: [], bet: n, done: false }]; s.last = `Apuesta ${n}`; }
  checkBets() {
    const people = this.seats.filter(s => s && !s.bot);
    if (people.some(s => s.inHand) && !people.some(s => !s.inHand && this.canBet(s))) this.schedule(600, () => this.deal());
    else if (!people.length) { clearTimeout(this.timer); this.street = 'waiting'; }
  }
  closeBets() {
    if (this.dead || this.street !== 'betting') return;
    for (const s of this.seats) if (!s?.bot && this.canBet(s) && !s.inHand && ++s.timeouts >= 2) s.away = true;
    if (this.humans.some(s => s.inHand)) return this.deal();
    for (const s of this.seats) if (s?.inHand) s.stack += s.bet;
    this.street = 'waiting'; this.startHand();
  }
  draw() { return this.shoe.pop(); }

  deal() {
    if (this.dead || this.street !== 'betting') return;
    if (this.shoe.length < 52 * DECKS / 4) { this.shoe = newShoe(); this.note('Se barajan las seis barajas.'); }
    this.street = 'playing';
    const list = this.seats.filter(s => s?.inHand);
    for (const s of list) s.hands[0].cards.push(this.draw());
    this.dealer.push(this.draw());
    for (const s of list) { s.hands[0].cards.push(this.draw()); s.last = ''; }
    this.note(`Mano ${this.handNo}. La banca enseña un ${value(this.dealer[0]) === 11 ? 'as' : value(this.dealer[0])}.`);
    this.advance();
  }
  legal(i) {
    if (this.street !== 'playing' || this.toAct !== i) return null;
    const s = this.seats[i], h = s.hands[this.hand], two = h.cards.length === 2, rich = s.stack >= h.bet;
    return { canDouble: two && rich, canSplit: canPair(h.cards) && rich && s.hands.length < MAX_HANDS };
  }
  act(i, type, amount) {
    const s = this.seats[i];
    if (type === 'bet') {
      if (this.street !== 'betting' || s.inHand) throw new Error('Ahora no se puede apostar');
      const n = Number(amount);
      if (!Number.isInteger(n) || n < this.minBet || n > this.maxBet || n % this.bb) throw new Error(`Apuesta entre ${this.minBet} y ${this.maxBet}, en múltiplos de ${this.bb}`);
      if (n > s.stack) throw new Error('No tienes tantas fichas');
      s.away = false; this.place(s, n); this.checkBets(); return this.changed();
    }
    const L = this.legal(i); if (!L) throw new Error('Ahora no es tu turno');
    const h = s.hands[this.hand];
    if (type === 'double' && !L.canDouble) throw new Error('Aquí no puedes doblar');
    if (type === 'split' && !L.canSplit) throw new Error('Aquí no puedes separar');
    if (!['hit', 'stand', 'double', 'split'].includes(type)) throw new Error('Acción desconocida');
    const best = evaluate(h.cards, this.dealer[0], L);
    s.moves++; if (best[0].ev - best.find(b => b.move === type).ev < .002) s.movesOk++;
    if (type === 'stand') { h.done = true; this.note(`${s.name} se planta con ${total(h.cards).total}.`); }
    if (type === 'hit' || type === 'double') {
      if (type === 'double') { s.stack -= h.bet; s.bet += h.bet; h.bet *= 2; h.done = true; h.doubled = true; }
      h.cards.push(this.draw()); const t = total(h.cards).total;
      this.note(`${s.name} ${type === 'double' ? 'dobla' : 'pide'}: ${t}${t > 21 ? ', se pasa' : ''}.`);
    }
    if (type === 'split') {
      const aces = value(h.cards[0]) === 11, other = { cards: [h.cards.pop()], bet: h.bet, split: true };
      s.stack -= h.bet; s.bet += h.bet; h.split = true;
      h.cards.push(this.draw()); other.cards.push(this.draw()); h.done = other.done = aces;
      s.hands.splice(this.hand + 1, 0, other); this.note(`${s.name} separa.`);
    }
    this.advance();
  }
  advance() {
    this.toAct = -1; clearTimeout(this.timer);
    for (let i = 0; i < this.size; i++) {
      const s = this.seats[i]; if (!s?.inHand) continue;
      for (let k = 0; k < s.hands.length; k++) {
        const h = s.hands[k];
        if (total(h.cards).total >= 21 || s.leaving || s.away) h.done = true;
        if (h.done) continue;
        this.toAct = i; this.hand = k;
        if (s.bot) this.schedule(800 + randomInt(600), () => this.toAct === i && this.act(i, this.botMove(h, i)));
        else { this.deadline = Date.now() + TURN_MS; this.schedule(TURN_MS + 500, () => this.timeout(i)); }
        return this.changed();
      }
    }
    this.street = 'dealer'; this.schedule(900, () => this.dealerStep()); this.changed();
  }
  timeout(i) { const s = this.seats[i]; if (!s || this.toAct !== i) return; if (++s.timeouts >= 2) s.away = true; this.act(i, 'stand'); }

  /** Fácil imita a la banca; normal se equivoca una de cada seis veces; difícil elige siempre lo mejor. */
  botMove(h, i) {
    const dealerLike = total(h.cards).total < 17 ? 'hit' : 'stand';
    return this.level === 1 || this.level === 2 && randomInt(6) === 0 ? dealerLike : evaluate(h.cards, this.dealer[0], this.legal(i))[0].move;
  }
  natural(h) { return !h.split && isBlackjack(h.cards); }
  dealerStep() {
    if (this.dead || this.street !== 'dealer') return;
    const hands = this.seats.flatMap(s => s?.inHand ? s.hands : []).filter(h => total(h.cards).total <= 21);
    const contested = hands.some(h => !this.natural(h));
    const draws = hands.length && (this.dealer.length < 2 || contested && total(this.dealer).total < 17);
    if (!draws) return this.finish();
    this.dealer.push(this.draw()); this.schedule(1000, () => this.dealerStep()); this.changed();
  }
  finish() {
    clearTimeout(this.timer); this.toAct = -1; this.street = 'done';
    const d = total(this.dealer).total, dbj = isBlackjack(this.dealer), players = [];
    for (const s of this.seats) {
      if (!s?.inHand) continue;
      let back = 0;
      for (const h of s.hands) {
        const t = total(h.cards).total, bj = this.natural(h);
        const r = t > 21 ? 0 : bj ? dbj ? 1 : 2.5 : dbj ? 0 : d > 21 || t > d ? 2 : t === d ? 1 : 0;
        h.result = t > 21 ? 'Se pasa' : r === 2.5 ? 'Blackjack' : r === 2 ? 'Gana' : r === 1 ? 'Empate' : 'Pierde';
        back += h.bet * r;
      }
      s.stack += back; s.net = back - s.bet; s.won = Math.max(0, s.net);
      s.last = s.net > 0 ? `Gana ${s.net}` : s.net < 0 ? `Pierde ${-s.net}` : 'Empate';
      this.note(`${s.name}: ${s.last.toLowerCase()}.`);
      players.push({ pid: s.pid, name: s.name, bot: !!s.bot, net: s.net, bet: s.bet, moves: s.moves, movesOk: s.movesOk, blackjack: s.hands.some(h => this.natural(h)), hands: s.hands.map(h => ({ cards: h.cards, bet: h.bet, result: h.result })) });
    }
    const text = dbj ? 'La banca tiene blackjack' : d > 21 ? `La banca se pasa con ${d}` : this.dealer.length > 1 ? `La banca tiene ${d}` : 'Todos se han pasado';
    this.result = { text }; this.note(text + '.');
    this.hooks.onRound?.(this, { no: this.handNo, at: Date.now(), dealer: this.dealer.slice(), text, log: this.log.slice(), players });
    this.schedule(5000, () => { this.street = 'waiting'; this.startHand(); }); this.changed();
  }

  summary() { return { ...super.summary(), game: 'blackjack' }; }
  /** Aquí todas las cartas repartidas están a la vista; lo secreto es el mazo, que nunca se envía. */
  view(pid) {
    const you = this.seatOf(pid), timed = this.street === 'betting' || this.toAct >= 0 && !this.seats[this.toAct].bot;
    return { ...this.summary(), buyIn: this.buyIn, minBet: this.minBet, maxBet: this.maxBet, street: this.street, dealer: this.dealer, toAct: this.toAct, hand: this.hand,
      turnMs: timed ? Math.max(0, this.deadline - Date.now()) : 0, handNo: this.handNo, seq: this.seq, result: this.result, log: this.log, chat: this.chat, you,
      legal: you >= 0 ? this.legal(you) : null,
      seats: this.seats.map(s => s && ({ name: s.name, bot: !!s.bot, stack: s.stack, bet: s.bet, away: s.away, inHand: s.inHand, last: s.last, net: s.net || 0,
        hands: (s.hands || []).map(h => ({ cards: h.cards, bet: h.bet, result: h.result || '' })) })) };
  }
}
