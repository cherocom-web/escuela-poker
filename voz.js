// Voz en las mesas online. El sonido va directo de un móvil a otro: el servidor solo dice quién está y reparte los mensajes para conectarse.
import { tx } from './i18n.js';
const read = () => { try { return localStorage.getItem('voz'); } catch { return null; } }, write = v => { try { localStorage.setItem('voz', v); } catch {} };
const MIC = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/><path class="no" d="M4 3l16 18"/></svg>';

export default function voz({ $, esc, post, toast, net, openDialog, dlg, sure }) {
  let code = '', people = 0, sat = false, list = [], v = null, busy = false, told = new Set(), tick = null;
  // v, mientras se está en la voz: { id, n, ice, mic, muted, peers: Map(id → { pc, audio, off, tries, state }) }

  // ---------- pantalla ----------
  const can = () => !net.local && !!code && sat && (people > 1 || !!v);
  function paint() {
    const b = $('#voz-b'), box = $('#voz'); if (!b || !box) return; const on = !!v?.id, live = on && v.mic && !v.muted;
    b.hidden = !can(); b.disabled = busy; b.className = 'voz-b' + (live ? ' live' : on ? ' mute' : ''); b.innerHTML = MIC;
    b.ariaLabel = b.title = !on ? tx('Hablar con la mesa') : !v.mic ? tx('Solo escuchas') : v.muted ? tx('Activar el micrófono') : tx('Silenciar el micrófono');
    box.hidden = !can(); if (!can()) return; const was = box.contains(document.activeElement) ? document.activeElement.dataset : null;
    const state = x => x.me ? x.muted ? tx('Micrófono cerrado') : tx('Micrófono abierto') : v?.peers.get(x.id)?.off ? tx('Silenciada para ti') : on && v.peers.get(x.id)?.state === 'bad' ? tx('No se ha podido conectar') : on && v.peers.get(x.id)?.state !== 'ok' ? tx('Conectando') : x.muted ? tx('Micrófono cerrado') : tx('Micrófono abierto');
    box.innerHTML = tx`<h2>Voz</h2>${list.length ? `<ul>${list.map(x => `<li data-voz="${x.id}"><div><b>${esc(x.name)}</b><span>${state(x)}</span></div>${x.me ? '' : on ? tx`<button class="link" data-do="voz-off" data-id="${x.id}" aria-pressed="${!!v.peers.get(x.id)?.off}">${v.peers.get(x.id)?.off ? tx('Escuchar') : tx('Silenciar')}</button>` : ''}${x.me || told.has(x.id) ? '' : tx`<button class="link flag" data-do="voz-flag" data-id="${x.id}">Avisar</button>`}</li>`).join('')}</ul>` : tx('<p class="meta">Ahora no hay nadie hablando.</p>')}
      <div class="row">${on ? `${v.mic ? `<button class="btn small" data-do="voz">${v.muted ? tx('Activar el micrófono') : tx('Silenciar el micrófono')}</button>` : ''}<button class="btn small quiet" data-do="voz-out">${tx('Salir de la voz')}</button>` : `<button class="btn small" data-do="voz" ${busy ? 'disabled' : ''}>${busy ? tx('Conectando') : tx('Entrar en la voz')}</button>`}</div>`;
    if (was) (box.querySelector(`[data-do="${was.do}"]${was.id ? `[data-id="${was.id}"]` : ''}:not(:disabled)`) || box.querySelector('.row .btn'))?.focus({ preventScroll: true });
  }
  /** Marca a quien está hablando en este momento. */
  function meter() {
    if (!v) return; const mark = (id, x) => $(`[data-voz="${id}"]`)?.classList.toggle('talk', x > .02);
    for (const [id, p] of v.peers) mark(id, p.off ? 0 : p.pc.getReceivers()[0]?.getSynchronizationSources?.()[0]?.audioLevel || 0);
    if (v.meter) { const d = new Uint8Array(v.meter.fftSize); v.meter.getByteTimeDomainData(d); mark(v.id, v.muted ? 0 : Math.sqrt(d.reduce((s, x) => s + (x - 128) ** 2, 0) / d.length) / 128); }
  }

  // ---------- conexiones ----------
  const drop = id => { const p = v?.peers.get(id); if (!p) return; clearTimeout(p.wait); p.pc.onconnectionstatechange = null; p.pc.close(); p.audio.srcObject = null; v.peers.delete(id); };
  function link(id, tries = 0) {
    const old = v.peers.get(id), off = !!old?.off; drop(id); const me = v;
    const pc = new RTCPeerConnection({ iceServers: v.ice }), p = { pc, audio: new Audio(), off, tries, state: 'wait' }; v.peers.set(id, p);
    p.audio.autoplay = true; p.audio.muted = off;
    if (v.mic) for (const t of v.mic.getTracks()) pc.addTrack(t, v.mic);
    pc.ontrack = e => { if (e.track.kind !== 'audio') return; p.audio.srcObject = new MediaStream([e.track]); p.audio.play().catch(() => {}); };
    const bad = () => { if (v !== me || me.peers.get(id) !== p) return; if (p.mine && tries < 2) call(id, tries + 1); else { p.state = 'bad'; paint(); } };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'connected') { clearTimeout(p.wait); p.state = 'ok'; paint(); } else if (pc.connectionState === 'failed') bad(); };
    p.wait = setTimeout(bad, 20000); return p;
  }
  // Se espera a tener todas las direcciones y se manda un solo mensaje
  const ready = pc => new Promise(ok => { if (pc.iceGatheringState === 'complete') return ok(); const t = setTimeout(ok, 2500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); });
  const send = async (me, id, pc) => { await ready(pc); if (v === me && me.peers.get(id)?.pc === pc) await post('signal', { code: me.code, from: me.id, to: id, type: pc.localDescription.type, sdp: pc.localDescription.sdp }); };
  async function call(id, tries = 0) {
    const me = v, p = link(id, tries); p.mine = true;
    try { if (!me.mic) p.pc.addTransceiver('audio', { direction: 'recvonly' }); await p.pc.setLocalDescription(await p.pc.createOffer()); await send(me, id, p.pc); }
    catch { if (v === me && me.peers.get(id) === p) { p.state = 'bad'; paint(); } }
  }
  async function signal(m) {
    const me = v; if (!me || m.to !== me.id) return;
    try {
      if (m.type === 'answer') { const p = me.peers.get(m.from); if (p?.pc.signalingState === 'have-local-offer') await p.pc.setRemoteDescription({ type: 'answer', sdp: m.sdp }); return; }
      const p = link(m.from); await p.pc.setRemoteDescription({ type: 'offer', sdp: m.sdp }); await p.pc.setLocalDescription(await p.pc.createAnswer()); await send(me, m.from, p.pc);
    } catch { const p = me.peers.get(m.from); if (p && v === me) { p.state = 'bad'; paint(); } }
  }

  // ---------- entrar y salir ----------
  function stop(tell = true) {
    const me = v; v = null; if (!me) return; clearInterval(tick);
    for (const p of me.peers.values()) { clearTimeout(p.wait); p.pc.onconnectionstatechange = null; p.pc.close(); p.audio.srcObject = null; }
    me.mic?.getTracks().forEach(t => t.stop()); me.sound?.close().catch(() => {});
    if (tell && me.id) post('voice', { code: me.code, on: false, id: me.id }).catch(() => {}); paint();
  }
  async function join(talk) {
    if (busy || v) return; busy = true; paint(); const at = code; let mic = null;
    try {
      if (talk) {
        try { mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
        catch (e) { throw new Error(e.name === 'NotFoundError' ? tx('No encuentro ningún micrófono') : tx('No hay permiso para usar el micrófono. Puedes darlo en los ajustes del navegador o entrar solo a escuchar.')); }
      }
      if (code !== at) { mic?.getTracks().forEach(t => t.stop()); return; }
      const me = v = { code: at, mic, muted: !talk, peers: new Map(), id: '', n: 0, ice: [] }, r = await post('voice', { code: at, on: true, muted: !talk });
      if (v !== me) { post('voice', { code: at, on: false, id: r.id }).catch(() => {}); return; }
      Object.assign(me, { id: r.id, n: r.n, ice: r.ice });
      if (mic) { mic.getAudioTracks()[0].onended = () => { if (v === me) { stop(); toast(tx('El micrófono se ha desconectado')); } }; try { me.sound = new AudioContext(); me.meter = me.sound.createAnalyser(); me.meter.fftSize = 512; me.sound.createMediaStreamSource(mic).connect(me.meter); } catch {} }
      tick = setInterval(meter, 250); write(talk ? 'hablar' : 'oir'); for (const id of r.peers) call(id);
    } catch (e) { if (v && !v.id) v = null; mic?.getTracks().forEach(t => t.stop()); throw e; } finally { busy = false; paint(); }
  }
  // Al cerrar la página se avisa enseguida; si no, el servidor tardaría unos segundos en darse cuenta
  addEventListener('pagehide', () => { const me = v; if (!me?.id) return; navigator.sendBeacon('api/voice', new Blob([JSON.stringify({ code: me.code, on: false, id: me.id })], { type: 'application/json' })); stop(false); });
  const ask = () => openDialog(tx`<h2 id="dlg-t">Hablar con la mesa</h2><p>Te oirán las personas de esta mesa que también estén en la voz. No se graba.</p><p>El sonido va directo de un dispositivo a otro. Por eso, quien esté en la voz podría averiguar la dirección IP de tu conexión.</p><div class="stack"><button class="btn" data-do="voz-in" data-v="1">Usar el micrófono</button><button class="btn quiet" data-do="voz-in" data-v="">Solo escuchar</button><button class="btn quiet" data-do="close">Cancelar</button></div>`);

  return {
    /** Al abrir una mesa y al salir de ella (sin código). */
    open(c = '') { if (c !== code) { stop(); list = []; told = new Set(); people = 0; sat = false; } code = c; paint(); },
    /** Con cada cambio de la mesa. */
    table(t) { const n = t.seats.filter(s => s && !s.bot).length, on = t.you >= 0; if (v && !on) stop(); if (n !== people || on !== sat) { people = n; sat = on; paint(); } },
    on: {
      voice(x) {
        if (v?.id && x.n < v.n) return; list = x.list;
        if (v?.id) { const mine = list.find(p => p.me); if (mine?.id !== v.id) { stop(false); toast(mine ? tx('Has entrado en la voz desde otro dispositivo') : tx('La voz se ha cortado. Vuelve a entrar')); return; } for (const id of [...v.peers.keys()]) if (!list.some(p => p.id === id)) drop(id); }
        paint();
      },
      signal
    },
    actions: {
      async voz() {
        if (v?.id) { if (!v.mic) return toast(tx('Estás solo escuchando. Para hablar, sal de la voz y vuelve a entrar')); const me = v; me.muted = !me.muted; me.mic.getAudioTracks().forEach(t => { t.enabled = !me.muted; }); paint(); await post('voice', { code: me.code, id: me.id, muted: me.muted }); return; }
        if (!window.isSecureContext || !navigator.mediaDevices || !window.RTCPeerConnection) return toast(tx('La voz solo funciona si la escuela se abre con https'));
        const last = read(); if (last) await join(last === 'hablar'); else ask();
      },
      async 'voz-in'(b) { dlg.close(); await join(!!b.dataset.v); },
      'voz-out'() { stop(); write(''); },
      'voz-off'(b) { const p = v?.peers.get(b.dataset.id); if (p) { p.off = !p.off; p.audio.muted = p.off; paint(); } },
      async 'voz-flag'(b) { if (!sure(tx('¿Avisar al equipo de lo que dice esta persona? La voz no se graba: el equipo solo verá su apodo y la mesa.'))) return; await post('report', { kind: 'voice', id: b.dataset.id, code }); told.add(b.dataset.id); paint(); toast(tx('Gracias. Lo revisará el equipo')); }
    }
  };
}
