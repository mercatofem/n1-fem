/* GENERADO — NO EDITAR AQUI.
   Copia de mercato-motor/web/base-frase.js. Se reescribe sola cada vez que se sirve o se publica el
   sitio, asi que cualquier cambio hecho en este fichero se pierde sin avisar.
   Lo compartido se toca en el motor; lo propio de esta liga, en web/mercato.js. */
// La frase de un movimiento (de donde viene y adonde va), el semaforo y la tabla de
// plantilla. Parte de web/base.js; ver su cabecera.

import { L, canteraJuntoAlNombre, celdasAnuncio, d, equipoDelClub, esc, faldonCantera, fuentesBajoNombre, movimientosDeLaFila, nombrePersona, pastillasDeLaFila, retrato } from './base-comun.js';
import { motivoDeRevision, porConfirmarPorGemini } from './revision.js';


/**
 * Un club DENTRO de una frase: su escudo y su nombre, pegados.
 *
 * `inline-flex` y no dos elementos sueltos para que el escudo nunca se quede
 * solo al final de una linea con el nombre en la siguiente.
 *
 * Se busca el EQUIPO por el club para dos cosas: el escudo, que cuelga de el, y
 * el nombre, que es el que se conoce —"EL PLANTEL GMASB" y no "AGRUPACION
 * DEPORTIVA..."—. Cuando no lo encontramos se pinta el texto tal cual: se ficha
 * constantemente de fuera de la categoria, y ahi lo que escribio el club es
 * todo lo que hay.
 */
/**
 * El escudo de repuesto para quien no tiene el suyo.
 *
 * Dibujado y neutro a proposito: no es el escudo de nadie, es el HUECO de un
 * escudo. Un generico con pinta de emblema haria creer que ese es su escudo.
 * Lo llevan los clubes que no jugaron la categoria el año anterior, que es de
 * donde salen los escudos, y sin nada ahi la columna bailaba: unas filas
 * empezaban con imagen y otras con texto.
 */
const ESCUDO_GENERICO = `<svg class="escudito escudito-vacio" viewBox="0 0 24 24" aria-hidden="true"
  data-trazo stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.2 19 5.6v6c0 4-2.9 7.4-7 9.2-4.1-1.8-7-5.2-7-9.2v-6z"/></svg>`;

/**
 * El escudito de un club, o el generico si no lo tenemos.
 *
 * Vive suelto porque lo pintan DOS vistas: la frase de la cronologia y la
 * columna de Procedencia de las tarjetas. Estaba solo en la primera, y la
 * segunda salia con el nombre a secas teniendo el escudo bajado — dos vistas
 * del mismo dato con distinto aspecto, que es lo que este fichero lleva todo el
 * dia corrigiendo.
 *
 * El generico SOLO cuando no hay fichero. Antes iban los dos, uno encima del
 * otro, para que al fallar la imagen quedara el hueco debajo; pero los escudos
 * con fondo transparente —los de la FEB lo son— dejaban ver el monigote gris POR
 * DETRAS. Un respaldo que se ve a traves del titular no es un respaldo. Si la
 * imagen no llega, `this.remove()` la quita y debajo ya esta el hueco dibujado.
 */
export const escudito = (fichero) => (fichero
  ? `<img class="escudito" src="./datos/escudos/${esc(fichero)}" alt="" loading="lazy" onerror="this.remove()">`
  : ESCUDO_GENERICO);

/**
 * El catalogo de clubes de fuera, probando los DOS nombres que puede tener.
 *
 * Un club se escribe de dos formas y las dos son legitimas: la comercial —la que
 * usa el anuncio y la que trae la ficha federativa, «ACEITES ABRIL ADBA SANFER
 * ART-CHIVO»— y la estable del club, «AGRUPACION DEPORTIVA BALONCESTO AVILES».
 * El catalogo tiene unas por un lado y otras por el otro: de las 19 procedencias
 * que salieron de la FEB, 12 casan por el nombre comercial y 9 por el del club,
 * y ninguno de los dos solo llega a 14. Con una sola pregunta se perdian
 * escudos que estaban bajados.
 */
export const fichaDeFuera = (texto, clubEstable) => L.clubDeFuera?.(texto, d)
  ?? (clubEstable && clubEstable !== texto ? L.clubDeFuera?.(clubEstable, d) : null);

const clubEnFrase = (equipo, texto, donde = '', ligaDicha = null, clubEstable = null) => {
  const nombre = equipo ? L.equipo.nombre(equipo) : texto;
  if (!nombre) return '';
  // Del EQUIPO sale su escudo cuando lo conocemos. Cuando no —un club de fuera
  // de la categoria— la liga puede tener ficha suya en su catalogo, con el
  // escudo Y la competicion en la que juega. Se le pasa el mercato entero
  // porque ese catalogo es DATO, no codigo: vive en el JSON y lo llena un
  // importador. Escrito en el vocabulario, añadir un escudo seria tocar un
  // fichero de JavaScript.
  const fichero = equipo ? L.equipo.escudo?.(equipo) : fichaDeFuera(texto, clubEstable)?.escudo;
  // La competicion la decide QUIEN LLAMA, no esto. Aqui se consultaba tambien al
  // catalogo, y entonces no habia forma de callarla desde fuera: la fila de
  // Carla Catalan seguia diciendo "(LF CHALLENGE)" aunque venga de la CANTERA de
  // ese club. Con una sola voz decidiendo, el caso raro se resuelve donde se
  // conoce.
  const liga = ligaDicha;
  // El generico va SIEMPRE, y el de verdad encima: los dos ocupan la misma
  // celda de la caja. Asi el respaldo no se escribe dos veces ni hay que
  // reconstruir HTML dentro de un `onerror` —que ademas es como se colaba un
  // `">` suelto debajo de cada escudo: la comilla doble del SVG cerraba el
  // atributo antes de tiempo—. Si la imagen no llega, `this.remove()` la quita
  // y debajo ya estaba el hueco dibujado.
  // El generico SOLO cuando no hay fichero. Antes iban los dos, uno encima del
  // otro, para que al fallar la imagen quedara el hueco debajo; pero los escudos
  // con fondo transparente —los de la FEB lo son— dejaban ver el monigote gris
  // POR DETRAS. Un respaldo que se ve a traves del titular no es un respaldo.
  const escudo = escudito(fichero);
  // La competicion, detras y en pequeño. Solo cuando NO es la nuestra: aqui
  // todo es N1 salvo aviso, asi que ponerselo a los 28 seria repetir 28 veces
  // el titulo de la pagina. Contesta lo que deja colgando una baja hacia fuera:
  // no es que la jugadora desaparezca, es que se va a otra categoria.
  const donde2 = liga ? `<span class="liga-club">(${esc(liga)})</span>` : '';
  // El escudo va FUERA del nombre, como hermano flex.
  //
  // Estuvo dentro, y por un motivo real: fuera, al partirse el nombre en dos
  // lineas, el bloque de texto se quedaba con todo su ancho maximo y —alineado
  // a la derecha— dejaba al escudo solo en el extremo opuesto de la celda. Pero
  // dentro tiene un precio peor: siendo un `inline-block` en el flujo del texto,
  // la SEGUNDA linea del nombre arranca en el borde izquierdo de la caja, o sea
  // POR DEBAJO del escudo.
  //
  // Se arregla donde estaba el fallo, que no era el sitio del escudo sino el
  // ancho del texto: con `width: fit-content` el bloque mide lo que su linea mas
  // larga y ya no hay extremo opuesto del que separarse. Ver `.club-frase` en
  // base.css.
  //
  // Y el nombre va en `<span>`, no en `<b>`: el CSS le quitaba la negrita al
  // origen (`font-weight: 500`) para devolversela solo al destino, o sea que el
  // elemento decia una cosa y el estilo la contraria. Quien manda es `.destino`.
  // El nombre va en su PROPIO span dentro de `.nom`, que es un flex de dos:
  // escudo y texto. Es lo que permite las tres cosas a la vez —escudo pegado al
  // texto, centrado contra el bloque entero y ninguna linea por debajo de el—,
  // y no se llego a ella razonando sino midiendo: con el escudo suelto dentro
  // del texto la caja del nombre mide siempre su `max-width` y el sobrante cae
  // en el lado de la alineacion, asi que en la columna de origen el escudo se
  // quedaba a 43px de media del texto. Con el texto en su propia caja, el hueco
  // es de 6px en los tres lados.
  // La competicion y la pastilla de cantera van FUERA de `.txt`, de hermanas.
  // Se probo meterlas dentro para que no se descolgaran a su propia linea —de
  // hermanas, cuando el nombre ocupa dos lineas, "(LFCh)" cae debajo del ESCUDO
  // en vez de seguir al nombre— y sale peor: `.txt` lleva `overflow-wrap:
  // anywhere` en estrecho, y al subir su contenido minimo empieza a partir
  // palabras por la mitad ("SANTFELIUEN / C", "CANT / ERA"). Un nombre partido
  // es peor que una etiqueta descolgada, asi que se queda como estaba.
  return `<span class="club-frase${donde}"><span class="nom">${escudo}<span class="txt">${esc(nombre)}</span></span>${donde2}</span>`;
};

/**
 * La flecha que une los dos clubes.
 *
 * SVG y no el caracter "→": el tipografico depende de la fuente que acabe
 * usando el sistema —cambia de grosor, de tamaño y de altura sobre la linea— y
 * aqui no es puntuacion, es el simbolo que cuenta la noticia. Dibujada se
 * controla, escala con el texto y toma el color del acento por `currentColor`.
 */
const FLECHA = `<svg class="flecha" viewBox="0 0 24 24" aria-hidden="true" data-trazo
  stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h16m0 0-6-6m6 6-6 6"/></svg>`;

/**
 * El movimiento contado como una frase, que es la columna que sustituye a las
 * tres de antes —Que, Club y Procedencia—.
 *
 * Con dos clubes se unen con una FLECHA en vez de con "procedente de": la
 * flecha ocupa un caracter, se entiende sin leerla y dice la direccion, que es
 * justo lo que el texto tardaba una linea en decir. Origen a la izquierda y
 * destino a la derecha SIEMPRE, tanto si la noticia la da el club que ficha
 * como el que pierde: lo que manda es hacia donde va la jugadora, no de quien
 * es la tarjeta. El tooltip lo dice con palabras, por si la flecha sola no
 * basta.
 *
 * Con un solo club se usa el verbo, porque una flecha con un extremo vacio no
 * significa nada: "Renueva por X", "Ficha por X", "Deja el X".
 *
 * "Deja el X" a secas solo le toca a las bajas que NO casan con ningun alta
 * nuestra: las que casan son derivadas y no llegan hasta aqui —las descarta el
 * filtro de la tabla— porque son el reverso de un fichaje que ya esta en la
 * lista, no una noticia aparte.
 */
export const frase = (m) => {
  const esBaja = m.tipo === 'baja';
  const otroClub = esBaja ? (m.destino ?? m.vaA?.club) : (m.procedencia ?? m.vieneDe?.club);
  const resuelto = esBaja ? m.vaA?.club : m.vieneDe?.club;
  // El DESTINO en negrita: es la respuesta a "¿y ahora dónde juega?", que es a
  // lo que se viene. En un fichaje el destino es el club que da la noticia; en
  // una baja es el otro. Y cuando solo hay un club, ese: no hay con quien
  // compararlo, asi que no destacarlo solo lo dejaria mas flojo que sus vecinos.
  const suyo = clubEnFrase(m.equipo, m.equipo.club, esBaja && otroClub ? '' : ' destino');
  // El equipo se busca por el nombre que SE VA A ESCRIBIR, y solo si ese no
  // aparece se cae al resuelto. Estaba al reves y contaba dos cosas distintas en
  // la misma fila: `otroClub` ya prefiere la procedencia puesta a mano —que es la
  // que manda— pero `resuelto` sigue siendo la deducida del censo, asi que
  // cuando una persona corrige el origen se escribia el club nuevo con el ESCUDO
  // y la ficha del viejo.
  //
  // Paso con Laura Rey Gonzalez: corregida a Ciudad de Huelva, la fila seguia
  // enseñando Baloncesto Sevilla. La correccion parecia no haber hecho nada.
  //
  // El orden nuevo no rompe el caso normal: la procedencia es texto libre del
  // anuncio -"NBF Castello"- y cuando no casa con ningun club `equipoDelClub`
  // devuelve null y se usa el resuelto, que es para lo que estaba.
  //
  // Y NO se resuelve contra los nuestros cuando el origen es de OTRA LIGA. Hay
  // clubes con equipo en las dos —Maristas juega LF Challenge esta temporada y
  // jugaba LF2 la pasada— y buscar por el club a secas encuentra el de aqui: la
  // fila decia que Sofia Arcos venia de "Sparking Truth Maristas", el nombre del
  // equipo del que en realidad se acaba de ir su club. Mismo club, otra liga y
  // otro nombre; lo que hay que escribir es el de alli, con su competicion
  // detras. Lo pidio Luismi: «viene de Maristas Coruña (LF2), ese es su origen».
  //
  // Cual es "otra liga" lo decide el MOTOR, no esto: `ligaProcedencia` ya viene
  // vacia cuando la ficha es de esta misma liga en la temporada pasada —el censo
  // compartido tambien la incluye— y ahi el club SI es de los nuestros y tiene
  // que resolver con su escudo y su enlace, como cualquier otro.
  const deOtraLiga = !esBaja && (m.procedenciaDeOtraLiga || m.fichaDeOtraLiga)
    ? (m.ligaProcedencia ?? null) : null;
  const otroEquipo = otroClub && !deOtraLiga ? (equipoDelClub(otroClub) ?? equipoDelClub(resuelto)) : null;
  // La competicion del otro club solo se pinta si NO es de los nuestros: si lo
  // encontramos en el censo es que juega esta liga, y decirlo seria repetir el
  // titulo de la pagina en cada fila.
  // Y NO se dice la competicion del club de origen cuando la fichada viene de su
  // CANTERA: estaba en su junior, no en la liga en la que compite su primer
  // equipo. Poner "(LF CHALLENGE)" detras sugiere que jugaba ahi, que es
  // justo lo contrario de lo que cuenta el anuncio. En una baja no aplica: ahi
  // la liga es la del club al que se va, y va a su primer equipo.
  const deSuCantera = !esBaja && esCantera(m);
  // LA COMPETICION ES DE LA JUGADORA, NO DEL CLUB. Y el catalogo solo sabe de
  // clubes, asi que aqui no se le pregunta.
  //
  // Mandaba el catalogo, con este argumento escrito: «sale de la ficha
  // federativa del propio equipo, que es comprobable». No sale de ahi. Sale de
  // `visto[0].liga` del indice compartido de escudos, que es **que liga subio
  // ese escudo primero**. Que N1 tenga el escudo del CAB Estepona significa que
  // el club mete un equipo en N1; no dice nada de en cual jugaba la fichada.
  //
  // Lo pregunto Luismi con la fila delante —«¿por que piensas que el origen es
  // CAB Estepona (N1)?»—. El origen si era Estepona, y no de deduccion: lo dice
  // el anuncio con todas las letras, «llega procedente del CAB ESTEPONA». Lo que
  // no era de nadie era el «(N1)», y el propio post lo desmiente en la linea
  // siguiente: «varios ascensos a Liga Femenina Endesa, este ultimo con Cab
  // Estepona». Del equipo que subio a LF Endesa, nunca del de N1.
  //
  // Es el CLUB != EQUIPO de siempre, y no tiene arreglo por el lado del club:
  // Barakaldo, Leganes, Valencia, Joventut y Estepona meten equipo en dos
  // competiciones a la vez, asi que ningun dato de club puede contestar por cual
  // paso una persona. Solo lo saben las fuentes que miran a la PERSONA: la
  // licencia federativa (`justoAntes.categoria`), el cruce con el censo de otra
  // liga, o quien lo anoto a mano revisando.
  //
  // Precio medido: 38 filas se quedan sin etiqueta entre las dos ligas y 80 la
  // conservan. De las que se caen, las 5 de Estepona eran falsas y las de
  // Valencia, Joventut y Unicaja SD, un cara o cruz. No se publica lo que no es
  // fiable.
  //
  // El ESCUDO se le sigue pidiendo al catalogo, que para eso si es la fuente
  // buena: un escudo es del club, y ahi club y equipo no se contradicen.
  // El nombre ESTABLE del club, cuando el dato lo trae aparte: las bajas y las
  // procedencias que salen de la ficha federativa guardan los dos nombres.
  const clubEstable = esBaja ? m.clubDestino : m.clubProcedencia;
  const ligaOtro = otroEquipo || deSuCantera ? null
    : (esBaja ? m.ligaDestino : m.ligaProcedencia) ?? null;
  const otro = otroClub
    ? clubEnFrase(otroEquipo, otroClub, esBaja ? ' destino' : '', ligaOtro, clubEstable)
    : '';

  // Quien llega de la cantera de OTRO club no es canterana de este, asi que la
  // etiqueta va pegada al club de origen y no al nombre. Pegada al nombre decia
  // justo lo contrario de lo que pasaba.
  const deCantera = !esBaja && m.canteraEnOrigen === true ? '<span class="etq">cantera</span>' : '';

  // La duda del cruce no se pierde al desaparecer la columna de Procedencia:
  // vive donde faltaria el dato, que es al final de la frase. Es una marca de
  // TALLER —se poda al publicar— pero en local es donde se revisa.
  // Dos dudas distintas con la misma pastilla: la del CRUCE —no se de donde
  // viene— y la de la DETECCION —el texto se contradice y no se si esto es un
  // movimiento—. Para quien revisa es la misma tarea; el tooltip dice cual es.
  // A QUIEN SUBE DE LA CANTERA NO SE LE BUSCA ORIGEN, y por tanto tampoco se le
  // avisa de que el origen es dudoso: viene de casa. Es la misma regla que ya
  // aplica `faltaElOtroExtremo` en `web/revision.js` —«la cantera NO cuenta:
  // ahi la procedencia es el propio club y ya se dice»— y que aqui faltaba.
  //
  // El caso: Maria Isabel Alemany, canterana del CD Basico La Salle que sube al
  // N1. La fila ya dice «Sube al N1» y lleva su pastilla de cantera, y debajo
  // avisaba «procedencia: se parece a una del censo pero no encaja del todo:
  // CASTILLO DIAZ, MARIA (Amigos de Baloncesto Linares)». Esa candidata esta
  // construida con SUS PROPIOS trozos —CASTILLO es su segundo apellido y MARIA
  // parte de su nombre—, o sea que el aviso pedia revisar un origen que no
  // existe, con un parecido que sale de ella misma.
  //
  // Segunda vez hoy con la misma forma: antes fue el ambar de Lucia Gajete
  // diciendo «lo anuncia como fichaje pero ya figuraba en su plantilla», que
  // para una canterana que sube es lo normal y no una contradiccion.
  const deCasa = m.cantera === true || Boolean(m.procedeDeCantera);
  const porQueRevisar = m.dudaDeteccion
    ?? (!otro && !deCasa && m.origenDudoso
      ? (m.origenCandidatas?.length ? `${m.origenDudoso}: ${m.origenCandidatas.join(' · ')}` : m.origenDudoso)
      : null);
  // Y el «(*)» de lo que decidieron solo las regex con el modelo caido. Va con
  // la misma variable porque va en el mismo sitio de la fila —dentro del lado
  // derecho, que la celda es una rejilla—. Ver `porConfirmarPorGemini`.
  const revisar = (porQueRevisar
    ? `<span class="pill p-revisar" title="${esc(porQueRevisar)}">revisar</span>`
    : '')
    + (porConfirmarPorGemini(m)
      ? '<span class="pill p-confirmar" title="Movimiento por confirmar por Gemini: lo han leído las reglas de texto porque el modelo no respondió a tiempo">(*)</span>'
      : '');

  // Los trozos van envueltos en `lado` porque la celda los coloca en REJILLA
  // —izquierda, flecha, derecha— y una rejilla cuenta hijos: la pastilla de
  // cantera suelta al lado del club seria un cuarto hijo y descuadraria la
  // columna entera. Cada lado es uno, lleve lo que lleve dentro.
  // SUBIR NO ES FICHAR. Cuando la que llega al primer equipo es una junior del
  // propio club, "Ficha por X" cuenta mal lo que pasa: no ha cambiado de club,
  // ha cambiado de equipo dentro del mismo. Y es de lo mas frecuente en estas
  // categorias, donde media plantilla sale de la cantera de casa.
  //
  // Se reconoce por dos cosas a la vez: que este marcada como canterana y que
  // NO haya otro club en el movimiento. Lo segundo es lo que distingue a la de
  // casa de la que llega del junior de otro club —esa si es un fichaje, y su
  // etiqueta de cantera va pegada al club de ORIGEN, no al nombre—.
  //
  // "CANTERA" como procedencia es la misma situacion escrita a mano: se pone
  // cuando sube alguien del club y no hay censo donde encontrarla. Como club
  // daba "CANTERA -> CB EL PALO", que se lee como un traspaso entre entidades.
  const desdeSuCantera = String(otroClub ?? '').toUpperCase() === 'CANTERA';
  // `subeAlPrimerEquipo: false` es el caso raro que hay que poder decir: sigue
  // siendo canterana y NO sube a este equipo. Viladecans anuncio a cinco juniors
  // que "s'incorporen al Senior de 1a Catalana" —otro equipo del club—, y la
  // fila decia "Sube al LF2", que es sencillamente falso. `cantera: false` no
  // sirve para arreglarlo: apagaria tambien la etiqueta, y canterana lo es.
  // Renueva con el club; lo que no hace es subir aqui.
  const sube = m.subeAlPrimerEquipo !== false;
  // Y LA QUE YA ESTABA AQUI EL AÑO PASADO TAMPOCO SUBE (10-09-2026).
  //
  // El KB lo dice desde el 15-08: «la pastilla "Sube al X" solo con
  // `procedeDeCantera`; ni por identidad ("nuestra canterana") ni porque
  // ascienda el equipo». Esta condicion la pintaba justo por IDENTIDAD
  // —`esCantera(m)`, o sea "es canterana"—, que es lo que el KB prohibe.
  //
  // Lo canto Luismi con el post del ADBA Sanfer, que anuncia a ocho canteranas
  // que "estaran en dinamica del primer equipo" y termina, literalmente, con
  // «La cantera NO SUBE al primer equipo. La cantera FORMA el primer equipo»:
  // «eso NO son fichajes y nadie sube al primer equipo, van a entrenar y puede
  // que jugar, pero ya». Cinco de las ocho ya habian jugado la 25/26 en LF2, y
  // su fila decia "Sube al LF2".
  //
  // `venaDeLaPlantilla` es la respuesta y es un dato duro, no una heuristica:
  // el motor la puso porque la encontro en la plantilla del año pasado DE ESTE
  // MISMO CLUB, y por eso mismo reclasifico el movimiento a renovacion. Si ya
  // estaba, no sube: sigue. Es la decision de Andrea Outon, del 15-08, con la
  // unica diferencia de que ella tenia ficha y estas no —canteranas—; y la
  // ficha nunca fue lo que decidia, sino haber estado.
  //
  // Comprobado antes de tocar nada: de 79 filas con `venaDeLaPlantilla` que se
  // pueden cruzar contra la plantilla 25/26 de su club, las 79 estan. Cero
  // falsos.
  //
  // SOLO en renovaciones, y esto no es una cautela de adorno: un `alta` que
  // cayera de esta rama diria "Ficha por X", que para una canterana de la casa
  // es PEOR que decir que sube —afirma que llega de fuera—. Son 11 en las tres
  // ligas y siguen como estaban; que un alta traiga `venaDeLaPlantilla` es otra
  // cosa que arreglar, y no esta.
  const yaEstabaAqui = m.tipo === 'renovacion' && m.venaDeLaPlantilla === true;
  // Y la subida HACIA ARRIBA, que es la misma idea un piso mas alla: no sube de
  // la cantera a este equipo, sube de este equipo al de la categoria superior
  // del mismo club.
  //
  // Sigue siendo una RENOVACION y no una baja: renueva con el club, lo que
  // cambia es en que equipo suyo juega. Por eso solo se cambia la frase y no el
  // tipo -la pastilla sigue diciendo RENUEVA-, que es justo lo que ha pasado.
  if (m.subeA) {
    return {
      html: `<span class="sola"><span class="verbo">Sube al ${esc(m.subeA)}</span>${suyo}</span>`,
      pista: `Sigue en el club: pasa a su equipo de ${m.subeA}`,
    };
  }
  // La VINCULADA sube igual, aunque su ficha sea de otro club: es una subida, no
  // un fichaje. Quien lo dice es una persona en la revision; no hay forma de
  // deducirlo del anuncio, que la presenta como una mas.
  if (!esBaja && sube && (desdeSuCantera || m.vinculadaA || (!otroClub && esCantera(m) && !yaEstabaAqui))) {
    // Al primer equipo, y se dice a que categoria sube: es la informacion que
    // convierte "sube" en un dato. La etiqueta corta la pone cada liga.
    const categoria = d?.ligaEtiqueta ? ` al ${esc(d.ligaEtiqueta)}` : '';
    // La etiqueta solo si el nombre no la lleva ya. Cuando la lleva —que es lo
    // normal— repetirla deja la fila diciendo "cantera" dos veces en la misma
    // linea. Se queda para las que suben por marca a mano, donde el nombre no
    // la tiene porque no hay censo del que deducirla.
    const marca = esCantera(m) ? '' : '<span class="etq">cantera</span>';
    // Y de QUE club es la ficha, cuando no es de este. Sin decirlo, la fila de
    // una vinculada es indistinguible de la de una junior de casa.
    if (m.vinculadaA) {
      return {
        html: `<span class="sola"><span class="verbo">Sube${categoria}</span>${suyo}<span class="etq">vinculada a ${esc(m.vinculadaA)}</span></span>`,
        pista: `Tiene ficha del ${m.vinculadaA} y puede subir con este equipo`,
      };
    }
    return {
      html: `<span class="sola"><span class="verbo">Sube${categoria}</span>${suyo}${marca}</span>`,
      pista: 'Sube de la cantera del propio club al primer equipo',
    };
  }
  if (m.tipo === 'renovacion') {
    return { html: `<span class="sola"><span class="verbo">Renueva por</span>${suyo}</span>`, pista: '' };
  }
  if (!otro) {
    // "Deja" y no "Deja el": el articulo tendria que concordar con el nombre del
    // club, y estos van en los dos generos —el CB Ciudad de Moguer, la SD
    // Candray—. Un articulo fijo se equivoca en la mitad de las filas, y es el
    // mismo tropiezo que "Altas anunciados". Los otros dos verbos no lo tienen
    // porque llevan preposicion: "Ficha por", "Renueva por".
    // Quien se RETIRA no deja el club por otro: deja de jugar. Es la unica baja
    // en la que "no sabemos a donde va" no es un hueco sino la respuesta, y por
    // eso se dice con todas las letras en vez de dejarla como una baja a medias.
    // Lo marca una persona en la revision; no hay forma de deducirlo.
    if (esBaja && m.retirada) {
      return {
        html: `<span class="sola"><span class="verbo">Se retira</span>${suyo}${revisar}</span>`,
        pista: 'Deja el baloncesto en activo',
      };
    }
    // Y el simetrico por el otro lado: la que VUELVE no llega de otro club, sino
    // de un tiempo sin jugar —un Erasmus, una lesion larga, una maternidad—. Con
    // el verbo normal la fila decia "Ficha por" y debajo pedia una procedencia
    // que no existe; asi dice lo que pasa y deja de pedirla. Igual que "Se
    // retira", lo marca una persona: el anuncio de una que vuelve se parece al
    // de cualquier fichaje.
    if (m.tipo === 'alta' && m.regresa && !otroClub) {
      return {
        html: `<span class="sola"><span class="verbo">Regresa a</span>${suyo}${revisar}</span>`,
        pista: 'Vuelve tras un tiempo sin jugar; no llega de otro club',
      };
    }
    const verbo = esBaja ? 'Deja' : 'Ficha por';
    return { html: `<span class="sola"><span class="verbo">${verbo}</span>${suyo}${revisar}</span>`, pista: '' };
  }
  const [origen, destino] = esBaja ? [suyo, otro] : [`${otro}${deCantera}`, suyo];
  const [de, a] = esBaja
    ? [L.equipo.nombre(m.equipo), otroClub]
    : [otroClub, L.equipo.nombre(m.equipo)];
  return {
    // La pastilla va DENTRO del lado derecho, no suelta: la celda es una rejilla
    // de tres y un cuarto hijo le descuadra las columnas a esa fila.
    html: `<span class="lado izq">${origen}</span>${FLECHA}<span class="lado dcha">${destino}${revisar}</span>`,
    pista: `Deja ${de} y ficha por ${a}`,
  };
};

// Canterana: o lo dice el censo federativo, o lo dice el propio anuncio ("en su
// ultimo año de junior"). Lo segundo se detectaba desde siempre en
// `procedeDeCantera` pero no se pintaba, asi que quien subia del junior con el
// club escrito salia sin la etiqueta.
// Donde el censo ES la lista de licencias de la categoria, `cantera` vale
// siempre false y esto se queda con la segunda mitad. No es un caso especial: es
// el mismo codigo con un censo que no distingue.
export const esCantera = (m) => m.cantera === true || Boolean(m.procedeDeCantera);

/**
 * Cual de dos anuncios del MISMO DIA se publico antes.
 *
 * La fecha se guarda sin hora, asi que sin esto el orden dentro de un dia es el
 * que traiga el archivo. El identificador de cada red ya lleva la hora dentro:
 * los ids de X son snowflakes crecientes —de ahi que baste comparar el numero— y
 * los codigos de Instagram son un contador en base64url, cuyo alfabeto NO es el
 * orden ASCII: alli van primero los digitos y aqui van los ultimos.
 *
 * Solo se comparan codigos de la MISMA red. Un shortcode de Instagram y un id de
 * X no viven en la misma escala y compararlos seria inventarse un orden.
 * Devuelve <0 si `a` es anterior.
 */
const ALFABETO_IG = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const codigoDe = (m, red) => {
  const f = (m.fuentes ?? [m.fuente]).find((x) => x?.red === red && x.url);
  if (!f) return null;
  return red === 'x'
    ? (String(f.url).match(/status\/(\d+)/)?.[1] ?? null)
    : (String(f.url).match(/\/p\/([^/]+)/)?.[1] ?? null);
};
export const enElMismoDia = (a, b) => {
  for (const red of ['x', 'instagram']) {
    const ka = codigoDe(a, red);
    const kb = codigoDe(b, red);
    if (!ka || !kb || ka === kb) continue;
    // Numeros de distinta longitud: manda la longitud (10 < 9999).
    if (ka.length !== kb.length) return ka.length - kb.length;
    if (red === 'x') return ka < kb ? -1 : 1;
    for (let i = 0; i < ka.length; i += 1) {
      const d = ALFABETO_IG.indexOf(ka[i]) - ALFABETO_IG.indexOf(kb[i]);
      if (d) return d;
    }
  }
  return 0;
};

const celdas = (columnas, j) => columnas
  .map((c) => `<td${c.clase ? ` class="${c.clase}"` : ''}>${c.celda(j)}</td>`).join('');
const cabeceras = (columnas) => columnas
  .map((c) => `<th${c.clase ? ` class="${c.clase}"` : ''}>${esc(c.th ?? '')}</th>`).join('');

// Las filas van en el orden en que la federacion lista la plantilla y no se
// reordenan: inventar un orden alfabetico haria que la tabla no se pareciera a la
// ficha oficial, que es contra lo que se compara a mano.
//
// Que columnas hay lo dice cada liga (`filaDePlantilla` del CONTRATO): la FEB
// entrega altura, nacionalidad y nacimiento y la FAB partidos, puntos y minutos.
// Lo que falta simplemente no se escribe: una columna vacia en 200 filas es una
// tabla rota, y llenarla de guiones es peor porque el guion parece un dato.
export const tablaPlantilla = (e) => {
  const antes = L.plantilla?.antes ?? [];
  const despues = L.plantilla?.despues ?? [];
  const columnas = antes.length + despues.length + 4;

  const fila = (j) => {
    const ficha = L.plantilla?.ficha?.(j);
    // El nombre enlaza a su ficha en la federacion, si la liga sabe construirla.
    // `enlace` y no `ficha`, que ya estaba cogido por la linea de datos de
    // debajo -dorsal, puesto, altura- y son dos cosas distintas.
    const url = L.plantilla?.enlace?.(j, e);
    const conEnlace = (txt) => (url
      ? `<a class="a-federacion" href="${esc(url)}" target="_blank" rel="noopener" title="Ficha en la federación">${txt}</a>`
      : txt);
    // Una sola pregunta para las tres vistas: `motivoDeRevision`.
    //
    // Habia DOS criterios conviviendo. El punto ambar y la vista de Revision
    // preguntaban por `revisar()`; el TINTE de la fila miraba cuatro banderas a
    // mano —ambiguo, ambiguoNombre, origenDudoso, dudaDeteccion— que no son lo
    // mismo: dejan fuera la "señal debil", que es la duda mas comun. Medido en
    // LF2: 5 filas tintadas contra 18 con punto, o sea 13 que se leian distinto
    // segun donde miraras. Cristina Loureiro era una de ellas.
    const duda = j.movimiento ? motivoDeRevision(j.movimiento) : null;
    // «Solo jugadoras con anuncio» esconde tambien lo que solo dice la ficha
    // oficial (`deLaPlantillaOficial`): no tiene anuncio que enseñar.
    const clase = j.movimiento && !j.movimiento.deLaPlantillaOficial
      ? (duda ? ' class="dudoso"' : '')
      : ' class="sin-noticia"';
    return `<tr${clase}>
    ${celdas(antes, j)}
    <td class="jug"><span class="jugadora">${retrato(j, faldonCantera(j.cantera === true))}<span class="nombre">${conEnlace(esc(nombrePersona(j.jugadora)))}${canteraJuntoAlNombre(j.cantera === true)}
      ${duda ? `<small class="aclara">${esc(duda)}</small>` : ''}${ficha ? `<small class="ficha">${ficha}</small>` : ''}${movimientosDeLaFila(j).map(fuentesBajoNombre).join('')}</span></span></td>
    ${celdas(despues, j)}
    <td>${pastillasDeLaFila(j)}</td>
    ${celdasAnuncio(...movimientosDeLaFila(j))}
  </tr>`;
  };

  // Con ficha arriba y canteranas debajo, en la MISMA tabla y separadas por una
  // fila de titulo. Son dos cosas distintas —una tenia licencia del equipo y la
  // otra subia con la de su categoria— y mezcladas se leian como una plantilla
  // de veinte jugadoras que ningun club tiene. Separarlas en dos tablas era
  // peor: las columnas dejarian de alinearse y se lee peor de un vistazo.
  //
  // Donde la federacion no distingue las dos cosas no hay `cantera === true` en
  // ninguna fila, el segundo grupo sale vacio y la tabla queda como siempre.
  const conFicha = e.plantilla.filter((j) => j.cantera !== true);
  const deCantera = e.plantilla.filter((j) => j.cantera === true);

  // El aviso de "aqui no queda nadie" va FUERA de la tabla, no como una fila
  // mas: dentro no se podria esconder el <thead>, y con el filtro puesto la
  // plantilla de un club sin un solo anuncio se quedaba en una cabecera de
  // columnas flotando sobre nada. Quien lo enseña y quien esconde la tabla es el
  // CSS, porque el filtro tambien es CSS y aqui no se sabe si esta puesto.
  return `
<div class="scroll"><table>
  <thead><tr>${cabeceras(antes)}<th class="jug">Jugadora</th>${cabeceras(despues)}<th>Estado</th><th class="anuncio">Anuncio</th><th class="col-fuente"></th></tr></thead>
  <tbody>${conFicha.map(fila).join('')}${deCantera.length ? `
    <tr class="grupo-filas"><td colspan="${columnas}">Canteranas sin ficha del equipo</td></tr>
    ${deCantera.map(fila).join('')}` : ''}</tbody>
</table></div>
<div class="vacio caja-nota nadie-con-anuncio"><b>Ninguna con anuncio todavía.</b>
  De las ${e.plantilla.length} de la plantilla no se ha leído nada aún.</div>`;
};

