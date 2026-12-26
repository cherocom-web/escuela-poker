// Toda la lógica de la escuela, sin red ni disco. La usa el servidor y también la app sin conexión.
import { randomId as id, randomInt } from './random.js';
import { Table } from './table.js';
import { BlackjackTable } from './blackjack-table.js';
import { CaribbeanTable } from './caribbean-table.js';

export class Oops extends Error { constructor(msg, status = 400) { super(msg); this.status = status; } }
const text = (v, min, max, what) => {
  const s = typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '';
  if (s.length < min || s.length > max) throw new Oops(`${what}: entre ${min} y ${max} caracteres`);
  return s;
};
const pick = (list, key) => list.find(x => x.id === key) || (() => { throw new Oops('Ya no existe', 404); })();

/** store: { data, save() } · checkPin(pin, ip): lanza un error si no es válido */
export function createSchool(store, { checkPin = () => {} } = {}) {
const db = store.data, tables = new Map(), streams = new Set();

// ---------- tiempo real ----------
const broadcast = what => { for (const s of streams) s.send('changed', what); };
const connected = (pid, code) => [...streams].some(s => s.user.id === pid && s.code === code);
// Juegos contra la banca. En el caribeño, «blackjacks» cuenta los tríos o mejores
const emptyBank = () => ({ hands: 0, won: 0, push: 0, net: 0, best: 0, blackjacks: 0, moves: 0, movesOk: 0, quiz: 0, quizOk: 0, curve: [] });
const bjOf = u => u.bj ||= emptyBank(), carOf = u => u.caribe ||= emptyBank();
const statsOf = (u, game) => game === 'blackjack' ? bjOf(u) : game === 'caribe' ? carOf(u) : u.stats;
const rank = (u, of) => Object.values(db.users).map(x => [x, of(x)]).filter(([, s]) => s?.hands > 0).map(([x, s]) => ({ name: x.name, me: x === u, hands: s.hands, won: s.won, net: s.net })).sort((a, b) => b.net - a.net).slice(0, 50);
function gameOf(t, at) {
  let g = db.games.find(x => x.id === t.gameId);
  if (!g) { t.gameId = id(); g = { id: t.gameId, kind: t.summary().game, table: t.name, start: at, hands: [], count: 0, net: {} }; db.games.push(g); db.games = db.games.slice(-300); }
  return g;
}
const hooks = {
  onRound(t, round) {
    const g = gameOf(t, round.at); g.end = round.at; g.count++; g.hands.push(round); g.hands = g.hands.slice(-50);
    for (const p of round.players) {
      if (p.bot) continue;
      g.net[p.pid] = (g.net[p.pid] || 0) + p.net;
      const u = userById(p.pid); if (!u) continue;
      const s = statsOf(u, g.kind); s.hands++; s.net += p.net; s.moves += p.moves; s.movesOk += p.movesOk;
      if (p.net > 0) { s.won++; s.best = Math.max(s.best, p.net); } else if (p.net === 0) s.push++;
      if (p.blackjack || p.special) s.blackjacks++;
      s.curve.push(s.net); s.curve = s.curve.slice(-200);
    }
    store.save(); broadcast('stats');
  },
  onChange(t) { for (const s of streams) if (s.code === t.code) s.send('table', t.view(s.user.id)); },
  onHand(t, hand) {
    const g = gameOf(t, hand.at); g.end = hand.at; g.count++; g.hands.push(hand); g.hands = g.hands.slice(-50);
    for (const p of hand.players) {
      if (p.bot) continue;
      g.net[p.pid] = (g.net[p.pid] || 0) + p.net;
      const u = userById(p.pid); if (!u) continue;
      const s = u.stats; s.hands++; s.net += p.net;
      if (p.won) { s.won++; s.best = Math.max(s.best, hand.pot); }
      if (p.showdown) { s.showdowns++; if (p.won) s.showdownsWon++; }
      if (p.vpip) s.vpip++; if (p.pfr) s.pfr++;
      s.curve.push(s.net); s.curve = s.curve.slice(-200);
    }
    store.save(); broadcast('stats');
  }
};
const userById = pid => Object.values(db.users).find(u => u.id === pid);


const closeTable = t => { t.destroy(); tables.delete(t.code); broadcast('tables'); };
const watched = t => [...streams].some(s => s.code === t.code);

// ---------- API ----------
const isAdmin = u => u.admin === true;
const needAdmin = u => { if (!isAdmin(u)) throw new Oops('Solo para gestión', 403); };
const tableOf = code => tables.get(String(code).toUpperCase()) || (() => { throw new Oops('No hay ninguna mesa con ese código', 404); })();
const pollView = (p, u) => ({ id: p.id, q: p.q, options: p.options, by: p.by, at: p.at, open: p.open, total: Object.keys(p.votes).length,
  counts: p.options.map((_, i) => Object.values(p.votes).filter(v => v === i).length), mine: p.votes[u?.id] ?? null, own: !!u && (p.pid === u.id || isAdmin(u)) });
const questionView = (q, u) => ({ id: q.id, text: q.text, by: q.by, at: q.at, up: Object.keys(q.up).length, mine: !!q.up[u?.id], own: !!u && (q.pid === u.id || isAdmin(u)),
  answers: q.answers.map(a => ({ id: a.id, text: a.text, by: a.by, at: a.at, staff: a.staff, own: !!u && (a.pid === u.id || isAdmin(u)) })) });
const eventView = (e, u) => ({ ...e, going: Object.fromEntries(Object.entries(e.going).map(([d, m]) => [d, { n: Object.keys(m).length, mine: !!m[u?.id] }])) });

const GET = {
  me: u => u ? { id: u.id, name: u.name, admin: isAdmin(u) } : null,
  tables: () => [...tables.values()].filter(t => t.isPublic).map(t => t.summary()),
  agenda: u => db.events.map(e => eventView(e, u)),
  polls: u => db.polls.map(p => pollView(p, u)).reverse(),
  questions: u => db.questions.map(q => questionView(q, u)).sort((a, b) => b.up - a.up || b.at - a.at),
  stats: u => ({
    me: u ? { name: u.name, ...u.stats } : null,
    bj: u ? bjOf(u) : null,
    caribe: u ? carOf(u) : null,
    bjRanking: rank(u, x => x.bj), caribeRanking: rank(u, x => x.caribe), ranking: rank(u, x => x.stats),
    games: u ? db.games.filter(g => u.id in g.net).sort((a, b) => b.end - a.end).slice(0, 30).map(g => ({
      id: g.id, kind: g.kind || 'poker', table: g.table, start: g.start, end: g.end, count: g.count, net: g.net[u.id],
      hands: g.hands.filter(h => h.players.some(p => p.pid === u.id)).slice(-20).reverse().map(h => g.kind === 'blackjack' ? {
        no: h.no, dealer: h.dealer, text: h.text, log: h.log, players: h.players.map(p => ({ name: p.name, me: p.pid === u.id, net: p.net, hands: p.hands }))
      } : g.kind === 'caribe' ? {
        no: h.no, dealer: h.dealer, text: h.text, log: h.log, players: h.players.map(p => ({ name: p.name, me: p.pid === u.id, net: p.net, folded: p.folded, result: p.result, cards: p.pid === u.id || !p.folded ? p.cards : null }))
      } : ({
        no: h.no, pot: h.pot, board: h.board, text: h.text, log: h.log,
        players: h.players.map(p => ({ name: p.name, me: p.pid === u.id, net: p.net, folded: p.folded, cards: p.pid === u.id || p.shown ? p.cards : null }))
      }))
    })) : []
  })
};

const POST = {
  profile(u, b) { u.name = uniqueName(b.name, u); store.save(); return GET.me(u); },
  admin(u, b, ip) { checkPin(b.pin, ip); u.admin = true; store.save(); return GET.me(u); },
  adminout(u) { u.admin = false; store.save(); return GET.me(u); },

  table(u, b) {
    // Al abrir otra mesa se cierran las tuyas en las que ya no queda nadie
    for (const t of tables.values()) if (t.owner === u.id && !watched(t)) closeTable(t);
    if (tables.size >= 100 || [...tables.values()].filter(t => t.owner === u.id).length >= 3) throw new Oops('Ya tienes tres mesas abiertas. Cierra alguna antes de crear otra');
    const Game = { blackjack: BlackjackTable, caribe: CaribbeanTable }[b.game] || Table, size = [2, 4, 6].includes(b.size) || Game !== Table && b.size === 1 ? b.size : 6, bb = [10, 20, 50].includes(b.bb) ? b.bb : 10;
    const bots = Math.max(0, Math.min(size - 1, Number.isInteger(b.bots) ? b.bots : 0));
    let code; do code = Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPRSTUVWXYZ'[randomInt(23)]).join(''); while (tables.has(code));
    const t = new Game({ code, name: text(b.name, 2, 30, 'Nombre de la mesa'), sb: bb / 2, bb, size, bots, coach: !!b.coach, isPublic: !b.private, owner: u.id }, hooks);
    tables.set(code, t); t.sit(u.id, u.name); broadcast('tables'); return { code };
  },
  sit(u, b) { const t = tableOf(b.code); t.sit(u.id, u.name); broadcast('tables'); },
  leave(u, b) { const t = tableOf(b.code); t.leave(u.id); broadcast('tables'); },
  rebuy(u, b) { tableOf(b.code).rebuy(u.id); },
  back(u, b) { tableOf(b.code).setAway(u.id, false); },
  chat(u, b) { const t = tableOf(b.code); if (t.seatOf(u.id) < 0) throw new Oops('Siéntate para escribir'); t.say(u.name, text(b.text, 1, 140, 'Mensaje')); },
  act(u, b) {
    const t = tableOf(b.code), i = t.seatOf(u.id);
    if (i < 0) throw new Oops('No estás sentado en esta mesa');
    if (b.hand !== t.handNo) throw new Oops('Esa mano ya ha terminado');
    t.seats[i].timeouts = 0; t.act(i, b.type, b.amount);
  },

  quiz(u, b) { const s = statsOf(u, b.game); s.quiz++; if (b.ok === true) s.quizOk++; store.save(); return { quiz: s.quiz, quizOk: s.quizOk }; },

  poll(u, b) {
    const options = (Array.isArray(b.options) ? b.options : []).filter(o => typeof o === 'string' && o.trim()).map(o => text(o, 1, 60, 'Opción'));
    if (options.length < 2 || options.length > 6) throw new Oops('Pon entre 2 y 6 opciones');
    if (new Set(options.map(o => o.toLowerCase())).size < options.length) throw new Oops('Hay dos opciones iguales');
    db.polls.push({ id: id(), q: text(b.q, 5, 140, 'Pregunta'), options, votes: {}, by: u.name, pid: u.id, at: Date.now(), open: true }); db.polls = db.polls.slice(-200);
    store.save(); broadcast('polls');
  },
  vote(u, b) {
    const p = pick(db.polls, b.id); if (!p.open) throw new Oops('La encuesta está cerrada');
    if (!Number.isInteger(b.option) || !p.options[b.option]) throw new Oops('Opción no válida');
    p.votes[u.id] = b.option; store.save(); broadcast('polls');
  },
  pollclose(u, b) { const p = pick(db.polls, b.id); if (p.pid !== u.id) needAdmin(u); p.open = !p.open; store.save(); broadcast('polls'); },
  polldelete(u, b) { const p = pick(db.polls, b.id); if (p.pid !== u.id) needAdmin(u); db.polls = db.polls.filter(x => x !== p); store.save(); broadcast('polls'); },

  question(u, b) { db.questions.push({ id: id(), text: text(b.text, 8, 300, 'Pregunta'), by: u.name, pid: u.id, at: Date.now(), up: {}, answers: [] }); db.questions = db.questions.slice(-300); store.save(); broadcast('questions'); },
  answer(u, b) {
    const q = pick(db.questions, b.id); if (q.answers.length >= 50) throw new Oops('Esta pregunta ya tiene muchas respuestas');
    q.answers.push({ id: id(), text: text(b.text, 2, 600, 'Respuesta'), by: u.name, pid: u.id, at: Date.now(), staff: isAdmin(u) }); store.save(); broadcast('questions');
  },
  up(u, b) { const q = pick(db.questions, b.id); if (q.up[u.id]) delete q.up[u.id]; else q.up[u.id] = 1; store.save(); broadcast('questions'); },
  questiondelete(u, b) {
    const q = pick(db.questions, b.id);
    if (b.answer) { const a = pick(q.answers, b.answer); if (a.pid !== u.id) needAdmin(u); q.answers = q.answers.filter(x => x !== a); }
    else { if (q.pid !== u.id) needAdmin(u); db.questions = db.questions.filter(x => x !== q); }
    store.save(); broadcast('questions');
  },

  event(u, b) {
    needAdmin(u);
    const e = { title: text(b.title, 3, 60, 'Título'), type: ['Torneo', 'Cash', 'Blackjack', 'Clase', 'Online', 'Otro'].includes(b.type) ? b.type : 'Otro',
      time: /^([01]\d|2[0-3]):[0-5]\d$/.test(b.time) ? b.time : '', price: b.price ? text(b.price, 1, 40, 'Entrada') : '', info: b.info ? text(b.info, 1, 300, 'Detalles') : '' };
    if (b.repeat) { if (!(Number.isInteger(b.weekday) && b.weekday >= 0 && b.weekday < 7)) throw new Oops('Elige el día de la semana'); e.weekday = b.weekday; }
    else { if (!/^\d{4}-\d\d-\d\d$/.test(b.date) || isNaN(Date.parse(b.date))) throw new Oops('Elige una fecha'); e.date = b.date; }
    if (b.id) { const old = pick(db.events, b.id); db.events[db.events.indexOf(old)] = { ...e, id: old.id, going: old.going }; }
    else db.events.push({ ...e, id: id(), going: {} });
    store.save(); broadcast('agenda');
  },
  eventdelete(u, b) { needAdmin(u); const e = pick(db.events, b.id); db.events = db.events.filter(x => x !== e); store.save(); broadcast('agenda'); },
  going(u, b) {
    const e = pick(db.events, b.id), d = String(b.date);
    if (!/^\d{4}-\d\d-\d\d$/.test(d) || (e.date ? e.date !== d : new Date(d + 'T12:00Z').getUTCDay() !== e.weekday)) throw new Oops('Fecha no válida');
    if (Date.parse(d) < Date.now() - 36 * 3600e3) throw new Oops('Ese día ya ha pasado');
    const m = e.going[d] ||= {}; if (m[u.id]) delete m[u.id]; else m[u.id] = 1;
    store.save(); broadcast('agenda');
  }
};

function uniqueName(v, self) {
  const n = text(v, 2, 18, 'Nombre');
  if (Object.values(db.users).some(u => u !== self && u.name.toLowerCase() === n.toLowerCase()) || n.toLowerCase() === 'escuela') throw new Oops('Ese nombre ya está en uso');
  return n;
}

return {
  GET, POST,
  /** Crea un jugador. key es su credencial: solo la conoce quien la crea. */
  enter(key, b) {
    if (b.adult !== true) throw new Oops('Tienes que ser mayor de 18 años');
    const u = { id: id(), name: uniqueName(b.name), since: Date.now(), stats: { hands: 0, won: 0, net: 0, best: 0, showdowns: 0, showdownsWon: 0, vpip: 0, pfr: 0, quiz: 0, quizOk: 0, curve: [] } };
    db.users[key] = u; store.save(); return u;
  },
  user: key => key && Object.hasOwn(db.users, key) ? db.users[key] : null,
  /** Escucha los cambios. Devuelve la función para dejar de escuchar. */
  subscribe(u, code, send) {
    if ([...streams].filter(s => s.user === u).length >= 8) throw new Oops('Demasiadas pestañas abiertas', 429);
    const t = code ? tableOf(code) : null, s = { send, user: u, code: t?.code }; streams.add(s);
    if (t) { if (t.seatOf(u.id) >= 0) t.setAway(u.id, false); send('table', t.view(u.id)); }
    return () => { streams.delete(s); if (t) { const k = setTimeout(() => { if (!connected(u.id, t.code)) t.setAway(u.id, true); }, 45000); k.unref?.(); } };
  },
  tick() {
    for (const t of tables.values()) {
      if (t.humans.some(h => connected(h.pid, t.code))) t.emptySince = Date.now();
      else if (Date.now() - t.emptySince > 5 * 60000 || !t.humans.length && !watched(t)) closeTable(t);
    }
  }
};
}
