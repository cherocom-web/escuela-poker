import { tx } from './i18n.js';
// El curso: lecciones cortas con dos o tres pasos y tres preguntas. Lo usan la pantalla y también la escuela, que comprueba las respuestas.
// Paso: { t: título, x: texto, c: [[etiqueta, cartas]] }. Pregunta: [enunciado, opciones, índice correcto, explicación, [[etiqueta, cartas]]]
export const CURSO = {
  poker: [
    { id: 'p1', t: tx('La idea del juego'), steps: [
      { t: tx('Dos cartas tuyas'), x: tx('En Texas Hold’em cada jugador recibe dos cartas que solo ve él.'), c: [[tx('Tú'), 'As Kd']] },
      { t: tx('Cinco para todos'), x: tx('En el centro salen cinco cartas que usan todos. Tu jugada son las mejores cinco entre las siete.'), c: [[tx('Tú'), 'As Kd'], [tx('Mesa'), 'Ah 9c 4s Jd 2h']] },
      { t: tx('Dos formas de ganar'), x: tx('Te llevas el bote si tienes la mejor jugada al final, o si todos los demás se retiran antes.') }],
      q: [[tx('¿Cuántas cartas forman tu jugada?'), [tx('Dos'), tx('Cinco'), tx('Siete')], 1, tx('Siempre cinco: las mejores entre tus dos y las cinco de la mesa.')],
        [tx('¿Qué jugada tienes?'), [tx('Pareja de ases'), tx('Pareja de reyes'), tx('Nada')], 0, tx('Tu as y el de la mesa hacen pareja.'), [[tx('Tú'), 'As Kd'], [tx('Mesa'), 'Ah 9c 4s Jd 2h']]],
        [tx('Todos se retiran menos tú. ¿Qué pasa?'), [tx('Ganas el bote sin enseñar cartas'), tx('Se reparte otra vez'), tx('Tienes que enseñar tu mano')], 0, tx('Si nadie sigue, el bote es tuyo aunque lleves una mano mala.')]] },
    { id: 'p2', t: tx('Qué mano gana'), steps: [
      { t: tx('Las de cada día'), x: tx('De menos a más: carta alta, pareja, doble pareja y trío. La mayoría de los botes se ganan con una de estas.'), c: [[tx('Pareja'), '8s 8h'], [tx('Doble pareja'), 'Js Jh 4d 4c'], [tx('Trío'), '7s 7h 7d']] },
      { t: tx('Las fuertes'), x: tx('Después van la escalera (cinco seguidas), el color (cinco del mismo palo) y el full (trío y pareja).'), c: [[tx('Escalera'), '9s 8h 7d 6c 5s'], [tx('Color'), 'Ah Jh 8h 6h 3h'], [tx('Full'), 'Ks Kh Kd 4s 4c']] },
      { t: tx('Si empatáis'), x: tx('Con la misma pareja decide la carta más alta que la acompaña. Se llama kicker.'), c: [[tx('Tú'), 'As Kd'], [tx('Rival'), 'Ac Qh'], [tx('Mesa'), 'Ah 9c 4s 7d 2h']] }],
      q: [[tx('¿Qué gana?'), [tx('Color'), tx('Escalera')], 0, tx('El color es más difícil de conseguir, así que vale más.'), [[tx('Color'), 'Ah Jh 8h 6h 3h'], [tx('Escalera'), '9s 8h 7d 6c 5s']]],
        [tx('¿Quién gana?'), [tx('Tú'), tx('El rival'), tx('Empate')], 0, tx('Los dos tenéis pareja de ases, y tu rey es más alto que su reina.'), [[tx('Tú'), 'As Kd'], [tx('Rival'), 'Ac Qh'], [tx('Mesa'), 'Ah 9c 4s 7d 2h']]],
        [tx('¿Quién gana?'), [tx('Tú, con color'), tx('El rival, con full')], 1, tx('El full gana al color.'), [[tx('Tú'), 'Kh 6h'], [tx('Rival'), '9d 9c'], [tx('Mesa'), '9h 4h 4s 2h Jd']]]] },
    { id: 'p3', t: tx('Una mano de principio a fin'), steps: [
      { t: tx('Las ciegas'), x: tx('Antes de repartir, dos jugadores ponen una apuesta obligatoria: la ciega pequeña y la grande. Así siempre hay algo que ganar.') },
      { t: tx('Cuatro rondas'), x: tx('Se apuesta cuatro veces: con tus dos cartas, tras el flop (tres cartas), tras el turn (la cuarta) y tras el river (la quinta).'), c: [[tx('Flop'), 'Kh 7h 2c'], [tx('Turn'), '4s'], [tx('River'), '9h']] },
      { t: tx('El botón'), x: tx('Una ficha marca al jugador que habla el último después del flop. Es el mejor sitio, porque ve lo que hacen los demás. En cada mano pasa al siguiente.') }],
      q: [[tx('¿Cuántas cartas salen en el flop?'), [tx('Una'), tx('Tres'), tx('Cinco')], 1, tx('Tres de golpe. Después salen una y una.')],
        [tx('¿Para qué sirven las ciegas?'), [tx('Para que haya algo que ganar en cada mano'), tx('Para pagar al casino'), tx('Para elegir quién reparte')], 0, tx('Sin ellas todos esperarían a tener ases.')],
        [tx('¿Por qué es bueno estar en el botón?'), [tx('Recibes mejores cartas'), tx('Hablas el último tras el flop'), tx('No pones apuestas')], 1, tx('Decides sabiendo lo que han hecho los demás.')]] },
    { id: 'p4', t: tx('Pasar, pagar, subir o retirarte'), steps: [
      { t: tx('Si nadie ha apostado'), x: tx('Puedes pasar, que es gratis, o apostar. No tiene sentido retirarse si seguir no cuesta nada.') },
      { t: tx('Si alguien ha apostado'), x: tx('Puedes pagar lo mismo, subir o retirarte. Al retirarte pierdes solo lo que ya habías puesto.') },
      { t: tx('All-in'), x: tx('Es apostar todas tus fichas. Sigues en la mano hasta el final, pero solo optas a la parte del bote que has igualado.') }],
      q: [[tx('Nadie ha apostado y tu mano es mala. ¿Qué haces?'), [tx('Pasar'), tx('Retirarte')], 0, tx('Pasar es gratis y puede salir una carta que te ayude.')],
        [tx('Has puesto 20 y te retiras. ¿Cuánto pierdes?'), [tx('Nada'), tx('Los 20'), tx('Todas tus fichas')], 1, tx('Pierdes lo que ya estaba en el bote, y nada más.')],
        [tx('Vas all-in con 200 y dos rivales con 500 siguen. ¿Cuánto puedes ganar de cada uno?'), ['200', '500'], 0, tx('Solo lo que has igualado. El resto se lo juegan entre ellos.')]] },
    { id: 'p5', t: tx('Con qué cartas jugar'), steps: [
      { t: tx('Menos es más'), x: tx('Retirarse antes del flop es lo normal. En una mesa de seis, jugar una de cada cuatro manos ya es bastante.') },
      { t: tx('Buenas para empezar'), x: tx('Parejas altas, dos cartas altas y cartas altas del mismo palo.'), c: [[tx('Pareja alta'), 'Qs Qd'], [tx('Dos altas'), 'Ad Kc'], [tx('Mismo palo'), 'Kh Qh']] },
      { t: tx('Tu sitio importa'), x: tx('Si hablas de los primeros, juega solo lo mejor. Cerca del botón puedes abrir la mano a más cartas.') }],
      q: [[tx('¿Con cuál empiezas mejor?'), [tx('As y rey'), tx('Siete y dos')], 0, tx('Siete y dos de distinto palo es de las peores manos que hay.'), [['A', 'Ad Kc'], ['B', '7d 2c']]],
        [tx('Hablas el primero y llevas esta mano. ¿Qué haces?'), [tx('Jugarla'), tx('Retirarte')], 1, tx('Es una mano floja, y detrás quedan jugadores que pueden tener algo mejor.'), [[tx('Tú'), 'Jd 5c']]],
        [tx('¿Dónde puedes jugar más manos?'), [tx('Hablando de los primeros'), tx('En el botón')], 1, tx('En el botón tienes más información para decidir.')]] },
    { id: 'p6', t: tx('Las cartas que te faltan'), steps: [
      { t: tx('Qué es un out'), x: tx('Un out es una carta que todavía puede salir y que mejora tu mano. Aquí tienes cuatro corazones: quedan nueve en la baraja.'), c: [[tx('Tú'), 'Ah Jh'], [tx('Mesa'), 'Kh 7h 2c']] },
      { t: tx('Un truco para contar'), x: tx('Multiplica tus outs por 4 si faltan dos cartas, o por 2 si falta una. Con 9 outs: cerca del 36 % y del 18 %.') },
      { t: tx('Escaleras'), x: tx('Si te sirve una carta por cada lado, tienes ocho outs. Si solo te sirve la del medio, cuatro.'), c: [[tx('Por los dos lados'), '9s 8h 7d 6c'], [tx('Por el medio'), '9s 8h 6c 5d']] }],
      q: [[tx('¿Cuántas cartas completan tu color?'), ['4', '9', '13'], 1, tx('Hay 13 picas y ves 4. Quedan 9.'), [[tx('Tú'), 'As 8s'], [tx('Mesa'), 'Ks 5s 2d']]],
        [tx('¿Cuántas cartas completan esta escalera?'), ['4', '8'], 1, tx('Sirven los cuatro cincos y los cuatro dieces.'), [[tx('Tú'), '9s 8h'], [tx('Mesa'), '7d 6c 2s']]],
        [tx('Tienes 8 outs y falta una carta. ¿Qué opciones tienes, más o menos?'), [tx('Un 8 %'), tx('Un 16 %'), tx('Un 32 %')], 1, tx('Con una carta por salir se multiplica por 2: 8 × 2 = 16.')]] },
    { id: 'p7', t: tx('¿Sale a cuenta pagar?'), steps: [
      { t: tx('El precio'), x: tx('Divide lo que te cuesta pagar entre el bote que quedará. Si hay 100 y pagas 50, el bote será de 150: necesitas ganar 1 de cada 3 veces.') },
      { t: tx('Tus opciones'), x: tx('Compara ese precio con tus opciones de ganar. Si ganas más veces de las que necesitas, paga. Si no, retírate.') },
      { t: tx('Un ejemplo'), x: tx('Te falta una carta para el color y solo queda una por salir: ganas cerca del 18 %. Pagar 50 para un bote de 150 pide un 33 %. No sale a cuenta.'), c: [[tx('Tú'), 'Ah Jh'], [tx('Mesa'), 'Kh 7h 2c 4s']] }],
      q: [[tx('En el bote hay 80 y pagar cuesta 20. ¿Qué necesitas?'), [tx('Un 20 %'), tx('Un 25 %'), tx('Un 50 %')], 0, tx('Pagas 20 para un bote de 100. 20 entre 100 es un 20 %.')],
        [tx('Ganas el 35 % de las veces y necesitas el 20 %. ¿Qué haces?'), [tx('Pagar'), tx('Retirarte')], 0, tx('Ganas más de lo que te cuesta, así que a la larga compensa.')],
        [tx('Hay 60 en el bote y pagar cuesta 60. Tienes un 18 %. ¿Qué haces?'), [tx('Pagar'), tx('Retirarte')], 1, tx('Necesitas la mitad (60 de 120) y solo tienes un 18 %.')]] },
    { id: 'p8', t: tx('Apostar y farolear'), steps: [
      { t: tx('Apuesta tus buenas manos'), x: tx('Si crees que vas por delante, apuesta. Así pagan los que llevan algo peor y los que buscan una carta.') },
      { t: tx('Cuánto'), x: tx('Entre la mitad del bote y el bote entero suele ir bien. Muy poco invita a seguir a todos. Demasiado asusta a las manos que te pagarían.') },
      { t: tx('El farol'), x: tx('Es apostar con una mano mala para que se retiren. Funciona mejor contra un solo rival. Contra quien lo paga todo, no lo hagas.') }],
      q: [[tx('Tienes trío y el rival puede buscar color. ¿Qué haces?'), [tx('Pasar para esconderlo'), tx('Apostar')], 1, tx('Si pasas, le dejas ver otra carta gratis.'), [[tx('Tú'), '7s 7d'], [tx('Mesa'), '7h Kh 4h']]],
        [tx('Hay 100 en el bote y tienes una mano fuerte. ¿Qué apuesta es razonable?'), ['5', '70', '900'], 1, tx('Con 70 pagan manos peores y seguir no les sale barato.')],
        [tx('¿Contra quién no conviene farolear?'), [tx('Contra quien paga siempre'), tx('Contra quien se retira mucho')], 0, tx('Un farol solo gana si el otro se retira.')]] },
    { id: 'p9', t: tx('Jugar con cabeza'), steps: [
      { t: tx('La suerte pesa'), x: tx('Hasta con dos ases pierdes unas 15 de cada 100 veces contra una mano cualquiera. Decidir bien no garantiza ganar hoy.'), c: [[tx('Tú'), 'As Ah']] },
      { t: tx('No persigas lo perdido'), x: tx('Subir las apuestas para recuperar suele acabar peor. Si estás enfadado o cansado, para.') },
      { t: tx('Pon un límite antes'), x: tx('Decide cuánto tiempo y cuánto dinero antes de empezar, y no lo cambies durante la partida. Aquí las fichas no valen nada; en una sala, sí.') }],
      q: [[tx('Pierdes con dos ases. ¿Jugaste mal?'), [tx('Sí, seguro'), tx('No tiene por qué')], 1, tx('Era la mejor mano para empezar, y a veces se pierde igual.')],
        [tx('Llevas una mala racha. ¿Qué es lo mejor?'), [tx('Apostar más para recuperar'), tx('Parar un rato')], 1, tx('Perseguir lo perdido es una de las señales de alerta del juego.')],
        [tx('¿Cuándo se decide el límite?'), [tx('Antes de empezar'), tx('Cuando vayas perdiendo')], 0, tx('En caliente cuesta mucho más respetarlo.')]] }
  ],
  blackjack: [
    { id: 'b1', t: tx('Cuánto vale cada carta'), steps: [
      { t: tx('El objetivo'), x: tx('Juegas contra la banca. Ganas si te acercas más a 21 que ella, o si ella se pasa. Si te pasas tú, pierdes al momento.') },
      { t: tx('Los valores'), x: tx('Del 2 al 10 valen lo que marcan. Jota, reina y rey valen 10.'), c: [[tx('Suma 18'), 'Kh 8c'], [tx('Suma 15'), '9d 6s']] },
      { t: tx('El as'), x: tx('Vale 11, o 1 si con 11 te pasas.'), c: [[tx('Suma 17'), 'Ah 6c'], [tx('Suma 16'), 'Ah 6c 9d']] }],
      q: [[tx('¿Cuánto suma?'), ['15', '16', '26'], 1, tx('Con 11 te pasarías, así que el as vale 1: 1 + 6 + 9 = 16.'), [[tx('Tú'), 'Ah 6c 9d']]],
        [tx('¿Cuánto suma?'), ['20', '23', '13'], 0, tx('Las figuras valen 10.'), [[tx('Tú'), 'Kd Qs']]],
        [tx('Te pasas de 21 y después la banca también se pasa. ¿Quién gana?'), [tx('Tú'), tx('La banca'), tx('Empate')], 1, tx('Si te pasas pierdes al momento, sin esperar a la banca.')]] },
    { id: 'b2', t: tx('Una mano de principio a fin'), steps: [
      { t: tx('Apuestas y cartas'), x: tx('Pones tu apuesta y recibes dos cartas. La banca enseña una.'), c: [[tx('Banca'), '6d'], [tx('Tú'), '8h 3c']] },
      { t: tx('La banca no elige'), x: tx('Tiene que pedir hasta 16 y plantarse con 17 o más.') },
      { t: tx('Qué cobras'), x: tx('Si ganas, cobras lo mismo que has apostado. Un as con un 10 o una figura en las dos primeras cartas es blackjack y paga 3 a 2: con 10 ganas 15.'), c: [[tx('Blackjack'), 'As Kh']] }],
      q: [[tx('La banca tiene 16. ¿Qué hace?'), [tx('Pide'), tx('Se planta'), tx('Lo que quiera')], 0, tx('Hasta 16 está obligada a pedir.')],
        [tx('Apuestas 10 y te sale blackjack. La banca no lo tiene. ¿Cuánto ganas?'), ['10', '15', '20'], 1, tx('Paga 3 a 2: 15 por cada 10.')],
        [tx('Tú sumas 18 y la banca también. ¿Qué pasa?'), [tx('Gana la banca'), tx('Recuperas tu apuesta')], 1, tx('Es un empate: ni ganas ni pierdes.')]] },
    { id: 'b3', t: tx('Pedir o plantarse'), steps: [
      { t: tx('Con 17 o más'), x: tx('Plántate. Es más fácil pasarse que mejorar.') },
      { t: tx('Con 11 o menos'), x: tx('Nunca te plantes: con una carta no te puedes pasar.') },
      { t: tx('Entre 12 y 16'), x: tx('Mira la carta de la banca. Si es de 2 a 6, plántate, porque se pasa a menudo. Con 12, hazlo solo si es de 4 a 6. Si es un 7 o más, pide.'), c: [[tx('Banca floja'), '6d'], [tx('Tú'), '10c 4h']] }],
      q: [[tx('¿Qué haces?'), [tx('Pedir'), tx('Plantarte')], 1, tx('La banca está floja con un 6. Deja que se pase ella.'), [[tx('Banca'), '6d'], [tx('Tú'), '10c 4h']]],
        [tx('¿Qué haces?'), [tx('Pedir'), tx('Plantarte')], 0, tx('Contra un 10, plantarte con 14 pierde más veces.'), [[tx('Banca'), '10d'], [tx('Tú'), '10c 4h']]],
        [tx('¿Qué haces?'), [tx('Pedir'), tx('Plantarte')], 1, tx('Con 18 te pasarías casi siempre.'), [[tx('Banca'), '9d'], [tx('Tú'), '10c 8h']]]] },
    { id: 'b4', t: tx('Manos con as'), steps: [
      { t: tx('El as te protege'), x: tx('Con un as que vale 11 no te pasas al pedir una carta: si hace falta, pasa a valer 1.'), c: [[tx('Suma 16'), 'As 5d']] },
      { t: tx('Hasta 17, pide'), x: tx('Un 17 con as es una mano floja y no pierdes nada por intentar mejorarla.'), c: [[tx('Suma 17'), 'As 6d']] },
      { t: tx('Con 19 o 20, plántate'), x: tx('Ya tienes una mano muy buena.'), c: [[tx('Suma 19'), 'As 8d']] }],
      q: [[tx('¿Qué haces?'), [tx('Pedir'), tx('Plantarte')], 0, tx('No te puedes pasar y 17 gana pocas veces.'), [[tx('Banca'), '9c'], [tx('Tú'), 'As 6d']]],
        [tx('¿Qué haces?'), [tx('Pedir'), tx('Plantarte')], 1, tx('20 es casi lo mejor que puedes tener.'), [[tx('Banca'), '9c'], [tx('Tú'), 'As 9d']]],
        [tx('Tienes as y 5, y pides. Sale un 10. ¿Cuánto sumas?'), ['16', tx('26, te pasas')], 0, tx('El as pasa a valer 1: 1 + 5 + 10 = 16.')]] },
    { id: 'b5', t: tx('Doblar y separar'), steps: [
      { t: tx('Doblar'), x: tx('Pones otra apuesta igual y recibes una sola carta. Hazlo con 11, o con 10, si la banca enseña una carta de 2 a 9.'), c: [[tx('Banca'), '6d'], [tx('Tú'), '8h 3c']] },
      { t: tx('Separar'), x: tx('Con dos cartas iguales puedes hacer dos manos, con otra apuesta igual para la segunda. Separa los ases y los ochos si la banca enseña de 2 a 9.'), c: [[tx('Separa'), 'As Ad'], [tx('Separa'), '8s 8d']] },
      { t: tx('No lo rompas todo'), x: tx('No separes nunca dos dieces ni dos cincos: 20 ya es muy buena, y con 10 es mejor doblar o pedir.'), c: [[tx('No separes'), 'Ks 10d'], [tx('No separes'), '5s 5d']] }],
      q: [[tx('¿Qué haces?'), [tx('Doblar'), tx('Plantarte')], 0, tx('Con 11 y la banca floja es el mejor momento para doblar.'), [[tx('Banca'), '6d'], [tx('Tú'), '7h 4c']]],
        [tx('¿Qué haces?'), [tx('Separar'), tx('Plantarte')], 0, tx('16 es la peor suma. Dos manos que empiezan con 8 son mejores.'), [[tx('Banca'), '7c'], [tx('Tú'), '8s 8d']]],
        [tx('¿Qué haces?'), [tx('Separar'), tx('Plantarte')], 1, tx('Con 20 ganas casi siempre. No lo rompas.'), [[tx('Banca'), '6d'], [tx('Tú'), 'Ks 10d']]]] },
    { id: 'b6', t: tx('La banca gana a la larga'), steps: [
      { t: tx('Por qué'), x: tx('Tú juegas primero. Si te pasas, pierdes aunque después se pase la banca.') },
      { t: tx('Jugar bien ayuda, no basta'), x: tx('Con buenas decisiones pierdes más despacio, pero la ventaja sigue siendo de la banca.') },
      { t: tx('No hay rachas que deban cambiar'), x: tx('Perder cinco veces no hace más probable ganar la sexta. Doblar la apuesta para recuperar solo hace que pierdas más rápido.') }],
      q: [[tx('Decides siempre bien. ¿Quién gana a la larga?'), [tx('Tú'), tx('La banca')], 1, tx('La ventaja es pequeña, pero es suya.')],
        [tx('Has perdido cinco manos seguidas. ¿Es más probable ganar la siguiente?'), [tx('Sí'), tx('No')], 1, tx('Las cartas no saben que has perdido.')],
        [tx('¿Sirve doblar la apuesta cada vez que pierdes?'), [tx('Sí, al final recuperas'), tx('No, puedes perder mucho muy rápido')], 1, tx('Diez pérdidas seguidas empezando con 10 son 10.230.')]] }
  ],
  caribe: [
    { id: 'c1', t: tx('La idea del juego'), steps: [
      { t: tx('Contra la banca'), x: tx('Recibes cinco cartas y la banca otras cinco. No se cambia ninguna, y los demás jugadores no te afectan.') },
      { t: tx('Dos apuestas'), x: tx('Pones la primera antes de ver las cartas. Después decides: seguir, poniendo el doble, o retirarte y perder la primera.') },
      { t: tx('Una pista'), x: tx('La banca enseña una de sus cartas antes de que decidas.'), c: [[tx('Banca'), '9d'], [tx('Tú'), 'Qs Qd 8h 6c 3d']] }],
      q: [[tx('Tu primera apuesta es de 10. ¿Cuánto cuesta seguir?'), ['10', '20', '30'], 1, tx('La segunda apuesta es siempre el doble de la primera.')],
        [tx('¿Cuántas cartas puedes cambiar?'), [tx('Ninguna'), tx('Dos'), tx('Las que quieras')], 0, tx('Por eso se llama también «póker sin descarte».')],
        [tx('Te retiras. ¿Qué pierdes?'), [tx('Nada'), tx('La primera apuesta'), tx('Las dos')], 1, tx('Solo la primera, porque la segunda no la has puesto.')]] },
    { id: 'c2', t: tx('Cuándo juega la banca'), steps: [
      { t: tx('As y rey'), x: tx('La banca solo juega si tiene al menos un as y un rey, o algo mejor.'), c: [[tx('Juega'), 'As Kd 9c 6h 2s'], [tx('No juega'), 'As Qd 9c 6h 2s']] },
      { t: tx('Si no juega'), x: tx('Ganas lo mismo que tu primera apuesta y recuperas la segunda, sin premio, aunque lleves una mano enorme.') },
      { t: tx('Si juega'), x: tx('Se comparan las manos. Si la tuya es mejor cobras las dos apuestas. Si es peor, las pierdes.') }],
      q: [[tx('¿Juega la banca?'), [tx('Sí'), tx('No')], 1, tx('Tiene as, pero no rey, y ninguna pareja.'), [[tx('Banca'), 'As Jd 9c 6h 2s']]],
        [tx('¿Juega la banca?'), [tx('Sí'), tx('No')], 0, tx('Una pareja, aunque sea de doses, es mejor que as y rey.'), [[tx('Banca'), '2s 2d 9c 6h Js']]],
        [tx('Sigues con 10 y 20, y la banca no juega. ¿Cuánto ganas?'), ['10', '30', '60'], 0, tx('Solo la primera apuesta tiene premio.')]] },
    { id: 'c3', t: tx('Qué paga cada mano'), steps: [
      { t: tx('La primera apuesta'), x: tx('Si ganas a una banca que juega, la primera apuesta paga siempre 1 a 1.') },
      { t: tx('La segunda depende de tu mano'), x: tx('Pareja o menos, 1 a 1. Doble pareja, 2. Trío, 3. Escalera, 4. Color, 5. Full, 7. Póker, 20. Escalera de color, 25. Escalera real, 100.') },
      { t: tx('Un ejemplo'), x: tx('Con 10 y 20, ganas con un trío: 10 por la primera y 3 × 20 = 60 por la segunda. En total, 70.'), c: [[tx('Tú'), '7s 7h 7d Kc 2h']] }],
      q: [[tx('¿Cuánto paga la segunda apuesta con un color?'), [tx('3 a 1'), tx('5 a 1'), tx('7 a 1')], 1, tx('El color paga 5 a 1.'), [[tx('Tú'), 'Ah Jh 8h 6h 3h']]],
        [tx('Con 10 y 20, ganas con doble pareja a una banca que juega. ¿Cuánto ganas?'), ['30', '50', '60'], 1, tx('10 por la primera y 2 × 20 = 40 por la segunda.')],
        [tx('¿Qué paga más?'), [tx('Full'), tx('Escalera')], 0, tx('El full paga 7 y la escalera, 4.')]] },
    { id: 'c4', t: tx('Seguir o retirarte'), steps: [
      { t: tx('Con pareja, sigue'), x: tx('Con cualquier pareja o algo mejor, seguir sale a cuenta siempre.'), c: [[tx('Tú'), '3s 3d 9c 7h 5s']] },
      { t: tx('Sin as y rey, retírate'), x: tx('Con menos solo ganas si la banca no juega, y arriesgas el doble.'), c: [[tx('Tú'), 'As Qd 9c 7h 5s']] },
      { t: tx('Con as y rey, depende'), x: tx('Una regla fácil: sigue si tus otras tres cartas son al menos jota, ocho y tres.'), c: [[tx('Sigue'), 'As Kd Jc 9h 5s'], [tx('Retírate'), 'As Kd 9c 5h 2s']] }],
      q: [[tx('¿Qué haces?'), [tx('Seguir'), tx('Retirarte')], 0, tx('Con pareja se sigue siempre, también con doses.'), [[tx('Banca'), 'Ad'], [tx('Tú'), '2s 2d Jc 8h 5s']]],
        [tx('¿Qué haces?'), [tx('Seguir'), tx('Retirarte')], 1, tx('No llegas a as y rey.'), [[tx('Banca'), '5d'], [tx('Tú'), 'As Qd Jc 8h 4s']]],
        [tx('¿Qué haces?'), [tx('Seguir'), tx('Retirarte')], 0, tx('As y rey con reina, jota y siete: cumple la regla de sobra.'), [[tx('Banca'), 'Qh'], [tx('Tú'), 'As Kd Qc Jh 7s']]]] },
    { id: 'c5', t: tx('La banca gana a la larga'), steps: [
      { t: tx('La cuenta'), x: tx('Decidiendo bien, pierdes de media unas 5 fichas por cada 100 de primera apuesta. Es más que en el blackjack.') },
      { t: tx('Aquí no hay faroles'), x: tx('La banca no se asusta ni se retira. Seguir con una mano mala solo te cuesta más.') },
      { t: tx('Los premios grandes'), x: tx('Un full o algo mejor sale menos de 2 veces cada 1.000 manos, y solo se cobra entero si la banca juega y pierde. No cuentes con ello.') }],
      q: [[tx('¿Sirve de algo farolear?'), [tx('Sí'), tx('No')], 1, tx('La banca sigue siempre su regla.')],
        [tx('Decides siempre bien. ¿Quién gana a la larga?'), [tx('Tú'), tx('La banca')], 1, tx('Los premios no llegan a compensar lo que se pierde.')],
        [tx('Tienes un póker y la banca no juega. ¿Cobras 20 a 1?'), [tx('Sí'), tx('No')], 1, tx('Solo ganas la primera apuesta. El premio pide que la banca juegue.')]] }
  ]
};
export const LECCION = Object.fromEntries(Object.values(CURSO).flat().map(l => [l.id, l]));

// Rangos. Cuenta lo que aprendes, nunca las manos jugadas ni las fichas ganadas: así nadie necesita jugar más para subir.
export const EJER = 20;
export const RANGOS = [
  { n: tx('Principiante'), x: tx('Todos empiezan aquí.'), bots: 1 },
  { n: tx('Aprendiz'), x: tx('Termina 4 lecciones.'), bots: 1 },
  { n: tx('Jugador'), x: tx('Completa un curso.'), bots: 2 },
  { n: tx('Avanzado'), x: tx('Completa un curso y acierta 15 de tus últimos 20 ejercicios.'), bots: 3 },
  { n: tx('Experto'), x: tx('Completa los tres cursos y acierta 18 de tus últimos 20 ejercicios.'), bots: 3 }
];
export const BOTS = [null, [tx('Fácil'), tx('Pagan demasiado, casi nunca suben y no van de farol.')], [tx('Normal'), tx('Hacen cuentas, pero no se fijan en lo que haces tú.')], [tx('Difícil'), tx('Eligen bien sus cartas, se fijan en tus apuestas y a veces van de farol.')]];
/** Puesto en RANGOS según las lecciones hechas y los últimos ejercicios (1 bien, 0 mal). */
export function rango(done = {}, recent = []) {
  const n = Object.keys(LECCION).filter(id => Object.hasOwn(done, id)).length, full = Object.values(CURSO).filter(c => c.every(l => Object.hasOwn(done, l.id))).length;
  const last = recent.slice(-EJER), ok = last.length === EJER ? last.reduce((a, b) => a + b, 0) : 0;
  return full === 3 && ok >= 18 ? 4 : full && ok >= 15 ? 3 : full ? 2 : n >= 4 ? 1 : 0;
}
