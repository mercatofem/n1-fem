/* GENERADO — NO EDITAR AQUI.
   Copia de mercato-motor/web/base-comun.js. Se reescribe sola cada vez que se sirve o se publica el
   sitio, asi que cualquier cambio hecho en este fichero se pierde sin avisar.
   Lo compartido se toca en el motor; lo propio de esta liga, en web/mercato.js. */
// Piezas comunes de la pagina de los Mercato: el estado compartido (liga, mercato y
// temporada), los formatos, los iconos, el retrato, las celdas de un anuncio, el
// semaforo y la busqueda del equipo de un club.
// Es una parte de web/base.js, partido para no pasar de 1.000 lineas; el criterio y
// lo que trae cada liga estan en la cabecera de base.js.

import { revisar } from './revision.js';


export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/**
 * Un nombre de persona, escrito SIEMPRE igual: "Nombre Apellidos".
 *
 * Los dos sitios de los que salen no coinciden en nada. La federacion los da
 * "MARTINEZ MORENO, MARTINA" —en mayusculas y por apellidos—, y el club que
 * ficha los escribe "Ariadna Castaño", o "alma bourgarel" si ese dia escribia
 * deprisa. Mezclados en la misma columna parecen tres criterios distintos, y de
 * hecho lo son.
 *
 * Se elige "Nombre Apellidos" en minusculas con inicial —y no todo en
 * mayusculas— por dos razones: es como lo escriben los clubes, que son la
 * mayoria de las filas, y porque los nombres de club de al lado YA van en
 * mayusculas. Con la jugadora tambien gritando no se distinguia quien es el
 * sujeto de la fila.
 *
 * Es SOLO para pintar. El nombre federativo se queda intacto en el dato: es la
 * clave con la que se cruza contra el censo y con la que se buscan las
 * revisiones a mano, y tocarlo ahi rompe las dos cosas.
 *
 * Lo que NO puede arreglar: las tildes que la federacion no pone. "MARTINEZ"
 * sale "Martinez" y no "Martínez", porque inventarselas seria adivinar —hay
 * apellidos que la llevan y otros que no— y aqui no hay de donde sacarla.
 */
const PARTICULAS = new Set(['de', 'del', 'la', 'las', 'lo', 'los', 'y', 'e', 'da', 'das',
  'do', 'dos', 'van', 'von', 'di', 'der', 'den', 'el']);

const conInicial = (palabra) => palabra
  .replace(/(^|[-'’])([\p{Ll}])/gu, (_, sep, letra) => sep + letra.toLocaleUpperCase('es'));

export const nombrePersona = (texto) => {
  const bruto = String(texto ?? '').trim().replace(/\s+/g, ' ');
  if (!bruto) return '';
  // "APELLIDOS, NOMBRE" -> "NOMBRE APELLIDOS". Solo la PRIMERA coma: es la que
  // separa las dos mitades, y las que vengan detras son parte del nombre.
  const coma = bruto.indexOf(',');
  const ordenado = coma > 0
    ? `${bruto.slice(coma + 1).trim()} ${bruto.slice(0, coma).trim()}`
    : bruto;
  // A minusculas primero y luego inicial: asi da igual como viniera. Las tildes
  // que ya trae se conservan, porque bajar y subir de caja no las quita.
  return ordenado.toLocaleLowerCase('es').split(' ')
    // Las particulas van en minuscula, pero nunca la primera palabra: "Ana de
    // la Cruz" se lee bien, "de la Cruz Ana" no existe.
    .map((p, i) => (i > 0 && PARTICULAS.has(p) ? p : conInicial(p)))
    .join(' ');
};

export const fechaCorta = (iso) => {
  if (!iso) return '';
  const [anio, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${anio}`;
};

/**
 * El dia de hace `n` dias, en el formato del JSON (`AAAA-MM-DD`).
 *
 * A mano y no con `toISOString()`, que devuelve la fecha en UTC: a las 00:30 de
 * España eso es todavia el dia de ayer, y el corte se iria un dia entero hacia
 * atras justo cuando corren las pasadas automaticas.
 *
 * La variable se llama `dia` y no `f` por la huella: `huella-render` cuenta
 * `algo.campo` sin saber si `algo` es un movimiento o una fecha del navegador, y
 * en este fichero `f` es SIEMPRE una fuente. Con `f` aqui, `f.getDate` entraba
 * en la lista de campos leidos como si fuera un dato del JSON.
 */
export const hace = (n) => {
  const dia = new Date();
  dia.setDate(dia.getDate() - n);
  return `${dia.getFullYear()}-${String(dia.getMonth() + 1).padStart(2, '0')}-${String(dia.getDate()).padStart(2, '0')}`;
};

// Mismo criterio que en el servidor: sin tildes y en mayusculas. Aqui solo se
// usa para saber si un movimiento YA se esta viendo como pastilla en la fila de
// su jugadora, y no repetirlo debajo.
export const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toUpperCase().replace(/\s+/g, ' ').trim();

// El vocabulario de la liga, el mercato entero y la temporada que se esta
// mirando. Se llenan en `arrancar` y de ahi no se mueven: la pagina es un solo
// modulo y estas tres cosas las lee todo el mundo.
export let L;
export let d;
export let t;

// Desde fuera de este modulo un `import` no se puede reasignar: `arrancar` los fija
// con estas tres.
export const fijarLiga = (v) => { L = v; };
export const fijarDatos = (v) => { d = v; };
export const fijarTemporada = (v) => { t = v; };

const ICONO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>';

// Iconos de marca, en linea para no depender de nada externo.
// Instagram manda —baja hasta donde le pidas y da fecha exacta— y X completa.
// Facebook esta aqui porque la FAB si publica algun club por ahi, pero se midio
// con numeros delante: cero movimientos aportados en 5.539 publicaciones. TikTok
// no esta a proposito, porque no expone las descripciones, y que su icono no
// exista es lo que evita darlo por soportado.
// Como se LEE cada fuente en el texto emergente. Solo las que no valen tal
// cual: "Ver en federacion" no se dice, y ademas es una ficha, no un perfil.
const COMO_SE_LEE = { federacion: "la ficha en la federación" };
export const nombreDeFuente = (red) => COMO_SE_LEE[red] ?? red;

export const ICONOS = {
  instagram: '<svg viewBox="0 0 24 24" data-trazo stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="2.5" width="19" height="19" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.6" cy="6.4" r=".9" fill="currentColor" stroke="none"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M18.2 2.3h3.4l-7.4 8.5L23 21.7h-6.8l-5.3-7-6.1 7H1.4l7.9-9.1L1 2.3h7l4.8 6.4 5.4-6.4zm-1.2 17.4h1.9L7.1 4.2H5l12 15.5z"/></svg>',
  // Este no es fuente de movimientos, solo sale en la cabecera: la web del club.
  // Dibujado a trazo como el de Instagram, para que la fila no mezcle iconos
  // rellenos con iconos de linea.
  web: '<svg viewBox="0 0 24 24" data-trazo stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c2.6 2.6 4 5.9 4 9.5s-1.4 6.9-4 9.5c-2.6-2.6-4-5.9-4-9.5s1.4-6.9 4-9.5z"/></svg>',
  facebook: '<svg viewBox="0 0 24 24"><path d="M22 12a10 10 0 10-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.3v7A10 10 0 0022 12z"/></svg>',
  // La FEDERACION es una fuente mas, y de las buenas: hay movimientos que nadie
  // anuncia y que constan en la ficha federativa con su fecha de baja. Ana
  // Moyano dejo Barakaldo el 10/02/2026 para irse al Zamarat y no hay un solo
  // post de nadie; lo dice el registro. El icono es un carnet, que es
  // literalmente lo que se enseña: una ficha, no una red social.
  federacion: '<svg viewBox="0 0 24 24" data-trazo stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4.5" width="19" height="15" rx="2.5"/><circle cx="8.5" cy="10.5" r="2.2"/><path d="M5 16.5c.6-1.6 2-2.4 3.5-2.4s2.9.8 3.5 2.4M14.5 9.5h4M14.5 13h4"/></svg>',
};

// En que orden se ofrecen las cuentas del club. Una liga que no tenga alguna
// simplemente no la trae y ese enlace no sale.
export const REDES = [
  ['instagram', 'Instagram del club'],
  ['x', 'X del club'],
  ['web', 'Web del club'],
  ['facebook', 'Facebook del club'],
];

// El enlace al PERFIL de un club. Instagram y X guardan solo el handle —sin
// arroba, que es como se validan a mano— y hay que montarles la URL.
// El motor tiene esta misma funcion para el lado del build; aqui se repite
// porque este fichero lo ejecuta el navegador y no puede importar del paquete.
export const enlaceRed = (red, valor) => {
  if (!valor) return null;
  if (red === 'instagram') return `https://www.instagram.com/${valor.replace(/^@/, '')}/`;
  if (red === 'x') return `https://x.com/${valor.replace(/^@/, '')}`;
  // La FEB da la web del club SIN esquema ("www.adcortegada.es"), y un href sin
  // esquema no es una URL absoluta: el navegador lo lee como ruta relativa y el
  // enlace acaba apuntando al propio sitio. En desarrollo, a localhost.
  if (/^https?:\/\//i.test(valor)) return valor;
  if (/^\/\//.test(valor)) return `https:${valor}`;
  return `https://${valor}`;
};

// Caja de foto de tamaño FIJO con la silueta debajo. Las dos capas se apilan en
// la misma celda de grid, asi que si la imagen no llega —se quita sola con el
// onerror— queda la silueta y la fila no cambia de alto.
// Es la version que hace falta donde las fotos NO estan descargadas: la FEB
// sirve el retrato desde su servidor y alguna no llega. Donde si lo estan la
// caja se comporta igual, asi que vale para las dos y no hay dos maneras de
// pintar la misma casilla.
// Sin Referer, que algunos CDN cortan por ahi.
// La `insignia` es lo que iba en una columna propia y ahora vive en la esquina
// de la foto: el dorsal en la plantilla, el semaforo en los movimientos. En un
// movil cada columna que se quita es una columna menos de scroll horizontal, y
// estas dos son un numero de dos cifras y un punto: caben de sobra encima de un
// retrato sin taparlo.
// El `faldon` es la pastilla de "cantera", montada en el BORDE INFERIOR de la
// foto. Estuvo suelta detras del nombre y ahi competia con el: en una fila donde
// el nombre ya ocupa dos lineas, la pastilla caia a una tercera y el sujeto de
// la fila se leia en tres alturas. Sobre la foto no cuesta ni una linea, y va
// donde le corresponde —dice algo de la jugadora, no de su nombre—.
export const cajaFoto = (src, insignia = '', faldon = '') => `<span class="retrato">${ICONO}${src
  ? `<img loading="lazy" referrerpolicy="no-referrer" src="${esc(src)}" alt="" onerror="this.remove()">`
  : ''}${insignia}${faldon}</span>`;

// Retrato oficial si la federacion lo da; si no, la foto del anuncio que ya
// tenemos bajada. Quien llega de fuera de la categoria no tiene ficha y por
// tanto tampoco retrato, asi que salia con el monigote gris aun teniendo su foto
// archivada de cuando el club anuncio su alta.
// La insignia la decide la liga porque el dato es suyo: la FAB rellena el
// dorsal casi siempre y la FEB no lo trae en LF2 —9 de 209 jugadoras—, asi que
// alli la esquina se queda vacia en vez de pintar un hueco sin numero.
// La insignia de la liga y, si su movimiento tiene alguna duda, el SEMAFORO.
//
// Faltaba, y hacia que la misma fila se leyera distinto segun donde se mirara:
// Cristina Loureiro sale en la plantilla de Cortegada como una renovacion normal
// y en la vista de Revision como "señal debil", que es lo que de verdad es —su
// movimiento va en confianza media—. Ademas el bot ya avisaba de ella, asi que
// la unica pantalla que no lo decia era justo la tarjeta de su equipo.
//
// Es el mismo fallo que se corrigio para la cronologia el 2026-08-04: el aviso
// vivia en un render y no en el otro. Aqui vuelve a pasar porque la plantilla
// pinta con `retrato` y la tabla de movimientos con `fotoAnuncio`, y solo la
// segunda llamaba al semaforo.
// LA COPIA LOCAL MANDA, Y LA DE FUERA ES EL PUENTE (Luismi, 29-09: «si no hay
// copia local, podemos usar la foto de la web en vez de la silueta, pero en la
// siguiente pasada tenemos que descargarla»). Cada `L.foto` da primero la de
// `datos/fotos/`; la URL remota solo sale hasta que `importar-fotos-feb` (y los
// carteles `importar-imagenes-anuncio`) la bajan en la vigilancia siguiente y el
// build le pone `fotoLocal`. Si la remota no carga, `cajaFoto` deja la silueta.
export const retrato = (j, faldon = '') => cajaFoto(
  L.foto?.(j) ?? (j.movimiento?.imagenLocal ? `./datos/anuncios/${j.movimiento.imagenLocal}` : null),
  insignia(L.plantilla?.insignia?.(j)) + (j.movimiento ? insignia(semaforo(j.movimiento)) : ''),
  faldon,
);

/** La pastilla montada sobre la foto. Se pinta o no se pinta, sin hueco. */
// La pastilla se pinta DOS veces y la hoja de estilos enseña una u otra segun
// el ancho: sobre la foto en movil, detras del nombre en escritorio.
//
// Dos nodos y no uno movido con CSS porque no se puede: en escritorio va DENTRO
// del flujo del texto del nombre —para que caiga detras de la ultima palabra— y
// en movil va ABSOLUTA sobre la foto, que es otro elemento padre. Ningun
// `position` lleva un nodo de un padre a otro.
//
// Es el mismo patron que `.desc-linea` y `.fuentes-linea`: existen siempre en el
// HTML y se conmutan por CSS, asi no hay que medir nada desde el JS ni repintar
// la tabla al girar el movil.
export const faldonCantera = (si) => (si ? '<span class="etq faldon">cantera</span>' : '');
export const canteraJuntoAlNombre = (si) => (si ? '<span class="etq junto-al-nombre">cantera</span>' : '');

/** La esquinita de la foto. Vacia si no hay nada que poner, no un hueco. */
export const insignia = (v) => (v === null || v === undefined || v === '' ? '' : `<b class="insignia">${v}</b>`);

// Devuelve DOS celdas: la fecha y, en columna propia, el icono de la red. Van
// separadas para que el icono quede pegado al borde derecho de la tabla; metidos
// en la misma celda, el par fecha+icono se centraba como un bloque y el icono
// caia a media columna. Siempre se emiten las dos, aunque vayan vacias, o se
// descuadraria el numero de columnas de la fila.
/**
 * Las dos celdas del anuncio —fecha e iconos— para TODAS las noticias de la fila.
 *
 * Una por línea y en el mismo orden que las pastillas de al lado, para que la
 * segunda fecha caiga a la altura de la segunda pastilla: quien ficha en julio y
 * se va en febrero tiene que poder leer de un vistazo qué fecha va con cuál.
 */
export const celdasAnuncio = (...movs) => {
  const conAlgo = movs.filter((m) => m?.fecha || m?.red || m?.fuentes?.length);
  // Vacias pero CON SU CLASE. Sin ella, estas dos celdas no las alcanzaba el
  // `display: none` de estrecho y mantenian vivas las dos columnas: 16px de
  // relleno cada una, o sea 32px de tabla que ninguna fila usaba. Basta con que
  // UNA fila deje la celda sin clase para que la columna siga ahi.
  if (!conAlgo.length) return '<td class="anuncio"></td><td class="col-fuente"></td>';
  const piezas = conAlgo.map(piezasDeUnAnuncio);
  // Con una sola noticia -el caso de casi todas- se pinta tal cual, sin envolver
  // nada: no hay nada que apilar y un span de mas es un span de mas en cada fila
  // de cada equipo.
  if (piezas.length === 1) {
    return `<td class="anuncio">${piezas[0].fecha}</td><td class="col-fuente">${piezas[0].icono}</td>`;
  }
  const apilar = (trozos) => trozos.map((x) => `<span class="linea">${x}</span>`).join('');
  return `<td class="anuncio">${apilar(piezas.map((p) => p.fecha))}</td>`
    + `<td class="col-fuente">${apilar(piezas.map((p) => p.icono))}</td>`;
};

/** Se anuncio en alguna red, aunque el club haya BORRADO despues la publicacion (`src/enlaces-muertos.mjs`). */
export const seAnuncio = (m) => (m.fuentes ?? [m.fuente]).some((f) => f?.url || f?.borrada);

/** Las dos PIEZAS de un anuncio —fecha e iconos—, sin las celdas. */
// Devuelve las piezas y no el `<td>` porque hay filas con dos noticias y las dos
// van dentro de la MISMA celda, una debajo de otra. Se probo montando el td aqui
// y volviendolo a abrir con una expresion regular para meter la segunda: leer el
// propio marcado para desarmarlo es el tipo de cosa que funciona hasta que
// alguien añade un espacio.
const piezasDeUnAnuncio = (mov) => {
  // Un icono por CADA red que lo anuncio, no solo por la que gano el desempate:
  // si sale en Instagram y en X, se ven los dos y cada uno lleva a su
  // publicacion. Vienen ya ordenados por prioridad.
  const fuentes = (mov.fuentes?.length ? mov.fuentes : [{ red: mov.red, url: mov.url }])
    // La borrada no lleva a ningun sitio: un icono que no se puede pulsar engaña.
    .filter((f) => f?.red && ICONOS[f.red] && !f.borrada);
  // La fecha entra tambien en el title del icono. En movil la columna de fecha
  // se esconde para que la tabla quepa, y sin esto el dato desapareceria: asi
  // sigue estando a un toque largo, y en escritorio no estorba.
  const cuando = mov.fecha ? ` · ${fechaCorta(mov.fecha)}` : '';
  const icono = fuentes.map((f) => (f.url
    ? `<a class="fuente" href="${esc(f.url)}" target="_blank" rel="noopener" title="Ver ${esc(nombreDeFuente(f.red))}${esc(cuando)}">${ICONOS[f.red]}</a>`
    : `<span class="fuente" title="${esc(f.red)}${esc(cuando)}">${ICONOS[f.red]}</span>`)).join('');
  return { fecha: esc(fechaCorta(mov.fecha)), icono };
};

/**
 * Los mismos iconos, para pintarlos DEBAJO del nombre.
 *
 * En estrecho la columna de fuentes se esconde y estos ocupan su sitio: el
 * nombre necesita 150px para no partirse en cuatro lineas, y con la columna
 * puesta eso obligaba a scroll horizontal. Debajo del nombre no cuestan ancho,
 * solo unos pixeles de alto en las filas que ademas tienen algo que enlazar.
 *
 * Se emiten SIEMPRE y se enseña uno u otro por CSS, no por JavaScript: la
 * pagina no sabe -ni debe- el ancho al que la van a mirar, y una tarjeta puede
 * ser estrecha en una pantalla ancha.
 */
export const fuentesBajoNombre = (mov) => {
  // La MISMA lista que usa la columna de fuentes, y no una version propia.
  //
  // Aqui se caia a `{ red: mov.red, url: mov.url }`, y esos dos campos NO
  // existen en un movimiento: la fuente vive en `mov.fuente`. Con una sola
  // fuente —que es el caso normal— el filtro de abajo lo tiraba todo y esta
  // linea salia vacia, asi que en estrecho solo se veian los iconos de los
  // movimientos anunciados en DOS redes, que son los unicos con `fuentes`.
  // Llevaba asi desde que existe, tapado porque solo se ve por debajo del corte.
  const fuentes = (mov?.fuentes?.length ? mov.fuentes : [mov?.fuente])
    .filter((f) => f?.red && ICONOS[f.red] && !f.borrada);
  if (!fuentes.length) return '';
  const cuando = mov.fecha ? ` · ${fechaCorta(mov.fecha)}` : '';
  return `<span class="fuentes-linea">${fuentes.map((f) => (f.url
    ? `<a class="fuente" href="${esc(f.url)}" target="_blank" rel="noopener" title="Ver ${esc(nombreDeFuente(f.red))}${esc(cuando)}">${ICONOS[f.red]}</a>`
    : `<span class="fuente" title="${esc(f.red)}${esc(cuando)}">${ICONOS[f.red]}</span>`)).join('')}</span>`;
};

/**
 * Las noticias de una fila, en orden cronológico y siempre como lista.
 *
 * Casi todas tienen una. Quien ficha o renueva en verano y se va en febrero
 * tiene DOS, y hasta hoy la fila enseñaba solo la última: la primera existía en
 * el JSON y no se veía en ninguna parte. Lo pone el motor en `movimientos`
 * -ver `anotarSegundosMovimientos`- y solo cuando de verdad hay más de una, así
 * que aquí se cae a la de siempre.
 */
export const movimientosDeLaFila = (j) => (j.movimientos?.length ? j.movimientos : [j.movimiento].filter(Boolean));
const estado = (mov) => {
  // "TBC" y no "sin noticia": en una tabla estrecha son tres caracteres en vez
  // de once, y dice lo mismo — que de esa jugadora no sabemos nada TODAVIA, no
  // que se quede ni que se vaya.
  if (!mov) return '<span class="pill p-nada" title="Sin noticia todavía">TBC</span>';
  // El MISMO mapa que la cronologia: ver `ETIQUETA_TIPO`. En el dato las listas
  // se siguen llamando `altas` y `bajas` —eso es el nombre del campo y no cambia—
  // pero lo que se lee es un fichaje y una baja.
  const etiqueta = ETIQUETA_TIPO[mov.tipo] ?? mov.tipo;
  // El color dice QUE pasa (rojo se va, azul alta, verde renueva). La confianza
  // NO se pinta con color: se probo y lo confirmado salia morado y se comia el
  // tipo —una baja confirmada dejaba de verse como baja—, que es justo el dato
  // que se viene a buscar. Se dice al pasar el raton, junto al destino.
  //
  // Adonde se va: el dato existe —lo sabemos porque el propio anuncio lo nombra,
  // o porque otro club la ha anunciado— y sin esto habia que ir a buscarlo a la
  // tarjeta del destino. `destino` es como lo escribe el club que la ficha y
  // `vaA` como lo cierra el cruce contra el censo; manda el primero que haya.
  //
  // La fila de la plantilla TAMBIEN los lleva desde el 2026-08-04. Antes no, y
  // aqui ponia que "no pasa nada": si pasaba. La pastilla es lo primero que se
  // mira, y se quedaba muda justo en los clubes que habian anunciado la
  // despedida, que son los que mas informacion dan.
  //
  // Se dice con el nombre del EQUIPO, como en la columna de procedencia: en el
  // dato va el club —el nombre estable— y en la pagina manda el del equipo.
  const clubDestino = mov.destino ?? mov.vaA?.club ?? null;
  const equipoDestino = clubDestino
    ? (equipoDelClub(mov.vaA?.club) ?? equipoDelClub(clubDestino))
    : null;
  const adonde = equipoDestino ? L.equipo.nombre(equipoDestino) : clubDestino;
  // Y la liga cuando se va FUERA de las nuestras —«University of Findlay
  // (NCAA)»—, como ya lo dice la cronologia (24-09). Si es un equipo nuestro
  // su nombre ya lo dice todo.
  const ligaFuera = !equipoDestino && mov.ligaDestino ? ` (${mov.ligaDestino})` : '';
  const pistas = [
    adonde ? `Se va a ${adonde}${ligaFuera}` : null,
    mov.confianza === 'confirmada' ? 'Confirmada' : null,
  ].filter(Boolean).join(' · ');
  const pista = pistas ? ` title="${esc(pistas)}"` : '';
  return `<span class="pill p-${mov.tipo}${pista ? ' con-pista' : ''}"${pista}>${esc(etiqueta)}</span>`;
};

/**
 * Todas las pastillas de una fila, apiladas y en orden cronológico.
 *
 * Quien ficha o renueva en verano y se va en febrero enseña las DOS: arriba lo
 * que pasó primero y debajo la baja. Antes solo se veía la última, así que su
 * fichaje desaparecía de la tarjeta del equipo aunque siguiera en la tabla de
 * movimientos — la plantilla mentía por omisión.
 *
 * Sin envoltorio cuando hay una sola, que es el caso de casi todas: la fila
 * queda byte a byte como estaba y esto no le cuesta nada al 99%.
 */
export const pastillasDeLaFila = (j) => {
  const movs = movimientosDeLaFila(j);
  // En la plantilla OFICIAL de la temporada en curso no hay «TBC»: la ficha ya
  // contesta (01-11-2026, `plantillaOficialConLaLigaEmpezada`). Una canterana sin
  // noticia no es un movimiento y va sin pastilla.
  if (!movs.length && j.deLaPlantillaOficial) return '';
  if (movs.length < 2) return estado(movs[0] ?? null);
  return `<span class="pills">${movs.map(estado).join('')}</span>`;
};

/**
 * Como se lee cada tipo. UNA sola vez, para las dos vistas.
 *
 * Aqui vivian DOS mapas, y con un motivo escrito: en una tarjeta la pastilla
 * hablaba del club que se esta mirando —"alta" es lo que ese club apunta, "se
 * va" quien lo deja— y en la cronologia el sujeto es la jugadora, asi que
 * pasaban a "fichaje" y "baja". El razonamiento se sostiene solo si nunca ves
 * las dos vistas seguidas; en la practica se ven, y lo que queda es la misma
 * cosa llamada de dos maneras en la misma pagina. Luismi lo señalo en dos pasos
 * —primero "alta" contra "fichaje", luego "se va" contra "baja"— y con los dos
 * corregidos los mapas eran ya identicos.
 *
 * Se juntan en vez de dejarlos iguales por duplicado: hoy mismo ha mordido dos
 * veces lo de tener la misma regla escrita en dos sitios, y dos mapas que hoy
 * coinciden es solo cuestion de tiempo que dejen de hacerlo.
 *
 * "renueva" y no "renovación": en la pestaña vertical del borde la palabra ocupa
 * el ALTO de la fila, y "renovación" son diez caracteres que no caben en una fila
 * corta. Ademas casa con las otras dos, que se leen como lo que PASA y no como el
 * nombre del tramite.
 *
 * Los colores no dependen de la vista —verde ficha, azul renueva, rojo baja— porque
 * son el mismo dato.
 */
const ETIQUETA_TIPO = { alta: 'fichaje', renovacion: 'renueva', baja: 'baja' };
export const tipoCronologia = (m) => {
  const pista = m.confianza === 'confirmada' ? ' title="Confirmada"' : '';
  return `<span class="pill p-${m.tipo}"${pista}>${esc(ETIQUETA_TIPO[m.tipo] ?? m.tipo)}</span>`;
};


// Solo se pinta el AMBAR. El verde era el estado por defecto -"fiable"- y salia
// en casi todas las filas, o sea que no decia nada: un punto que esta siempre
// deja de leerse, y de paso tapaba al que si informa. Ahora la ausencia de punto
// es "todo bien", que es lo normal, y el punto significa "mira esto".
export const semaforo = (m) => {
  const motivo = revisar(m);
  return motivo ? `<span class="semaforo s-ambar" title="${esc(motivo)}"></span>` : '';
};

// De donde viene si es un alta, adonde va si es una baja: es la misma columna
// porque es la misma pregunta —el otro club del movimiento— y desdoblarla dejaba
// una de las dos siempre vacia.
//
// Manda lo que dijo el anuncio y no el cruce contra el censo: el club sabe de
// donde viene su fichaje mejor que nosotros, y ademas lo escribe como lo conoce
// su gente ("Mariscos Antón Cortegada" y no "A.D. CORTEGADA"). El censo entra
// cuando el anuncio no dijo nada, que es justo para lo que se cruza.
// Indice club -> equipo, para poder llamar a las cosas como se llaman.
//
// CLUB y EQUIPO no son lo mismo: el club es la entidad federada —A.D.
// CORTEGADA— y el equipo es lo que inscribe en la competicion, con el nombre
// del patrocinador delante —MARISCOS ANTON CORTEGADA—. En toda la pagina manda
// el del EQUIPO, que es como se le conoce; el del club sale en pequeño encima.
//
// La temporada en curso va primero por si un club cambio de patrocinador: el
// nombre que manda es el de la que se esta mirando. Y detras las demas, que es
// donde viven los salientes —El Plantel, Maristas— de los que tambien se ficha.
//
// Se rehace al cambiar de temporada porque el orden de arriba depende de cual
// sea la actual.
// Y SE BUSCA TAMBIEN POR EL NOMBRE QUE LA PAGINA ENSEÑA, no solo por la clave.
//
// Esto era un `Map.get` exacto contra `e.club`, o sea contra la clave —que es el
// nombre de la INSTITUCION: «CD JEREZ F.S.2014», «ASOC. CULTURAL Y DEPORTIVA EL
// TOYO-RETAMAR»—. Pero lo que la pagina PINTA es la etiqueta: «XEREZ CLUB
// DEPORTIVO», «EL TOYO». Asi que quien corrige una procedencia a mano copia lo
// que ve, escribe «EL TOYO»… y deja de resolver: la fila sale con el nombre en
// texto pelado, sin escudo y sin enlace, teniendo el club en nuestros datos.
//
// Medido en N1 el 19-08: 11 de 66 procedencias publicadas. Cuatro clubes, y los
// cuatro escritos con su etiqueta corta —la de la propia web—.
//
// El arreglo es aceptar de entrada lo mismo que se saca por pantalla. Es
// aditivo: lo que resolvia por clave sigue resolviendo por clave, y la clave
// sigue siendo la clave —no se renombra nada, que es el fallo de CLUB != EQUIPO
// y huerfana filas sin dar error—.
//
// El segundo indice se consulta SOLO si el primero falla, para que una etiqueta
// repetida no le quite nunca el sitio a una clave buena.
const claveDeNombre = (s) => String(s ?? '').toLowerCase().normalize('NFD')
  .replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
let indiceClubes = { id: null, mapa: null, porNombre: null };
export const equipoDelClub = (club) => {
  if (indiceClubes.id !== t.id) {
    const mapa = new Map();
    const porNombre = new Map();
    for (const temp of [t, ...d.temporadas]) {
      for (const e of temp.equipos) {
        if (!mapa.has(e.club)) mapa.set(e.club, e);
        // Las DOS etiquetas de federacion, no solo la de la FAB. Este indice nacio
        // en N1 y listaba `etiquetaFAB`; en LF2 y LFCh el campo se llama
        // `etiquetaFEB` y sin el el arreglo no hacia casi nada alli: medido el
        // 19-08, recuperaba 1 de 41 filas en LF2 (9 de 9 en LFCh, que caian por
        // `etiquetaCorta`). Con las dos, 41 y 9.
        //
        // Van las dos a pelo, y no `L.equipo.nombre(e)`, porque el vocabulario
        // devuelve el nombre ELEGIDO y aqui hacen falta todos los candidatos: un
        // club con `etiquetaCorta` -MAGEC TIAS- dejaria su etiqueta larga fuera,
        // y esa es justo con la que estaba escrita la procedencia.
        //
        // Comprobado antes de ampliar: 0 choques de nombre en las tres ligas
        // (65, 25 y 56 nombres indexados). Un nombre nunca apunta a otro club.
        for (const n of [e.club, e.etiquetaFAB, e.etiquetaFEB, e.etiquetaCorta]) {
          const k = claveDeNombre(n);
          if (k && !porNombre.has(k)) porNombre.set(k, e);
        }
      }
    }
    indiceClubes = { id: t.id, mapa, porNombre };
  }
  return indiceClubes.mapa.get(club)
    ?? (club ? indiceClubes.porNombre.get(claveDeNombre(club)) : undefined);
};

