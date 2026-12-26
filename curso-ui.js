import { tx } from './i18n.js';
// Pantallas del curso, del rango y del nivel de los bots.
import { CURSO, RANGOS, BOTS, EJER } from './curso.js';
import { parse } from './poker.js';

const NAME = { poker: tx('póker'), blackjack: 'blackjack', caribe: tx('póker caribeño') }, pref = { get: () => { try { return +localStorage.getItem('bots'); } catch { return 0; } }, set: v => { try { localStorage.setItem('bots', v); } catch {} } };

export default function curso({ $, esc, cards, post, toast, me, setMe, needUser, setLocal }) {
  const done = () => new Set(me()?.course || []), key = game => game || 'poker', base = game => `#/aprender/${game ? game + '/' : ''}curso`;
  const next = game => { const d = done(); return CURSO[key(game)].findIndex(l => !d.has(l.id)); };
  /** Nivel de bots elegido o, si no se ha tocado, el que va con el rango. */
  const suggested = () => RANGOS[me()?.rank || 0].bots, level = () => BOTS[pref.get()] ? pref.get() : suggested();

  function gap() {
    const m = me() || { rank: 0, course: [], recent: [] }, d = done(), left = Object.entries(CURSO).map(([g, c]) => [g, c.filter(l => !d.has(l.id)).length]).sort((a, b) => a[1] - b[1]);
    const n = m.recent.length, ok = m.recent.reduce((a, b) => a + b, 0), ex = need => ok >= need && n >= EJER ? '' : tx`acierta ${need} de tus últimos ${EJER} ejercicios (${n ? tx`ahora, ${ok} de ${n}` : tx('aún no has hecho ninguno')})`;
    if (m.rank === 0) return tx`Te ${4 - d.size === 1 ? tx('falta 1 lección') : tx`faltan ${4 - d.size} lecciones`} para subir a Aprendiz.`;
    if (m.rank === 1) return tx`Para subir a Jugador, termina el curso de ${NAME[left[0][0]]}: te ${left[0][1] === 1 ? tx('queda 1 lección') : tx`quedan ${left[0][1]} lecciones`}.`;
    if (m.rank === 2) return tx`Para subir a Avanzado, ${ex(15)}.`;
    if (m.rank === 3) { const open = left.filter(x => x[1]).map(x => NAME[x[0]]); return tx`Para subir a Experto, ${[open.length && tx`termina el curso de ${open.join(tx(' y el de '))}`, ex(18)].filter(Boolean).join(tx(' y '))}.`; }
    return tx('Has llegado al último rango.');
  }
  const rankHTML = full => { const r = me()?.rank || 0; return tx`<section class="rango"><div><p>Tu rango</p><h2>${RANGOS[r].n}</h2><p>${gap()}</p></div><ol aria-label="Rangos">${RANGOS.map((x, i) => `<li class="${i < r ? 'past' : ''}" ${i === r ? 'aria-current="step"' : ''}><b>${x.n}</b>${full ? `<span>${x.x}</span>` : ''}</li>`).join('')}</ol>${full ? tx('<p class="note">El rango cuenta lo que aprendes. Jugar más manos o ganar fichas no lo sube.</p>') : ''}</section>`; };

  function list(el, game) {
    const L = CURSO[key(game)], d = done(), k = next(game), n = L.filter(l => d.has(l.id)).length;
    el.innerHTML = tx`${rankHTML()}<section><h2>Curso de ${NAME[key(game)]}</h2><p class="lead">${n === L.length ? tx('Curso completado. Puedes repasar cualquier lección.') : n ? tx`Llevas ${n} de ${L.length} lecciones.` : tx`${L.length} lecciones cortas, desde cero. Cada una termina con tres preguntas.`}</p>
      <ol class="lecs">${L.map((l, i) => `<li class="${d.has(l.id) ? 'ok' : i === k ? 'now' : ''}"><i aria-hidden="true">${d.has(l.id) ? '✓' : i + 1}</i><h3>${l.t}</h3><a class="btn small ${i === k ? '' : 'quiet'}" href="${base(game)}/${i + 1}" aria-label="${d.has(l.id) ? tx('Repasar') : tx('Empezar')}: ${esc(l.t)}">${d.has(l.id) ? tx('Repasar') : tx('Empezar')}</a></li>`).join('')}</ol>
      ${n === L.length ? tx`<div class="row after"><a class="btn" href="#/aprender/${game ? game + '/' : ''}entrenar">Hacer ejercicios</a><button class="btn quiet" data-do="practice" data-g="${game}">Practicar en la mesa</button></div>` : ''}</section>`;
  }

  const hands = c => c ? `<div class="lc">${c.map(([t, x]) => `<div><span>${t}</span><div class="cs">${cards(parse(x))}</div></div>`).join('')}</div>` : '';
  function lesson(game, num) {
    const L = CURSO[key(game)], l = L[num - 1], first = l.q.map((_, i) => i), answers = []; let k = 0, queue = first.slice(), pick = null, saved = null;
    const total = l.steps.length + l.q.length;
    $('#main').innerHTML = tx`<div class="pg p-lesson"><div class="wrap lesson"><a class="link" href="${base(game)}">Volver al curso</a><h1>${l.t}</h1><div class="prog" role="progressbar" aria-label="Avance de la lección" aria-valuemin="0" aria-valuemax="${total}"><span></span></div><section class="panel" id="ls" aria-live="polite"></section></div></div>`;
    const paint = focus => {
      const at = k < l.steps.length ? k : l.steps.length + l.q.length - queue.length, bar = $('.prog'); bar.setAttribute('aria-valuenow', at); bar.firstChild.style.width = at / total * 100 + '%';
      const el = $('#ls');
      if (k < l.steps.length) { const s = l.steps[k]; el.innerHTML = `<h2>${s.t}</h2><p class="big">${s.x}</p>${hands(s.c)}<div class="row">${k ? tx('<button class="btn quiet" data-do="ls-go" data-v="-1">Anterior</button>') : ''}<button class="btn" data-do="ls-go" data-v="1">${k === l.steps.length - 1 ? tx('Ir a las preguntas') : tx('Siguiente')}</button></div>`; }
      else if (queue.length) {
        const q = l.q[queue[0]], ok = pick === q[2];
        el.innerHTML = `<h2>${q[0]}</h2>${hands(q[4])}<div class="opts">${q[1].map((o, i) => `<button class="opt ${pick === null ? '' : i === q[2] ? 'good' : i === pick ? 'bad' : ''}" ${pick === null ? '' : 'disabled'} data-do="ls-pick" data-v="${i}"><span>${o}</span>${pick === null ? '' : i === q[2] ? tx('<b>Correcta</b>') : i === pick ? tx('<b>Tu respuesta</b>') : ''}</button>`).join('')}</div>${pick === null ? '' : `<p class="big">${ok ? '' : tx('No pasa nada. ')}${q[3]}${ok ? '' : queue.length > 1 ? tx(' Te la volveré a preguntar al final.') : tx(' Prueba otra vez.')}</p><div class="row"><button class="btn" data-do="ls-next">${ok && queue.length === 1 ? tx('Terminar') : tx('Siguiente')}</button></div>`}`;
      } else {
        const up = saved?.up, n = num < L.length ? num + 1 : 0;
        el.innerHTML = tx`<h2>${up ? tx`Has subido a ${RANGOS[me().rank].n}` : num === L.length ? tx('Última lección terminada') : tx('Lección terminada')}</h2><p class="big">${me() ? gap() : tx('Pon un apodo si quieres guardar tu avance.')}</p><div class="row">${me() ? '' : tx('<button class="btn" data-do="ls-save">Guardar mi avance</button>')}${n ? tx`<a class="btn ${me() ? '' : 'quiet'}" href="${base(game)}/${n}">Siguiente lección</a>` : ''}<a class="btn ${n || !me() ? 'quiet' : ''}" href="${base(game)}">Ver el curso</a></div>`;
      }
      if (focus) { if (scrollY > 0) scrollTo(0, 0); el.querySelector('.opt:not(:disabled), .row .btn:last-child')?.focus({ preventScroll: true }); }
    };
    const save = async () => { const r = me()?.rank || 0, m = await post('lesson', { id: l.id, answers }); setMe(m); saved = { up: m.rank > r }; };
    setLocal({
      'ls-go'(b) { k += +b.dataset.v; paint(true); },
      'ls-pick'(b) { pick = +b.dataset.v; paint(); $('[data-do=ls-next]').focus(); },
      async 'ls-next'() {
        const i = queue.shift(); if (pick === l.q[i][2]) answers[i] = pick; else queue.push(i); pick = null;
        if (!queue.length && me()) try { await save(); } catch (e) { toast(e.message); }
        paint(true);
      },
      async 'ls-save'() { if (await needUser()) { await save(); paint(true); } }
    });
    paint();
  }

  const levelHTML = () => { const v = level(); return tx`<fieldset class="lv"><legend>Nivel de los bots de póker</legend><div class="seg">${BOTS.slice(1).map(([n], i) => `<label><input type="radio" name="bots-level" value="${i + 1}" ${v === i + 1 ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div><p id="lv-x">${BOTS[v][1]}</p></fieldset>`; };
  return {
    list, rankHTML, level, suggested, levelHTML,
    valid: (game, n) => Number.isInteger(n) && !!CURSO[key(game)][n - 1], lesson,
    bindLevel() { document.querySelectorAll('[name=bots-level]').forEach(i => { i.onchange = () => { pref.set(i.value); $('#lv-x').textContent = BOTS[i.value][1]; const s = $('[data-form=table] [name=level]'); if (s) s.value = i.value; }; }); },
    options: () => BOTS.slice(1).map(([n], i) => `<option value="${i + 1}" ${level() === i + 1 ? 'selected' : ''}>${n}</option>`).join(''),
    levelName: v => BOTS[v]?.[0].toLowerCase() || 'normal', rankName: r => RANGOS[r || 0].n,
    start() { const n = next(''); return done().size && n >= 0 ? [tx('Seguir el curso'), `#/aprender/curso/${n + 1}`] : n < 0 ? [tx('Repasar el curso'), '#/aprender/curso'] : [tx('Empezar el curso'), '#/aprender/curso/1']; }
  };
}
