// Idiomas. Los textos se escriben en castellano en el código, dentro de tx`…` o tx('…'), y se buscan en idiomas/xx.js.
// El motor de juego y el servidor hablan siempre en castellano: tr() traduce sus mensajes en la pantalla de cada persona.
export const LANGS = { es: 'Castellano', ca: 'Català', en: 'English', fr: 'Français', it: 'Italiano' };
const inBrowser = typeof document !== 'undefined';
function pick() {
  if (!inBrowser) return 'es';
  let v; try { v = localStorage.getItem('idioma'); } catch {}
  if (Object.hasOwn(LANGS, v ?? '')) return v;
  for (const l of navigator.languages || []) { const s = l.slice(0, 2).toLowerCase(); if (Object.hasOwn(LANGS, s)) return s; }
  return 'en';
}
export const lang = pick();
export const locale = { es: 'es-ES', ca: 'ca-ES', en: 'en-GB', fr: 'fr-FR', it: 'it-IT' }[lang];
/** Opciones para un <select> de idioma. */
export const langOptions = () => Object.entries(LANGS).map(([k, n]) => `<option value="${k}" ${k === lang ? 'selected' : ''}>${n}</option>`).join('');
let dict = null, words = null, core = [], tongue = lang;
/** Carga un diccionario { ui: {clave: texto}, core: {clave: texto} }. */
export function use(d, l = lang) { tongue = l; dict = d && d.ui; words = d && { ...d.ui, ...d.core }; core = d ? patterns(d.core) : []; seen.clear(); }
export const missing = new Set();

const INLINE = /^(b|i|em|strong|a|br)$/, LETTER = /[a-záéíóúüñàèòïç]/i;
const plain = k => k.replace(/\{\d+\}|<[^>]*>|&#?\w+;/g, '');
const TAG = /<\/?([a-z{][\w{}-]*)((?:[^<>"]|"[^"]*")*)>/gi, ATTR = /\b(aria-label|title|placeholder|alt|aria-valuetext)="([^"]*)"/g;

/** Parte un trozo de HTML en frases. onKey(clave) devuelve la traducción. Las etiquetas de dentro de una frase quedan como <b>…</b>. */
export function cut(html, onKey) {
  const out = []; let run = [], at = 0;
  const say = key => { // {7} y {9} pasan a ser {0} y {1}
    const lead = /^[ \n\r\t]*/.exec(key)[0], trail = key.length > lead.length ? /[ \n\r\t]*$/.exec(key)[0] : ''; let k = key.slice(lead.length, key.length - trail.length);
    if (!LETTER.test(plain(k))) return key;
    const holes = []; k = k.replace(/[ \n\r\t]+/g, ' ').replace(/\{(\d+)\}/g, (_, n) => `{${holes.push(n) - 1}}`);
    return lead + onKey(k).replace(/\{(\d+)\}/g, (_, n) => `{${holes[n]}}`) + trail;
  };
  const end = () => {
    if (!run.length) return;
    let depth = 0, loose = ''; for (const x of run) if (x.tag) depth += x.close ? -1 : x.name === 'br' ? 0 : 1; else if (depth <= 0) loose += x.text;
    if (!run.some(x => x.tag) || !LETTER.test(plain(loose))) { for (const x of run) out.push(x.tag ? x.raw : say(x.text)); run = []; return; }
    // Frase con etiquetas dentro: se guardan aparte y se devuelven en el mismo orden
    const a = run.findIndex(x => !x.tag || !x.close), pre = run.slice(0, a < 0 ? run.length : a), body = run.slice(pre.length), tags = {};
    const key = body.map(x => x.tag ? ((tags[(x.close ? '/' : '') + x.name] ??= []).push(x.raw), `<${x.close ? '/' : ''}${x.name}>`) : x.text).join('');
    out.push(pre.map(x => x.raw).join(''), say(key).replace(/<(\/?\w+)>/g, (m, n) => tags[n]?.length > 1 ? tags[n].shift() : tags[n]?.[0] ?? m)); run = [];
  };
  TAG.lastIndex = 0;
  for (let m; (m = TAG.exec(html));) {
    if (m.index > at) run.push({ text: html.slice(at, m.index) }); at = m.index + m[0].length;
    const raw = m[0].replace(ATTR, (_, n, v) => `${n}="${say(v).replace(/"/g, '&quot;')}"`), name = m[1].toLowerCase();
    if (INLINE.test(name)) run.push({ tag: true, close: m[0][1] === '/', name, raw }); else { end(); out.push(raw); }
  }
  if (at < html.length) run.push({ text: html.slice(at) }); end();
  return out.join('');
}

const seen = new Map();
const find = k => { const v = dict[k]; if (v === undefined) missing.add(k); return v ?? k; };
const turn = s => { let v = seen.get(s); if (v === undefined) seen.set(s, v = cut(s, find)); return v; };
/** tx`Hola, ${nombre}` o tx('Hola'). Lo que va entre ${} no se traduce. */
export function tx(s, ...v) {
  if (typeof s === 'string') return dict ? turn(s) : s;
  if (!dict) return String.raw({ raw: s }, ...v);
  const t = turn(s.reduce((a, x, i) => `${a}{${i - 1}}${x}`)).replace(/\{(\d+)\}/g, (_, n) => v[n]);
  return THE[tongue] ? t.replace(/(?<![\p{L}])(il|el) (<b>)?(\d+)(?=(?:,\d+)?\s?%)/giu, (m, a, b = '', n) => THE[tongue].test(n) ? (a[0] < 'a' ? 'L’' : 'l’') + b + n : tongue === 'it' && n === '0' ? 'lo ' + b + n : m) : t;
}
/** «il 8 %» se dice «l’8%» en italiano, y «el 11 %», «l’11 %» en catalán. */
const THE = { it: /^(1|8|11|8\d)$/, ca: /^(1|11)$/ };

// Los mensajes que empiezan por un hueco suelen empezar por un nombre: ese no se traduce.
function patterns(d) {
  return Object.entries(d).filter(([k]) => /\{\d\}/.test(k)).map(([k, v]) => {
    const total = k === '{0} o {1}', hole = total ? '(\\d+)' : '(.+?)', text = k.split(/\{\d\}/).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    return { v, n: plain(k).length, who: !total && /^\{0\}(?: |: (?:gana|pierde|empate))/.test(k), re: new RegExp('^' + text.join(hole) + '$', 's') };
  }).sort((a, b) => b.n - a.n);
}
const number = s => /^[+−-]?\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/[\d.]+/, x => Number(x.replaceAll('.', '')).toLocaleString(locale)) : s;
/** «0,14 %» escrito como en el idioma elegido. */
export const share = s => { const d = /,(\d+)/.exec(s)?.[1].length || 0; return (parseFloat(s.replace(',', '.')) / 100).toLocaleString(locale, { style: 'percent', minimumFractionDigits: d, maximumFractionDigits: d }); };
/** Traduce un mensaje del motor o del servidor. Lo que no conoce, como un apodo, lo deja igual. */
export function tr(s) {
  if (!words || typeof s !== 'string' || !s) return s;
  if (Object.hasOwn(words, s)) return words[s];
  if (s.length > 1 && s.endsWith('.')) return tr(s.slice(0, -1)) + '.';
  if (s.includes('. ')) return s.split('. ').map(tr).join('. '); // «Ana gana 50. Leo gana 20»
  for (const p of core) { const m = p.re.exec(s); if (m) return p.v.replace(/\{(\d)\}/g, (_, i) => +i === 0 && p.who ? m[1] : tr(m[+i + 1])); }
  return number(s);
}
if (lang !== 'es') use((await import(`./idiomas/${lang}.js`)).default);
