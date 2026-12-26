import { parse, deckWithout, score, category, RANKS, SUITS } from './poker.js';
import { payOf, analyse, best, plays, sorted } from './caribe.js';
import { PAYS, nameOf, cardName } from './textos.js';
import { tx, tr, share } from './i18n.js';

export const CAR_QUIZ = [
  [tx('¿Contra quién juegas?'), [tx('Contra los demás jugadores'), tx('Contra la banca')], 1, tx('Cada jugador compara su mano solo con la de la banca. Los demás ni te ganan ni te quitan fichas.')],
  [tx('¿Cuántas cartas puedes cambiar?'), [tx('Ninguna'), tx('Hasta tres'), tx('Las cinco')], 0, tx('Por eso el casino lo llama «Póker sin descarte»: juegas con las cinco cartas que recibes.')],
  [tx('¿Cuántas cartas de la banca ves antes de decidir?'), [tx('Ninguna'), tx('Una'), tx('Dos')], 1, tx('La banca enseña una carta. Las otras cuatro se destapan cuando todos han decidido.')],
  [tx('Tu primera apuesta es de 10. ¿De cuánto es la segunda?'), ['10', '20', tx('La que quieras')], 1, tx('La segunda apuesta es siempre el doble de la primera.')],
  [tx('¿Qué necesita la banca para jugar?'), [tx('Una pareja'), tx('As y rey, o algo mejor'), tx('Cualquier mano')], 1, tx('Si no llega a as y rey, la banca no juega.')],
  [tx('Tienes un trío, has seguido y la banca no juega. ¿Qué cobras?'), [tx('La primera apuesta, y la segunda vuelve'), tx('Las dos apuestas, con premio')], 0, tx('Ganas lo mismo que apostaste en la primera. El premio del trío solo se cobra si la banca juega.')],
  [tx('Apuestas 10 y 20, y ganas con un color a una banca que juega. ¿Cuánto ganas?'), ['30', '100', '110'], 2, tx('Ganas 10 por la primera y 5 veces la segunda: 5 × 20 = 100. En total, 110.')],
  [tx('Tienes una pareja de doses. ¿Qué haces?'), [tx('Seguir'), tx('Retirarte')], 0, tx('Con pareja o algo mejor, seguir sale siempre a cuenta.')],
  [tx('Tienes as y reina, sin pareja. ¿Qué haces?'), [tx('Seguir'), tx('Retirarte')], 1, tx('Con menos de as y rey solo ganas si la banca no juega. No compensa arriesgar el doble.')],
  [tx('¿Sirve de algo hacer un farol?'), [tx('Sí'), tx('No')], 1, tx('La banca no se retira nunca: juega o no juega según sus cartas.')],
  [tx('Si te retiras, ¿qué pierdes?'), [tx('La primera apuesta'), tx('Las dos apuestas')], 0, tx('Al retirarte no llegas a poner la segunda.')],
  [tx('Si siempre decides bien, ¿quién gana a la larga?'), [tx('Tú'), tx('La banca')], 1, tx('Con estos premios pierdes de media unas 5 fichas por cada 100 de primera apuesta.')]
];
const ME = 'Qs Qd 9h 6c 3d', BK = '10d Kh Ac 7s 4h';
const STEPS = [
  { t: tx('Primera apuesta'), n: 0, d: 0, x: tx('Pones tus fichas en el círculo 1ª antes de ver ninguna carta. En este ejemplo, 10.') },
  { t: tx('Reparto'), n: 5, d: 1, x: tx('Recibes cinco cartas y la banca otras cinco, con una a la vista. No se cambia ninguna.') },
  { t: tx('Decides'), n: 5, d: 1, x: tx('Con pareja de reinas sigues: pones 20 en la casilla 2ª, el doble de la primera. Si te retiraras, perderías los 10.') },
  { t: tx('Enseña la banca'), n: 5, d: 5, x: tx('Tiene as y rey, así que juega. Tu pareja de reinas es mejor que su mano.') },
  { t: tx('Cobras'), n: 5, d: 5, x: tx('Ganas 10 por la primera y 20 por la segunda, porque la pareja paga 1 a 1. Si la banca no llegara a as y rey, solo ganarías los 10 de la primera.'), end: true }
];
const LABEL = { raise: tx('Seguir'), fold: tx('Retirarse') }, low = s => s[0].toLowerCase() + s.slice(1);
const FREQ = ['0,0002 %', '0,001 %', '0,02 %', '0,14 %', '0,20 %', '0,39 %', '2,1 %', '4,8 %', '49 %'].map(share);

export default function caribe({ $, esc, nf, pct, signed, card, cards, post, toast, setLocal, table, quiz, avatar, chatRow }) {
  const back = (n, cls = '') => card(null, cls).repeat(n), ghost = n => card(null, 'ghost').repeat(Math.max(0, n));
  const evs = (hand, up) => { const a = analyse(hand, up); return [{ m: 'raise', ev: a.ev }, { m: 'fold', ev: -1 }].sort((x, y) => y.ev - x.ev); };
  const evList = o => `<ul class="evs">${o.map((x, i) => `<li class="${i ? '' : 'best'}"><span>${LABEL[x.m]}</span><b>${signed(Math.round(x.ev * 100))}</b></li>`).join('')}</ul>`;
  const why = hand => { const s = score(hand); return category(s) > 0 ? tx('Con pareja o algo mejor se sigue siempre.') : plays(s) ? tx('Con as y rey depende de tus otras cartas y de la que enseña la banca.') : tx('Sin llegar a as y rey solo ganas si la banca no juega.'); };
  const chance = (hand, up) => tx`La banca juega el ${pct(analyse(hand, up).plays)} de las veces con esa carta a la vista.`;
  const PER = tx('Resultado medio por cada 100 fichas de primera apuesta:');

  // ---------- entrenador ----------
  let spot = null;
  function newSpot() {
    const want = Math.floor(Math.random() * 4);
    for (;;) {
      const d = deckWithout([]); for (let i = 0; i < 6; i++) { const j = i + Math.floor(Math.random() * (52 - i)); [d[i], d[j]] = [d[j], d[i]]; }
      const h = sorted(d.slice(0, 5)), s = score(h), k = category(s);
      if ([k === 1 && h[0] >> 2 < 6, k === 0 && plays(s), k === 0 && !plays(s) && h[0] >> 2 > 10, k > 0][want]) return { h, d: d[5], a: null };
    }
  }
  function spotHTML() {
    const s = spot ||= newSpot(), b = best(s.h, s.d);
    return tx`<div class="spot"><h2>¿Sigues o te retiras?</h2><div class="spot-cards"><div><span>Banca</span><div class="cs c5">${card(s.d)}${back(4)}</div></div><div><span>Tú, ${low(nameOf(s.h))}</span><div class="cs c5">${cards(s.h)}</div></div></div>
      ${s.a ? tx`<div class="spot-a" role="status"><p><b>${s.a === b ? tx('Correcto.') : tx`Mejor ${LABEL[b].toLowerCase()}.`}</b> ${why(s.h)} ${chance(s.h, s.d)}</p><p>${PER}</p>${evList(evs(s.h, s.d))}<button class="btn" data-do="car-next">Otra mano</button></div>`
        : tx`<p class="spot-q">Has apostado <b>10</b>. Seguir cuesta <b>20</b> más.</p><div class="row"><button class="btn" data-do="car-spot" data-v="raise">Seguir con 20</button><button class="btn quiet" data-do="car-spot" data-v="fold">Retirarse</button></div>`}</div>`;
  }
  const paintSpot = () => { const b = $('#carspot'); if (b) { b.innerHTML = spotHTML(); b.querySelector('.btn')?.focus({ preventScroll: true }); } };

  // ---------- reglas ----------
  const payTable = tx`<table class="paytab"><thead><tr><th scope="col">Tu mano</th><th scope="col">Paga la 2ª</th><th scope="col">Sale el</th></tr></thead><tbody>${PAYS.map(([n, m], i) => tx`<tr><th scope="row">${n}</th><td>${m} a 1</td><td>${FREQ[i]}</td></tr>`).join('')}</tbody></table>`;
  function rules(el) {
    let k = 0;
    el.innerHTML = tx`<p class="lead">En la mesa del casino se llama «Póker sin descarte». Juegas cinco cartas contra la banca, sin cambiar ninguna.</p><section class="walk"><div class="felt" id="wk"></div></section>
      <section class="two-col"><div><h2>Qué paga cada mano</h2>${payTable}<p class="note">Son los premios del Catálogo de juegos de las Illes Balears. En la sala, mira siempre el cartel de la mesa.</p></div>
      <div><h2>Cuándo juega la banca</h2><p>Solo con <b>as y rey, o algo mejor</b>. Ocurre unas 56 de cada 100 manos.</p><dl class="terms one"><div><dt>No juega</dt><dd>Ganas la primera apuesta, 1 a 1. La segunda vuelve a ti, aunque tengas una mano enorme.</dd></div><div><dt>Juega y ganas</dt><dd>La primera paga 1 a 1 y la segunda, lo que marca la tabla.</dd></div><div><dt>Juega y empatáis</dt><dd>Recuperas las dos.</dd></div><div><dt>Juega y pierdes</dt><dd>Pierdes las dos.</dd></div></dl></div></section>
      <section class="two-col"><div><h2>La mejor decisión</h2><dl class="terms one"><div><dt>Pareja o algo mejor</dt><dd>Sigue siempre, también con pareja de doses.</dd></div><div><dt>As y rey</dt><dd>Sigue si tus otras tres cartas son al menos J, 8 y 3. Es una regla sencilla que casi siempre acierta.</dd></div><div><dt>Menos de as y rey</dt><dd>Retírate siempre. No se puede hacer un farol a la banca.</dd></div></dl></div>
      <div><h2>¿Se puede ganar?</h2><p>A corto plazo, sí. A la larga gana la banca: decidiendo bien, pierdes de media unas 5 fichas por cada 100 de primera apuesta.</p><p>El reglamento permite una apuesta aparte, el seguro, que paga 100 por un full, 300 por un póker, 1.000 por una escalera de color y 2.000 por una escalera real. Cuesta como mucho la mitad del mínimo de la mesa. En esta app no está.</p><div class="row next"><button class="btn" data-do="practice" data-g="caribe">Jugar contra la banca</button><a class="btn quiet" href="#/aprender/caribe/entrenar">Hacer ejercicios</a></div></div></section>`;
    const me = parse(ME), d = parse(BK);
    const paint = () => {
      const s = STEPS[k];
      $('#wk').innerHTML = tx`<div class="walk-t"><h2>Una mano, paso a paso</h2><h3>${k + 1}. ${s.t}</h3><p aria-live="polite">${s.x}</p><div class="row"><button class="btn quiet" data-do="step" data-v="-1" ${k ? '' : 'disabled'}>Anterior</button><button class="btn" data-do="step" data-v="1">${k === STEPS.length - 1 ? tx('Volver a empezar') : tx('Siguiente')}</button></div></div>
        <div class="walk-b"><div class="who-row"><div class="cs c5">${s.d ? cards(d.slice(0, s.d)) + back(5 - s.d) : ghost(5)}</div><span>Banca<small>${s.d === 5 ? nameOf(d) : ''}</small></span></div><div class="who-row ${s.end ? 'win' : ''}"><div class="cs c5">${s.n ? cards(me) : ghost(5)}</div><span>Tú<small>${s.n ? nameOf(me) : ''}</small></span></div></div>`;
    };
    paint(); setLocal({ step(b) { const v = b.dataset.v; k = (k + Number(v)) % STEPS.length; paint(); ($(`#wk [data-v="${v}"]:not(:disabled)`) || $('#wk [data-v="1"]')).focus({ preventScroll: true }); } });
  }

  // ---------- calculadora ----------
  function calc(el) {
    let hand = parse('As Kh Jd 8c 3s'), up = parse('9s')[0];
    el.innerHTML = tx('<div class="split calc"><section class="panel"><h2>Toca tus cinco cartas y luego la de la banca</h2><div class="deck" id="deck"></div></section><section class="felt" id="cr"></section></div>');
    const paint = () => {
      const used = [...hand, up], ready = hand.length === 5 && up !== null;
      $('#deck').innerHTML = [0, 1, 2, 3].map(s => `<div>${RANKS.map((_, r) => 12 - r).map(r => { const c = r * 4 + s; return `<button class="pick s${s}" data-do="car-pick" data-c="${c}" aria-pressed="${used.includes(c)}" aria-label="${cardName(c)}"><b>${RANKS[r]}</b>${SUITS[s]}\uFE0E</button>`; }).join('')}</div>`).join('');
      $('#cr').innerHTML = tx`<div class="spot-cards"><div><span>Tú</span><div class="cs c5">${cards(hand)}${ghost(5 - hand.length)}</div></div><div><span>Banca</span><div class="cs">${up === null ? ghost(1) : card(up)}</div></div></div>${ready ? `<div role="status"><h2>${nameOf(hand)}</h2><p class="huge">${LABEL[best(hand, up)]}</p><p>${why(hand)} ${chance(hand, up)}</p></div><p>${PER}</p>${evList(evs(hand, up))}` : `<p class="huge">–</p><p>${hand.length < 5 ? tx`Te faltan ${5 - hand.length} cartas.` : tx('Falta la carta de la banca.')}</p>`}<button class="btn quiet" data-do="car-clear">Borrar cartas</button>`;
    };
    paint(); setLocal({ 'car-pick'(b) { const c = +b.dataset.c; if (hand.includes(c)) hand = hand.filter(x => x !== c); else if (up === c) up = null; else if (hand.length < 5) hand.push(c); else if (up === null) up = c; else return toast(tx('Ya están todas. Toca una para quitarla')); paint(); $(`[data-c="${c}"]`).focus(); }, 'car-clear'() { hand = []; up = null; paint(); $('#deck .pick').focus(); } });
  }

  // ---------- mesa ----------
  const spots = s => s.ante ? `<div class="tb spots"><span class="b1"><small>1ª</small>${nf(s.ante)}</span><span class="b2 ${s.raise ? '' : 'no'}"><small>2ª</small>${s.raise ? nf(s.raise) : ''}</span></div>` : '';
  function show(t) {
    const T = table(), me = t.seats[t.you], fresh = T.hand !== t.handNo, was = !fresh && T.seen || {}; T.t = t; T.hand = t.handNo; if (fresh) { T.last = null; T.hint = false; }
    $('#t-name').textContent = t.name; if (t.size === 1) $('[data-do=copy]').style.visibility = 'hidden';
    const oval = $('#oval'), dealt = t.dealer.length; oval.className = 'bjt car' + (t.size === 1 ? ' solo' : ''); T.seen = { d: dealt, me: me?.count };
    const plate = (s, i) => `<div class="pl">${avatar(s, i, i === t.toAct || t.street === 'betting' && i === t.you && !s.inHand ? t.turnMs : 0)}<div class="plate"><b>${esc(s.name)}${s.bot ? tx(' <small>bot</small>') : ''}</b><span>${nf(s.stack)}</span></div></div>`;
    const note = s => s.away ? tx('Ausente') : t.street === 'betting' && !s.inHand ? tx('Pensando la apuesta') : s.last;
    const name = s => s.cards?.length ? `<span class="tot ${s.net > 0 && t.street === 'done' ? 'w' : ''}">${nameOf(s.cards)}</span>` : '';
    oval.innerHTML = tx`<div class="dealer"><p>Banca${dealt === 5 ? ` <b class="tot">${plays(score(t.dealer)) ? nameOf(t.dealer) : tx('No juega')}</b>` : ''}</p><div class="cs c5">${t.dealer.map((c, i) => card(c, i >= (was.d ?? 0) ? 'new' : '')).join('')}${dealt === 1 ? back(4) : ''}${dealt ? '' : ghost(5)}</div></div>
      <div class="pays"><p><b>POKER</b><span>La banca solo juega con as + rey o superior</span></p><img src="arte/cm.png" alt="Casino Menorca" width="360" height="382"></div>
      ${t.size > 1 ? `<div class="others">${t.seats.map((s, i) => i === t.you ? '' : !s ? `<div class="bs free ${t.you < 0 ? '' : 'spare'}">${t.you < 0 ? tx('<button class="btn small quiet" data-do="sit">Sentarse</button>') : tx('Libre')}</div>` : `<div class="bs ${i === t.toAct ? 'turn' : ''} ${s.folded ? 'gone' : ''}"><div class="cs fan5">${s.cards ? cards(s.cards, 'sm') : s.inHand && s.count && !s.folded ? back(5, 'sm') : ''}</div>${name(s)}${spots(s)}${plate(s, i)}<p class="last">${esc(tr(note(s)))}</p></div>`).join('')}</div>` : ''}
      ${me ? `<div class="bs mine ${t.toAct === t.you ? 'turn' : ''} ${me.folded ? 'gone' : ''}"><div class="cs c5">${me.cards?.length ? cards(me.cards, was.me ? '' : 'new') : ghost(5)}</div><div class="tb">${name(me)}${spots(me)}</div>${plate(me, t.you)}</div>` : ''}`;
    $('#log').innerHTML = t.log.slice().reverse().map(l => `<li>${esc(tr(l))}</li>`).join('');
    $('#chat').innerHTML = t.chat.map(chatRow).join('') || tx('<p class="meta">Aún no hay mensajes.</p>'); $('#chat').scrollTop = 1e6;

    const poor = me && me.stack < t.minBet * 3, betting = t.street === 'betting' && me && !me.inHand && !me.away && !poor, L = t.legal;
    const key = betting ? 'bet' + t.handNo : L ? 'p' + t.handNo : ['x', t.you, me?.away, poor && (!me.inHand || t.street === 'done')].join();
    if (key !== T.ctl) {
      T.ctl = key; const c = $('#ctl');
      if (betting) {
        const max = Math.min(t.maxBet, Math.floor(me.stack / 3 / t.minBet) * t.minBet); T.bet = Math.min(max, T.bet || t.minBet * 2);
        const draw = () => { $('#bb').textContent = tx`Primera apuesta: ${nf(T.bet)}`; };
        c.innerHTML = tx`<div class="acts"><button class="btn big" data-do="bj-bet" id="bb"></button></div><div class="raise chips"><button class="chip" data-do="bj-chip" data-v="min">Mínima</button>${[1, 5, 10].map(n => `<button class="chip" data-do="bj-chip" data-v="${n * t.minBet}">+${n * t.minBet}</button>`).join('')}</div>`;
        T.chip = v => { T.bet = v === 'min' ? t.minBet : Math.min(max, T.bet + Number(v)); draw(); }; draw();
      } else if (L) c.innerHTML = tx`<div class="acts"><button class="btn quiet" data-do="car-act" data-v="fold">Retirarse</button><button class="btn" data-do="car-act" data-v="raise">Seguir con ${nf(L.raise)}</button></div>${t.coach ? tx('<button class="chip" data-do="car-hint">Ver la mejor decisión</button>') : ''}`;
      else c.innerHTML = !me ? `<div class="acts">${t.seats.includes(null) ? tx('<button class="btn" data-do="sit">Sentarse a jugar</button>') : tx('<p>Mesa llena. Puedes mirar la partida.</p>')}</div>` : me.away ? tx('<div class="acts"><button class="btn" data-do="back">Volver a la partida</button></div>') : poor && (!me.inHand || t.street === 'done') ? tx`<div class="acts"><button class="btn" data-do="rebuy">Recargar ${nf(t.buyIn)} fichas ficticias</button></div>` : '';
    }
    paintInfo();
  }
  function paintInfo() {
    const T = table(), t = T.t, me = t.seats[t.you], L = t.legal, who = t.toAct >= 0 ? t.seats[t.toAct] : null;
    const msg = t.street === 'betting' ? me && !me.inHand && !me.away ? me.stack < t.minBet * 3 ? tx('Te faltan fichas para las dos apuestas') : tx('Haz tu primera apuesta') : tx('Los demás están apostando') : t.street === 'dealer' ? tx('La banca enseña sus cartas') : t.street === 'waiting' ? me?.away ? tx('Estás ausente') : tx('Esperando jugadores')
      : t.street === 'done' ? `${tr(t.result.text)}. ${me?.inHand ? me.net > 0 ? tx`Ganas ${nf(me.net)}.` : me.net < 0 ? tx`Pierdes ${nf(-me.net)}.` : tx('Recuperas tus apuestas.') : ''}` : L ? tx('Te toca') : tx`Juega ${who?.name}`;
    $('#t-msg').innerHTML = `${esc(msg)}${T.hint && L ? tx`<span class="tip">Mejor ${LABEL[best(me.cards, t.dealer[0])].toLowerCase()}</span>` : T.last && t.coach && !L ? `<span class="tip">${T.last.text}</span>` : ''}`;
    const co = $('#coach'); co.hidden = !t.coach || !me; if (co.hidden) return;
    co.innerHTML = tx`<h2>Consejo</h2>${L ? `<p class="hn">${nameOf(me.cards)}</p>${plays(score(me.cards)) ? tx`<p>Si ganas y la banca juega, tu segunda apuesta paga ${payOf(score(me.cards))} a 1.</p>` : ''}${T.hint ? tx`<p class="say">Mejor ${LABEL[best(me.cards, t.dealer[0])].toLowerCase()}</p><p>${why(me.cards)} ${chance(me.cards, t.dealer[0])}</p><p class="note">${PER}</p>${evList(evs(me.cards, t.dealer[0]))}` : tx('<p class="note">Decide tú primero. Si dudas, mira la mejor decisión.</p>')}`
      : T.last ? `<p class="say">${T.last.text}</p><p>${T.last.why}</p><p class="note">${PER}</p>${evList(T.last.opts)}` : tx('<p>Primero apuestas a ciegas. Después de ver tus cartas decides si pones la segunda apuesta.</p>')}`;
  }
  const actions = {
    'car-spot'(b) { spot.a = b.dataset.v; quiz(spot.a === best(spot.h, spot.d), 'caribe'); paintSpot(); },
    'car-next'() { spot = newSpot(); paintSpot(); },
    'car-hint'(b) { table().hint = true; b.remove(); paintInfo(); $('#ctl .btn')?.focus(); },
    async 'car-act'(b) {
      const T = table(), t = T.t, me = t.seats[t.you], m = b.dataset.v, c = $('#ctl'); if (!t.legal) return;
      const good = best(me.cards, t.dealer[0]), was = T.last; T.last = { opts: evs(me.cards, t.dealer[0]), why: why(me.cards), text: m === good ? tx`Bien: ${m === 'raise' ? 'seguir' : 'retirarte'}` : tx`Era mejor ${LABEL[good].toLowerCase()}` };
      c.inert = true; try { await post('act', { code: T.code, hand: t.handNo, type: m }); } catch (e) { T.last = was; throw e; } finally { c.inert = false; }
    }
  };
  const statTiles = m => [[tx('Manos jugadas'), nf(m.hands)], [tx('Manos ganadas'), m.hands ? pct(m.won / m.hands) : '–'], [tx('Balance de fichas'), signed(m.net)], [tx('Aciertos en ejercicios'), m.quiz ? tx`${m.quizOk} de ${m.quiz}` : '–'],
    [tx('Mejor decisión elegida'), m.moves ? pct(m.movesOk / m.moves) : '–'], [tx('Empates'), nf(m.push)], [tx('Tríos o mejores manos'), nf(m.blackjacks)], [tx('Mayor ganancia'), nf(m.best)]];
  const replay = h => tx`<div class="replay"><div class="cs">${cards(h.dealer, 'mini')}<span>Banca, ${low(nameOf(h.dealer))}</span></div><ul>${h.players.map(p => `<li>${p.cards ? cards(p.cards, 'mini') : back(5, 'mini')} <span>${esc(p.name)}${p.cards ? ', ' + low(nameOf(p.cards)) : ''}. ${esc(tr(p.result))}</span> <b>${signed(p.net)}</b></li>`).join('')}</ul></div>`;
  return { rules, calc, spotHTML, show, actions, statTiles, replay };
}
