// Toda la lógica de la escuela, sin red ni disco. La usa el servidor y también la app sin conexión.
import { randomId as id, randomInt } from './random.js';
import { Table } from './table.js';
import { BlackjackTable } from './blackjack-table.js';
import { CaribbeanTable } from './caribbean-table.js';
import { LECCION, RANGOS, rango } from '../curso.js';

export class Oops extends Error { constructor(msg, status = 400) { super(msg); this.status = status; } }
const text = (v, min, max, what) => {
  const s = typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '';
  if (s.length < min || s.length > max) throw new Oops(`${what}: entre ${min} y ${max} caracteres`);
  return s;
};
const pick = (list, key) => list.find(x => x.id === key) || (() => { throw new Oops('Ya no existe', 404); })();

/**
 * store: { data, save() } · checkPin(pin, ip): lanza un error si no es válido
 * codes: { make(), hash(code), check(code, saved) }, los códigos personales. Sin él (en un solo dispositivo) no hay códigos.
 * ice: servidores que ayudan a dos móviles a conectarse para hablar. Sin él no hay voz en las mesas.
 */
export function createSchool(store, { checkPin = () => {}, codes = null, ice = null } = {}) {
const db = store.data, tables = new Map(), streams = new Set();

// ---------- tiempo real ----------
const broadcast = what => { for (const s of streams) s.send('changed', what); };
const connected = (pid, code) => [...streams].some(s => s.user.id === pid && s.code === code);
// Juegos contra la banca. En el caribeño, «blackjacks» cuenta los tríos o mejores
const YEAR = 365 * 864e5;
/** El rango sube al aprender y no baja nunca. */
const rankOf = u => u.rank = Math.max(u.rank || 0, rango(u.course, u.recent));
const emptyBank = () => ({ hands: 0, won: 0, push: 0, net: 0, best: 0, blackjacks: 0, moves: 0, movesOk: 0, quiz: 0, quizOk: 0, curve: [] });
const bjOf = u => u.bj ||= emptyBank(), carOf = u => u.caribe ||= emptyBank();
const statsOf = (u, game) => game === 'blackjack' ? bjOf(u) : game === 'caribe' ? carOf(u) : u.stats;
// Solo la ven quienes han entrado, y cada cual decide si aparece
const rank = (u, of) => !u ? [] : Object.values(db.users).filter(x => !x.hidden && !x.banned).map(x => [x, of(x)]).filter(([, s]) => s?.hands > 0).map(([x, s]) => ({ name: x.name, rank: rankOf(x), me: x === u, hands: s.hands, won: s.won, net: s.net })).sort((a, b) => b.net - a.net).slice(0, 50);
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
      // En la clasificación solo cuentan las manos con otra persona en la mesa: ganar a los bots no da puesto
      if (hand.players.filter(x => !x.bot).length > 1) { const o = u.stats.on ||= { hands: 0, won: 0, net: 0 }; o.hands++; o.net += p.net; if (p.won) o.won++; }
      const s = u.stats; s.hands++; s.net += p.net;
      if (p.won) { s.won++; s.best = Math.max(s.best, hand.pot); }
      if (p.showdown) { s.showdowns++; if (p.won) s.showdownsWon++; }
      if (p.vpip) s.vpip++; if (p.pfr) s.pfr++;
      s.curve.push(s.net); s.curve = s.curve.slice(-200);
    }
    store.save(); broadcast('stats');
  }
};
const userById = pid => Object.hasOwn(db.users, pid) ? db.users[pid] : undefined;
const sessionsOf = u => Object.keys(db.sessions).filter(k => db.sessions[k].u === u.id);


// ---------- voz ----------
// El sonido va de un móvil a otro y no pasa por aquí: solo se guarda quién está hablando y se reparten los mensajes para conectarse.
const voices = new Map(); let voiceNo = 0; // código de mesa → Map(persona → { id, muted })
const voiceView = (code, u) => ({ n: voiceNo, list: [...voices.get(code) || []].map(([pid, v]) => ({ id: v.id, name: userById(pid)?.name || 'Jugador', muted: v.muted, me: pid === u.id })) });
const tellVoice = code => { voiceNo++; for (const s of streams) if (s.code === code) s.send('voice', voiceView(code, s.user)); };
const hush = (code, pid) => { const m = voices.get(code); if (!m?.delete(pid)) return; if (!m.size) voices.delete(code); tellVoice(code); };

const closeTable = t => { voices.delete(t.code); t.destroy(); tables.delete(t.code); broadcast('tables'); };
const watched = t => [...streams].some(s => s.code === t.code);

// ---------- API ----------
const isAdmin = u => u.admin === true;
const others = (x, u) => !!codes && !!u && !!x.pid && x.pid !== u.id;
const needAdmin = u => { if (!isAdmin(u)) throw new Oops('Solo para gestión', 403); };
const tableOf = code => tables.get(String(code).toUpperCase()) || (() => { throw new Oops('No hay ninguna mesa con ese código', 404); })();
const pollView = (p, u) => ({ id: p.id, q: p.q, options: p.options, by: p.by, at: p.at, open: p.open, total: Object.keys(p.votes).length,
  counts: p.options.map((_, i) => Object.values(p.votes).filter(v => v === i).length), mine: p.votes[u?.id] ?? null, flag: others(p, u), own: !!u && (p.pid === u.id || isAdmin(u)) });
const questionView = (q, u) => ({ id: q.id, text: q.text, by: q.by, at: q.at, up: Object.keys(q.up).length, mine: !!q.up[u?.id], flag: others(q, u), own: !!u && (q.pid === u.id || isAdmin(u)),
  answers: q.answers.map(a => ({ id: a.id, text: a.text, by: a.by, at: a.at, staff: a.staff, flag: others(a, u), own: !!u && (a.pid === u.id || isAdmin(u)) })) });
const eventView = (e, u) => ({ ...e, going: Object.fromEntries(Object.entries(e.going).map(([d, m]) => [d, { n: Object.keys(m).length, mine: !!m[u?.id] }])) });

const GET = {
  me: u => u ? { id: u.id, name: u.name, admin: isAdmin(u), rank: rankOf(u), course: Object.keys(u.course || {}), recent: (u.recent || []).slice(), shown: !u.hidden, hasCode: !!u.code, online: !!codes } : null,
  tables: () => [...tables.values()].filter(t => t.isPublic).map(t => t.summary()),
  agenda: u => db.events.map(e => eventView(e, u)),
  polls: u => db.polls.map(p => pollView(p, u)).reverse(),
  questions: u => db.questions.map(q => questionView(q, u)).sort((a, b) => b.up - a.up || b.at - a.at),
  reports: u => u && isAdmin(u) ? { list: db.reports.map(({ id, kind, text, name, at, n }) => ({ id, kind, text, name, at, n })).reverse(), banned: Object.values(db.users).filter(x => x.banned).map(x => ({ id: x.id, name: x.name })) } : { list: [], banned: [] },
  /** Todo lo que se guarda de una persona. */
  mydata: u => u ? {
    apodo: u.name, rango: RANGOS[rankOf(u)].n, lecciones: Object.keys(u.course || {}).map(k => LECCION[k]?.t), ultimosEjercicios: u.recent || [], desde: u.since, mayorDeEdad: true, enClasificacion: !u.hidden, dispositivosConSesion: sessionsOf(u).length, poker: u.stats, blackjack: u.bj || null, caribe: u.caribe || null,
    votos: db.polls.filter(p => Object.hasOwn(p.votes, u.id)).map(p => ({ pregunta: p.q, voto: p.options[p.votes[u.id]] })),
    encuestas: db.polls.filter(p => p.pid === u.id).map(p => p.q),
    preguntas: db.questions.filter(q => q.pid === u.id).map(q => q.text), respuestas: db.questions.flatMap(q => q.answers.filter(a => a.pid === u.id).map(a => a.text)),
    agenda: db.events.flatMap(e => Object.entries(e.going).filter(([, m]) => m[u.id]).map(([d]) => ({ evento: e.title, dia: d }))),
    partidas: GET.stats(u).games
  } : null,
  stats: u => ({
    me: u ? { name: u.name, ...u.stats } : null,
    bj: u ? bjOf(u) : null,
    caribe: u ? carOf(u) : null,
    bjRanking: rank(u, x => x.bj), caribeRanking: rank(u, x => x.caribe), ranking: rank(u, x => x.stats.on),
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
  profile(u, b) { if (b.name !== undefined) u.name = uniqueName(b.name, u); if (typeof b.shown === 'boolean') u.hidden = !b.shown; store.save(); broadcast('stats'); return GET.me(u); },
  /** Código nuevo: el anterior deja de valer y se cierran las sesiones de los demás dispositivos. */
  newcode(u, b, ip, key) {
    if (!codes) throw new Oops('Aquí no hacen falta códigos');
    const code = codes.make(); u.code = codes.hash(code); for (const k of sessionsOf(u)) if (k !== key) delete db.sessions[k];
    store.save(); return { ...GET.me(u), code };
  },
  logout(u, b, ip, key) { delete db.sessions[key]; store.save(); },
  report(u, b) {
    let x, kind = b.kind;
    if (kind === 'poll') x = pick(db.polls, b.id); else if (kind === 'question') x = pick(db.questions, b.id); else if (kind === 'answer') x = pick(pick(db.questions, b.id).answers, b.answer);
    else if (kind === 'chat') x = pick(tableOf(b.code).chat, b.id);
    else if (kind === 'voice') { const t = tableOf(b.code), at = [...voices.get(t.code) || []].find(([, v]) => v.id === b.id); if (t.seatOf(u.id) < 0 || !at) throw new Oops('Ya no existe', 404); x = { id: 'voz' + at[0], pid: at[0], text: `Voz en la mesa «${t.name}»`, name: userById(at[0])?.name }; } else throw new Oops('No sé qué quieres señalar');
    if (!others(x, u)) throw new Oops('Eso no se puede señalar');
    const old = db.reports.find(r => r.ref === x.id); if (old?.by.includes(u.id)) return;
    if (old) { old.by.push(u.id); old.n++; } else db.reports.push({ id: id(), kind, ref: x.id, in: kind === 'answer' ? b.id : undefined, text: x.q || x.text, name: x.by || x.name, pid: x.pid, by: [u.id], n: 1, at: Date.now() });
    db.reports = db.reports.slice(-300); store.save(); broadcast('reports');
  },
  /** action: ignore (no pasa nada), remove (se borra el texto) o ban (se borra y la persona ya no puede entrar). */
  resolve(u, b) {
    needAdmin(u); const r = pick(db.reports, b.id);
    if (!['ignore', 'remove', 'ban'].includes(b.action)) throw new Oops('Acción desconocida');
    if (b.action === 'ban') {
      const x = userById(r.pid); if (x === u || x && isAdmin(x)) throw new Oops('No puedes bloquear a alguien de gestión');
      if (x) { x.banned = true; for (const k of sessionsOf(x)) delete db.sessions[k]; for (const s of [...streams]) if (s.user === x) { streams.delete(s); s.send('bye', null); } for (const t of tables.values()) { hush(t.code, x.id); t.leave(x.id); } }
    }
    if (b.action !== 'ignore') {
      db.polls = db.polls.filter(p => p.id !== r.ref); db.questions = db.questions.filter(q => q.id !== r.ref); for (const q of db.questions) q.answers = q.answers.filter(a => a.id !== r.ref);
      for (const t of tables.values()) if (t.chat.some(c => c.id === r.ref)) { t.chat = t.chat.filter(c => c.id !== r.ref); t.changed(); }
    }
    db.reports = db.reports.filter(x => x !== r); store.save(); for (const k of ['reports', 'polls', 'questions', 'stats']) broadcast(k);
  },
  unban(u, b) { needAdmin(u); const x = userById(b.id); if (x) delete x.banned; store.save(); broadcast('reports'); },
  erase(u) { eraseUser(u); store.save(); for (const k of ['polls', 'questions', 'agenda', 'stats', 'tables']) broadcast(k); },
  admin(u, b, ip) { checkPin(b.pin, ip); u.admin = true; store.save(); return GET.me(u); },
  adminout(u) { u.admin = false; store.save(); return GET.me(u); },

  table(u, b) {
    // Al abrir otra mesa se cierran las tuyas en las que ya no queda nadie
    for (const t of tables.values()) if (t.owner === u.id && !watched(t)) closeTable(t);
    if (tables.size >= 100 || [...tables.values()].filter(t => t.owner === u.id).length >= 3) throw new Oops('Ya tienes tres mesas abiertas. Cierra alguna antes de crear otra');
    const Game = b.game === 'blackjack' ? BlackjackTable : b.game === 'caribe' ? CaribbeanTable : Table, size = [2, 4, 6].includes(b.size) || Game !== Table && b.size === 1 ? b.size : 6, bb = [10, 20, 50].includes(b.bb) ? b.bb : 10;
    const bots = Math.max(0, Math.min(size - 1, Number.isInteger(b.bots) ? b.bots : 0));
    let code; do code = Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPRSTUVWXYZ'[randomInt(23)]).join(''); while (tables.has(code));
    const t = new Game({ code, name: text(b.name, 2, 30, 'Nombre de la mesa'), sb: bb / 2, bb, size, bots, coach: !!b.coach, level: [1, 2, 3].includes(b.level) ? b.level : 2, isPublic: !b.private, owner: u.id }, hooks);
    tables.set(code, t); t.sit(u.id, u.name); broadcast('tables'); return { code };
  },
  sit(u, b) { const t = tableOf(b.code); t.sit(u.id, u.name); broadcast('tables'); },
  /** Entrar en la voz de la mesa, salir (on: false) o silenciar el micrófono (muted). */
  voice(u, b) {
    if (!ice) throw new Oops('En esta escuela no hay voz');
    const t = tableOf(b.code), m = voices.get(t.code) || new Map(), mine = m.get(u.id);
    if (b.on === false) { if (mine && (!b.id || b.id === mine.id)) hush(t.code, u.id); return; }
    if (t.seatOf(u.id) < 0) throw new Oops('Siéntate para hablar');
    if (b.on !== true) { if (!mine || mine.id !== b.id) throw new Oops('No estás en la voz'); mine.muted = !!b.muted; tellVoice(t.code); return; }
    const peers = [...m].filter(([pid]) => pid !== u.id).map(([, v]) => v.id), v = { id: id(), muted: !!b.muted };
    m.set(u.id, v); voices.set(t.code, m); tellVoice(t.code); return { id: v.id, n: voiceNo, peers, ice };
  },
  /** Pasa a otra persona de la voz lo que necesita para conectarse. */
  signal(u, b) {
    const t = tableOf(b.code), m = voices.get(t.code), mine = m?.get(u.id), to = [...m || []].find(([, v]) => v.id === b.to);
    if (!mine || mine.id !== b.from || !to || to[0] === u.id) throw new Oops('Ya no está en la voz', 404);
    if (!['offer', 'answer'].includes(b.type) || typeof b.sdp !== 'string' || b.sdp.length > 9000) throw new Oops('Formato no válido');
    for (const s of streams) if (s.code === t.code && s.user.id === to[0]) s.send('signal', { from: mine.id, to: b.to, type: b.type, sdp: b.sdp });
  },
  leave(u, b) { const t = tableOf(b.code); hush(t.code, u.id); t.leave(u.id); broadcast('tables'); },
  rebuy(u, b) { tableOf(b.code).rebuy(u.id); },
  back(u, b) { tableOf(b.code).setAway(u.id, false); },
  chat(u, b) { const t = tableOf(b.code); if (t.seatOf(u.id) < 0) throw new Oops('Siéntate para escribir'); t.say(u.name, text(b.text, 1, 140, 'Mensaje'), u.id, id()); },
  act(u, b) {
    const t = tableOf(b.code), i = t.seatOf(u.id);
    if (i < 0) throw new Oops('No estás sentado en esta mesa');
    if (b.hand !== t.handNo) throw new Oops('Esa mano ya ha terminado');
    t.seats[i].timeouts = 0; t.act(i, b.type, b.amount);
  },

  quiz(u, b) { const s = statsOf(u, b.game); s.quiz++; if (b.ok === true) s.quizOk++; u.recent = [...u.recent || [], b.ok === true ? 1 : 0].slice(-20); store.save(); return { ...GET.me(u), quiz: s.quiz, quizOk: s.quizOk }; },
  lesson(u, b) {
    const l = typeof b.id === 'string' && Object.hasOwn(LECCION, b.id) ? LECCION[b.id] : null; if (!l) throw new Oops('No existe esa lección', 404);
    if (!Array.isArray(b.answers) || b.answers.length !== l.q.length || !l.q.every((q, i) => b.answers[i] === q[2])) throw new Oops('Faltan respuestas correctas');
    (u.course ||= {})[l.id] ||= Date.now(); store.save(); return GET.me(u);
  },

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
    const e = pick(db.events, b.id), d = String(b.date); if (e.sample) throw new Oops('Es un ejemplo, no un evento real');
    if (!/^\d{4}-\d\d-\d\d$/.test(d) || (e.date ? e.date !== d : new Date(d + 'T12:00Z').getUTCDay() !== e.weekday)) throw new Oops('Fecha no válida');
    if (Date.parse(d) < Date.now() - 36 * 3600e3) throw new Oops('Ese día ya ha pasado');
    const m = e.going[d] ||= {}; if (m[u.id]) delete m[u.id]; else m[u.id] = 1;
    store.save(); broadcast('agenda');
  }
};

/** Borra a una persona y lo que ha publicado. En las partidas de otros queda «Jugador». */
function eraseUser(u) {
  for (const t of tables.values()) { hush(t.code, u.id); if (t.seatOf(u.id) >= 0) t.leave(u.id); if (t.owner === u.id && !t.humans.length) closeTable(t); }
  for (const s of [...streams]) if (s.user === u) streams.delete(s);
  db.polls = db.polls.filter(p => p.pid !== u.id); for (const p of db.polls) delete p.votes[u.id];
  db.questions = db.questions.filter(q => q.pid !== u.id); for (const q of db.questions) { delete q.up[u.id]; q.answers = q.answers.filter(a => a.pid !== u.id); }
  for (const e of db.events) for (const m of Object.values(e.going)) delete m[u.id];
  for (const g of db.games) if (Object.hasOwn(g.net, u.id)) {
    delete g.net[u.id]; if (g.table.includes(u.name)) g.table = 'Mesa';
    for (const h of g.hands) { for (const p of h.players) if (p.pid === u.id) { p.pid = ''; p.name = 'Jugador'; } h.log = []; if (typeof h.text === 'string') h.text = h.text.replaceAll(u.name, 'Jugador'); }
  }
  db.games = db.games.filter(g => Object.keys(g.net).length);
  for (const k of sessionsOf(u)) delete db.sessions[k];
  db.reports = db.reports.filter(r => r.pid !== u.id); for (const r of db.reports) r.by = r.by.filter(x => x !== u.id);
  for (const t of tables.values()) t.chat = t.chat.filter(c => c.pid !== u.id);
  delete db.users[u.id];
}

function uniqueName(v, self) {
  const n = text(v, 2, 18, 'Nombre');
  if (Object.values(db.users).some(u => u !== self && u.name.toLowerCase() === n.toLowerCase()) || /^(escuela|casino|gesti[oó]n|admin|banca|crupier)|casino menorca/i.test(n)) throw new Oops('Ese nombre ya está en uso');
  return n;
}

return {
  GET, POST,
  /** Crea un jugador. key es su credencial: solo la conoce quien la crea. */
  enter(key, b) {
    if (b.adult !== true) throw new Oops('Tienes que ser mayor de 18 años');
    const u = { id: id(), name: uniqueName(b.name), since: Date.now(), seen: Date.now(), stats: { hands: 0, won: 0, net: 0, best: 0, showdowns: 0, showdownsWon: 0, vpip: 0, pfr: 0, quiz: 0, quizOk: 0, curve: [] } };
    let code; if (codes) { code = codes.make(); u.code = codes.hash(code); }
    db.users[u.id] = u; db.sessions[key] = { u: u.id, at: Date.now() }; store.save(); return codes ? { ...GET.me(u), code } : u;
  },
  /** Entra desde otro dispositivo con el apodo y el código. */
  login(key, b) {
    const n = typeof b.name === 'string' ? b.name.replace(/\s+/g, ' ').trim().toLowerCase() : '', u = Object.values(db.users).find(x => x.name.toLowerCase() === n);
    // Se comprueba siempre, exista o no el apodo, para no dar pistas
    if (!codes || !codes.check(b.code, u?.code) || !u) throw new Oops('El apodo o el código no son correctos', 403);
    if (u.banned) throw new Oops('Esta cuenta está bloqueada', 403);
    const mine = sessionsOf(u).sort((a, b) => db.sessions[a].at - db.sessions[b].at); while (mine.length >= 10) delete db.sessions[mine.shift()];
    db.sessions[key] = { u: u.id, at: Date.now() }; store.save(); return GET.me(u);
  },
  user(key) { const s = key && Object.hasOwn(db.sessions, key) ? db.sessions[key] : null, u = s && userById(s.u) || null; if (u?.banned) return null; if (u && !(Date.now() - u.seen < 864e5)) { u.seen = s.at = Date.now(); store.save(); } return u; },
  /** Borra a quien lleva 12 meses sin entrar. */
  purge() { for (const u of Object.values(db.users)) if (Date.now() - (u.seen ||= Date.now()) > YEAR && ![...streams].some(s => s.user === u)) eraseUser(u); for (const [k, s] of Object.entries(db.sessions)) if (!userById(s.u) || Date.now() - s.at > YEAR) delete db.sessions[k]; store.save(); },
  count: () => Object.keys(db.users).length,
  /** Escucha los cambios. Devuelve la función para dejar de escuchar. */
  subscribe(u, code, send) {
    if ([...streams].filter(s => s.user === u).length >= 8) throw new Oops('Demasiadas pestañas abiertas', 429);
    const t = code ? tableOf(code) : null, s = { send, user: u, code: t?.code }; streams.add(s);
    if (t) { if (t.seatOf(u.id) >= 0) t.setAway(u.id, false); send('table', t.view(u.id)); if (ice) send('voice', voiceView(t.code, u)); }
    return () => { streams.delete(s); if (t) { const q = setTimeout(() => { if (!connected(u.id, t.code)) hush(t.code, u.id); }, 8000); q.unref?.(); const k = setTimeout(() => { if (!connected(u.id, t.code)) t.setAway(u.id, true); }, 45000); k.unref?.(); } };
  },
  tick() {
    for (const t of tables.values()) {
      if (t.humans.some(h => connected(h.pid, t.code))) t.emptySince = Date.now();
      else if (Date.now() - t.emptySince > 5 * 60000 || !t.humans.length && !watched(t)) closeTable(t);
    }
  }
};
}
