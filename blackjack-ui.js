import { parse, deckWithout } from './poker.js';
import { value, total, isBlackjack, canPair, evaluate, dealerOdds } from './blackjack.js';
import { MOVES, describeTotal } from './textos.js';
import { tx, tr } from './i18n.js';

export const BJ_QUIZ = [
  [tx('¿Cuánto vale un as?'), ['1', '11', tx('1 u 11, lo que más convenga')], 2, tx('Vale 11 mientras no te pases. Si te pasas, pasa a valer 1.')],
  [tx('¿Cuánto valen la J, la Q y la K?'), [tx('10 cada una'), tx('11, 12 y 13')], 0, tx('Todas las figuras valen 10.')],
  [tx('¿Qué es un blackjack?'), [tx('Cualquier 21'), tx('Un as y una carta de 10 en las dos primeras cartas')], 1, tx('Gana a cualquier otro 21 y en esta mesa paga 3 a 2.')],
  [tx('Apuestas 100 y te sale blackjack. La banca no lo tiene. ¿Cuánto ganas?'), ['100', '150', '200'], 1, tx('Pagar 3 a 2 significa 150 por cada 100 apostadas.')],
  [tx('Te pasas de 21 y después la banca también se pasa. ¿Qué ocurre?'), [tx('Pierdes'), tx('Empate'), tx('Ganas')], 0, tx('Pierdes en cuanto te pasas. De ahí sale la ventaja de la banca.')],
  [tx('La banca tiene 16. ¿Qué hace?'), [tx('Pide otra carta'), tx('Se planta'), tx('Elige')], 0, tx('La banca no decide: pide hasta llegar a 17 o más.')],
  [tx('Tienes 16 y la banca enseña un 6. ¿Qué haces?'), [tx('Pedir'), tx('Plantarte')], 1, tx('Con un 6 la banca se pasa unas 42 de cada 100 veces. Déjala arriesgar a ella.')],
  [tx('Tienes 11 y la banca enseña un 6. ¿Qué haces?'), [tx('Pedir'), tx('Plantarte'), tx('Doblar')], 2, tx('Con 11 no puedes pasarte con una carta y la banca está débil. Es el mejor momento para doblar.')],
  [tx('Te salen dos dieces y la banca enseña un 6. ¿Qué haces?'), [tx('Separar'), tx('Plantarte')], 1, tx('Ya tienes 20. Separar rompe una mano que gana casi siempre.')],
  [tx('Al doblar, ¿cuántas cartas más recibes?'), [tx('Una'), tx('Las que quieras')], 0, tx('Doblas la apuesta a cambio de recibir una sola carta.')],
  [tx('Han salido cinco manos seguidas perdedoras. ¿Es más probable ganar la siguiente?'), [tx('Sí'), tx('No')], 1, tx('Las cartas no recuerdan lo que te ha pasado. Subir la apuesta para recuperar solo aumenta lo que arriesgas.')],
  [tx('Si siempre haces la mejor jugada, ¿quién gana a la larga?'), [tx('Tú'), tx('La banca, por poco')], 1, tx('Con las reglas de esta mesa pierdes de media unas 0,6 fichas de cada 100 apostadas.')]
];
const STEPS = [
  { t: tx('Apuestas'), me: '', d: '', x: tx('Pones tus fichas antes de ver ninguna carta. Juegas solo contra la banca, no contra los demás.') },
  { t: tx('Reparto'), me: '8h 3c', d: '6d', x: tx('Recibes dos cartas y la banca una. Sumas 11 y la banca enseña un 6, una carta mala para ella.') },
  { t: tx('Decides'), me: '8h 3c Ks', d: '6d', x: tx('Doblas: pones otra apuesta igual y recibes una sola carta. Sale un rey y sumas 21.') },
  { t: tx('Juega la banca'), me: '8h 3c Ks', d: '6d 10c 9s', x: tx('Con 16 está obligada a pedir. Sale un 9, suma 25 y se pasa.') },
  { t: tx('Cobras'), me: '8h 3c Ks', d: '6d 10c 9s', x: tx('Ganas el doble de tu apuesta inicial porque doblaste. Si hubierais empatado, recuperarías tus fichas.'), end: true }
];
const SIGN = { hit: '+', stand: '=', double: '×2', split: '÷' };
const LABEL = v => v === 11 ? 'A' : String(v), CARD = v => v === 11 ? 48 : (v - 2) * 4;
const UPS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

export default function blackjack({ $, esc, nf, pct, signed, plural, card, cards, post, toast, setLocal, table, quiz, avatar, chatRow }) {
  const per100 = ev => signed(Math.round(ev * 100));
  const evList = opts => `<ul class="evs">${opts.map((o, i) => `<li class="${i ? '' : 'best'}"><span>${MOVES[o.move]}</span><b>${per100(o.ev)}</b></li>`).join('')}</ul>`;
  const why = (h, d) => {
    const { total: t, soft } = total(h), up = value(d), bust = dealerOdds(up).bust;
    const mine = soft ? 0 : UPS.reduce((s, v) => s + (t + (v === 11 ? 1 : v) > 21 ? v === 10 ? 4 / 13 : 1 / 13 : 0), 0);
    return tx`La banca se pasa el ${pct(bust)} de las veces.${mine ? tx` Si pides, tú te pasas el ${pct(mine)}.` : tx(' Si pides una carta, no te puedes pasar.')}`;
  };

  // ---------- entrenador ----------
  let spot = null;
  function newSpot() {
    for (;;) {
      const d = deckWithout([]); for (let i = 0; i < 3; i++) { const j = i + Math.floor(Math.random() * (52 - i)); [d[i], d[j]] = [d[j], d[i]]; }
      const h = [d[0], d[1]], t = total(h).total; if (t === 21 || t >= 19 && !canPair(h) || t < 8 && Math.random() < .7) continue;
      return { h, d: d[2], opts: evaluate(h, d[2]), a: null };
    }
  }
  function spotHTML() {
    const s = spot ||= newSpot(), best = s.opts[0], mine = s.a && s.opts.find(o => o.move === s.a), ok = mine && best.ev - mine.ev < .002;
    return tx`<div class="spot"><h2>¿Qué haces?</h2><div class="spot-cards"><div><span>Banca</span><div class="cs">${card(s.d)}${card(null, 'ghost')}</div></div><div><span>Tú, ${describeTotal(s.h)}</span><div class="cs">${cards(s.h)}</div></div></div>
      ${s.a ? tx`<div class="spot-a" role="status"><p><b>${ok ? tx('Correcto.') : tx`Mejor ${MOVES[best.move].toLowerCase()}.`}</b> ${why(s.h, s.d)}</p><p>Resultado medio por cada 100 fichas:</p>${evList(s.opts)}<button class="btn" data-do="bj-next">Otra mano</button></div>`
        : `<div class="row">${['hit', 'stand', 'double', 'split'].filter(m => s.opts.some(o => o.move === m)).map((m, i) => `<button class="btn ${i ? 'quiet' : ''}" data-do="bj-spot" data-v="${m}">${MOVES[m]}</button>`).join('')}</div>`}</div>`;
  }
  const paintSpot = () => { const b = $('#bjspot'); if (b) { b.innerHTML = spotHTML(); b.querySelector('.btn')?.focus({ preventScroll: true }); } };

  // ---------- reglas ----------
  function strategy(title, rows) {
    return tx`<h3>${title}</h3><div class="strat-w"><table class="strat"><thead><tr><th scope="col">Tú</th>${UPS.map(u => `<th scope="col">${LABEL(u)}</th>`).join('')}</tr></thead><tbody>${rows.map(([n, a, b]) => `<tr><th scope="row">${n}</th>${UPS.map(u => { const m = evaluate([CARD(a), CARD(b)], CARD(u))[0].move; return `<td class="m-${m}" aria-label="${MOVES[m]}">${SIGN[m]}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  function rules(el) {
    let k = 0;
    el.innerHTML = tx`<section class="walk"><div class="felt" id="wk"></div></section>
      <section class="two-col"><div><h2>Cuánto vale cada carta</h2><dl class="terms one"><div><dt>Del 2 al 10</dt><dd>Lo que marca la carta.</dd></div><div><dt>J, Q y K</dt><dd>10 cada una.</dd></div><div><dt>As</dt><dd>1 u 11, lo que más te convenga.</dd></div></dl></div>
      <div><h2>Qué puedes hacer</h2><dl class="terms one"><div><dt>Pedir</dt><dd>Otra carta. Si pasas de 21, pierdes al momento.</dd></div><div><dt>Plantarte</dt><dd>Te quedas con lo que tienes.</dd></div><div><dt>Doblar</dt><dd>Doblas la apuesta y recibes una sola carta más. Solo con tus dos primeras.</dd></div><div><dt>Separar</dt><dd>Con dos cartas del mismo valor, haces dos manos con una apuesta en cada una.</dd></div></dl></div></section>
      <section><h2>La mejor jugada en cada caso</h2><p class="lead">Busca tu mano a la izquierda y la carta de la banca arriba. Calculada por la app para las reglas de esta mesa.</p><p class="legend">${Object.entries(SIGN).map(([m, s]) => `<span><b class="m-${m}">${s}</b> ${MOVES[m]}</span>`).join('')}</p>
      <div class="strats"><div>${strategy(tx('Sin as'), [['8', 5, 3], ['9', 5, 4], ['10', 6, 4], ['11', 6, 5], ['12', 10, 2], ['13', 10, 3], ['14', 10, 4], ['15', 10, 5], ['16', 10, 6], ['17', 10, 7]])}<p class="note">Con 7 o menos, pide siempre. Con 18 o más, plántate.</p></div>
      <div>${strategy(tx('Con un as'), [2, 3, 4, 5, 6, 7, 8].map(v => [tx('A ') + v, 11, v]))}<p class="note">Con as y 9, plántate.</p></div><div>${strategy(tx('Dos iguales'), [2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(v => [LABEL(v) + ' ' + LABEL(v), v, v]))}</div></div></section>
      <section class="two-col"><div><h2>Reglas de esta mesa</h2><ul class="dots"><li>Se juega con seis barajas.</li><li>El blackjack paga 3 a 2.</li><li>La banca pide hasta 16 y se planta con 17 o más.</li><li>La banca recibe su segunda carta cuando todos han jugado. Si tiene blackjack, pierdes también lo doblado o separado.</li><li>Puedes separar hasta tener cuatro manos. Los ases separados reciben una sola carta.</li><li>No hay seguro ni rendición.</li></ul><p class="note">Cada casino puede cambiar detalles. Pregunta al crupier antes de jugar.</p></div>
      <div><h2>¿Se puede ganar?</h2><p>A corto plazo, sí. A la larga gana la banca: con la mejor jugada siempre, pierdes de media unas 0,6 fichas de cada 100 apostadas. Jugando a ojo, bastantes más.</p><div class="row next"><button class="btn" data-do="practice" data-g="blackjack">Jugar contra la banca</button><a class="btn quiet" href="#/aprender/blackjack/entrenar">Hacer ejercicios</a></div></div></section>`;
    const paint = () => {
      const s = STEPS[k], me = s.me ? parse(s.me) : [], d = s.d ? parse(s.d) : [], ghost = n => card(null, 'ghost').repeat(Math.max(0, n));
      $('#wk').innerHTML = tx`<div class="walk-t"><h2>Una mano, paso a paso</h2><h3>${k + 1}. ${s.t}</h3><p aria-live="polite">${s.x}</p><div class="row"><button class="btn quiet" data-do="step" data-v="-1" ${k ? '' : 'disabled'}>Anterior</button><button class="btn" data-do="step" data-v="1">${k === STEPS.length - 1 ? tx('Volver a empezar') : tx('Siguiente')}</button></div></div>
        <div class="walk-b"><div class="who-row"><div class="cs">${cards(d)}${ghost(3 - d.length)}</div><span>Banca<small>${d.length ? describeTotal(d, 'se pasa') : ''}</small></span></div><div class="who-row ${s.end ? 'win' : ''}"><div class="cs">${cards(me)}${ghost(3 - me.length)}</div><span>Tú<small>${me.length ? describeTotal(me) : ''}</small></span></div></div>`;
    };
    paint(); setLocal({ step(b) { const v = b.dataset.v; k = (k + Number(v)) % STEPS.length; paint(); ($(`#wk [data-v="${v}"]:not(:disabled)`) || $('#wk [data-v="1"]')).focus({ preventScroll: true }); } });
  }

  // ---------- calculadora ----------
  function calc(el) {
    let h = [10, 6], d = 10; const btn = (v, on, k) => `<button class="pick" data-do="${k}" data-v="${v}" aria-pressed="${on}"><b>${LABEL(v)}</b></button>`;
    el.innerHTML = tx('<div class="split calc"><section class="panel" id="bc"></section><section class="felt" id="br"></section></div>');
    const paint = () => {
      const c = h.map(CARD), t = total(c);
      $('#bc').innerHTML = tx`<h2>Tus cartas</h2><p>Toca para añadir. El 10 vale también para J, Q y K.</p><div class="vals">${[11, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(v => btn(v, false, 'bc-add')).join('')}</div><p><b>${h.length ? h.map(LABEL).join(' + ') : tx('Ninguna')}</b></p><div class="row"><button class="btn small quiet" data-do="bc-undo" ${h.length ? '' : 'disabled'}>Quitar la última</button><button class="btn small quiet" data-do="bc-clear" ${h.length ? '' : 'disabled'}>Borrar todas</button></div><h2>Carta de la banca</h2><div class="vals">${[11, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(v => btn(v, v === d, 'bc-d')).join('')}</div>`;
      if (h.length < 2) $('#br').innerHTML = tx('<h2>Mejor jugada</h2><p>Elige al menos dos cartas.</p>');
      else if (t.total >= 21) $('#br').innerHTML = tx`<h2>${isBlackjack(c) ? tx('Blackjack') : t.total === 21 ? tx('Tienes 21') : tx('Te has pasado')}</h2><p>No hay nada que decidir.</p>`;
      else { const o = evaluate(c, CARD(d)); $('#br').innerHTML = tx`<div role="status"><h2>Mejor jugada, con ${describeTotal(c)}</h2><p class="huge">${MOVES[o[0].move]}</p><p>${why(c, CARD(d))}</p></div><p>Resultado medio por cada 100 fichas:</p>${evList(o)}`; }
    };
    const re = (f, sel) => b => { f(b); paint(); (b && $(sel || `[data-do="${b.dataset.do}"][data-v="${b.dataset.v}"]`) || $('.vals .pick'))?.focus(); };
    paint(); setLocal({ 'bc-add': re(b => { if (h.length >= 8 || total(h.map(CARD)).total >= 21) return toast(tx('Ya no se pueden añadir más cartas')); h.push(+b.dataset.v); }), 'bc-d': re(b => { d = +b.dataset.v; }), 'bc-undo': re(() => h.pop(), '[data-do="bc-undo"]:not(:disabled)'), 'bc-clear': re(() => { h = []; }) });
  }

  // ---------- mesa ----------
  const badge = h => { const t = describeTotal(h.cards, 'se pasa'); return `<span class="tot ${/Gana|Blackjack/.test(h.result) ? 'w' : ''}">${h.result ? `${h.result === 'Blackjack' || h.result === 'Se pasa' ? '' : total(h.cards).total + ', '}${h.result === 'Blackjack' || h.result === 'Se pasa' ? tr(h.result) : tr(h.result).toLowerCase()}` : t}</span>`; };
  const handHTML = (h, on, cls, seen) => `<div class="bh ${on ? 'on' : ''}"><div class="cs">${h.cards.map((c, i) => card(c, `${cls} ${i >= seen ? 'new' : ''}`)).join('')}</div><div class="tb">${h.cards.length ? badge(h) : ''}<span class="bet">${nf(h.bet)}</span></div></div>`;
  function show(t) {
    const T = table(), me = t.seats[t.you], fresh = T.hand !== t.handNo, seen = T.seen && !fresh ? T.seen : {}; T.t = t; T.hand = t.handNo;
    $('#t-name').textContent = t.name; if (t.size === 1) $('[data-do=copy]').style.visibility = 'hidden';
    const oval = $('#oval'); oval.className = 'bjt' + (t.size === 1 ? ' solo' : ''); T.seen = { d: t.dealer.length };
    const plate = (s, i) => `<div class="pl">${avatar(s, i, i === t.toAct || t.street === 'betting' && i === t.you && !s.inHand ? t.turnMs : 0)}<div class="plate"><b>${esc(s.name)}${s.bot ? tx(' <small>bot</small>') : ''}</b><span>${nf(s.stack)}</span></div></div>`;
    const hands = (s, i, cls) => s.hands.map((h, k) => { const id = i + '-' + k, was = seen[id] ?? 0; T.seen[id] = h.cards.length; return handHTML(h, i === t.toAct && k === t.hand && s.hands.length > 1, cls, was); }).join('');
    const note = s => s.away ? tx('Ausente') : t.street === 'betting' && !s.inHand ? tx('Pensando la apuesta') : s.last;
    oval.innerHTML = tx`<div class="dealer"><p>Banca${t.dealer.length ? ` <b class="tot">${describeTotal(t.dealer, 'se pasa')}</b>` : ''}</p><div class="cs">${t.dealer.map((c, i) => card(c, i >= (seen.d ?? 0) ? 'new' : '')).join('')}${card(null, 'ghost').repeat(Math.max(0, 2 - t.dealer.length))}</div></div><div class="pays"><p><b>BLACK JACK</b><strong>PAGA 3 a 2</strong><span>La banca pide carta con 16 y se planta con 17</span></p><img src="arte/cm.png" alt="Casino Menorca" width="360" height="382"></div>
      ${t.size > 1 ? `<div class="others">${t.seats.map((s, i) => i === t.you ? '' : !s ? `<div class="bs free ${t.you < 0 ? '' : 'spare'}">${t.you < 0 ? tx('<button class="btn small quiet" data-do="sit">Sentarse</button>') : tx('Libre')}</div>` : `<div class="bs ${i === t.toAct ? 'turn' : ''}"><div class="bhs">${hands(s, i, 'sm')}</div>${plate(s, i)}<p class="last">${esc(tr(note(s)))}</p></div>`).join('')}</div>` : ''}
      ${me ? `<div class="bs mine ${t.toAct === t.you ? 'turn' : ''}"><div class="bhs">${hands(me, t.you, me.hands.length > 2 ? 'sm' : '') || `<div class="cs">${card(null, 'ghost').repeat(2)}</div>`}</div>${plate(me, t.you)}</div>` : ''}`;
    $('#log').innerHTML = t.log.slice().reverse().map(l => `<li>${esc(tr(l))}</li>`).join('');
    $('#chat').innerHTML = t.chat.map(chatRow).join('') || tx('<p class="meta">Aún no hay mensajes.</p>'); $('#chat').scrollTop = 1e6;

    const betting = t.street === 'betting' && me && !me.inHand && !me.away && me.stack >= t.minBet, L = t.legal, cur = L && me.hands[t.hand];
    if (fresh) T.fb = '';
    const key = betting ? 'bet' + t.handNo : cur ? ['p', t.handNo, t.hand, cur.cards.length, me.hands.length].join() : ['x', t.you, me?.away, me && me.stack < t.minBet && !me.inHand, me && me.stack < t.minBet && t.street === 'done'].join();
    if (key !== T.ctl) {
      T.ctl = key; T.hint = false; const c = $('#ctl');
      if (betting) {
        const max = Math.min(t.maxBet, Math.floor(me.stack / t.minBet) * t.minBet); T.bet = Math.min(max, T.bet || t.minBet * 2);
        const draw = () => { $('#bb').textContent = tx`Apostar ${nf(T.bet)}`; };
        c.innerHTML = tx`<div class="acts"><button class="btn big" data-do="bj-bet" id="bb"></button></div><div class="raise chips"><button class="chip" data-do="bj-chip" data-v="min">Mínima</button>${[1, 5, 10].map(n => `<button class="chip" data-do="bj-chip" data-v="${n * t.minBet}">+${n * t.minBet}</button>`).join('')}</div>`;
        T.chip = v => { T.bet = v === 'min' ? t.minBet : Math.min(max, T.bet + Number(v)); draw(); }; draw();
      } else if (cur) c.innerHTML = tx`<div class="acts four"><button class="btn" data-do="bj-act" data-v="hit">Pedir</button><button class="btn" data-do="bj-act" data-v="stand">Plantarse</button>${L.canDouble ? tx('<button class="btn quiet" data-do="bj-act" data-v="double">Doblar</button>') : ''}${L.canSplit ? tx('<button class="btn quiet" data-do="bj-act" data-v="split">Separar</button>') : ''}</div>${t.coach ? tx('<button class="chip" data-do="bj-hint">Ver la mejor jugada</button>') : ''}`;
      else c.innerHTML = !me ? `<div class="acts">${t.seats.includes(null) ? tx('<button class="btn" data-do="sit">Sentarse a jugar</button>') : tx('<p>Mesa llena. Puedes mirar la partida.</p>')}</div>` : me.away ? tx('<div class="acts"><button class="btn" data-do="back">Volver a la partida</button></div>') : me.stack < t.minBet && (!me.inHand || t.street === 'done') ? tx`<div class="acts"><button class="btn" data-do="rebuy">Recargar ${nf(t.buyIn)} fichas ficticias</button></div>` : '';
    }
    paintInfo();
  }
  function paintInfo() {
    const T = table(), t = T.t, me = t.seats[t.you], L = t.legal, cur = L && me.hands[t.hand], opts = cur && t.coach && evaluate(cur.cards, t.dealer[0], L);
    const who = t.toAct >= 0 ? t.seats[t.toAct] : null;
    const msg = t.street === 'betting' ? me && !me.inHand && !me.away ? tx('Haz tu apuesta') : tx('Los demás están apostando') : t.street === 'dealer' ? tx('Juega la banca') : t.street === 'waiting' ? me?.away ? tx('Estás ausente') : tx('Esperando jugadores')
      : t.street === 'done' ? `${tr(t.result.text)}. ${me?.inHand ? me.net > 0 ? tx`Ganas ${nf(me.net)}.` : me.net < 0 ? tx`Pierdes ${nf(-me.net)}.` : tx('Recuperas tu apuesta.') : ''}` : cur ? me.hands.length > 1 ? tx`Te toca, mano ${t.hand + 1} de ${me.hands.length}` : tx('Te toca') : tx`Juega ${who?.name}`;
    $('#t-msg').innerHTML = `${esc(msg)}${T.hint && opts ? tx`<span class="tip">Mejor ${MOVES[opts[0].move].toLowerCase()}</span>` : T.fb && t.coach ? `<span class="tip">${T.fb}</span>` : ''}`;
    const co = $('#coach'); co.hidden = !t.coach || !me; if (co.hidden) return;
    co.innerHTML = tx`<h2>Consejo</h2>${cur ? tx`<p class="hn">Tienes ${describeTotal(cur.cards)}</p><p>${why(cur.cards, t.dealer[0])}</p>${T.hint ? tx`<p class="say">Mejor ${MOVES[opts[0].move].toLowerCase()}</p><p class="note">Resultado medio por cada 100 fichas:</p>${evList(opts)}` : tx('<p class="note">Decide tú primero. Si dudas, mira la mejor jugada.</p>')}`
      : T.last ? tx`<p class="say">${T.last.text}</p><p class="note">Tu última decisión, con ${T.last.with}. Resultado medio por cada 100 fichas:</p>${evList(T.last.opts)}` : tx('<p>Tras cada decisión verás aquí si era la mejor.</p>')}`;
  }
  const actions = {
    'bj-spot'(b) { spot.a = b.dataset.v; quiz(spot.opts[0].ev - spot.opts.find(o => o.move === spot.a).ev < .002, 'blackjack'); paintSpot(); },
    'bj-next'() { spot = newSpot(); paintSpot(); },
    'bj-chip': b => table().chip(b.dataset.v),
    'bj-hint'(b) { table().hint = true; b.remove(); paintInfo(); $('#ctl .btn')?.focus(); },
    async 'bj-bet'() { const T = table(), c = $('#ctl'); c.inert = true; try { await post('act', { code: T.code, hand: T.t.handNo, type: 'bet', amount: T.bet }); } finally { c.inert = false; } },
    async 'bj-act'(b) {
      const T = table(), t = T.t, h = t.legal && t.seats[t.you].hands[t.hand]; if (!h) return; const m = b.dataset.v, opts = evaluate(h.cards, t.dealer[0], t.legal), ok = opts[0].ev - opts.find(o => o.move === m).ev < .002, c = $('#ctl');
      const was = [T.last, T.fb]; T.last = { opts, with: describeTotal(h.cards), text: ok ? tx`Bien: ${MOVES[m].toLowerCase()}` : tx`Era mejor ${MOVES[opts[0].move].toLowerCase()}` }; T.fb = T.last.text;
      c.inert = true; try { await post('act', { code: T.code, hand: t.handNo, type: m }); } catch (e) { [T.last, T.fb] = was; throw e; } finally { c.inert = false; }
    }
  };
  const statTiles = m => [[tx('Manos jugadas'), nf(m.hands)], [tx('Manos ganadas'), m.hands ? pct(m.won / m.hands) : '–'], [tx('Balance de fichas'), signed(m.net)], [tx('Aciertos en ejercicios'), m.quiz ? tx`${m.quizOk} de ${m.quiz}` : '–'],
    [tx('Mejor jugada elegida'), m.moves ? pct(m.movesOk / m.moves) : '–'], [tx('Empates'), nf(m.push)], [tx('Blackjacks'), nf(m.blackjacks)], [tx('Mayor ganancia'), nf(m.best)]];
  const replay = h => tx`<div class="replay"><div class="cs">${cards(h.dealer, 'mini')}<span>Banca, ${describeTotal(h.dealer, 'se pasa')}</span></div><ul>${h.players.map(p => p.hands.map(x => `<li>${cards(x.cards, 'mini')} <span>${esc(p.name)}, ${total(x.cards).total}. ${esc(tr(x.result))}</span></li>`).join('')).join('')}</ul></div>`;
  return { rules, calc, spotHTML, show, actions, statTiles, replay };
}
