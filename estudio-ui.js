import { MANOS, DUELOS } from './manos.js';
import { parse, score, category, deckWithout, HANDS } from './poker.js';
import { GLOSARIO } from './glosario.js';

const R = 'AKQJT98765432', show = c => c === 'T' ? '10' : c, plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const C = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r = r * (n - i) / (i + 1); return r; };
/** Las 169 manos iniciales, con su sitio en la cuadrícula y el orden en que conviene jugarlas. */
export const MANO = MANOS.map(([al, top], k) => {
  const i = Math.floor(k / 13), j = k % 13, hi = Math.min(i, j), lo = Math.max(i, j), gap = lo - hi, pair = i === j, suited = i < j;
  const plus = pair ? 70 : (suited ? 45 : lo > 4 ? -50 : 0) + (gap === 1 ? 45 : gap === 2 ? 25 : gap === 3 ? 8 : 0) + (suited && lo <= 4 ? 20 : 0) - (suited && hi > 1 && lo > 7 && gap > 3 ? 60 : 0);
  return { k, hi: R[hi], lo: R[lo], pair, suited, n: pair ? 6 : suited ? 4 : 12, al: al / 1000, top: top / 1000, id: R[hi] + R[lo] + (pair ? '' : suited ? 's' : 'o'), pts: al + top + plus,
    say: pair ? `Pareja ${show(R[hi])}-${show(R[hi])}` : `${show(R[hi])}-${show(R[lo])} ${suited ? 'del mismo palo' : 'de distinto palo'}` };
});
{ let c = 0; for (const m of MANO.slice().sort((a, b) => b.pts - a.pts)) { c += m.n; m.pct = c / 1326 * 100; } }
export const POS = [['Entre los primeros en hablar', 15], ['Puesto intermedio', 20], ['Justo antes del botón', 28], ['Botón', 42], ['Ciega pequeña', 34]];
/** Combinaciones de dos cartas entre las mejores n de cada 100. */
export function range(n) {
  const out = []; for (const m of MANO) if (m.pct <= n) { const a = 12 - R.indexOf(m.hi), b = 12 - R.indexOf(m.lo); for (let s = 0; s < 4; s++) for (let t = 0; t < 4; t++) if (m.pair ? s < t : m.suited ? s === t : s !== t) out.push([a * 4 + s, b * 4 + t]); }
  return out;
}
/** Parte del bote contra un rival con una de las manos de la lista. */
export function equityVs(hero, board, list, n = 20000) {
  const used = [...hero, ...board], vs = list.filter(c => !c.some(x => used.includes(x))); let s = 0; if (!vs.length) return null;
  const deck = deckWithout(used), need = 5 - board.length;
  for (let i = 0; i < n; i++) {
    const v = vs[Math.floor(Math.random() * vs.length)], b = board.slice();
    while (b.length < 5) { const c = deck[Math.floor(Math.random() * deck.length)]; if (!b.includes(c) && c !== v[0] && c !== v[1]) b.push(c); }
    const x = score([...hero, ...b]), y = score([...v, ...b]); s += x > y ? 1 : x === y ? .5 : 0; if (!need && vs.length === 1) return s;
  }
  return s / n;
}
/** Con qué jugada puedes terminar: exacto con tres o más cartas en la mesa. */
export function finals(hero, board, n = 20000) {
  const deck = deckWithout([...hero, ...board]), f = Array(9).fill(0), add = b => f[category(score([...hero, ...board, ...b]))]++;
  if (board.length === 5) add([]); else if (board.length === 4) deck.forEach(c => add([c])); else if (board.length === 3) for (let i = 0; i < deck.length; i++) for (let j = i + 1; j < deck.length; j++) add([deck[i], deck[j]]);
  else for (let k = 0; k < n; k++) { for (let i = 0; i < 5; i++) { const j = i + Math.floor(Math.random() * (deck.length - i)); [deck[i], deck[j]] = [deck[j], deck[i]]; } add(deck.slice(0, 5)); }
  const t = f.reduce((a, b) => a + b); return f.map(x => x / t);
}
/** Cartas que, si salen ahora, te ponen por delante de una mano concreta. null si ya ganas. */
export function outsVs(hero, rival, board) {
  if (score([...hero, ...board]) > score([...rival, ...board])) return null;
  return deckWithout([...hero, ...rival, ...board]).filter(c => score([...hero, ...board, c]) > score([...rival, ...board, c])).sort((a, b) => b - a);
}
export const hit = (outs, cards) => cards === 2 ? 1 - C(47 - outs, 2) / C(47, 2) : cards === 1 ? outs / 46 : outs / 47;

export default function estudio({ $, esc, nf, pct, cards, setLocal }) {
  const bar = p => `<svg class="dbar" viewBox="0 0 100 1" preserveAspectRatio="none" aria-hidden="true"><rect width="${(p * 100).toFixed(2)}" height="1"/></svg>`;
  const every = p => { const n = 1 / p; return `1 de cada ${n < 10 ? n.toLocaleString('es-ES', { maximumFractionDigits: 1 }) : nf(Math.round(n))}`; };
  const rows = (head, list) => `<table class="paytab"><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${list.map(([n, p]) => `<tr><th scope="row">${n}</th><td>${pct(p, p < .01 ? 2 : 1)}</td><td>${every(p)}</td></tr>`).join('')}</tbody></table>`;

  // ---------- probabilidades ----------
  function odds(el) {
    const F = C(50, 3), T = C(52, 3), H = ['Qué ocurre', 'Probabilidad', 'Cada cuánto'];
    const flop = [['Con pareja, que salga otra carta igual', 1 - C(48, 3) / F], ['Con pareja de jotas, que salga una carta mayor', 1 - C(38, 3) / F], ['Con dos cartas distintas, emparejar al menos una', 1 - C(44, 3) / F], ['Con dos del mismo palo, quedarte a una del color', C(11, 2) * 39 / F], ['Con dos del mismo palo, tener ya el color', C(11, 3) / F],
      ['Que las tres sean de palos distintos', 4 * 13 ** 3 / T], ['Que las tres sean del mismo palo', 4 * C(13, 3) / T], ['Que haya una pareja en la mesa', 13 * 6 * 48 / T]];
    const deal = [['Una pareja cualquiera', 78], ['Pareja de ases', 6], ['Pareja de dieces o mayor', 30], ['As y rey', 16], ['Al menos un as', 6 + 4 * 48], ['Dos cartas del mismo palo', 312], ['Dos figuras o ases, sin pareja', 96]].map(([n, c]) => [n, c / 1326]);
    let mode = '3', sel = 0;
    el.innerHTML = `<section><h2>Mapa de manos iniciales</h2><p class="lead">Las 169 manos que puedes recibir. Encima de la diagonal, las del mismo palo; debajo, las de palos distintos. La T es un 10. Toca una para ver sus datos.</p>
      <div class="map-w"><div><label class="map-l">Qué quieres ver<select id="map-m">${POS.map(([n], i) => `<option value="${i}" ${i === 3 ? 'selected' : ''}>Qué jugar: ${n[0].toLowerCase() + n.slice(1)}</option>`).join('')}<option value="al">Cuánto gana contra una mano al azar</option></select></label><div class="map" id="map"></div><p class="legend map-k" id="map-k"></p></div><aside class="felt" id="map-i" aria-live="polite"></aside></div>
      <p class="note">«Qué jugar» sirve si nadie ha subido antes que tú, en mesa de seis. Es una guía para empezar: ordena las manos por fuerza, con un extra para las del mismo palo y las seguidas. Si alguien ya ha subido, juega bastantes menos.</p></section>
      <section class="two-col"><div><h2>En el flop</h2>${rows(H, flop)}</div><div><h2>Qué te pueden repartir</h2>${rows(H, deal)}</div></section>
      <section><h2>Mano contra mano</h2><p class="lead">Los dos lo apuestan todo antes del flop. Contadas todas las mesas posibles.</p><ul class="duels">${DUELOS.map(([n, a, b, p]) => `<li><h3>${n}</h3><div class="duel"><span class="cs">${cards(parse(a), 'mini')}</span><b>${pct(p / 1000)}</b>${bar(p / 1000)}<b>${pct(1 - Math.round(p / 10) / 100)}</b><span class="cs">${cards(parse(b), 'mini')}</span></div></li>`).join('')}</ul></section>
      <section class="next"><div class="row"><a class="btn" href="#/aprender/calculadora">Probar tus manos en la calculadora</a><a class="btn quiet" href="#/aprender/entrenar">Hacer ejercicios</a></div></section>`;
    const tone = m => mode === 'al' ? m.al >= .65 ? 't4' : m.al >= .55 ? 't3' : m.al >= .45 ? 't2' : 't1' : m.pct <= POS[mode][1] ? 't4' : 't1';
    const info = () => { const m = MANO[sel]; $('#map-i').innerHTML = `<h2>${m.say}</h2><p>Gana el <b>${pct(m.al)}</b> contra una mano al azar y el <b>${pct(m.top)}</b> contra una mano buena, de las mejores 25 de cada 100.</p><p>Te la reparten ${every(m.n / 1326)} manos.</p><h3>Si nadie ha subido</h3><ul class="evs">${POS.map(([n, p]) => `<li class="${m.pct <= p ? 'best' : ''}"><span>${n}</span><b>${m.pct <= p ? 'Subir' : 'Retirarse'}</b></li>`).join('')}</ul>`; };
    const paint = () => {
      $('#map').innerHTML = MANO.map(m => `<button class="${tone(m)}" data-do="map" data-v="${m.k}" aria-pressed="${m.k === sel}" aria-label="${m.say}, ${mode === 'al' ? pct(m.al) : m.pct <= POS[mode][1] ? 'subir' : 'retirarse'}">${m.hi}${m.lo}<small>${mode === 'al' ? Math.round(m.al * 100) : m.pair ? '' : m.suited ? 's' : 'o'}</small></button>`).join('');
      $('#map-k').innerHTML = (mode === 'al' ? [['t4', '65 % o más'], ['t3', '55 a 64 %'], ['t2', '45 a 54 %'], ['t1', 'Menos']] : [['t4', `Subir: ${POS[mode][1]} de cada 100 manos`], ['t1', 'Retirarse'], ['', '<b>s</b> mismo palo, <b>o</b> distinto palo']]).map(([c, t]) => `<span>${c ? `<b class="${c}"></b>` : ''}${t}</span>`).join('');
    };
    paint(); info(); $('#map-m').onchange = e => { mode = e.target.value; paint(); };
    setLocal({ map(b) { $(`#map [data-v="${sel}"]`).setAttribute('aria-pressed', false); sel = +b.dataset.v; b.setAttribute('aria-pressed', true); info(); } });
  }

  // ---------- glosario ----------
  function glossary(el, game) {
    let g = game || 'poker', find = '';
    const list = GLOSARIO.slice().sort((a, b) => a[0].localeCompare(b[0], 'es'));
    el.innerHTML = `<section><div class="gl-h"><label>Buscar una palabra<input type="search" id="gl-q" autocomplete="off" placeholder="Por ejemplo, farol"></label><label>Juego<select id="gl-g"><option value="">Todos</option><option value="poker">Póker</option><option value="blackjack">Blackjack</option><option value="caribe">Póker caribeño</option></select></label></div><p class="meta" id="gl-n" role="status"></p><dl class="terms gl" id="gl"></dl></section>`;
    const paint = () => { const w = plain(find.trim()), l = list.filter(([a, also, d, k]) => (!g || k.includes(g) || k.includes('todos')) && (!w || plain(a + ' ' + also + ' ' + d).includes(w)));
      $('#gl-n').textContent = l.length ? `${l.length} ${l.length === 1 ? 'palabra' : 'palabras'}` : 'No hay ninguna palabra así. Prueba con otra o elige «Todos».';
      $('#gl').innerHTML = l.map(([a, also, d]) => `<div><dt>${esc(a)}${also ? ` <small>${esc(also)}</small>` : ''}</dt><dd>${esc(d)}</dd></div>`).join(''); };
    $('#gl-g').value = g; paint(); $('#gl-q').oninput = e => { find = e.target.value; paint(); }; $('#gl-g').onchange = e => { g = e.target.value; paint(); };
  }

  // ---------- outs ----------
  const DRAWS = [['Color', 9], ['Escalera por los dos lados', 8], ['Escalera por dentro', 4], ['Dos cartas mayores', 6], ['Color y escalera', 15], ['Pareja a trío', 2]];
  const outsHTML = () => `<section class="outs"><h2>Cartas que te ayudan (outs)</h2><p class="lead">Cuenta las cartas que completan tu jugada y mira si te compensa pagar.</p><div class="split calc"><div class="panel"><div class="chips-w">${DRAWS.map(([n, o]) => `<button class="chip" data-do="outs" data-v="${o}">${n}: ${o}</button>`).join('')}</div>
    <div class="two"><label>Cartas que te ayudan<input id="ou-n" type="number" inputmode="numeric" min="1" max="20" value="9"></label><label>Cartas por ver<select id="ou-c"><option value="2">Turn y river</option><option value="0">Solo el turn</option><option value="1">Solo el river</option></select></label></div><label>Bote, con la apuesta del rival<input id="ou-p" type="number" inputmode="numeric" min="0" value="100"></label></div>
    <div class="felt" id="ou-r" role="status"></div></div><details class="ou-t"><summary>Tabla completa</summary><div class="scroll"><table><thead><tr><th scope="col">Outs</th><th scope="col">Turn y river</th><th scope="col">Solo turn</th><th scope="col">Solo river</th></tr></thead><tbody>${Array.from({ length: 20 }, (_, i) => i + 1).map(o => `<tr><th scope="row">${o}</th>${[2, 0, 1].map(c => `<td>${pct(hit(o, c), 1)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details></section>`;
  function outs() {
    const paint = () => { const n = Math.min(20, Math.max(1, Math.round(+$('#ou-n').value) || 1)), c = +$('#ou-c').value, pot = Math.max(0, +$('#ou-p').value || 0), p = hit(n, c), k = c === 2 ? 4 : 2;
      $('#ou-r').innerHTML = `<p class="huge">${pct(p, 1)}</p><p>de completar tu jugada. ${every(p)} veces.</p><p>Con ese bote te compensa pagar <b>hasta ${nf(Math.floor(p * pot / (1 - p)))}</b>.</p><p class="note">Truco para la mesa: ${n} × ${k} = ${n * k} %.${n * k / 100 - p > .03 ? ' Con tantas cartas, el truco se pasa un poco.' : ''}${c === 2 ? ' Cuenta con ver las dos cartas sin pagar más.' : ''}</p>`;
      document.querySelectorAll('[data-do=outs]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === n)); };
    paint(); $('#ou-n').oninput = $('#ou-c').onchange = $('#ou-p').oninput = paint; return { outs(b) { $('#ou-n').value = b.dataset.v; paint(); } };
  }
  const finalsHTML = f => `<h3>Cómo puedes terminar</h3><ul class="fin">${f.map((p, i) => [HANDS[i], p]).filter(x => x[1] > 0).reverse().map(([n, p]) => `<li><span>${n}</span>${bar(p)}<b>${p < .001 ? '<0,1\u00a0%' : pct(p, p < .1 ? 1 : 0)}</b></li>`).join('')}</ul>`;
  return { odds, glossary, outsHTML, outs, finalsHTML };
}
