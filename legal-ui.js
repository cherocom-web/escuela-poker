// Edad, juego responsable, privacidad y aviso legal.
import { tx, locale, langOptions } from './i18n.js';
const read = k => { try { return localStorage.getItem(k); } catch { return null; } }, write = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const HELP = tx('<ul class="help"><li><a href="tel:900200225"><b>900 200 225</b></a><span>FEJAR, ayuda gratuita y confidencial para ti o tu familia</span></li><li><a href="https://www.ordenacionjuego.es/participantes-juego/juego-seguro/comportamientos-riesgo" target="_blank" rel="noopener"><b>Comportamientos de riesgo</b></a><span>Información de la Dirección General de Ordenación del Juego</span></li></ul>');
const BAN = 'https://www.caib.es/sites/jocsiapostes/es/prohibicion_de_acceso-70683/', RGIAJ = 'https://www.ordenacionjuego.es/participantes-juego/juego-seguro/rgiaj';

/** Pregunta la edad la primera vez. No se puede cerrar sin contestar. */
export function ageGate(dlg) {
  if (read('mayor') === '1') return Promise.resolve();
  return new Promise(ok => {
    const stop = e => e.preventDefault(); dlg.classList.add('gate'); dlg.addEventListener('cancel', stop);
    dlg.innerHTML = tx`<h2 id="dlg-t">Solo para mayores de 18 años</h2><p>Aquí se aprenden juegos de casino con fichas sin valor. No se juega con dinero ni hay premios.</p><label>Idioma<select data-lang>${langOptions()}</select></label><div class="row"><button class="btn" id="age-y">Tengo 18 años o más</button><button class="btn quiet" id="age-n">Soy menor</button></div>`;
    dlg.showModal();
    dlg.querySelector('#age-y').onclick = () => { write('mayor', '1'); dlg.removeEventListener('cancel', stop); dlg.classList.remove('gate'); dlg.close(); ok(); };
    dlg.querySelector('#age-n').onclick = () => { dlg.innerHTML = tx`<h2 id="dlg-t">No puedes entrar</h2><p>Esta escuela es solo para personas adultas. Si te preocupa el juego, el tuyo o el de alguien de tu familia, puedes pedir ayuda aquí:</p>${HELP}`; };
  });
}
/** Pausa elegida por la persona: no se puede quitar antes de tiempo. */
export const pausedUntil = () => { const t = Number(read('pausa')) || 0; return t > Date.now() ? t : 0; };
export const checkPause = () => { const t = pausedUntil(); if (t) throw new Error(tx('Has elegido descansar hasta el ') + new Date(t).toLocaleString(locale, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })); };
/** Avisa cada cierto tiempo de juego con la mesa a la vista. */
export function watchTime(atTable, open) {
  let played = 0; setInterval(() => {
    if (!atTable() || document.hidden) return; played += 10; const every = Number(read('aviso') || 30) * 60;
    if (played % every < 10) open(tx`<h2 id="dlg-t">Llevas ${Math.round(played / 60)} minutos jugando</h2><p>Es buen momento para descansar un rato.</p><div class="row"><a class="btn" href="#/jugar" data-do="rest">Dejarlo por ahora</a><button class="btn quiet" data-do="close">Seguir</button></div>`);
  }, 10000);
}

export default function legal({ $, get, net, me, page, toast, setLocal }) {
  const TABS = [['responsable', tx('Juego responsable')], ['privacidad', tx('Privacidad')], ['aviso', tx('Aviso legal')]];
  const care = () => { const p = pausedUntil(), every = read('aviso') || '30'; return tx`<section class="two-col"><div><h2>Esto es para aprender</h2><p>Las fichas no tienen valor. No se compran, no se venden y no se cambian por dinero, regalos ni entradas.</p><p>Que te vaya bien aquí no quiere decir que vayas a ganar con dinero. En los juegos contra la banca, el casino gana siempre a la larga, aunque decidas bien.</p>
      <p class="law"><b>El juego abusivo perjudica la salud y puede producir ludopatía.</b> La práctica del juego está prohibida a las personas menores de edad.</p></div>
      <div><h2>Pide ayuda</h2>${HELP}</div></section>
    <section class="two-col"><div><h2>Señales de alerta</h2><ul class="ticks"><li>Juegas más tiempo o más dinero de lo que habías pensado.</li><li>Intentas recuperar lo que has perdido.</li><li>Lo ocultas o mientes sobre ello.</li><li>Pides dinero prestado o dejas de pagar cosas.</li><li>Te pones de mal humor cuando no puedes jugar.</li></ul></div>
      <div><h2>Si vas a jugar con dinero</h2><ul class="ticks"><li>Decide antes cuánto dinero y cuánto tiempo, y no lo cambies.</li><li>Usa solo dinero que puedas perder.</li><li>No juegues si has bebido o estás pasando un mal momento.</li><li>Haz descansos.</li></ul></div></section>
    <section class="two-col"><div><h2>Prohibirte la entrada</h2><p>Puedes pedir que no te dejen entrar en los casinos, bingos y salones de Baleares. Se pide al Govern: <a href="${BAN}" target="_blank" rel="noopener">registro de prohibición de acceso</a>.</p><p>Para el juego por internet en toda España está el <a href="${RGIAJ}" target="_blank" rel="noopener">registro estatal (RGIAJ)</a>.</p><p>Esta escuela no consulta esos registros, porque no se juega con dinero.</p></div>
      <div><h2>Tus límites aquí</h2><label>Avisarme cada<select id="lg-every">${[15, 30, 60].map(n => tx`<option value="${n}" ${String(n) === every ? 'selected' : ''}>${n} minutos de juego</option>`).join('')}</select></label>
      ${p ? tx`<p role="status"><b>Estás descansando.</b> Podrás volver a las mesas el ${new Date(p).toLocaleString(locale, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}. Las lecciones siguen abiertas.</p>` : tx('<p>También puedes cerrar las mesas en este dispositivo. No podrás abrirlas antes de tiempo.</p><div class="row"><button class="btn quiet" data-do="pause" data-v="1">Descansar 1 día</button><button class="btn quiet" data-do="pause" data-v="7">Descansar 7 días</button></div>')}</div></section>`; };
  const WHO = tx('Casino Marítimo, S.A.U., CIF A-07917552, Moll de Llevant, 287, 07701 Maó (Illes Balears)');
  const privacy = () => tx`<section class="prose"><h2>En pocas palabras</h2><p>${net.local ? tx('Todo se guarda solo en este dispositivo. No enviamos a nadie tu apodo, tus partidas ni tus votos.') : tx('Guardamos un apodo y tus partidas para que funcione el juego. No pedimos nombre real, correo, teléfono ni documento.')} No hay publicidad, ni estadísticas de visitas, ni cookies de otras empresas.</p>
    <h2>Quién es responsable</h2><p>${WHO}. Puedes escribir a su delegado de protección de datos a esa dirección.</p>
    <h2>Qué se guarda</h2><table class="plain"><thead><tr><th scope="col">Dato</th><th scope="col">Para qué</th></tr></thead><tbody><tr><th scope="row">Apodo y que has dicho ser mayor de edad</th><td>Sentarte en las mesas</td></tr><tr><th scope="row">Lecciones hechas, rango, partidas y aciertos</th><td>Enseñarte tus datos y la clasificación</td></tr><tr><th scope="row">Votos, preguntas, respuestas e interés en eventos</th><td>La comunidad y la agenda</td></tr>${net.local ? '' : tx('<tr><th scope="row">La huella cifrada de tu código personal</th><td>Entrar desde otro dispositivo. El código no se guarda</td></tr><tr><th scope="row">Mensajes del chat, mientras la mesa está abierta</th><td>Hablar en la mesa</td></tr><tr><th scope="row">Voz en las mesas, si la usas</th><td>Hablar en directo. No se graba ni pasa por nuestro servidor. Quien esté en la voz podría averiguar tu dirección IP, y un servicio de Cloudflare la ve para poder conectaros</td></tr><tr><th scope="row">Mensajes sobre los que alguien avisa</th><td>Que el equipo los revise</td></tr><tr><th scope="row">Una cookie técnica (sid), hasta 1 año</th><td>Recordar que eres tú</td></tr><tr><th scope="row">Dirección IP, solo en memoria y hasta 1 hora</th><td>Frenar abusos</td></tr>')}</tbody></table>
    <p>La base legal es ${net.local ? tx('que tú pides usar la escuela') : tx('prestarte el servicio que pides y, para la IP, el interés legítimo en protegerlo')}. Como solo se guarda lo imprescindible para que funcione, no hace falta un aviso de cookies.</p>
    <h2>Quién lo ve</h2><p>${net.local ? tx('Solo tú.') : tx('Tu apodo, tus resultados y lo que publiques los ven las demás personas que han entrado. Puedes salir de la clasificación tocando tu apodo, arriba. Nadie ve tus lecciones ni tus aciertos, solo tu rango. Los datos están en el servidor donde se aloja la escuela.')}${net.pages ? tx(' Esta web está alojada en GitHub Pages, que recibe la dirección IP de quien la visita, como cualquier alojamiento: <a href="https://docs.github.com/es/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener">su política de privacidad</a>.') : ''}</p>
    <h2>Cuánto tiempo</h2><p>${net.local ? tx('Hasta que lo borres tú, aquí o en el navegador.') : tx('Hasta que lo borres. Si no entras en 12 meses, se borra solo.')}</p>
    <h2>Tus derechos</h2><p>Puedes ver, llevarte y borrar tus datos aquí mismo, y cambiar tu apodo tocándolo arriba. También puedes pedir acceso, rectificación, supresión, oposición, limitación o portabilidad al responsable, y reclamar ante la <a href="https://www.aepd.es" target="_blank" rel="noopener">Agencia Española de Protección de Datos</a>.</p>
    ${me() ? tx('<div class="row"><button class="btn quiet" data-do="my-data">Descargar mis datos</button><button class="btn quiet" data-do="my-erase">Borrar mis datos</button></div>') : tx('<p class="note">Todavía no has entrado, así que no hay datos tuyos.</p>')}</section>`;
  const notice = () => tx`<section class="prose"><h2>Titular</h2><p>${WHO}. Teléfono <a href="tel:+34971364962">971 36 49 62</a>. Inscrita en el Registro Mercantil de Menorca, tomo 47, folio 183, hoja IM-2393.</p>
    <h2>Qué es esta escuela</h2><p>Un material para aprender las reglas del póker, el póker caribeño y el blackjack. No es un juego con dinero: no hay apuestas, pagos ni premios.</p>
    <h2>Condiciones de uso</h2><ul class="ticks"><li>Solo para personas de 18 años o más.</li><li>No uses nombres reales de otras personas ni publiques insultos o datos personales. Si ves algo así, toca «Avisar». El equipo puede borrarlo y bloquear a quien lo publique.</li><li>No está permitido vender o cambiar fichas, ni apostar dinero sobre las partidas.</li></ul>
    <h2>Sobre las reglas</h2><p>Los premios del póker caribeño y del blackjack siguen el <a href="https://www.caib.es/sites/jocsiapostes/es/normativa-53800/" target="_blank" rel="noopener">Catálogo de juegos de las Illes Balears</a>. En la sala mandan el cartel de la mesa y el personal.</p>
    <h2>Agenda</h2><p>Los eventos marcados como ejemplo no existen: sirven para enseñar cómo se vería la agenda.</p></section>`;
  return {
    view(sub) {
      const k = TABS.some(t => t[0] === sub) ? sub : 'responsable';
      $('#main').innerHTML = page('legal', TABS.find(t => t[0] === k)[1], tx`<nav class="tabs" aria-label="Información legal">${TABS.map(([v, t]) => `<a href="#/legal/${v}" ${v === k ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`, { responsable: care, privacidad: privacy, aviso: notice }[k]());
      if ($('#lg-every')) $('#lg-every').onchange = e => { write('aviso', e.target.value); toast(tx('Guardado')); };
      setLocal({
        pause(b) { const d = +b.dataset.v; if (!confirm(tx`¿Cerrar las mesas en este dispositivo durante ${d === 1 ? tx('1 día') : d + tx(' días')}? No se puede deshacer.`)) return; write('pausa', Date.now() + d * 864e5); location.hash = '#/legal/responsable'; dispatchEvent(new Event('hashchange')); },
        async 'my-data'() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(await get('mydata'), null, 2)], { type: 'application/json' })); a.download = 'mis-datos-escuela.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
      });
    }
  };
}
