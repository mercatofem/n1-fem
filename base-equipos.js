/* GENERADO — NO EDITAR AQUI.
   Copia de mercato-motor/web/base-equipos.js. Se reescribe sola cada vez que se sirve o se publica el
   sitio, asi que cualquier cambio hecho en este fichero se pierde sin avisar.
   Lo compartido se toca en el motor; lo propio de esta liga, en web/mercato.js. */
// Los clubes y sus movimientos: como se llama el club, de quien es cada anuncio, las
// tablas de movimientos, la tarjeta de equipo y los grupos. Parte de web/base.js;
// ver su cabecera.

import { ICONOS, L, REDES, cajaFoto, canteraJuntoAlNombre, celdasAnuncio, d, enlaceRed, equipoDelClub, esc, faldonCantera, fuentesBajoNombre, insignia, nombrePersona, norm, semaforo, t } from './base-comun.js';
import { esCantera, escudito, fichaDeFuera, tablaPlantilla } from './base-frase.js';
import { motivoDeRevision, revisar, soloPila } from './revision.js';


// El nombre tal y como lo escribe el club, no el del censo federativo: la ficha
// de "Mila Fernandez" pone FERNANDEZ LOPEZ, MARIA DE LOS MILAGROS, y en la tabla
// de movimientos manda como la llaman.
// El censo entra solo si lo citado viene en minusculas, que es como lo deja el
// emparejador cuando reconocio a la jugadora dentro de su propio club.
export const comoLaLlamaElClub = (m) => {
  // Una correccion a mano gana a todo: es alguien que ha mirado como se escribe
  // de verdad ese nombre. Viaja en su propio campo porque `citadoComo` es la
  // clave con la que se reconoce a la misma jugadora en dos publicaciones.
  if (m.nombreCorregido) return m.nombreCorregido;
  const citado = m.citadoComo;
  // Citada solo por la PILA y ya cruzada con su ficha: el nombre de la ficha. «Despedir a Paula, Iria,
  // Tereza, Nina, Heather y Linda» (Unibasket): las seis estaban identificadas y la tabla decia
  // «Tereza» (Luismi, 31-12-2026: «deben cruzarse con la plantilla, que para eso la tenemos»).
  if (m.jugadora && soloPila(citado)) return m.jugadora;
  if (citado && /[A-ZÁÉÍÓÚÑ]/.test(citado)) return citado;
  return m.jugadora ?? citado ?? '¿?';
};

/**
 * El texto contra el que busca el buscador de la tabla.
 *
 * Se calcula al PINTAR y viaja en `data-buscar`, no se saca del HTML de la fila
 * al teclear. Dos razones, y la segunda es la de peso:
 *
 *  1. Leer `textContent` de 200 filas en cada pulsacion es trabajo repetido para
 *     un dato que no cambia mientras la tabla siga siendo la misma.
 *  2. El texto pintado no es el dato. La fila enseña el nombre del EQUIPO —«Sparking
 *     Truth Maristas»— y quien busca puede teclear el del club —«Maristas Coruña»—,
 *     o al reves. Buscar por lo que se ve deja fuera la mitad de los nombres que
 *     una persona tiene en la cabeza para el mismo club.
 *
 * Entran los tres que pidio Luismi —jugadora, origen y destino— y de cada club
 * TODOS sus nombres: clave, etiqueta federativa y etiqueta corta. Es el mismo
 * problema de CLUB != EQUIPO que ya obligo a indexar `equipoDelClub` por nombre.
 *
 * Origen y destino son la misma pareja mirada desde los dos lados: en un alta el
 * equipo que da la noticia es el destino y el otro club el origen; en una baja,
 * al reves. Se meten los dos sin distinguir cual es cual, porque quien teclea
 * «Cortegada» quiere las filas donde aparezca Cortegada, no un lado concreto.
 *
 * DE LA JUGADORA, SOLO EL NOMBRE QUE SE PINTA. Y esta es la excepcion a todo lo
 * de arriba, a proposito.
 *
 * Llevaba tambien el de la ficha federativa, que suele traer los dos apellidos, y
 * eso daba coincidencias que la fila no podia explicar: buscar «valen» sacaba a
 * «María Sánchez» —es Maria Sanchez VALENZUELA— sin nada en pantalla que lo
 * justificara. Lo canto Luismi: «o en la celda ponemos el nombre completo o
 * tecleando valen no mostramos ese resultado, pero ahora mismo no tiene sentido».
 *
 * De las dos salidas se toma la segunda, y lo que decide es el dato: en N1 la
 * ficha federativa guarda «RAMOS BOLAÑOS, GEMMA» —apellidos delante y con coma—,
 * asi que enseñarla en la celda no es una opcion. Ademas el nombre que se pinta
 * es el que eligio el club y eso esta decidido en `comoLaLlamaElClub`.
 *
 * Precio medido: de 408 filas en LF2 hay 41 con apellido de mas en la ficha —34
 * de 361 en LFCh, 11 de 159 en N1—. Esas dejan de encontrarse por el apellido que
 * NO sale en ningun sitio de la web, que es un apellido que nadie tiene motivo
 * para teclear aqui.
 *
 * Los clubes SI conservan todos sus nombres, y no es incoherente: el nombre del
 * club sale en la web —en pequeño encima del equipo, en las tarjetas— y ademas
 * casi siempre comparte palabras con el del equipo. El apellido de mas no salia
 * en ninguna parte.
 */
export const claveDeBusqueda = (m) => {
  const esBaja = m.tipo === 'baja';
  const otroClub = esBaja ? (m.destino ?? m.vaA?.club) : (m.procedencia ?? m.vieneDe?.club);
  const nombresDe = (e) => (e
    ? [L.equipo?.nombre?.(e), e.club, e.etiquetaFEB, e.etiquetaFAB, e.etiquetaCorta]
    : []);
  return norm([
    nombrePersona(comoLaLlamaElClub(m)),
    // Y como la llama el club, aunque la fila ya enseñe el nombre de su ficha: «Bea».
    m.citadoComo ?? '',
    ...nombresDe(m.equipo),
    otroClub, esBaja ? m.clubDestino : m.clubProcedencia,
    ...nombresDe(otroClub ? equipoDelClub(otroClub) : null),
  ].filter(Boolean).join(' · '));
};

const clubDelMovimiento = (m) => {
  const esBaja = m.tipo === 'baja';
  const [texto, pista] = esBaja
    ? [m.destino ?? m.vaA?.club, 'Se va a']
    : [m.procedencia ?? m.vieneDe?.club, 'Viene de'];

  // Sin procedencia hay DOS situaciones que no son la misma, y con un guion
  // para las dos no habia forma de distinguirlas mirando la pagina:
  //
  //   - llega de fuera de la categoria: no hay a quien cruzarla y no falta
  //     nada por decidir. Solo falta que alguien escriba de donde viene.
  //   - el cruce DUDO: habia candidatas en el censo y no se atrevio a elegir.
  //     Eso pide un par de ojos, y calladito se queda ahi para siempre.
  //
  // La segunda se pinta como lo que es: una tarea pendiente, en su sitio.
  if (!texto) {
    if (!m.origenDudoso) return '—';
    // Las candidatas, UNA POR LINEA y con lo que las distingue. El nombre solo
    // no sirve para buscar y en el caso que motivo esto era inutil del todo:
    // las dos se llaman PAULA GARCIA GARCIA. Lo que separa a una de otra es el
    // club del que viene y su numero de ficha, que ademas es por donde se busca
    // en la web de la federacion.
    const lista = (m.origenCandidatas ?? []).map((c) => {
      if (typeof c === 'string') return c;
      const donde = [c.club, c.ficha ? `ficha ${c.ficha}` : null].filter(Boolean).join(' · ');
      return donde ? `${c.nombre} — ${donde}` : c.nombre;
    });
    const detalle = lista.length ? `${m.origenDudoso}:\n${lista.join('\n')}` : m.origenDudoso;
    return `<span class="pill p-revisar" title="${esc(detalle)}">revisar</span>`;
  }

  // Lo que se pinta es el nombre del EQUIPO siempre que sepamos de quien
  // hablamos. Antes salia lo primero que hubiera y las dos cosas se mezclaban en
  // la misma columna: "EL PLANTEL GMASB" (equipo) al lado de "AGRUPACION
  // DEPORTIVA BALONCESTO AVILES" (club), que es el mismo tipo de dato escrito de
  // dos maneras. Pasaba porque el texto libre del anuncio gana, y cuando no lo
  // hay se cae al nombre canonico del club.
  //
  // Se busca por el club RESUELTO —el del enlace entre movimientos, que es un
  // dato nuestro y no una frase— y si no lo hay, por lo que diga el anuncio, que
  // a veces ya trae el nombre del club. Si no cae ninguno, se respeta el texto:
  // se ficha constantemente de fuera de la categoria y de fuera de España, y
  // ahi lo que escribio el club es todo lo que tenemos.
  const resuelto = esBaja ? m.vaA?.club : m.vieneDe?.club;
  const equipo = equipoDelClub(resuelto) ?? equipoDelClub(texto);
  const nombre = equipo ? L.equipo.nombre(equipo) : texto;
  // El club no se pierde: va al tooltip cuando no es el nombre que se pinta.
  const detalle = equipo && equipo.club !== nombre ? `${nombre} (${equipo.club})` : nombre;

  // La etiqueta de cantera, CUANDO HABLA DEL ORIGEN, va aqui y no junto al
  // nombre: quien llega de la cantera de otro club no es canterana de este.
  // Pegada al nombre decia justo lo contrario de lo que pasaba.
  const deCantera = !esBaja && m.canteraEnOrigen === true
    ? '<span class="etq">cantera</span>' : '';

  // Con ESCUDO, igual que en la cronologia. Lo pidio Luismi y tiene razon: los
  // escudos ya estaban bajados y resueltos —esta columna los usa para nada—, y
  // el mismo club salia con escudo en una vista y en texto pelado en la otra.
  // Se pinta con el mismo ayudante, no con una copia del <img>.
  const fichero = equipo ? L.equipo.escudo?.(equipo)
    : fichaDeFuera(texto, esBaja ? m.clubDestino : m.clubProcedencia)?.escudo;

  // Sin <b>: el club de origen es CONTEXTO, no el sujeto. En negrita pesaba mas
  // que el nombre de la jugadora, que es de quien habla la fila, y la vista
  // leia primero el equipo. Quien manda va en `.nombre`.
  // La pastilla va DENTRO de `.txt`, no detras de `.club-proc`.
  //
  // Fuera era hermana de un `inline-flex` que empieza por el escudo, asi que al
  // no caber se iba a la linea siguiente y aterrizaba DEBAJO DEL ESCUDO, separada
  // del nombre al que acompaña. Dentro del texto fluye como una palabra mas: si
  // baja de linea, baja alineada con el nombre. Lo vio Luismi en Candela Tinoco.
  return `<span class="club-proc" title="${esc(pista)} ${esc(detalle)}">${escudito(fichero)}<span class="txt">${esc(nombre)}${deCantera}</span></span>`;
};

export const fotoAnuncio = (m, faldon = '') => {
  // MANDA EL CARTEL DEL ANUNCIO; el retrato de la ficha es la RESERVA.
  //
  // Lo fijo Luismi, y de paso corrigio como estaba: *«si tenemos el cartel del
  // movimiento genial, si no, pues tenemos la de la FEB o en este caso el
  // snapshot. Pensaba que lo habia formulado asi en LF2»*.
  //
  // Estaba al reves —el retrato ganaba siempre— y el argumento de entonces era
  // bueno pero incompleto: si, el retrato dice QUIEN ES y no como la vistio el
  // club que la anuncia. Pero el cartel dice mas cosas sobre ESTE movimiento:
  // lo diseña el propio club, y en muchos aparece con la camiseta de su club
  // ANTERIOR, que es hoy la pista de procedencia mas fiable que tenemos —los
  // textos describen como juega, no de donde llega—.
  //
  // Asi que el orden es: lo que ilustra ESTE movimiento primero, y quien es ella
  // cuando eso falta. El retrato no caduca, y por eso es la reserva perfecta:
  // el dia que una URL firmada muera, la fila no se queda sin cara.
  //
  // Medido al invertirlo: en N1 cambian 4 filas y en LF2 y LFCh las que tenian
  // las dos. Ninguna se queda sin foto — solo cambia cual se ve.
  const marca = insignia(semaforo(m));
  // Manda la copia local sobre la del CDN: esa va firmada y caduca sola en unos
  // dias; si falla se quita sola y queda el nombre, que es lo que importa.
  // El cartel manda, PERO solo la copia local, que es la que sabemos que existe.
  //
  // La del CDN va firmada y caduca sola en unos dias, y una URL muerta gana
  // igual: `src` sale no vacio, el retrato no llega a consultarse y el navegador
  // se come un 403 —con `onerror` la imagen se quita y queda el monigote gris—.
  // O sea que el cartel muerto TAPA al retrato bueno, que es justo lo que se
  // acababa de arreglar: medido, 41 movimientos de LFCh y 0 de LF2, y son los
  // mismos que se rescataron por ficha el 13-08.
  //
  // Orden, entonces: la copia local del cartel -ilustra ESTE movimiento-, el
  // retrato de su ficha -no caduca- y la url remota como ultimo recurso, que
  // para quien no tiene ficha es la unica que hay hasta que la vigilancia la baja.
  const local = m.imagenLocal ? `./datos/anuncios/${m.imagenLocal}` : '';
  const suyo = local ? null : L.fotoDelMovimiento?.(m);
  if (suyo) return cajaFoto(suyo, marca, faldon);
  // Y si ESTE anuncio no trae nada, el cartel de su alta en el mismo club
  // (`cartelDeSuAlta`, 25-09): la baja de quien ficho y se fue —Alexia Salvado,
  // un comunicado en X sin imagen— salia con la silueta al lado de su cartel.
  const src = local || (m.imagen ?? '') || (m.cartelDeSuAlta ? `./datos/anuncios/${m.cartelDeSuAlta}` : '');
  // Sin foto se pinta la caja vacia igual, y no nada: la insignia es el semaforo
  // y tiene que verse SIEMPRE. Antes vivia en su propia columna y daba igual que
  // la fila tuviera imagen o no; al mudarlo a la esquina, devolver '' aqui
  // dejaba sin señal justo a las filas que menos sabemos.
  if (!src) return cajaFoto(null, marca, faldon);
  // La MISMA caja que la plantilla, envuelta en el enlace al anuncio.
  //
  // Antes esto pintaba un <img> suelto con `onerror="this.closest('a').remove()"`,
  // y ese borrado se llevaba la fila entera por delante: si la imagen no cargaba
  // —una URL del CDN caducada, que es lo normal en cuanto pasan unos dias— no
  // quedaba silueta NI semaforo, solo un hueco. Justo en las filas de las que
  // menos sabemos, que son las que mas necesitan la señal.
  //
  // `cajaFoto` ya resuelve eso apilando silueta e imagen en la misma celda: si
  // la imagen se cae, se quita ella sola y debajo estaba el monigote. Es lo que
  // hace Equipos desde siempre y no habia razon para que la cronologia lo
  // hiciera de otra manera.
  // Sin publicacion a la que ir —su club la borro, ver `src/enlaces-muertos.mjs`— es solo una foto.
  const url = (m.fuentes ?? []).find((f) => f?.url)?.url ?? m.fuente?.url;
  if (!url) return cajaFoto(src, marca, faldon);
  return `<a class="foto-anuncio" href="${esc(url)}" target="_blank" rel="noopener" title="Ver el anuncio">${cajaFoto(src, marca, faldon)}</a>`;
};

// Lo que se anuncia y NO se ve ya en la plantilla. Una renovacion o una baja de
// alguien del censo sale como pastilla en su propia fila, asi que repetirla aqui
// seria decir lo mismo dos veces. Pero de los equipos que llegan de fuera de la
// categoria no hay plantilla en la que apoyarse: si esta tabla solo listara
// altas, una baja suya no se veria en ninguna parte.
const movimientosSueltos = (e) => {
  const yaEnPlantilla = new Set(e.plantilla.filter((j) => j.movimiento).map((j) => norm(j.jugadora)));
  return [...e.altas, ...e.renovaciones, ...e.bajas]
    .filter((m) => !m.jugadora || !yaEnPlantilla.has(norm(m.jugadora)))
    .sort((a, b) => String(b.fecha ?? '').localeCompare(String(a.fecha ?? '')));
};

// Los tipos distintos que hay en la tabla. Cuando solo hay uno, la columna
// "Que" repite la misma pastilla en todas las filas y el titulo puede decirlo
// una vez. En la practica es SIEMPRE altas —las renovaciones y las bajas son de
// jugadoras que ya tienen fila en la plantilla y se ven alli, asi que aqui solo
// caen las que llegan de fuera— pero no se da por hecho: el dia que aparezca
// una baja de alguien sin ficha, la columna y el titulo vuelven solos.

// La frase ENTERA y no solo el plural: "Altas" es femenino y "Movimientos"
// masculino, asi que pegarle " anunciados" a lo que salga daba "Altas
// anunciados". El titulo se lee en la pagina y tiene que estar bien escrito.
const TITULO = {
  alta: 'Fichajes anunciados',
  baja: 'Bajas anunciadas',
  renovacion: 'Renovaciones anunciadas',
};

const TITULO_SIN_ANUNCIO = { alta: 'Fichajes', baja: 'Bajas', renovacion: 'Renovaciones' };

// El orden en que se leen: quien llega, quien se queda, quien se va.
const ORDEN_DE_TIPOS = ['alta', 'renovacion', 'baja'];

/**
 * Una tabla POR TIPO, cada una con su titulo, en vez de una mezclada.
 *
 * Antes: si un club solo tenia altas, la tabla se titulaba "Altas anunciadas" y
 * no hacia falta decir de que tipo era cada fila; si tenia altas Y renovaciones,
 * pasaba a "Movimientos anunciados" y aparecia una columna "Que" con la pastilla
 * en cada fila. O sea que el ancho de la tabla dependia de la mezcla, y la
 * columna de Procedencia salia estrecha justo en los clubes con mas que contar.
 *
 * Partiendo por tipo, la columna "Que" no hace falta NUNCA —el titulo ya lo
 * dice, una vez, en vez de repetirlo fila a fila— y todas las tarjetas tienen la
 * misma tabla. Lo propuso Luismi para no tener que ensanchar Procedencia con casos
 * particulares, y de paso quita la unica pastilla que era pura redundancia.
 *
 * Y una vez separadas se ve la segunda: la tabla de RENOVACIONES no lleva
 * columna de Procedencia. No es que suela venir vacia — es que **en una
 * renovacion la procedencia es, por definicion, el mismo equipo**, asi que la
 * pregunta no existe. Se comprobo igualmente antes de quitarla, por si tapaba
 * un fallo de deteccion: 0 de 184 renovaciones entre LF2 y N1 traian alguna.
 * Una columna que solo puede decir "—" no es un hueco, es una pregunta mal
 * hecha.
 */
const bloquesDeMovimientos = (movs) => ORDEN_DE_TIPOS
  .filter((tipo) => movs.some((m) => m.tipo === tipo))
  .map((tipo) => `<div class="bloque">
      <div class="titulo-bloque"><h4>${movs.filter((m) => m.tipo === tipo).some((m) => m.deLaPlantillaOficial)
    // Si ALGUNA no la anuncio el club —las bajas que deja la plantilla oficial con
    // la liga empezada (01-11-2026)— «anunciadas» seria falso.
    ? TITULO_SIN_ANUNCIO[tipo] : TITULO[tipo]}</h4></div>
      ${tablaMovimientos(movs.filter((m) => m.tipo === tipo), tipo)}</div>`)
  .join('');

const tablaMovimientos = (movs, tipo) => {
  const conProcedencia = tipo !== 'renovacion';
  // Y EN LAS BAJAS ESA COLUMNA NO ES LA PROCEDENCIA: es el DESTINO.
  //
  // La cabecera decia «Procedencia» en las tres tablas mientras la celda ya
  // pintaba lo correcto —`clubDelMovimiento` mira `m.destino` cuando es baja—,
  // asi que la columna llevaba el nombre de la pregunta contraria. En una baja
  // la procedencia es el propio club, igual que en una renovacion: la pregunta
  // no existe.
  //
  // Lo dijo Luismi cerrando Maristas: «en las Bajas anunciadas no deberiamos
  // tener columna de procedencia». Se renombra en vez de quitarla porque el dato
  // que hay debajo SI vale y es de los que mas se cuidan: 40 bajas de LF2 y 27 de
  // LFCh dicen adonde va la jugadora, y de las que no, el hueco es justo lo que
  // pide la vista de revision. Quitando la columna se perderian las dos cosas.
  const cabecera = tipo === 'baja' ? 'Destino' : 'Procedencia';
  return `
<div class="scroll"><table>
  <thead><tr><th class="jug">Jugadora</th>${conProcedencia ? `<th class="proc-cab">${cabecera}</th>` : ''}<th class="anuncio">Anuncio</th><th class="col-fuente"></th></tr></thead>
  <tbody>${movs.map((m) => `<tr${motivoDeRevision(m) ? ' class="dudoso"' : ''}>
    <td class="jug"><span class="jugadora">${fotoAnuncio(m, faldonCantera(esCantera(m)))}<span class="nombre">${esc(nombrePersona(comoLaLlamaElClub(m)))}${canteraJuntoAlNombre(esCantera(m))}
      ${revisar(m) ? `<small class="aclara">${esc(revisar(m))}</small>` : ''}${fuentesBajoNombre({ fecha: m.fecha, url: m.fuente?.url, red: m.fuente?.red, fuentes: m.fuentes ?? [m.fuente] })}</span></span></td>
    ${conProcedencia ? `<td class="proc">${clubDelMovimiento(m)}</td>` : ''}
    ${celdasAnuncio({ fecha: m.fecha, url: m.fuente?.url, red: m.fuente?.red, fuentes: m.fuentes ?? [m.fuente] })}
  </tr>`).join('')}</tbody>
</table></div>`;
};

// Los que llegan de fuera de la categoria no tienen plantilla con la que
// comparar: se listan igual y se dice por que, en vez de mostrar una tabla vacia
// sin explicacion. El motivo exacto que anoto el registro va en el title; el
// texto visible no lo repite porque hoy todos dicen lo mismo.
const avisoSinPlantilla = (e) => `<div class="vacio caja-nota"${e.motivoSinPlantilla ? ` title="${esc(e.motivoSinPlantilla)}"` : ''}>
  <b>Sin plantilla previa.</b> No jugó ${esc(L.etiqueta)} en ${esc(d.temporadas[0].id)}, así que no está en el
  censo de la categoría y no hay nada con lo que comparar. Su ficha se irá llenando
  solo con lo que anuncie.</div>`;

// Un club que mete dos equipos y los anuncia por la MISMA cuenta. No se puede
// resolver por nombre —los dos equipos se llaman igual— asi que se avisa en la
// propia tarjeta y lo dudoso se decide a mano. Cada liga puede decir cual es ese
// otro equipo; si no lo dice, se avisa igual sin nombrarlo.
const NOTA_CUENTA_COMPARTIDA = 'Este club también tiene otro equipo y lo anuncia todo desde la misma cuenta: un movimiento de aquí abajo puede ser de ese otro equipo. Lo dudoso va marcado en ámbar y se revisa a mano.';
// La llamada del «(*)», visible: el `title` de la pastilla no existe en movil.
export const NOTA_POR_CONFIRMAR = `<p class="nota-equipo">
  <b>(*)</b> Movimiento por confirmar por Gemini: lo han leído las reglas de texto porque el modelo no respondió a tiempo. Se confirma solo en cuanto lo lea.</p>`;

const avisoCuentaCompartida = () => `<p class="nota-equipo">
  <b>Cuenta compartida.</b> ${L.notaCuentaCompartida ?? NOTA_CUENTA_COMPARTIDA}</p>`;

// Cuanto se sabe de este equipo, que es lo que separa "no ha fichado a nadie" de
// "no hemos mirado su cuenta". Las dos se ven igual y no son lo mismo.
//
// Cuantas jugadoras hay con las que comparar depende del CENSO de cada
// federacion, no de una decision de diseño: donde el censo es la lista de
// licencias de la categoria cuentan todas, y donde recoge tambien a las
// canteranas que suben a partidos sueltos, lo que informa son las que tienen
// FICHA. Por eso `jugadorasConFicha` manda cuando existe, y con el la cobertura
// que le corresponde.
const cifrasDeEquipo = (e) => {
  const r = e.resumen;
  const movimientos = r.altas + r.renovaciones + r.bajas;
  if (!e.archivado) return '<div class="cifras"><p class="sub">sin escanear todavía</p></div>';
  if (e.sinPlantilla) {
    return `<div class="cifras">
         <p class="sub">${e.publicacionesEnVentana ?? e.publicacionesArchivadas} publicaciones</p>
         <p class="sub">${movimientos} ${movimientos === 1 ? 'movimiento' : 'movimientos'}</p>
       </div>`;
  }
  const cobertura = r.coberturaConFicha ?? r.cobertura ?? null;
  const cuantas = r.coberturaConFicha != null && r.jugadorasConFicha != null
    ? `${r.jugadorasConFicha} fichas`
    : `${e.plantillaAnterior} jugadoras`;
  // Las publicaciones DE ESTA TEMPORADA, no las del archivo entero.
  //
  // La tarjeta es de una temporada y el archivo es de siempre, asi que el
  // numero decia una cosa y parecia otra: la ficha 25/26 de Maristas ponia «45
  // publicaciones» con 0 movimientos —se lee como «hemos mirado 45 anuncios
  // suyos y no habia nada»— cuando ninguna de las 45 era de esa temporada. Eran
  // de la 26/27, ya en la categoria a la que se fue.
  return `<div class="cifras">
       <p class="sub sub--datos"><span>${e.publicacionesEnVentana ?? e.publicacionesArchivadas} publicaciones</span><span>${cuantas}</span></p>
       ${cobertura == null ? '' : `<div class="barra"><i style="width:${cobertura}%"></i></div>
       <p class="sub">${cobertura}% con noticia</p>`}
     </div>`;
};

// Un color de club casi blanco no se ve sobre el panel. Vale para las ligas que no lo dicen.
export const esTinteClaro = (color) => {
  if (!/^#[0-9a-f]{6}$/i.test(String(color ?? ''))) return false;
  const [r, g, b] = [1, 3, 5].map((p) => {
    const v = parseInt(color.slice(p, p + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b >= 0.82;
};

export const seccion = (e, vt) => {
  // Tres lineas, y en este orden a proposito:
  //   1. Grupo · Club (Localidad)   — quien es y de donde
  //   2. Nombre del equipo          — como se le conoce esta temporada
  //   3. Enlaces                    — a donde ir a comprobarlo
  //
  // El CLUB va arriba porque es el nombre estable, el que manda para cruzar
  // datos entre temporadas. El EQUIPO va grande debajo porque es el que la gente
  // reconoce: nadie dice "Agrupacion Deportiva Baloncesto Aviles", dice "Aceites
  // Abril ADBA Sanfer". Y el patrocinador cambia cada año. Donde el equipo se
  // llama como el club, esa primera linea se queda solo con el grupo.
  const nombre = L.equipo.nombre(e);
  const club = L.equipo.club?.(e) ?? null;
  const localidad = L.equipo.localidad?.(e) ?? null;
  const pabellon = L.equipo.pabellon?.(e) ?? null;
  const clubYLugar = [
    club && club !== nombre ? esc(club) : null,
    localidad ? `(${esc(localidad)})` : null,
  ].filter(Boolean).join(' ');

  // Fichero local. No lo tienen todos: los que no jugaron la categoria el año
  // anterior se quedan sin el, que es mas honesto que ponerles el generico y
  // aparentar que todos tienen uno.
  const fichero = L.equipo.escudo?.(e) ?? null;
  const escudo = fichero
    ? `<img class="escudo" src="./datos/escudos/${esc(fichero)}" alt="" loading="lazy"
         onerror="this.remove()">`
    : '';

  // El color del club. Se valida aunque venga de nuestro propio JSON: acaba
  // dentro de un atributo style, y ahi lo que no se comprueba se ejecuta.
  const color = L.equipo.tinte?.(e) ?? null;
  const tinte = /^#[0-9a-f]{6}$/i.test(String(color ?? '')) ? color : null;

  // Tercera linea: donde ir a comprobarlo. Las redes del club son las MISMAS
  // que vigila el escaneo, asi que estos enlaces llevan justo a las cuentas de
  // las que sale todo lo de la tarjeta.
  const cuentas = L.equipo.redes?.(e) ?? null;
  const enlaces = REDES
    .map(([red, titulo]) => [red, enlaceRed(red, cuentas?.[red]), titulo])
    .filter(([, url]) => url);
  const linkeria = enlaces.length
    ? `<span class="enlaces">${enlaces.map(([red, url, titulo]) => `<a href="${esc(url)}" target="_blank" rel="noopener" title="${esc(titulo)}">${ICONOS[red] ?? ''}</a>`).join('')}</span>`
    : '';

  // La ficha federativa del equipo, cuando la federacion la publica: el nombre
  // ES el enlace, porque es lo que esa ficha nombra y un icono inventado para
  // una federacion no dice nada.
  const urlFicha = L.equipo.ficha?.(e) ?? null;

  // El segundo bloque solo se calla cuando la temporada esta CERRADA y no queda
  // nada que contar: alli la plantilla ya es el resultado y cada movimiento sale
  // marcado en su fila. Si queda alguno suelto —de alguien que no esta en el
  // censo— se pinta igual, o desapareceria sin que nadie se entere.
  const movs = movimientosSueltos(e);
  const hayQueContar = !t.cerrada || movs.length > 0;

  // La plantilla se pinta siempre: no depende del escaneo, ya la tenemos del
  // censo. Lo unico que aporta el escaneo son los movimientos.
  return `
  <section class="card card--flush equipo${e.revisionManual ? ' con-nota' : ''}${(L.equipo.tinteClaro?.(e) ?? esTinteClaro(tinte)) ? ' tinte-claro' : ''}" style="--vt:eq-${vt}${tinte ? `;--tinte:${tinte}` : ''}">
  <div class="cab">
    ${escudo}
    <span class="identidad"><span>
      <span class="linea-sup">${hayGrupos(d) ? `<span class="grupo">Grupo ${esc(e.grupo)}</span>` : ''}${clubYLugar
    ? `<span class="club-lugar"${pabellon ? ` title="Juega en ${esc(pabellon)}"` : ''}>${clubYLugar}</span>` : ''}</span>
      <h3 class="nombre-club">${urlFicha
    ? `<a href="${esc(urlFicha)}" target="_blank" rel="noopener" title="Ficha del equipo en la federación">${esc(nombre)}</a>`
    : esc(nombre)}</h3>
      ${linkeria}
    </span></span>
    <!-- En estrecho las cifras no caben en la cabecera sin partir el nombre del
         club en cuatro lineas, asi que se esconden detras de este boton y salen
         en un globo. En ancho el boton no existe y las cifras van a la derecha,
         como siempre: es la MISMA marca, no una version movil aparte. -->
    <button type="button" class="info-equipo" aria-expanded="false"
            aria-label="Ver cuánto se sabe de este equipo" title="Cuánto se sabe de este equipo">
      <svg viewBox="0 0 24 24" aria-hidden="true" data-trazo stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v5.5"/><circle cx="12" cy="7.6" r="1.1" fill="currentColor" stroke="none"/></svg>
    </button>
    ${cifrasDeEquipo(e)}
  </div>
  ${e.revisionManual ? avisoCuentaCompartida() : ''}
  <div class="par">
    <div class="bloque">
      <div class="titulo-bloque">
        <h4>${t.cerrada ? `Plantilla final ${esc(t.id)}` : `Plantilla ${esc(e.plantillaOficial ? t.id : d.temporadas[0].id)}`}${e.plantillaDeLaVecina
    // De un club que CAMBIA DE CATEGORIA, la plantilla que se enseña no es de
    // esta liga: es la de aquella en la que jugo. Decirlo no es un detalle —sin
    // esto, quince jugadoras aparecen de la nada en un equipo que no jugo aqui—
    // y en el caso de la FAB explica ademas por que esas filas no enlazan ficha.
    //
    // Va con el NOMBRE LARGO de la liga y entre parentesis, pegado al titulo:
    // "Plantilla 2025/26 (Liga Femenina Challenge)" se lee de corrido y no hace
    // falta saberse las abreviaturas de la casa.
    ? ` <span class="pista">(${esc(e.plantillaDeLaVecina.liga)})</span>` : ''}</h4>
      </div>
      ${e.sinPlantilla ? avisoSinPlantilla(e) : tablaPlantilla(e)}</div>
    ${hayQueContar ? (!movs.length
    // Sin nada que listar sigue haciendo falta UN bloque con titulo: el hueco
    // vacio y sin encabezado no se distingue de un fallo de carga.
    //
    // Y SOLO sin nada que listar (29-09-2026). Antes era `!e.archivado ||
    // !movs.length`: un club sin archivo de redes pintaba «Pendiente de escanear
    // sus redes» aunque TUVIERA movimientos, porque se daba por hecho que todos
    // salen de sus redes. No: SEGLE XXI (LF2 26/27) no tiene redes y su alta y
    // cuatro renovaciones vienen de la ficha de la FEB. Publicadas y ocultas; lo
    // canto el revisor de pintado.
    ? `<div class="bloque">
      <div class="titulo-bloque"><h4>Movimientos anunciados</h4></div>
      <div class="vacio">${e.archivado ? 'Ningún movimiento detectado todavía.' : 'Pendiente de escanear sus redes.'}</div></div>`
    : bloquesDeMovimientos(movs)) : ''}
  </div>
  </section>`;
};

// Los grupos salen de los propios EQUIPOS y no de una constante: una liga de dos
// grupos pinta dos rejillas y una de uno pinta una, con el mismo codigo y sin un
// caso especial en ninguna parte.
//
// Se derivan aqui y no vienen hechos del JSON, aunque tenerlos hechos parezca
// mas comodo: emitirlos DUPLICA el fichero entero —el de N1 FEM Mercato paso de
// 629 KB a 1,3 MB, porque cada equipo aparecia dos veces— y eso lo paga quien
// abre la pagina, cada vez. Repartir 28 objetos por una clave es gratis.
//
// Si el JSON los trae igualmente (de una version anterior), se usan: asi no hace
// falta regenerar nada para que la pagina siga funcionando.
// Sin los huecos. Un equipo que no pertenece a ningun grupo -los salientes de
// una temporada anterior llevan una raya- no crea un grupo llamado "—": con esa
// raya dentro, una liga de grupo unico parecia tener dos y seguia pintando
// "Grupo A" en cada tarjeta.
const SIN_GRUPO = new Set(['', '-', '—', '–', null, undefined]);
export const gruposDe = (temporada) => [...(temporada.grupos
  ? Object.keys(temporada.grupos)
  : new Set(temporada.equipos.map((e) => e.grupo)))]
  .filter((g) => !SIN_GRUPO.has(g)).sort();

/** ¿Esta liga distingue grupos? Con uno solo, la palabra no separa a nadie. */
const hayGrupos = (d) => d.temporadas.some((t) => gruposDe(t).length > 1);
export const equiposDelGrupo = (temporada, g) => temporada.grupos?.[g]
  ?? temporada.equipos.filter((e) => e.grupo === g);

const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const rango = (x) => `${MES[Number(x.desde.slice(5, 7)) - 1]} ${x.desde.slice(0, 4)} – ${MES[Number(x.hasta.slice(5, 7)) - 1]} ${x.hasta.slice(0, 4)}`;

// Filtra por tener ALGUN movimiento, no por estar escaneado: todos los clubes
// con redes acaban teniendo archivo, asi que "solo escaneados" no descarta a
// nadie. Con esto se pasa de 28 tarjetas a las pocas donde ha pasado algo.
export const tieneMovimientos = (e) => (e.resumen.altas + e.resumen.renovaciones + e.resumen.bajas) > 0;

