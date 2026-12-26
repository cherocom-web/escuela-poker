import { tx, share } from './i18n.js';
export const RANKING = [
  [tx('Escalera real'), 'As Ks Qs Js 10s', tx('Del 10 al as, del mismo palo'), share('0,003 %')],
  [tx('Escalera de color'), '9h 8h 7h 6h 5h', tx('Cinco seguidas del mismo palo'), share('0,028 %')],
  [tx('Póker'), 'Qs Qh Qd Qc 7h', tx('Cuatro cartas iguales'), share('0,17 %')],
  [tx('Full house'), 'Ks Kh Kd 4s 4c', tx('Un trío y una pareja'), share('2,6 %')],
  [tx('Color'), 'Ah Jh 8h 6h 3h', tx('Cinco del mismo palo'), share('3,0 %')],
  [tx('Escalera'), '9s 8h 7d 6c 5s', tx('Cinco seguidas de cualquier palo'), share('4,6 %')],
  [tx('Trío'), '8s 8h 8d Kc 3s', tx('Tres cartas iguales'), share('4,8 %')],
  [tx('Doble pareja'), 'Js Jh 4d 4c As', tx('Dos parejas distintas'), share('23,5 %')],
  [tx('Pareja'), 'As Ah Kd 9c 4s', tx('Dos cartas iguales'), share('43,8 %')],
  [tx('Carta alta'), 'As Jh 9d 6c 3s', tx('Nada de lo anterior'), share('17,4 %')]
];
export const STEPS = [
  { t: tx('Antes del flop'), n: 0, x: tx('Recibes dos cartas que solo ves tú. Los dos jugadores a la izquierda del botón ya han puesto las ciegas. Por turnos, cada uno paga, sube o se retira.') },
  { t: tx('Flop'), n: 3, x: tx('Salen tres cartas comunes. Tienes cuatro corazones: te falta uno para el color. El rival ya tiene pareja de reyes. Hay otra ronda de apuestas.') },
  { t: tx('Turn'), n: 4, x: tx('Sale la cuarta carta y no te ayuda. Queda una sola carta por salir, así que tus opciones bajan casi a la mitad.') },
  { t: tx('River'), n: 5, x: tx('La última carta es un corazón. Completas el color y ganas a su pareja. Es la última ronda para apostar.') },
  { t: tx('Se enseñan las cartas'), n: 5, x: tx('Cada jugador usa sus mejores cinco cartas entre las siete. Color gana a pareja: el bote es tuyo.'), end: true }
];
export const TERMS = [
  [tx('Botón'), tx('La posición que habla la última tras el flop. Avanza un sitio en cada mano.')],
  [tx('Ciegas'), tx('Apuestas obligatorias de dos jugadores antes de repartir.')],
  [tx('Pasar'), tx('Seguir en la mano sin poner fichas. Solo se puede si nadie ha apostado.')],
  [tx('Outs'), tx('Las cartas que quedan y que mejoran tu mano para ganar.')],
  [tx('Equity'), tx('La parte del bote que te toca de media según tus opciones.')],
  [tx('Pot odds'), tx('Lo que pagas dividido entre el bote final. Si tu equity es mayor, pagar compensa.')],
  [tx('All-in'), tx('Apostar todas tus fichas. Sigues en la mano y optas a la parte que has igualado.')],
  [tx('Bote paralelo'), tx('El bote que se juegan los que tienen más fichas que quien fue all-in.')]
];
// [pregunta, opciones, índice correcto, explicación]
export const QUIZ = [
  [tx('¿Qué mano gana?'), [tx('Color'), tx('Escalera')], 0, tx('El color es más difícil de conseguir que la escalera.')],
  [tx('¿Qué mano gana?'), [tx('Trío'), tx('Doble pareja')], 0, tx('El trío va justo por encima de la doble pareja.')],
  [tx('¿Qué mano gana?'), [tx('Color'), tx('Full house')], 1, tx('El full house gana al color. Solo lo superan el póker y las escaleras de color.')],
  [tx('¿Cuántas cartas propias recibes en Texas Hold\'em?'), [tx('Dos'), tx('Cuatro'), tx('Cinco')], 0, tx('Dos tapadas. Las otras cinco son comunes.')],
  [tx('¿Cuántas cartas forman tu jugada final?'), [tx('Cinco'), tx('Seis'), tx('Siete')], 0, tx('Siempre las mejores cinco entre las siete disponibles.')],
  [tx('En la mesa hay A-K-Q-J-10 de distintos palos y nadie puede hacer color ni nada mejor. ¿Quién gana?'), [tx('Quien tenga un as'), tx('Se reparte el bote')], 1, tx('Todos juegan la misma escalera de la mesa. Los palos no desempatan.')],
  [tx('Los dos tenéis pareja de ases. Tú llevas un rey y el rival una reina. En la mesa no hay ni reyes ni reinas. ¿Quién gana?'), [tx('Tú'), tx('El rival'), tx('Empate')], 0, tx('A igualdad de pareja decide la carta más alta que la acompaña, el kicker.')],
  [tx('Nadie ha apostado y te toca. ¿Qué opción no te cuesta fichas y te mantiene en la mano?'), [tx('Pasar'), tx('Pagar'), tx('Retirarte')], 0, tx('Si nadie ha apostado, pasar es gratis. No hace falta retirarse.')],
  [tx('El bote tiene 100 con la apuesta del rival incluida. Pagar cuesta 50. ¿Qué equity necesitas?'), [share('25 %'), share('33 %'), share('50 %')], 1, tx('Pagas 50 para un bote final de 150. 50 entre 150 es un 33 %.')],
  [tx('Tienes cuatro corazones tras el flop. ¿Cuántas cartas completan tu color?'), ['9', '11', '13'], 0, tx('Hay 13 corazones y ya ves 4. Quedan 9.')],
  [tx('Con 9 outs en el flop, ¿qué probabilidad tienes de ligar viendo turn y river?'), [tx('Un 18 %'), tx('Un 35 %'), tx('Un 50 %')], 1, tx('Truco: con dos cartas por salir, multiplica los outs por 4. Da 36 %; el valor exacto es 35 %.')],
  [tx('¿Quién habla primero después del flop?'), [tx('El botón'), tx('El primero que siga en la mano a la izquierda del botón')], 1, tx('Por eso el botón es la mejor posición: ve lo que hacen todos antes de decidir.')],
  [tx('Con as y rey de distinto palo, ¿cada cuánto sale al menos un as o un rey en el flop?'), [tx('1 de cada 3 veces'), tx('1 de cada 2 veces'), tx('2 de cada 3 veces')], 0, tx('Alrededor del 32 %. Lo normal es fallar el flop.')],
  [tx('Pareja de ases contra una mano al azar, los dos all-in antes del flop. ¿Cuánto gana?'), [tx('Un 65 %'), tx('Un 85 %'), tx('Un 99 %')], 1, tx('Es la mejor mano inicial y aun así pierde unas 15 de cada 100 veces.')],
  [tx('Vas all-in con 200 fichas. Dos rivales con 500 pagan y siguen apostando. ¿A qué bote optas?'), [tx('A todo'), tx('Solo al bote principal, de 600')], 1, tx('Ganas como mucho 200 de cada jugador. Lo demás va a un bote paralelo.')]
];
