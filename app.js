import { RANKS, SUITS, cardName, parse, equity, exactEquity, deckWithout, describeCards } from './poker.js';
import { net, start, get, post, connect, listen as subscribe } from './net.js';
import { RANKING, STEPS, TERMS, QUIZ } from './lessons.js';
import blackjack, { BJ_QUIZ } from './blackjack-ui.js';
import caribe, { CAR_QUIZ } from './caribe-ui.js';
import estudio, { equityVs, range, finals, outsVs } from './estudio-ui.js';

const $ = (s, el = document) => el.querySelector(s);
const main = $('#main'), dlg = $('#dlg');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const nf = n => Number(n).toLocaleString('es-ES', { useGrouping: 'always' });
const pct = (x, d = 0) => (x * 100).toLocaleString('es-ES', { maximumFractionDigits: d, minimumFractionDigits: d }) + '\u00A0%';
const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + nf(Math.abs(n));
const plural = (n, a, b) => `${nf(n)} ${n === 1 ? a : b}`;
const rnd = n => Math.floor(Math.random() * n);
const card = (c, cls = '') => c == null ? `<span class="card back ${cls}" aria-hidden="true"></span>`
  : `<span class="card s${c & 3} ${cls}" role="img" aria-label="${cardName(c)}"><b>${RANKS[c >> 2]}</b><i>${SUITS[c & 3]}\uFE0E</i></span>`;
const avatar = (s, i, ms) => `<span class="av v${i % 6}" aria-hidden="true">${esc([...s.name][0].toUpperCase())}${ms ? `<i class="ring" style="animation-delay:-${30000 - ms}ms"></i>` : ''}</span>`;
const cards = (list, cls) => list.map(c => card(c, cls)).join('');

let me = null, stream = null, leaveView = () => {}, onChanged = () => {}, route = '';

let toastT;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3500); }
const gone = () => { listen(); main.innerHTML = empty('Esta mesa ya no existe', 'Las mesas se cierran a los 5 minutos de quedar vacías.', '<a class="btn" href="#/jugar">Ver mesas</a>'); };
function listen(code) {
  stream?.(); stream = null; if (!me) return;
  stream = subscribe(code, { changed: k => onChanged(k), table: t => { if (table.code === t.code) showTable(t); }, gone });
}
const empty = (t, p, a = '') => `<section class="empty"><h1>${t}</h1><p>${p}</p>${a}</section>`;
function paintMe() { $('#who').textContent = me ? me.name : 'Entrar'; document.body.classList.toggle('admin', !!me?.admin); }

// ---------- diálogos ----------
let dlgDone = null;
function openDialog(html, done) { dlg.innerHTML = html; dlgDone = done; dlg.showModal(); }
dlg.addEventListener('close', () => { dlgDone?.(false); dlgDone = null; });
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
function needUser() {
  if (me) return Promise.resolve(true);
  return new Promise(done => openDialog(`<form data-form="enter"><h2 id="dlg-t">¿Cómo te llamas?</h2>
    <label>Nombre en la mesa<input name="name" required minlength="2" maxlength="18" autocomplete="nickname"></label>
    <label class="check"><input type="checkbox" name="adult" required> Tengo 18 años o más</label>
    <p class="note">${net.local ? 'Tu nombre y tus resultados se guardan solo en este dispositivo.' : 'Guardamos tu nombre y tus resultados en el servidor de la app. Usa un apodo si quieres.'}</p>
    <p class="err" role="alert"></p><div class="row"><button class="btn">Entrar</button><button type="button" class="btn quiet" data-do="close">Cancelar</button></div></form>`, done));
}

// ---------- entrenador: pagar o retirarse ----------
let spot = null;
function newSpot() {
  const wantCall = Math.random() < .5;
  for (;;) {
    const d = deckWithout([]); for (let i = 0; i < 8; i++) { const j = i + rnd(52 - i); [d[i], d[j]] = [d[j], d[i]]; }
    const n = Math.random() < .5 ? 3 : 4, hero = d.slice(0, 2), villain = d.slice(2, 4), board = d.slice(4, 4 + n);
    const eq = exactEquity(hero, villain, board); if (eq < .08 || eq > .48) continue;
    const pot = [60, 80, 100, 120, 200][rnd(5)], bet = pot * [.25, .5, .75, 1, 1.5][rnd(5)], need = bet / (pot + 2 * bet);
    if (Math.abs(eq - need) < .04 || eq > need !== wantCall) continue;
    return { hero, villain, board, eq, pot, bet, need, answer: null };
  }
}
function spotHTML() {
  const s = spot ||= newSpot(), a = s.answer, good = s.eq > s.need;
  return `<div class="spot"><h2>¿Pagas o te retiras?</h2>
    <div class="spot-cards"><div><span>Rival, all-in</span><div class="cs">${cards(s.villain)}</div></div>
    <div class="spot-board"><span>Mesa, ${s.board.length === 3 ? 'faltan dos cartas' : 'falta una carta'}</span><div class="cs">${cards(s.board)}${card(null, 'ghost').repeat(5 - s.board.length)}</div></div>
    <div><span>Tú</span><div class="cs">${cards(s.hero)}</div></div></div>
    <p class="spot-q">Hay <b>${nf(s.pot + s.bet)}</b> en el bote y pagar cuesta <b>${nf(s.bet)}</b>.</p>
    ${a ? `<div class="spot-a" role="status"><p><b>${(a === 'call') === good ? 'Correcto.' : 'No compensa así.'}</b> Ganas el ${pct(s.eq)} de media y necesitas el ${pct(s.need)}. ${good ? 'Pagar sale a cuenta.' : 'Mejor retirarse.'}</p><button class="btn" data-do="spot-next">Otra mano</button></div>`
      : `<div class="row"><button class="btn" data-do="spot" data-v="call">Pagar ${nf(s.bet)}</button><button class="btn quiet" data-do="spot" data-v="fold">Retirarse</button></div>`}</div>`;
}
const paintSpot = () => { const b = $('#spot'); if (b) { b.innerHTML = spotHTML(); b.querySelector('.spot-a .btn, .row .btn')?.focus({ preventScroll: true }); } };
const recordQuiz = (ok, game) => { if (me) post('quiz', { ok, game }).catch(() => {}); };

const seg = (list, label) => `<nav class="seg" aria-label="${label}">${list.map(([h, t, on]) => `<a href="${h}" ${on ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`;

// ---------- fechas ----------
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fromIso = s => new Date(s + 'T12:00');
const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const longDate = s => fromIso(s).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
const cap = s => s[0].toUpperCase() + s.slice(1);
const on = (events, d) => events.filter(e => e.date ? e.date === d : fromIso(d).getDay() === e.weekday).sort((a, b) => a.time.localeCompare(b.time));
function upcoming(events, n, days = 60) {
  const out = [], d = new Date(); d.setHours(12);
  for (let k = 0; k < days && out.length < n; k++, d.setDate(d.getDate() + 1)) for (const e of on(events, iso(d))) out.push({ e, d: iso(d) });
  return out.slice(0, n);
}
function eventHTML({ e, d }, full) {
  const g = e.going[d] || { n: 0, mine: false }, past = d < iso(new Date()), dt = fromIso(d);
  return `<li class="ev"><time datetime="${d}"><b>${dt.getDate()}</b>${dt.toLocaleDateString('es-ES', { month: 'short' })}</time>
    <div><h3>${esc(e.title)}${e.sample ? ' <small class="tag">Ejemplo</small>' : ''}</h3>
    <p>${cap(DAYS[dt.getDay()])}${e.time ? ', ' + e.time : ', hora sin publicar'}${e.price ? ', ' + esc(e.price) : ''}</p>${full && e.info ? `<p>${esc(e.info)}</p>` : ''}
    ${full && me?.admin ? `<p><button class="link" data-do="ev-edit" data-id="${e.id}">Editar</button> <button class="link" data-do="ev-del" data-id="${e.id}">Borrar${e.date ? '' : ' todas las semanas'}</button></p>` : ''}</div>
    <div class="ev-go">${past ? '<span>Terminado</span>' : `<button class="btn small ${g.mine ? '' : 'quiet'}" aria-pressed="${g.mine}" data-do="going" data-id="${e.id}" data-d="${d}">${g.mine ? 'Voy' : 'Me interesa'}</button><span>${g.n ? plural(g.n, 'persona', 'personas') : ''}</span>`}</div></li>`;
}

// ---------- encuestas ----------
function pollHTML(p) {
  const seen = p.mine !== null || !p.open, max = Math.max(...p.counts);
  return `<article class="poll"><h3>${esc(p.q)}</h3><div class="opts">${p.options.map((o, i) => {
    const share = p.total ? p.counts[i] / p.total : 0;
    return `<button class="opt ${p.mine === i ? 'mine' : ''} ${seen && max && p.counts[i] === max ? 'top' : ''}" ${p.open ? '' : 'disabled'} aria-pressed="${p.mine === i}" data-do="vote" data-id="${p.id}" data-v="${i}" style="--w:${seen ? share * 100 : 0}%"><span>${esc(o)}</span>${seen ? `<b>${pct(share)}</b>` : ''}</button>`;
  }).join('')}</div><p class="meta">${esc(p.by)}. ${plural(p.total, 'voto', 'votos')}${p.open ? p.mine !== null ? '. Puedes cambiar el tuyo' : '' : '. Cerrada'}${p.own ? ` <button class="link" data-do="poll-close" data-id="${p.id}">${p.open ? 'Cerrar' : 'Reabrir'}</button> <button class="link" data-do="poll-del" data-id="${p.id}">Borrar</button>` : ''}</p></article>`;
}

// ---------- mesas ----------
const tableRow = t => `<li><div><h3>${esc(t.name)}</h3><p>${{ blackjack: 'Blackjack', caribe: 'Póker caribeño' }[t.game] || 'Póker'}. ${plural(t.people, 'persona', 'personas')}${t.bots ? `, ${plural(t.bots, 'bot', 'bots')}` : ''} de ${t.size}. ${t.game !== 'poker' ? `Apuesta mínima ${t.bb}` : `Ciegas ${t.sb}/${t.bb}`}${t.coach ? '. Con consejos' : ''}</p></div><a class="btn small" href="#/mesa/${t.code}">Entrar</a></li>`;

const page = (k, title, tools, body) => `<div class="pg p-${k}"><header class="ph"><h1>${title}</h1>${tools}</header><div class="wrap">${body}</div></div>`;
const connectBox = why => net.pages ? '' : net.local ? `<form data-form="connect" class="link-up"><div><h2>Jugar con otras personas</h2><p>${why}</p></div><div class="inline"><label>Dirección<input name="address" required autocapitalize="none" autocomplete="off" spellcheck="false" inputmode="url" placeholder="192.168.1.20:3000" value="${esc(localStorage.getItem('servidor') || '')}"></label><button class="btn">Conectar</button></div></form>` : '';

const views = {
  async ''() {
    const [ev, tb, po] = await Promise.all(['agenda', 'tables', 'polls'].map(get));
    const poll = po.find(x => x.open), li = (s, h, t) => `<li><a href="#/${h}">${t}<i aria-hidden="true">${s}\uFE0E</i></a></li>`;
    const tall = (img, t, d, cta, go) => `<${go.startsWith('#') ? `a href="${go}"` : `button data-do="practice" ${go}`} class="tall"><img src="${img}" alt="" loading="lazy"><span class="cap"><b>${t}</b><span class="more"><span>${d}</span><em>${cta}</em></span></span></${go.startsWith('#') ? 'a' : 'button'}>`;
    const night = v => upcoming(v, 4).map(({ e, d }) => { const g = e.going[d] || { n: 0 }, dt = fromIso(d); return `<li><time datetime="${d}">${dt.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' })}</time><h3>${esc(e.title)}</h3><p>${cap(DAYS[dt.getDay()])}${e.time ? ', ' + e.time : ''}${e.sample ? '. Ejemplo' : ''}</p><button class="go" aria-pressed="${!!g.mine}" data-do="going" data-id="${e.id}" data-d="${d}">${g.mine ? 'Voy' : 'Me interesa'}</button></li>`; }).join('') || '<li>No hay citas próximas.</li>';
    main.innerHTML = `<section class="hero"><h1>Escuela de póker<br>y blackjack</h1><p>Aprende las reglas, juega gratis<br>y ven a la mesa sabiendo.</p><div class="row"><button class="btn" data-do="practice">Jugar al póker</button><button class="btn" data-do="practice" data-g="blackjack">Jugar al blackjack</button><button class="btn" data-do="practice" data-g="caribe">Jugar al caribeño</button></div></section>
      <section class="band sand"><div class="in duo"><div><h2>¿Pagas o te retiras?</h2><p class="lead">Una mano real y una decisión. Resuélvela y te contamos por qué.</p><div id="spot">${spotHTML()}</div></div>
        <button class="poster" data-do="practice"><img src="arte/cm-claro.png" alt="" width="70"><span class="fan" aria-hidden="true">${cards(parse('Ah Ks Qd Jc'))}</span><b>POKER</b><span class="th">Texas Hold’em</span><span class="note">Tú contra cinco bots, con consejos en cada turno.</span><span class="btn fill">Juega gratis</span></button></div></section>
      <section class="band marble"><div class="in night"><div class="right"><h2>Casino Menorca:<br>llega a la mesa sabiendo jugar</h2><p>Empieza por las reglas, practica sin prisa y consulta tus aciertos. Todo con fichas ficticias.</p><ul class="suits">${li('♠', 'aprender', 'Reglas del póker')}${li('♥', 'aprender/blackjack', 'Reglas del blackjack')}${li('♣', 'aprender/entrenar', 'Ejercicios')}${li('♦', 'aprender/calculadora', 'Calculadora')}</ul><a class="btn line" href="#/aprender">Ver más</a></div>
        <div class="pics"><img src="fotos/tapete.webp" alt="Tapete azul de póker con el logotipo de Casino Menorca" loading="lazy"><img src="fotos/ruleta.webp" alt="Tapete de ruleta de Casino Menorca" loading="lazy"><img src="fotos/poker.webp" alt="Mesa de Texas Hold’em de Casino Menorca" loading="lazy"></div></div></section>
      <section class="band sand"><div class="in"><h2>Elige cómo quieres jugar</h2><p class="lead">${tb.length ? `Ahora hay ${plural(tb.length, 'mesa abierta', 'mesas abiertas')}.` : 'Practica por tu cuenta o monta una mesa con quien quieras.'}</p><div class="talls">${tall('fotos/poker-alta.webp', 'Póker Texas Hold’em', 'Mesa de seis con cinco bots. La app te dice cuánto ganas de media en cada mano.', 'Jugar', '')}${tall('fotos/blackjack-alta.webp', 'Blackjack contra la banca', 'Pide, plántate, dobla o separa. Después de cada decisión ves si era la mejor.', 'Jugar', 'data-g="blackjack"')}${tall('fotos/caribe-alta.webp', 'Póker caribeño', 'Cinco cartas contra la banca. Decides una sola vez: seguir o retirarte.', 'Jugar', 'data-g="caribe"')}${tall('arte/aprender.svg', 'Mesa con amigos', 'Crea una mesa, elige las ciegas y comparte el código.', 'Crear mesa', '#/jugar')}</div></div></section>
      <section class="band pale"><div class="in casino"><div><h2 class="giant">CASINO<br>NIGHT!</h2><h3>Próximas citas en la agenda</h3><p>Torneos, mesas y clases. Las citas de ejemplo no son oficiales.</p><a class="btn line" href="#/agenda">Ver agenda</a></div><ul class="dates">${night(ev)}</ul></div></section>
      ${poll ? `<section class="band marble"><div class="in ask"><div class="right"><h2>Tu opinión cuenta</h2><p>Vota y mira qué piensa el resto.</p><a class="btn line" href="#/comunidad">Ver más encuestas</a></div><div id="h-po">${pollHTML(poll)}</div></div></section>` : ''}`;
    onChanged = async k => { if (k !== 'polls' && k !== 'agenda') return; const v = await get(k); if (route !== '') return;
      if (k === 'polls') { const p = v.find(x => x.id === poll?.id); if (p) $('#h-po').innerHTML = pollHTML(p); } else $('.dates').innerHTML = night(v); };
  },

  aprender(a, b) {
    const game = GAMES[a] ? a : '', G = GAMES[game], sub = (game ? b : a) || 'reglas', base = game ? `#/aprender/${game}/` : '#/aprender/';
    const tabs = [['reglas', 'Reglas'], ['entrenar', 'Entrenar'], ['calculadora', 'Calculadora'], ...(game ? [] : [['probabilidades', 'Probabilidades']]), ['glosario', 'Glosario']];
    main.innerHTML = page('aprender', 'Aprender', `${gameSeg('aprender', game)}<nav class="tabs" aria-label="Aprender">${tabs.map(([k, t]) => `<a href="${base}${k}" ${k === sub ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`, '<div id="sub"></div>');
    const pages = { reglas: G.ui.rules, entrenar: el => train(el, game), calculadora: G.ui.calc, glosario: el => est.glossary(el, game), ...(game ? {} : { probabilidades: est.odds }) };
    (pages[sub] || pages.reglas)($('#sub'));
  },

  async jugar() {
    const paint = async () => { const t = await get('tables'), el = $('#tb'); if (el) el.innerHTML = t.map(tableRow).join('') || '<li class="none">Ahora no hay mesas públicas. Crea la primera.</li>'; };
    main.innerHTML = page('jugar', 'Jugar', '', `<div class="games"><button class="game-c poker" data-do="practice"><span class="cs" aria-hidden="true">${cards(parse('As Ah'))}</span><b>Póker</b><span>Contra cinco bots, con consejos</span></button><button class="game-c black" data-do="practice" data-g="blackjack"><span class="cs" aria-hidden="true">${cards(parse('Ad Kc'))}</span><b>Blackjack</b><span>Contra la banca, con consejos</span></button><button class="game-c car" data-do="practice" data-g="caribe"><b>Póker caribeño</b><span>Cinco cartas contra la banca</span></button></div>
      ${connectBox('Escribe la dirección que muestra el ordenador donde está abierta.')}<div class="split"><div ${net.local ? 'hidden' : ''}><h2>Mesas abiertas</h2><ul class="list" id="tb"></ul>
      <form data-form="join" class="inline"><label>Código de mesa privada<input name="code" required minlength="4" maxlength="4" autocapitalize="characters" autocomplete="off" placeholder="ABCD"></label><button class="btn quiet">Entrar</button></form></div>
      <form data-form="table" class="panel"><h2>Crear una mesa</h2>
      <label>Juego<select name="game"><option value="poker">Póker</option><option value="blackjack">Blackjack</option><option value="caribe">Póker caribeño</option></select></label>
      <label>Nombre<input name="name" required minlength="2" maxlength="30" value="${me ? esc(('Mesa de ' + me.name).slice(0, 30)) : 'Mesa de amigos'}"></label>
      <div class="two"><label>Sitios<select name="size"><option>2</option><option>4</option><option selected>6</option></select></label><label>Bots<select name="bots"><option>0</option><option>1</option><option selected>2</option><option>3</option><option>4</option></select></label></div>
      <label><span id="bb-l">Ciegas</span><select name="bb"><option value="10">5/10</option><option value="20">10/20</option><option value="50">25/50</option></select></label>
      <label class="check"><input type="checkbox" name="coach" checked> Mostrar consejos a los jugadores</label><label class="check"><input type="checkbox" name="private"> Privada, solo con código</label>
      <button class="btn">Crear mesa</button><p class="note">Cada jugador empieza con entre 1.000 y 5.000 fichas ficticias, según la mesa.</p></form></div>`);
    if (net.local) { $('[name=private]').closest('label').hidden = true; $('[data-form=table] h2').textContent = 'Mesa a tu medida'; $('[name=bots]').options[0].remove(); }
    $('[name=game]').onchange = e => { const b = e.target.value !== 'poker'; $('#bb-l').textContent = b ? 'Apuesta mínima' : 'Ciegas'; [...$('[name=bb]').options].forEach(o => { o.textContent = b ? o.value : `${o.value / 2}/${o.value}`; }); };
    await paint(); onChanged = k => k === 'tables' && paint();
  },

  async mesa(code) {
    if (!await needUser()) { location.hash = '#/jugar'; return; }
    code = (code || '').toUpperCase(); document.body.classList.add('at-table');
    table = { code, raise: 0, ctl: '', coach: '', board: 0, hand: 0 };
    main.innerHTML = `<div class="room" id="room"><div class="stage"><div class="room-h"><a href="#/jugar" data-do="leave">Salir</a><h1 id="t-name">Mesa</h1><button class="link" data-do="copy" data-c="${esc(code)}">Invitar: ${esc(code)}</button></div>
      <div class="oval" id="oval"></div><div class="dock"><p id="t-msg" class="t-msg" role="status"></p><div id="ctl" class="ctl"></div></div></div>
      <aside class="side"><section id="coach" hidden></section><details open><summary>Qué ha pasado</summary><ol id="log"></ol></details>
      <details open><summary>Chat</summary><div id="chat"></div><form data-form="chat" class="inline"><label class="vh" for="msg">Mensaje</label><input id="msg" name="text" maxlength="140" required autocomplete="off" placeholder="Escribe a la mesa"><button class="btn small quiet">Enviar</button></form></details></aside></div>`;
    listen(code);
    leaveView = () => { document.body.classList.remove('at-table'); table = {}; listen(); };
  },

  async agenda() {
    let ev = await get('agenda'), sel = null; const now = new Date(); let y = now.getFullYear(), m = now.getMonth();
    main.innerHTML = page('agenda', 'Agenda', '', `<p class="lead">Días de juego, torneos y clases. ${ev.some(e => e.sample) ? 'Lo marcado como ejemplo no es oficial: consulta fechas y precios en el <a href="tel:+34971364962">971 36 49 62</a>.' : 'Marcar interés no es una inscripción.'}</p>
      <div class="split cal-split"><section class="panel" id="cal"></section><section><div class="sh"><h2 id="ag-t"></h2><button class="link" id="ag-all" data-do="ag-all">Ver próximos</button></div><ul class="list" id="ag-l"></ul></section></div><section id="ag-adm"></section>`);
    const paint = () => {
      const first = new Date(y, m, 1, 12), pad = (first.getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate(), today = iso(new Date());
      $('#cal').innerHTML = `<div class="cal-h"><button data-do="cal" data-v="-1" aria-label="Mes anterior">‹</button><h2 aria-live="polite">${cap(first.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }))}</h2><button data-do="cal" data-v="1" aria-label="Mes siguiente">›</button></div>
        <div class="cal">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(d => `<span class="dow" aria-hidden="true">${d}</span>`).join('')}${'<span></span>'.repeat(pad)}${Array.from({ length: n }, (_, k) => {
          const d = iso(new Date(y, m, k + 1, 12)), list = on(ev, d);
          return `<button class="day ${list.length ? 'has' : ''} ${d === today ? 'today' : ''}" aria-pressed="${sel === d}" data-do="day" data-d="${d}" aria-label="${longDate(d)}${list.length ? ': ' + esc(list.map(e => e.title).join(', ')) : ', sin eventos'}"><b>${k + 1}</b>${list.slice(0, 2).map(e => `<small>${esc(e.type)}</small>`).join('')}</button>`;
        }).join('')}</div>`;
      $('#ag-t').textContent = sel ? cap(longDate(sel)) : 'Próximos'; $('#ag-all').hidden = !sel;
      const list = sel ? on(ev, sel).map(e => ({ e, d: sel })) : upcoming(ev, 6);
      $('#ag-l').innerHTML = list.map(x => eventHTML(x, true)).join('') || `<li class="none">${sel ? 'Este día no hay nada programado.' : 'No hay citas próximas.'}</li>`;
    };
    const form = (e = {}) => { $('#ag-adm').innerHTML = me?.admin ? `<form data-form="event" class="panel"><h2>${e.id ? 'Editar evento' : 'Añadir evento'}</h2><input type="hidden" name="id" value="${e.id || ''}">
      <div class="grid"><label>Título<input name="title" required minlength="3" maxlength="60" value="${esc(e.title)}"></label><label>Tipo<select name="type">${['Torneo', 'Cash', 'Blackjack', 'Clase', 'Online', 'Otro'].map(t => `<option ${t === e.type ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label>Cuándo<select name="when"><option value="date">Un día concreto</option>${[1, 2, 3, 4, 5, 6, 0].map(d => `<option value="${d}" ${e.weekday === d ? 'selected' : ''}>Cada ${DAYS[d]}</option>`).join('')}</select></label><label>Fecha, si es un solo día<input type="date" name="date" value="${e.date || ''}"></label>
      <label>Hora<input type="time" name="time" value="${e.time || ''}"></label><label>Entrada<input name="price" maxlength="40" value="${esc(e.price)}" placeholder="25 €"></label></div>
      <label>Detalles<textarea name="info" maxlength="300" rows="2">${esc(e.info)}</textarea></label><div class="row"><button class="btn">Guardar evento</button>${e.id ? '<button type="button" class="btn quiet" data-do="ev-new">Cancelar</button>' : ''}</div></form>` : ''; };
    paint(); form();
    onChanged = async k => { if (k === 'agenda') { ev = await get(k); if (route === 'agenda') paint(); } };
    Object.assign(local, {
      cal(b) { const d = new Date(y, m + Number(b.dataset.v), 1); y = d.getFullYear(); m = d.getMonth(); paint(); $(`.cal-h [data-v="${b.dataset.v}"]`).focus(); },
      day(b) { sel = sel === b.dataset.d ? null : b.dataset.d; paint(); $(`[data-d="${b.dataset.d}"].day`).focus(); },
      'ag-all'() { sel = null; paint(); }, 'ev-new'() { form(); },
      'ev-edit'(b) { form(ev.find(e => e.id === b.dataset.id)); $('#ag-adm').scrollIntoView({ block: 'center' }); $('#ag-adm [name=title]').focus(); },
      'ev-saved'() { form(); }
    });
  },

  async comunidad(sub = 'encuestas') {
    const polls = sub !== 'preguntas';
    main.innerHTML = page('comunidad', 'Comunidad', `<nav class="tabs" aria-label="Comunidad"><a href="#/comunidad/encuestas" ${polls ? 'aria-current="page"' : ''}>Encuestas</a><a href="#/comunidad/preguntas" ${polls ? '' : 'aria-current="page"'}>Preguntas</a></nav>`, `${net.pages ? '<p class="lead">En esta versión, lo que votes o publiques solo lo ves tú.</p>' : connectBox('Sin conexión, lo que publiques aquí solo lo ves tú.')}<div class="split"><div id="feed"></div>${polls ? `<form data-form="poll" class="panel"><h2>Crear una encuesta</h2><label>Pregunta<input name="q" required minlength="5" maxlength="140"></label>
      ${[1, 2, 3, 4].map(i => `<label>Opción ${i}${i > 2 ? ' (opcional)' : ''}<input name="o" maxlength="60" ${i < 3 ? 'required' : ''}></label>`).join('')}<button class="btn">Publicar encuesta</button></form>`
      : '<form data-form="question" class="panel"><h2>Hacer una pregunta</h2><label>¿Qué quieres saber?<textarea name="text" required minlength="8" maxlength="300" rows="4"></textarea></label><button class="btn">Publicar pregunta</button></form>'}</div>`);
    const paint = async () => {
      const list = await get(polls ? 'polls' : 'questions'), el = $('#feed'); if (!el) return;
      const drafts = {}; el.querySelectorAll('input[name=text]').forEach(i => drafts[i.dataset.q] = i.value); const f = document.activeElement?.dataset?.q;
      el.innerHTML = polls ? list.map(pollHTML).join('') || '<p class="none">Todavía no hay encuestas.</p>' : list.map(q => `<article class="qa"><button class="up" aria-pressed="${q.mine}" data-do="up" data-id="${q.id}" aria-label="Me interesa esta pregunta, ${q.up}"><b>${q.up}</b><span>Me interesa</span></button><div><h3>${esc(q.text)}</h3><p class="meta">${esc(q.by)}${q.own ? ` <button class="link" data-do="q-del" data-id="${q.id}">Borrar</button>` : ''}</p>
        ${q.answers.map(a => `<div class="ans"><p>${esc(a.text)}</p><p class="meta">${esc(a.by)}${a.staff ? ', equipo' : ''}${a.own ? ` <button class="link" data-do="q-del" data-id="${q.id}" data-a="${a.id}">Borrar</button>` : ''}</p></div>`).join('')}
        <form data-form="answer" data-id="${q.id}" class="inline"><label class="vh" for="a${q.id}">Tu respuesta</label><input id="a${q.id}" data-q="${q.id}" name="text" required minlength="2" maxlength="600" autocomplete="off" placeholder="Responder"><button class="btn small quiet">Enviar</button></form></div></article>`).join('') || '<p class="none">Todavía no hay preguntas.</p>';
      el.querySelectorAll('input[name=text]').forEach(i => { i.value = drafts[i.dataset.q] || ''; if (i.dataset.q === f) i.focus(); });
    };
    await paint(); onChanged = k => k === (polls ? 'polls' : 'questions') && paint();
  },

  async estadisticas(sub) {
    const all = await get('stats'), game = GAMES[sub] ? sub : '', G = GAMES[game], s = { me: all[G.me], ranking: all[G.ranking], games: all.games.filter(g => g.kind === (game || 'poker')) };
    main.innerHTML = page('estadisticas', 'Tus datos', gameSeg('estadisticas', game), `${s.me?.hands || s.me?.quiz ? tiles(G.ui.statTiles(s.me)) + curve(s.me.curve) : '<p class="none">Cuando juegues tu primera mano verás aquí tus números. <button class="link" data-do="practice" data-g="' + game + '">Jugar ahora</button></p>'}
      <div class="split even"><section><h2>Tus partidas</h2>${s.games.map(g => `<details class="game"><summary><span>${esc(g.table)}<small>${new Date(g.start).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}, ${plural(g.count, 'mano', 'manos')}</small></span><b class="${g.net < 0 ? 'neg' : g.net ? 'pos' : ''}">${signed(g.net)}</b></summary>
        ${g.hands.map(h => { const p = h.players.find(x => x.me); return `<details class="hand"><summary><span>Mano ${h.no}<small>${esc(h.text)}</small></span><b class="${p.net < 0 ? 'neg' : p.net ? 'pos' : ''}">${signed(p.net)}</b></summary>${game ? G.ui.replay(h) : `<div class="replay"><div class="cs">${cards(h.board, 'mini') || 'Terminó antes del flop'}</div><ul>${h.players.map(x => `<li>${x.cards ? cards(x.cards, 'mini') : card(null, 'mini').repeat(2)} <span>${esc(x.name)}${x.folded ? ', se retiró' : ''}</span> <b>${signed(x.net)}</b></li>`).join('')}</ul><ol>${h.log.map(l => `<li>${esc(l.replace('--- ', ''))}</li>`).join('')}</ol></div>`}</details>`; }).join('')}</details>`).join('') || '<p class="none">Aún no has jugado ninguna partida.</p>'}</section>
      <section><h2>Clasificación</h2>${s.ranking.length ? `<table><thead><tr><th>Jugador</th><th>Manos</th><th>Ganadas</th><th>Fichas</th></tr></thead><tbody>${s.ranking.map(r => `<tr class="${r.me ? 'me' : ''}"><th scope="row">${esc(r.name)}</th><td>${nf(r.hands)}</td><td>${pct(r.won / r.hands)}</td><td>${signed(r.net)}</td></tr>`).join('')}</tbody></table>` : '<p class="none">Todavía no ha jugado nadie.</p>'}</section></div>`);
    onChanged = () => {};
  }
};

const pokerTiles = m => [['Manos jugadas', nf(m.hands)], ['Manos ganadas', m.hands ? pct(m.won / m.hands) : '–'], ['Balance de fichas', signed(m.net)], ['Aciertos en ejercicios', m.quiz ? `${m.quizOk} de ${m.quiz}` : '–'],
    ['Manos en las que entras', m.hands ? pct(m.vpip / m.hands) : '–'], ['Subes antes del flop', m.hands ? pct(m.pfr / m.hands) : '–'], ['Ganas al enseñar cartas', m.showdowns ? `${m.showdownsWon} de ${m.showdowns}` : '–'], ['Mayor bote ganado', nf(m.best)]];
const tiles = list => `<dl class="tiles">${list.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
function curve(c) {
  if (c.length < 2) return '';
  const v = c.length < 200 ? [0, ...c] : c, lo = Math.min(0, ...v), hi = Math.max(0, ...v), R = hi - lo || 1;
  const X = i => (i / (v.length - 1) * 100).toFixed(2), Y = n => (100 - (n - lo) / R * 100).toFixed(2);
  return `<figure class="curve"><figcaption><h2>Balance de fichas, últimas ${c.length} manos</h2></figcaption><div class="plot"><span style="top:0">${signed(hi)}</span>${lo < 0 ? `<span style="top:100%">${signed(lo)}</span>` : ''}<svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Ahora: ${signed(c.at(-1))}. Máximo ${signed(hi)}, mínimo ${signed(lo)}"><path class="zero" d="M0 ${Y(0)}H100"/><path class="ln" d="M${v.map((n, i) => X(i) + ' ' + Y(n)).join('L')}"/></svg></div></figure>`;
}

// ---------- aprender ----------
function rules(el) {
  let k = 0; const hero = parse('Ah Jh'), riv = parse('Kd Qc'), board = parse('Kh 7h 2c 4s 9h');
  el.innerHTML = `<section class="walk"><div class="felt" id="wk"></div></section><section><h2>Qué mano gana</h2><p class="lead">De mayor a menor. El porcentaje indica cada cuánto es tu mejor jugada con las siete cartas.</p>
    <ol class="rank">${RANKING.map(([n, c, d, p]) => `<li><div class="cs">${cards(parse(c), 'mini')}</div><div><h3>${n}</h3><p>${d}</p></div><b>${p}</b></li>`).join('')}</ol></section>
    <section><h2>Palabras de la mesa</h2><dl class="terms">${TERMS.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><p class="gl-more"><a href="#/aprender/glosario">Ver todas las palabras</a></p></section><section class="next"><h2>¿Listo para probar?</h2><div class="row"><a class="btn" href="#/aprender/entrenar">Hacer ejercicios</a><button class="btn quiet" data-do="practice">Jugar con bots</button></div></section>`;
  const paint = () => {
    const s = STEPS[k], b = board.slice(0, s.n), eq = s.n >= 3 ? exactEquity(hero, riv, b) : null;
    $('#wk').innerHTML = `<div class="walk-t"><h2>Una mano, paso a paso</h2><h3>${k + 1}. ${s.t}</h3><p aria-live="polite">${s.x}</p><div class="row"><button class="btn quiet" data-do="step" data-v="-1" ${k ? '' : 'disabled'}>Anterior</button><button class="btn" data-do="step" data-v="1">${k === STEPS.length - 1 ? 'Volver a empezar' : 'Siguiente'}</button></div></div>
      <div class="walk-b"><div class="who-row"><div class="cs">${cards(riv)}</div><span>Rival${eq === null ? '' : `<b>${pct(1 - eq)}</b>`}<small>${describeCards([...riv, ...b])}</small></span></div><div class="cs board">${cards(b)}${card(null, 'ghost').repeat(5 - s.n)}</div><div class="who-row ${s.end ? 'win' : ''}"><div class="cs">${cards(hero)}</div><span>Tú${eq === null ? '' : `<b>${pct(eq)}</b>`}<small>${describeCards([...hero, ...b])}</small></span></div></div>`;
  };
  paint(); local.step = b => { k = (k + Number(b.dataset.v)) % STEPS.length; paint(); $(`#wk [data-v="${b.dataset.v}"]:not(:disabled)`)?.focus({ preventScroll: true }) ?? $('#wk [data-v="1"]').focus({ preventScroll: true }); };
}
function train(el, game) {
  const G = GAMES[game], QS = G.quiz;
  let order = [], q, ok = 0, n = 0, done = null;
  const next = () => { if (!order.length) { order = QS.map((_, i) => i); for (let i = order.length - 1; i > 0; i--) { const j = rnd(i + 1); [order[i], order[j]] = [order[j], order[i]]; } } q = QS[order.pop()]; done = null; };
  el.innerHTML = `<div class="split even"><section class="panel quiz" id="qz"></section><section id="${G.spot}" class="felt">${G.ui.spotHTML()}</section></div>`;
  const paint = () => { $('#qz').innerHTML = `<h2>Pregunta rápida</h2><p class="q">${esc(q[0])}</p><div class="opts">${q[1].map((o, i) => `<button class="opt ${done === null ? '' : i === q[2] ? 'good' : i === done ? 'bad' : ''}" ${done === null ? '' : 'disabled'} data-do="quiz" data-v="${i}"><span>${esc(o)}</span>${done === null ? '' : i === q[2] ? '<b>Correcta</b>' : i === done ? '<b>Tu respuesta</b>' : ''}</button>`).join('')}</div>
    ${done === null ? '' : `<p role="status">${q[3]}</p><button class="btn" data-do="quiz-next">Siguiente pregunta</button>`}<p class="meta">${n ? `${ok} de ${n} correctas` : `${QS.length} preguntas de reglas y estrategia`}</p>`; };
  next(); paint();
  Object.assign(local, { quiz(b) { done = Number(b.dataset.v); n++; const good = done === q[2]; if (good) ok++; recordQuiz(good, game || undefined); paint(); $('[data-do=quiz-next]').focus(); }, 'quiz-next'() { next(); paint(); $('#qz .opt').focus(); } });
}
function calc(el) {
  let hand = parse('Ah Kh'), rival = [], board = [], vs = '1', eq = null;
  const one = () => vs === 'x', RIV = [['1', 'Uno al azar'], ['2', 'Dos al azar'], ['3', 'Tres al azar'], ['4', 'Cuatro al azar'], ['5', 'Cinco al azar'], ['x', 'Una mano concreta'], ['r10', 'Uno muy fuerte: mejor 10 %'], ['r25', 'Uno fuerte: mejor 25 %'], ['r50', 'Uno normal: mejor 50 %']];
  el.innerHTML = `<div class="split calc"><section class="panel"><h2 id="ch"></h2><div class="deck" id="deck"></div></section><section class="felt"><div id="cr"></div>
    <label>Rivales<select id="rv">${RIV.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label><div class="two"><label>Bote, con la apuesta<input id="pt" type="number" inputmode="numeric" min="0" value="100"></label><label>Te cuesta pagar<input id="pc" type="number" inputmode="numeric" min="0" value="50"></label></div><p id="po" role="status"></p><div id="cf"></div><button class="btn quiet" data-do="calc-clear">Borrar cartas</button></section></div>${est.outsHTML()}`;
  const odds = () => { const p = Math.max(0, +$('#pt').value || 0), c = Math.max(0, +$('#pc').value || 0), need = c / (p + c || 1);
    $('#po').innerHTML = eq === null ? 'Elige las cartas que faltan para ver el resultado.' : !c ? 'Si no cuesta nada, sigue en la mano.' : `Necesitas el <b>${pct(need, 1)}</b>. ${eq > need ? 'Pagar sale a cuenta.' : 'No compensa pagar.'}`; };
  const paint = () => {
    const used = [...hand, ...rival, ...board], ghost = n => card(null, 'ghost').repeat(n), full = hand.length === 2 && (!one() || rival.length === 2);
    $('#ch').textContent = one() ? 'Toca tus dos cartas, las dos del rival y luego las de la mesa' : 'Toca tus dos cartas y luego las de la mesa';
    $('#deck').innerHTML = [0, 1, 2, 3].map(s => `<div>${RANKS.map((_, r) => 12 - r).map(r => { const c = r * 4 + s; return `<button class="pick s${s}" data-do="pick" data-c="${c}" aria-pressed="${used.includes(c)}" aria-label="${cardName(c)}"><b>${RANKS[r]}</b>${SUITS[s]}\uFE0E</button>`; }).join('')}</div>`).join('');
    const ready = full && (board.length === 0 || board.length >= 3);
    eq = !ready ? null : one() ? board.length ? exactEquity(hand, rival, board) : equityVs(hand, board, [rival], 40000) : vs[0] === 'r' ? equityVs(hand, board, range(+vs.slice(1))) : equity(hand, board, +vs, 20000);
    const outs = ready && one() && board.length >= 3 && board.length < 5 ? outsVs(hand, rival, board) : undefined;
    const who = one() ? 'contra esa mano' : vs[0] === 'r' ? `contra un rival que solo juega sus mejores ${vs.slice(1)} de cada 100 manos` : `contra ${plural(+vs, 'rival', 'rivales')} con cartas al azar`;
    $('#cr').innerHTML = `<div class="spot-cards"><div><span>Tú</span><div class="cs">${cards(hand)}${ghost(2 - hand.length)}</div></div>${one() ? `<div><span>Rival</span><div class="cs">${cards(rival)}${ghost(2 - rival.length)}</div></div>` : ''}<div><span>Mesa</span><div class="cs">${cards(board)}${ghost(5 - board.length)}</div></div></div><p class="huge">${eq === null ? '–' : pct(eq, 1)}</p><p>${eq === null ? hand.length < 2 ? 'Faltan tus cartas.' : !full ? 'Faltan las cartas del rival.' : 'El flop son tres cartas. Completa las que faltan.' : `del bote ganas de media ${who}. ${describeCards([...hand, ...board])}.`}</p>
      ${outs === undefined ? '' : outs === null ? '<p>Ahora mismo vas por delante.</p>' : outs.length ? `<p>${outs.length === 1 ? 'Una carta te pone' : `${outs.length} cartas te ponen`} por delante si ${outs.length === 1 ? 'sale' : 'salen'} ahora:</p><div class="cs wrap-c">${cards(outs, 'mini')}</div>` : '<p>Ninguna carta te pone por delante en la próxima.</p>'}`;
    $('#cf').innerHTML = hand.length === 2 && (board.length === 0 || board.length >= 3) && board.length < 5 ? est.finalsHTML(finals(hand, board)) : '';
    odds();
  };
  paint(); $('#rv').onchange = e => { vs = e.target.value; if (!one()) rival = []; else if (board.length) { board = []; toast('Elige las cartas del rival y después las de la mesa'); } paint(); }; $('#pt').oninput = $('#pc').oninput = odds;
  Object.assign(local, est.outs(), { pick(b) { const c = +b.dataset.c, all = [hand, rival, board], at = all.find(l => l.includes(c)); if (at) at.splice(at.indexOf(c), 1); else if (hand.length < 2) hand.push(c); else if (one() && rival.length < 2) rival.push(c); else if (board.length < 5) board.push(c); else return toast('Ya están todas las cartas. Toca una para quitarla'); paint(); $(`[data-c="${c}"]`).focus(); }, 'calc-clear'() { hand = []; rival = []; board = []; paint(); } });
}

// ---------- mesa ----------
let table = {};
function showTable(t) {
  $('#room').classList.toggle('blue', t.game !== 'poker'); if (net.local) $('[data-do=copy]').style.visibility = 'hidden';
  if (t.game !== 'poker') return GAMES[t.game].ui.show(t);
  table.t = t; const n = t.size, me0 = t.you >= 0 ? t.you : 0, fresh = t.handNo !== table.hand, from = fresh ? 0 : table.board;
  $('#t-name').textContent = t.name;
  const places = { 2: [0, 3], 4: [0, 1, 3, 5], 6: [0, 1, 2, 3, 4, 5] }[n];
  $('#oval').innerHTML = `<div class="mid"><p class="pot">${t.pot ? `<span>Bote</span><b>${nf(t.pot)}</b>` : ''}</p><div class="cs">${t.board.map((c, i) => card(c, i >= from ? 'new' : '')).join('')}${card(null, 'ghost').repeat(5 - t.board.length)}</div><img class="wm" src="arte/logo-claro.png" alt="Casino Menorca" width="760" height="64"></div>` +
    t.seats.map((s, i) => {
      const pos = places[(i - me0 + n) % n];
      if (!s) return `<div class="seat p${pos} free">${t.you < 0 ? '<button class="btn small quiet" data-do="sit">Sentarse</button>' : '<span>Libre</span>'}</div>`;
      const cs = s.inHand && (!s.folded || i === t.you) ? s.cards ? cards(s.cards, fresh ? 'new' : '') : card(null).repeat(2) : '';
      return `<div class="seat p${pos} ${i === t.toAct ? 'turn' : ''} ${s.inHand && s.folded || !s.inHand ? 'out' : ''} ${s.won ? 'won' : ''} ${i === t.you ? 'you' : ''}"><div class="top">${avatar(s, i, i === t.toAct ? t.turnMs : 0)}<div class="cs">${cs}</div>${i === t.button ? '<em title="Botón" aria-label="Botón">D</em>' : ''}</div>
        <div class="plate"><b>${esc(s.name)}${s.bot ? ' <small>bot</small>' : ''}</b><span>${nf(s.stack)}</span></div>
        <p class="last">${esc(s.won ? '+' + nf(s.won) : s.away ? 'Ausente' : s.last)}</p>${s.bet ? `<span class="bet">${nf(s.bet)}</span>` : ''}</div>`;
    }).join('');
  table.board = t.board.length; table.hand = t.handNo;
  const mine = t.seats[t.you];
  $('#t-msg').textContent = t.street === 'waiting' ? (t.seats.filter(Boolean).length < 2 ? 'Esperando a otro jugador. Comparte el código de la mesa.' : 'Repartiendo la próxima mano.') : t.result ? t.result.text : t.legal ? 'Te toca' : t.toAct >= 0 ? `Juega ${t.seats[t.toAct].name}` : '';
  $('#log').innerHTML = t.log.slice().reverse().map(l => l.startsWith('---') ? `<li class="st">${l.slice(4)}</li>` : `<li>${esc(l)}</li>`).join('');
  $('#chat').innerHTML = t.chat.map(c => `<p><b>${esc(c.name)}</b> ${esc(c.text)}</p>`).join('') || '<p class="meta">Aún no hay mensajes.</p>'; $('#chat').scrollTop = 1e6;

  const L = t.legal, key = L ? [t.handNo, t.street, t.currentBet, L.toCall].join() : [t.you, mine?.away, mine?.stack === 0, t.street === 'done' || t.street === 'waiting' || !mine?.inHand].join('-');
  if (key !== table.ctl) {
    table.ctl = key; const c = $('#ctl');
    if (L) {
      table.raise = L.minTo; const potTo = f => Math.min(L.maxTo, Math.max(L.minTo, Math.round(t.currentBet + (t.pot + L.toCall) * f)));
      c.innerHTML = `<div class="acts">${L.toCall ? '<button class="btn quiet" data-do="act" data-v="fold">Retirarse</button>' : ''}<button class="btn ${L.canRaise ? 'quiet' : ''}" data-do="act" data-v="${L.toCall ? 'call' : 'check'}">${L.toCall ? `Pagar ${nf(L.toCall)}` : 'Pasar'}</button>${L.canRaise ? `<button class="btn" data-do="act" data-v="raise" id="rb"></button>` : ''}</div>
        ${L.canRaise ? `<div class="raise"><label class="vh" for="rs">Cantidad</label><input type="range" id="rs" min="${L.minTo}" max="${L.maxTo}" step="1" value="${L.minTo}"><div>${[['Medio bote', potTo(.5)], ['Bote', potTo(1)], ['All-in', L.maxTo]].map(([x, v]) => `<button class="chip" data-do="size" data-v="${v}">${x}</button>`).join('')}</div></div>` : ''}`;
      const label = () => { const b = $('#rb'); if (b) b.textContent = table.raise >= L.maxTo ? `All-in ${nf(L.maxTo)}` : `${t.currentBet ? 'Subir a' : 'Apostar'} ${nf(table.raise)}`; };
      const rs = $('#rs'); if (rs) rs.oninput = () => { const v = +rs.value; table.raise = v >= L.maxTo - t.sb || v === L.minTo ? (v === L.minTo ? v : L.maxTo) : Math.max(L.minTo, Math.round(v / t.sb) * t.sb); label(); };
      table.set = v => { table.raise = v; rs.value = v; label(); }; label();
    } else c.innerHTML = t.you < 0 ? `<div class="acts">${t.seats.includes(null) ? '<button class="btn" data-do="sit">Sentarse a jugar</button>' : '<p>Mesa llena. Puedes mirar la partida.</p>'}</div>`
      : mine.away ? '<div class="acts"><button class="btn" data-do="back">Volver a la partida</button></div>'
      : mine.stack === 0 && (!mine.inHand || t.street === 'done' || t.street === 'waiting') ? `<div class="acts"><button class="btn" data-do="rebuy">Recargar ${nf(t.buyIn)} fichas ficticias</button></div>` : '';
  }
  const co = $('#coach'); co.hidden = !t.coach || t.you < 0;
  if (!co.hidden) {
    const riv = t.seats.filter((s, i) => s && i !== t.you && s.inHand && !s.folded).length, live = ['preflop', 'flop', 'turn', 'river'].includes(t.street) && mine.inHand && !mine.folded && riv;
    const k = live ? [t.handNo, t.board.length, riv, L?.toCall].join() : 'off';
    if (k !== table.coach) {
      table.coach = k; table.brief = ''; const h = '<h2>Consejo</h2>';
      if (!live) co.innerHTML = h + '<p>Cuando tengas cartas verás aquí tus opciones.</p>';
      else {
        const eq = equity(mine.cards, t.board, riv, 5000), need = L?.toCall ? L.toCall / (t.pot + L.toCall) : 0;
        table.brief = need ? `Ganas el ${pct(eq)} de media, necesitas el ${pct(need)}` : `Ganas el ${pct(eq)} del bote de media`;
        co.innerHTML = `${h}<p class="hn">${describeCards([...mine.cards, ...t.board])}</p><p><b>${pct(eq)}</b> del bote ganas de media</p>${need ? `<p><b>${pct(need)}</b> necesitas para pagar</p>` : ''}
          <p class="say">${!L ? 'Espera tu turno.' : !need ? eq > 1.5 / (riv + 1) ? 'Vas bien. Apostar hace pagar a quien quiera seguir.' : 'Pasar es gratis.' : eq > Math.max(.5, need + .2) ? 'Mano fuerte. Puedes pagar o subir.' : eq > need + .05 ? 'Pagar sale a cuenta.' : eq > need - .03 ? 'Está muy justo.' : 'Mejor retirarse.'}</p><p class="note">Supone que los rivales llevan cartas al azar. Si apuestan fuerte, suelen llevar algo mejor.</p>`;
      }
    }
    if (L && table.brief) $('#t-msg').insertAdjacentHTML('beforeend', `<span class="brief">${table.brief}</span>`);
  }
}

// ---------- acciones ----------
let local = {};
const actions = {
  skip() { main.focus(); }, close() { dlg.close(); },
  who() { if (!me) return needUser(); openDialog(`<form data-form="profile"><h2 id="dlg-t">Tu nombre</h2><label>Nombre en la mesa<input name="name" required minlength="2" maxlength="18" value="${esc(me.name)}"></label><p class="err" role="alert"></p><div class="row"><button class="btn">Guardar</button><button type="button" class="btn quiet" data-do="close">Cancelar</button></div></form>`); },
  async admin() {
    if (!await needUser()) return;
    if (me.admin) { me = await post('adminout'); paintMe(); toast('Has salido de gestión'); return go(); }
    openDialog(`<form data-form="admin"><h2 id="dlg-t">Gestión</h2><p>Permite editar la agenda y moderar la comunidad. El PIN está en el servidor, en data/config.json.</p><label>PIN<input name="pin" type="password" inputmode="numeric" required autocomplete="off"></label><p class="err" role="alert"></p><div class="row"><button class="btn">Entrar</button><button type="button" class="btn quiet" data-do="close">Cancelar</button></div></form>`);
  },
  async practice(b) { if (!await needUser()) return; const game = b.dataset.g; if (game) location.hash = '#/mesa/' + (await post('table', { name: 'Práctica de ' + me.name, game, size: 1, bots: 0, bb: 10, coach: true, private: true })).code; else location.hash = '#/mesa/' + (await post('table', { name: 'Práctica de ' + me.name, size: 6, bots: 5, bb: 10, coach: true, private: true })).code; },
  spot(b) { spot.answer = b.dataset.v; recordQuiz((spot.answer === 'call') === spot.eq > spot.need); paintSpot(); },
  'spot-next'() { spot = newSpot(); paintSpot(); },
  async vote(b) { if (await needUser()) await post('vote', { id: b.dataset.id, option: +b.dataset.v }); },
  'poll-close': b => post('pollclose', { id: b.dataset.id }), 'poll-del': b => sure('¿Borrar esta encuesta y sus votos?') && post('polldelete', { id: b.dataset.id }),
  async up(b) { if (await needUser()) await post('up', { id: b.dataset.id }); },
  'q-del': b => sure('¿Borrar este mensaje?') && post('questiondelete', { id: b.dataset.id, answer: b.dataset.a }),
  async going(b) { if (await needUser()) await post('going', { id: b.dataset.id, date: b.dataset.d }); },
  'ev-del': b => sure('¿Borrar este evento de la agenda?') && post('eventdelete', { id: b.dataset.id }),
  sit: () => post('sit', { code: table.code }), back: () => post('back', { code: table.code }), rebuy: () => post('rebuy', { code: table.code }),
  leave() { if (table.t?.you >= 0) return post('leave', { code: table.code }); },
  async act(b) { const c = $('#ctl'); c.inert = true; try { await post('act', { code: table.code, hand: table.t.handNo, type: b.dataset.v, amount: table.raise }); } finally { c.inert = false; } },
  size: b => table.set(+b.dataset.v),
  async copy(b) { const u = `${location.origin}/#/mesa/${b.dataset.c}`; try { await navigator.clipboard.writeText(u); toast('Enlace copiado. Envíaselo a tus amigos'); } catch { toast(u); } }
};
const kit = { $, esc, nf, pct, signed, plural, card, cards, post, toast, setLocal: o => Object.assign(local, o), table: () => table, quiz: recordQuiz, avatar };
const bj = blackjack(kit), car = caribe(kit), est = estudio(kit);
Object.assign(actions, bj.actions, car.actions);
const GAMES = {
  '': { name: 'Póker', quiz: QUIZ, spot: 'spot', me: 'me', ranking: 'ranking', ui: { rules, calc, spotHTML, statTiles: pokerTiles } },
  blackjack: { name: 'Blackjack', quiz: BJ_QUIZ, spot: 'bjspot', me: 'bj', ranking: 'bjRanking', ui: bj },
  caribe: { name: 'Caribeño', quiz: CAR_QUIZ, spot: 'carspot', me: 'caribe', ranking: 'caribeRanking', ui: car }
};
const gameSeg = (view, game) => seg(Object.entries(GAMES).map(([k, g]) => [`#/${view}${k ? '/' + k : ''}`, g.name, k === game]), 'Juego');
const sure = m => confirm(m);
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-do]'); if (!b) return;
  if (b.tagName === 'A' && b.dataset.do === 'skip') e.preventDefault();
  try { await (local[b.dataset.do] || actions[b.dataset.do])?.(b); } catch (err) { toast(err.message); }
});
const entered = async v => { me = v; paintMe(); const d = dlgDone; dlgDone = null; dlg.close(); if (!table.code) listen(); d?.(true); };
const forms = {
  async enter(f) { await entered(await post('enter', { name: f.name, adult: f.adult === 'on' })); },
  async profile(f) { await entered(await post('profile', f)); },
  async admin(f) { await entered(await post('admin', f)); toast('Gestión activada'); go(); },
  async table(f) { if (await needUser()) location.hash = '#/mesa/' + (await post('table', { ...f, size: +f.size, bots: +f.bots, bb: +f.bb })).code; },
  connect(f) { connect(f.address); },
  join(f) { location.hash = '#/mesa/' + f.code.toUpperCase(); },
  async chat(f, el) { await post('chat', { code: table.code, text: f.text }); el.reset(); },
  async poll(f, el) { if (await needUser()) { await post('poll', { q: f.q, options: new FormData(el).getAll('o') }); el.reset(); toast('Encuesta publicada'); } },
  async question(f, el) { if (await needUser()) { await post('question', f); el.reset(); toast('Pregunta publicada'); } },
  async answer(f, el) { if (await needUser()) { await post('answer', { id: el.dataset.id, text: f.text }); const i = $(`[data-q="${el.dataset.id}"]`); if (i) i.value = ''; } },
  async event(f) { const rep = f.when !== 'date'; await post('event', { ...f, id: f.id || undefined, repeat: rep, weekday: rep ? +f.when : undefined }); local['ev-saved']?.(); toast('Evento guardado'); }
};
document.addEventListener('submit', async e => {
  const el = e.target, k = el.dataset.form; if (!k) return; e.preventDefault();
  const err = $('.err', el); if (err) err.textContent = '';
  try { await forms[k](Object.fromEntries(new FormData(el)), el); } catch (x) { err ? err.textContent = x.message : toast(x.message); }
});

async function go() {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  if (!document.startViewTransition || calm || document.hidden) return render();
  const v = document.startViewTransition(render); v.ready.catch(() => {}); v.finished.catch(() => {});
}
async function render() {
  leaveView(); leaveView = () => {}; onChanged = () => {}; local = {};
  const [k = '', ...sub] = location.hash.replace(/^#\/?/, '').split('/'); route = views[k] ? k : '';
  document.querySelectorAll('.nav a').forEach(a => { const on = a.hash.slice(2) === (route === 'mesa' ? 'jugar' : route); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  scrollTo(0, 0); document.body.dataset.v = route || 'inicio';
  try { await views[route](...sub); } catch (e) { main.innerHTML = empty('No se ha podido cargar', esc(e.message) || 'Comprueba la conexión.', '<a class="btn" href="#/">Ir al inicio</a>'); }
  const h = $('h1', main); document.title = (route && h ? h.textContent + ' · ' : '') + 'Escuela de Póker y Blackjack · Casino Menorca';
}
addEventListener('hashchange', go);
me = await start(); $('#f-admin').hidden = net.local; $('#f-local').hidden = !(net.app && !net.local);
if (me) paintMe(); listen(); go();
const fail = { conexion: 'No he podido abrir esa escuela. Comprueba la dirección y que estés en la misma wifi.', direccion: 'Esa dirección no es válida. Fuera de tu wifi tiene que empezar por https.' }[new URLSearchParams(location.search).get('fallo')];
if (fail) setTimeout(toast, 600, fail);
