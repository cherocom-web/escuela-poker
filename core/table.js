import { randomInt } from './random.js';
import { score, describe, equity } from '../poker.js';

export const TURN_MS = 30000;
const BOT_NAMES = ['Aina', 'Lluc', 'Marga', 'Biel', 'Neus', 'Pere', 'Joana'];
const STREETS = ['preflop', 'flop', 'turn', 'river'];

function shuffled() {
  const d = Array.from({ length: 52 }, (_, i) => i);
  for (let i = 51; i > 0; i--) { const j = randomInt(i + 1); [d[i], d[j]] = [d[j], d[i]]; }
  return d;
}

/** Reparte el bote en principal y paralelos. players: [{i, total, folded}] */
export function buildPots(players) {
  const levels = [...new Set(players.filter(p => !p.folded && p.total > 0).map(p => p.total))].sort((a, b) => a - b);
  const pots = []; let prev = 0;
  levels.forEach((lv, k) => {
    const cap = k === levels.length - 1 ? Infinity : lv;
    const amount = players.reduce((s, p) => s + Math.max(0, Math.min(p.total, cap) - prev), 0);
    pots.push({ amount, eligible: players.filter(p => !p.folded && p.total >= lv).map(p => p.i) });
    prev = lv;
  });
  return pots;
}

export class Table {
  constructor({ code, name, sb = 5, bb = 10, size = 6, bots = 0, coach = false, isPublic = true, owner }, hooks = {}) {
    Object.assign(this, { code, name, sb, bb, size, coach, isPublic, owner, hooks });
    this.seats = Array(size).fill(null);
    this.street = 'waiting'; this.board = []; this.button = -1; this.toAct = -1;
    this.currentBet = 0; this.lastRaise = bb; this.handNo = 0; this.seq = 0;
    this.log = []; this.chat = []; this.result = null; this.timer = null; this.deadline = 0;
    this.emptySince = Date.now(); this.created = Date.now();
    for (let k = 0; k < Math.min(bots, size - 1); k++) this.addBot();
  }
  get buyIn() { return this.bb * 100; }
  get live() { return STREETS.includes(this.street); }
  get humans() { return this.seats.filter(s => s && !s.bot); }
  newSeat(o) {
    return { stack: this.buyIn, cards: [], bet: 0, total: 0, folded: true, allin: false, acted: false, inHand: false,
      away: false, leaving: false, timeouts: 0, last: '', won: 0, shown: false, handName: '', ...o };
  }
  freeSeat() { return this.seats.findIndex(s => !s); }
  addBot() {
    const i = this.freeSeat(); if (i < 0) return;
    const used = this.seats.filter(Boolean).map(s => s.name);
    this.seats[i] = this.newSeat({ pid: 'bot' + i, name: BOT_NAMES.find(n => !used.includes(n)), bot: true });
  }
  seatOf(pid) { return this.seats.findIndex(s => s && s.pid === pid); }

  sit(pid, name) {
    let i = this.seatOf(pid);
    if (i >= 0) { const s = this.seats[i]; s.leaving = false; s.away = false; s.timeouts = 0; }
    else {
      i = this.freeSeat();
      if (i < 0) throw new Error('La mesa está llena');
      this.seats[i] = this.newSeat({ pid, name });
    }
    this.kick(); this.changed();
  }
  leave(pid) {
    const i = this.seatOf(pid); if (i < 0) return;
    const s = this.seats[i];
    if (this.live && s.inHand) {
      s.leaving = true;
      if (!s.folded && !s.allin) {
        if (this.toAct === i) return this.act(i, 'fold');
        s.folded = true; s.last = 'Se va';
        if (this.contenders().length === 1) return this.finish();
        if (this.toAct < 0) return this.changed();
      }
    } else this.seats[i] = null;
    this.changed();
  }
  setAway(pid, away) {
    const s = this.seats[this.seatOf(pid)]; if (!s || s.away === away) return;
    s.away = away; s.timeouts = 0;
    if (!away) this.kick();
    this.changed();
  }
  rebuy(pid) {
    const s = this.seats[this.seatOf(pid)];
    if (!s) throw new Error('No estás sentado en esta mesa');
    if (this.live && s.inHand) throw new Error('Espera a que termine la mano');
    if (s.stack < this.buyIn) s.stack = this.buyIn;
    this.kick(); this.changed();
  }
  say(name, text) { this.chat.push({ name, text }); this.chat = this.chat.slice(-30); this.changed(); }
  note(t) { this.log.push(t); if (this.log.length > 80) this.log.shift(); }
  changed() { this.seq++; this.hooks.onChange?.(this); }
  schedule(ms, fn) { clearTimeout(this.timer); this.timer = setTimeout(fn, ms); this.timer.unref?.(); }
  destroy() { clearTimeout(this.timer); this.dead = true; }
  kick() { if (this.street === 'waiting' && !this.dead) this.schedule(1200, () => this.startHand()); }

  next(from, ok) {
    for (let k = 1; k <= this.size; k++) { const i = (from + k) % this.size; if (this.seats[i] && ok(this.seats[i])) return i; }
    return -1;
  }
  contenders() { return this.seats.filter(s => s && s.inHand && !s.folded); }
  pot() { return this.seats.reduce((n, s) => n + (s?.inHand ? s.total : 0), 0); }

  startHand(deck = shuffled()) {
    if (this.live || this.dead) return;
    this.seats.forEach((s, i) => {
      if (!s) return;
      if (s.leaving) { this.seats[i] = null; return; }
      if (s.bot && s.stack < this.bb * 5) s.stack = this.buyIn;
      Object.assign(s, { cards: [], bet: 0, total: 0, folded: true, allin: false, acted: false, inHand: false, last: '', won: 0, shown: false, handName: '', vpip: false, pfr: false });
    });
    this.board = []; this.result = null; this.toAct = -1; this.currentBet = 0; this.log = [];
    const ready = s => s.stack > 0 && !s.away;
    const list = this.seats.filter(s => s && ready(s));
    if (list.length < 2 || !list.some(s => !s.bot)) { this.street = 'waiting'; return this.changed(); }

    this.handNo++; this.deck = deck.slice(); this.street = 'preflop'; this.lastRaise = this.bb;
    for (const s of list) { s.inHand = true; s.folded = false; s.start = s.stack; s.cards = [this.deck.pop(), this.deck.pop()]; }
    const inHand = s => s.inHand;
    this.button = this.next(this.button < 0 ? randomInt(this.size) : this.button, inHand);
    const sb = list.length === 2 ? this.button : this.next(this.button, inHand);
    const bb = this.next(sb, inHand);
    this.put(this.seats[sb], this.sb); this.put(this.seats[bb], this.bb);
    this.seats[sb].last = 'Ciega pequeña'; this.seats[bb].last = 'Ciega grande';
    this.currentBet = this.bb;
    this.note(`Mano ${this.handNo}. Ciegas: ${this.seats[sb].name} ${this.sb}, ${this.seats[bb].name} ${this.bb}.`);
    this.advance(bb);
  }
  put(s, n) {
    n = Math.min(n, s.stack); s.stack -= n; s.bet += n; s.total += n;
    if (s.stack === 0) s.allin = true;
    return n;
  }
  legal(i) {
    const s = this.seats[i];
    const toCall = Math.min(Math.max(0, this.currentBet - s.bet), s.stack);
    const maxTo = s.bet + s.stack;
    const others = this.contenders().some(o => o !== s && !o.allin);
    const canRaise = !s.acted && others && maxTo > this.currentBet;
    return { toCall, canRaise, minTo: Math.min(this.currentBet + this.lastRaise, maxTo), maxTo };
  }
  act(i, type, amount) {
    if (!this.live || this.toAct !== i) throw new Error('Ahora no es tu turno');
    const s = this.seats[i], L = this.legal(i);
    if (type === 'fold') { s.folded = true; s.last = 'Se retira'; this.note(`${s.name} se retira.`); }
    else if (type === 'check') {
      if (L.toCall > 0) throw new Error('Hay una apuesta: paga, sube o retírate');
      s.last = 'Pasa'; this.note(`${s.name} pasa.`);
    } else if (type === 'call') {
      if (L.toCall === 0) return this.act(i, 'check');
      const n = this.put(s, L.toCall); if (this.street === 'preflop') s.vpip = true;
      s.last = s.allin ? 'All-in' : `Paga ${n}`; this.note(`${s.name} paga ${n}${s.allin ? ' y va all-in' : ''}.`);
    } else if (type === 'raise') {
      const to = Number(amount);
      if (!L.canRaise) throw new Error('Aquí no puedes subir');
      if (!Number.isInteger(to) || to < L.minTo || to > L.maxTo) throw new Error(`La subida va de ${L.minTo} a ${L.maxTo}`);
      const opening = this.currentBet === 0, inc = to - this.currentBet;
      this.put(s, to - s.bet);
      if (inc >= this.lastRaise) {
        this.lastRaise = inc;
        for (const o of this.seats) if (o && o !== s) o.acted = false;
      }
      this.currentBet = to;
      if (this.street === 'preflop') { s.vpip = true; s.pfr = true; }
      s.last = s.allin ? 'All-in' : opening ? `Apuesta ${to}` : `Sube a ${to}`;
      this.note(`${s.name} ${opening ? 'apuesta' : 'sube a'} ${to}${s.allin ? ', all-in' : ''}.`);
    } else throw new Error('Acción desconocida');
    s.acted = true;
    this.advance(i);
  }
  advance(from) {
    this.toAct = -1; clearTimeout(this.timer);
    const live = this.contenders();
    if (live.length === 1) return this.finish();
    const free = live.filter(s => !s.allin);
    const lone = free.length === 1 && free[0].bet >= Math.max(...live.filter(s => s !== free[0]).map(s => s.bet));
    const i = free.length === 0 || lone ? -1 : this.next(from, s => s.inHand && !s.folded && !s.allin && (!s.acted || s.bet < this.currentBet));
    if (i < 0) { this.schedule(free.length < 2 ? 1300 : 700, () => this.nextStreet()); return this.changed(); }
    this.toAct = i;
    const s = this.seats[i];
    if (s.bot) this.schedule(900 + randomInt(1100), () => this.botAct(i));
    else { this.deadline = Date.now() + TURN_MS; this.schedule(TURN_MS + 500, () => this.timeout(i)); }
    this.changed();
  }
  timeout(i) {
    const s = this.seats[i]; if (!s || this.toAct !== i) return;
    if (++s.timeouts >= 2) s.away = true;
    this.act(i, this.legal(i).toCall ? 'fold' : 'check');
  }
  nextStreet() {
    if (this.dead) return;
    if (this.street === 'river') return this.finish();
    this.street = STREETS[STREETS.indexOf(this.street) + 1];
    for (let k = this.street === 'flop' ? 3 : 1; k > 0; k--) this.board.push(this.deck.pop());
    this.note(`--- ${this.street === 'flop' ? 'Flop' : this.street === 'turn' ? 'Turn' : 'River'}`);
    for (const s of this.seats) if (s?.inHand) { s.bet = 0; s.acted = false; if (!s.folded && !s.allin) s.last = ''; }
    this.currentBet = 0; this.lastRaise = this.bb;
    this.advance(this.button);
  }
  finish() {
    clearTimeout(this.timer); this.toAct = -1;
    const players = this.seats.map((s, i) => s?.inHand ? { i, total: s.total, folded: s.folded } : null).filter(Boolean);
    const live = players.filter(p => !p.folded);
    const showdown = live.length > 1;
    // La parte de una apuesta que nadie ha igualado vuelve a quien la hizo.
    const [a, b] = players.slice().sort((x, y) => y.total - x.total);
    if (!a.folded && a.total > b.total) { const d = a.total - b.total; a.total -= d; this.seats[a.i].total -= d; this.seats[a.i].stack += d; }
    const pot = players.reduce((n, p) => n + p.total, 0);
    const pots = buildPots(players), sc = {};
    if (showdown) for (const p of live) {
      const s = this.seats[p.i]; sc[p.i] = score([...s.cards, ...this.board]); s.shown = true; s.handName = describe(sc[p.i]);
    }
    for (const q of pots) {
      const best = showdown ? Math.max(...q.eligible.map(i => sc[i])) : 0;
      const win = (showdown ? q.eligible.filter(i => sc[i] === best) : q.eligible)
        .sort((x, y) => (x - this.button - 1 + this.size) % this.size - (y - this.button - 1 + this.size) % this.size);
      const each = Math.floor(q.amount / win.length); let rest = q.amount - each * win.length;
      for (const i of win) { const n = each + (rest-- > 0 ? 1 : 0); this.seats[i].won += n; this.seats[i].stack += n; }
    }
    const winners = live.map(p => this.seats[p.i]).filter(s => s.won > 0);
    this.result = { pot, showdown, text: winners.map(w => `${w.name} gana ${w.won}${showdown ? ` con ${w.handName.charAt(0).toLowerCase() + w.handName.slice(1)}` : ''}`).join('. ') };
    this.note(this.result.text + '.');
    this.street = 'done';
    this.hooks.onHand?.(this, {
      no: this.handNo, at: Date.now(), pot, board: this.board.slice(), text: this.result.text, log: this.log.slice(),
      players: players.map(({ i }) => { const s = this.seats[i]; return { pid: s.pid, name: s.name, bot: !!s.bot, cards: s.cards, shown: s.shown, net: s.stack - s.start, won: s.won > 0, vpip: s.vpip, pfr: s.pfr, folded: s.folded, showdown: showdown && !s.folded }; })
    });
    this.schedule(showdown ? 7000 : 3800, () => { this.street = 'waiting'; this.startHand(); });
    this.changed();
  }
  botAct(i) {
    const s = this.seats[i]; if (!s || this.toAct !== i || this.dead) return;
    const L = this.legal(i), pot = this.pot(), rivals = this.contenders().length - 1, r = Math.random();
    const eq = equity(s.cards, this.board, rivals, 300) + (Math.random() - .5) * .1;
    const strong = Math.min(.72, 1.55 / (rivals + 1));
    const raiseTo = f => Math.max(L.minTo, Math.min(L.maxTo, Math.round((this.currentBet + (pot + L.toCall) * f) / this.sb) * this.sb));
    if (L.toCall === 0) return L.canRaise && (eq > strong ? r < .8 : r < .08) ? this.act(i, 'raise', raiseTo(.5 + r * .3)) : this.act(i, 'check');
    const odds = L.toCall / (pot + L.toCall), fear = .14 * Math.min(1, L.toCall / (this.bb * 12));
    if (L.canRaise && eq > strong + .08 && r < .45) return this.act(i, 'raise', raiseTo(.7));
    this.act(i, eq - fear > odds + .02 ? 'call' : 'fold');
  }

  summary() {
    return { game: 'poker', code: this.code, name: this.name, sb: this.sb, bb: this.bb, size: this.size, coach: this.coach,
      people: this.humans.length, bots: this.seats.filter(s => s?.bot).length };
  }
  /** Lo que ve un jugador: nunca incluye las cartas tapadas de los demás. */
  view(pid) {
    const you = this.seatOf(pid);
    return {
      ...this.summary(), buyIn: this.buyIn, street: this.street, board: this.board, pot: this.live ? this.pot() : this.result?.pot || 0,
      currentBet: this.currentBet, toAct: this.toAct, turnMs: this.toAct >= 0 && !this.seats[this.toAct].bot ? Math.max(0, this.deadline - Date.now()) : 0,
      button: this.button, handNo: this.handNo, seq: this.seq, result: this.result, log: this.log, chat: this.chat, you,
      legal: you >= 0 && this.toAct === you ? this.legal(you) : null,
      seats: this.seats.map((s, i) => s && ({ name: s.name, bot: !!s.bot, stack: s.stack, bet: s.bet, folded: s.folded, allin: s.allin, away: s.away,
        inHand: s.inHand, last: s.last, won: s.won, handName: s.handName, cards: s.inHand && (i === you || s.shown) ? s.cards : null }))
    };
  }
}
