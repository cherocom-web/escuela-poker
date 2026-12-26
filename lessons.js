export const RANKING = [
  ['Escalera real', 'As Ks Qs Js 10s', 'Del 10 al as, del mismo palo', '0,003 %'],
  ['Escalera de color', '9h 8h 7h 6h 5h', 'Cinco seguidas del mismo palo', '0,028 %'],
  ['Póker', 'Qs Qh Qd Qc 7h', 'Cuatro cartas iguales', '0,17 %'],
  ['Full house', 'Ks Kh Kd 4s 4c', 'Un trío y una pareja', '2,6 %'],
  ['Color', 'Ah Jh 8h 6h 3h', 'Cinco del mismo palo', '3,0 %'],
  ['Escalera', '9s 8h 7d 6c 5s', 'Cinco seguidas de cualquier palo', '4,6 %'],
  ['Trío', '8s 8h 8d Kc 3s', 'Tres cartas iguales', '4,8 %'],
  ['Doble pareja', 'Js Jh 4d 4c As', 'Dos parejas distintas', '23,5 %'],
  ['Pareja', 'As Ah Kd 9c 4s', 'Dos cartas iguales', '43,8 %'],
  ['Carta alta', 'As Jh 9d 6c 3s', 'Nada de lo anterior', '17,4 %']
];
export const STEPS = [
  { t: 'Antes del flop', n: 0, x: 'Recibes dos cartas que solo ves tú. Los dos jugadores a la izquierda del botón ya han puesto las ciegas. Por turnos, cada uno paga, sube o se retira.' },
  { t: 'Flop', n: 3, x: 'Salen tres cartas comunes. Tienes cuatro corazones: te falta uno para el color. El rival ya tiene pareja de reyes. Hay otra ronda de apuestas.' },
  { t: 'Turn', n: 4, x: 'Sale la cuarta carta y no te ayuda. Queda una sola carta por salir, así que tus opciones bajan casi a la mitad.' },
  { t: 'River', n: 5, x: 'La última carta es un corazón. Completas el color y ganas a su pareja. Es la última ronda para apostar.' },
  { t: 'Se enseñan las cartas', n: 5, x: 'Cada jugador usa sus mejores cinco cartas entre las siete. Color gana a pareja: el bote es tuyo.', end: true }
];
export const TERMS = [
  ['Botón', 'La posición que habla la última tras el flop. Avanza un sitio en cada mano.'],
  ['Ciegas', 'Apuestas obligatorias de dos jugadores antes de repartir.'],
  ['Pasar', 'Seguir en la mano sin poner fichas. Solo se puede si nadie ha apostado.'],
  ['Outs', 'Las cartas que quedan y que mejoran tu mano para ganar.'],
  ['Equity', 'La parte del bote que te toca de media según tus opciones.'],
  ['Pot odds', 'Lo que pagas dividido entre el bote final. Si tu equity es mayor, pagar compensa.'],
  ['All-in', 'Apostar todas tus fichas. Sigues en la mano y optas a la parte que has igualado.'],
  ['Bote paralelo', 'El bote que se juegan los que tienen más fichas que quien fue all-in.']
];
// [pregunta, opciones, índice correcto, explicación]
export const QUIZ = [
  ['¿Qué mano gana?', ['Color', 'Escalera'], 0, 'El color es más difícil de conseguir que la escalera.'],
  ['¿Qué mano gana?', ['Trío', 'Doble pareja'], 0, 'El trío va justo por encima de la doble pareja.'],
  ['¿Qué mano gana?', ['Color', 'Full house'], 1, 'El full house gana al color. Solo lo superan el póker y las escaleras de color.'],
  ['¿Cuántas cartas propias recibes en Texas Hold\'em?', ['Dos', 'Cuatro', 'Cinco'], 0, 'Dos tapadas. Las otras cinco son comunes.'],
  ['¿Cuántas cartas forman tu jugada final?', ['Cinco', 'Seis', 'Siete'], 0, 'Siempre las mejores cinco entre las siete disponibles.'],
  ['En la mesa hay A-K-Q-J-10 de distintos palos y nadie puede hacer color ni nada mejor. ¿Quién gana?', ['Quien tenga un as', 'Se reparte el bote'], 1, 'Todos juegan la misma escalera de la mesa. Los palos no desempatan.'],
  ['Los dos tenéis pareja de ases. Tú llevas un rey y el rival una reina. En la mesa no hay ni reyes ni reinas. ¿Quién gana?', ['Tú', 'El rival', 'Empate'], 0, 'A igualdad de pareja decide la carta más alta que la acompaña, el kicker.'],
  ['Nadie ha apostado y te toca. ¿Qué opción no te cuesta fichas y te mantiene en la mano?', ['Pasar', 'Pagar', 'Retirarte'], 0, 'Si nadie ha apostado, pasar es gratis. No hace falta retirarse.'],
  ['El bote tiene 100 con la apuesta del rival incluida. Pagar cuesta 50. ¿Qué equity necesitas?', ['25 %', '33 %', '50 %'], 1, 'Pagas 50 para un bote final de 150. 50 entre 150 es un 33 %.'],
  ['Tienes cuatro corazones tras el flop. ¿Cuántas cartas completan tu color?', ['9', '11', '13'], 0, 'Hay 13 corazones y ya ves 4. Quedan 9.'],
  ['Con 9 outs en el flop, ¿qué probabilidad tienes de ligar viendo turn y river?', ['Un 18 %', 'Un 35 %', 'Un 50 %'], 1, 'Truco: con dos cartas por salir, multiplica los outs por 4. Da 36 %; el valor exacto es 35 %.'],
  ['¿Quién habla primero después del flop?', ['El botón', 'El primero que siga en la mano a la izquierda del botón'], 1, 'Por eso el botón es la mejor posición: ve lo que hacen todos antes de decidir.'],
  ['Con as y rey de distinto palo, ¿cada cuánto sale al menos un as o un rey en el flop?', ['1 de cada 3 veces', '1 de cada 2 veces', '2 de cada 3 veces'], 0, 'Alrededor del 32 %. Lo normal es fallar el flop.'],
  ['Pareja de ases contra una mano al azar, los dos all-in antes del flop. ¿Cuánto gana?', ['Un 65 %', 'Un 85 %', 'Un 99 %'], 1, 'Es la mejor mano inicial y aun así pierde unas 15 de cada 100 veces.'],
  ['Vas all-in con 200 fichas. Dos rivales con 500 pagan y siguen apostando. ¿A qué bote optas?', ['A todo', 'Solo al bote principal, de 600'], 1, 'Ganas como mucho 200 de cada jugador. Lo demás va a un bote paralelo.']
];
