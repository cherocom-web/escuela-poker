// Todavía no hay eventos reales: los de arranque son ejemplos y van marcados como tales.
const blackjackEvents = () => [{ id: 'ej4', title: 'Noche de Blackjack', type: 'Blackjack', weekday: 5, time: '21:00', price: '', info: 'Mesa para principiantes y habituales.', sample: true, going: {} }];
const base = () => ({
  users: {}, games: [],
  events: [
    { id: 'ej1', title: 'Clase para principiantes', type: 'Clase', weekday: 2, time: '19:00', price: 'Gratis', info: 'Reglas, ranking de manos y unas manos guiadas.', sample: true, going: {} },
    { id: 'ej2', title: "Torneo semanal Texas Hold'em", type: 'Torneo', weekday: 4, time: '21:00', price: '', info: 'Ciegas progresivas.', sample: true, going: {} },
    { id: 'ej3', title: 'Mesa de cash', type: 'Cash', weekday: 6, time: '22:00', price: '', info: 'Mesa abierta: entras y sales cuando quieras.', sample: true, going: {} }
  ],
  polls: [
    { id: 'p1', q: '¿Qué día te va mejor para un torneo?', options: ['Jueves', 'Viernes', 'Sábado', 'Domingo'], votes: {}, by: 'Escuela', at: Date.now(), open: true },
    { id: 'p2', q: '¿Qué te cuesta más del póker?', options: ['Recordar qué mano gana', 'Saber cuándo retirarme', 'Calcular el bote', 'Decidir cuánto apostar'], votes: {}, by: 'Escuela', at: Date.now(), open: true }
  ],
  questions: [
    { id: 'q1', text: '¿Hace falta experiencia para jugar en el casino?', by: 'Escuela', at: Date.now(), up: {}, answers: [{ id: 'a1', by: 'Escuela', at: Date.now(), text: 'No. Según casinomenorca.es hay mesas adaptadas a principiantes.' }] }
  ]
});

/** Datos de arranque, o los existentes puestos al día. */
export function prepare(data) {
  data ??= base();
  if (!data.v) { data.events.push(...blackjackEvents()); data.v = 2; }
  // Versión 3: fuera las fechas de 2026 que ya pasaron, y nadie queda apuntado a un ejemplo
  if (data.v < 3) { data.events = data.events.filter(e => !['pub1', 'pub2', 'pub3'].includes(e.id)); for (const e of data.events) if (e.sample) e.going = {}; data.v = 3; }
  // Versión 4: cada persona tiene su ficha y aparte van sus sesiones, para poder entrar desde varios dispositivos
  if (data.v < 4) {
    const users = {}; data.sessions = {};
    for (const [k, u] of Object.entries(data.users)) { users[u.id] = u; data.sessions[k] = { u: u.id, at: Date.now() }; }
    data.users = users; data.reports = []; data.v = 4;
  }
  return data;
}
