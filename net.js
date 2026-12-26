// Habla con el servidor de la escuela. Si la página se abre sin servidor (la app de Android),
// monta la misma escuela dentro del dispositivo y guarda los datos en él.
// <meta name="modo" content="local">: web estática (GitHub Pages), sin servidor detrás.
import { tx, tr } from './i18n.js';
export const net = { local: false, pages: !!document.querySelector('meta[name=modo][content=local]'), app: /EscuelaApp/.test(navigator.userAgent),
  /** Dirección de la escuela online, si ya se sabe al preparar la app. */
  home: document.querySelector('meta[name=servidor]')?.content || '' };
let school = null, user = null, store = null;
const copy = v => JSON.parse(JSON.stringify(v ?? null));

export async function start() {
  let r = null; if (!net.pages) try { r = await fetch('api/me'); } catch { return null; }
  if (r && /json/.test(r.headers.get('content-type') || '') && r.status !== 404) return r.json();
  net.local = true;
  if (net.pages && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  const [{ createSchool }, { prepare }] = await Promise.all([import('./core/school.js'), import('./core/seed.js')]);
  let saved = null; try { saved = JSON.parse(localStorage.getItem('escuela')); } catch {}
  let timer = null;
  const flush = () => { clearTimeout(timer); timer = null; try { localStorage.setItem('escuela', JSON.stringify({ ...store.data, games: store.data.games.slice(-40) })); } catch {} };
  store = { data: prepare(saved), save() { timer ??= setTimeout(flush, 500); } };
  document.addEventListener('visibilitychange', () => { if (document.hidden && timer) flush(); });
  school = createSchool(store); user = school.user('yo'); setInterval(() => school.tick(), 15000);
  return copy(school.GET.me(user));
}
export async function get(k) {
  if (net.local) return copy(school.GET[k](user));
  const r = await fetch('api/' + k), v = await r.json(); if (!r.ok) throw new Error(tr(v.error)); return v;
}
export async function post(k, body = {}) {
  if (net.local) {
    if (k === 'enter') { try { user = school.enter('yo', body); } catch (e) { throw new Error(tr(e.message)); } user.admin = true; store.save(); return copy(school.GET.me(user)); }
    let r; try { r = copy(school.POST[k](user, copy(body)) ?? { ok: true }); } catch (e) { throw new Error(tr(e.message)); }
    if (k === 'erase' || k === 'logout') user = null;
    return r;
  }
  let r; try { r = await fetch('api/' + k, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); }
  catch { throw new Error(tx('Sin conexión con el servidor')); }
  const v = await r.json(); if (!r.ok) throw new Error(tr(v.error)); return v;
}
/** on: { changed(tipo), table(vista), gone() }. Devuelve la función para dejar de escuchar. */
export function listen(code, on) {
  if (net.local) {
    let open = true, stop;
    try { stop = school.subscribe(user, code, (ev, v) => { const c = copy(v); queueMicrotask(() => open && on[ev](c)); }); } catch { queueMicrotask(() => on.gone()); return () => {}; }
    return () => { open = false; stop(); };
  }
  const s = new EventSource('api/stream' + (code ? '?table=' + encodeURIComponent(code) : ''));
  for (const ev of ['changed', 'table', 'voice', 'signal']) s.addEventListener(ev, e => on[ev](JSON.parse(e.data)));
  s.addEventListener('bye', () => location.reload());
  s.onopen = () => on.online?.(true);
  s.onerror = async () => {
    on.online?.(false); if (s.readyState !== 2) return; // si no se ha cerrado, el navegador vuelve a intentarlo solo
    // Cerrada del todo: o la mesa ya no existe o el servidor está arrancando
    const r = await fetch('api/me').catch(() => null); if (r?.ok && code) on.gone(); else setTimeout(() => on.retry?.(), 3000);
  };
  return () => s.close();
}
/** Abre la escuela de un servidor. Acepta "192.168.1.20:3000" o "escuela.example.com". */
export function connect(address) {
  let a = address.trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(a)) a = (/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a) ? 'http://' : 'https://') + a;
  let u; try { u = new URL(a); } catch { throw new Error(tx('Esa dirección no es válida')); }
  try { localStorage.setItem('servidor', u.origin); } catch {}
  location.href = net.app ? 'escuela://conectar?u=' + encodeURIComponent(u.origin) : u.origin;
}
