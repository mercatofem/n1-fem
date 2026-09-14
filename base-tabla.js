/* GENERADO — NO EDITAR AQUI.
   Copia de mercato-motor/web/base-tabla.js. Se reescribe sola cada vez que se sirve o se publica el
   sitio, asi que cualquier cambio hecho en este fichero se pierde sin avisar.
   Lo compartido se toca en el motor; lo propio de esta liga, en web/mercato.js. */
// La rejilla masonry y la tabla con buscador, filas por pagina y paginas. Parte de
// web/base.js; ver su cabecera.

import { esc, norm } from './base-comun.js';


// Masonry: cada tarjeta ocupa tantas filas de 1px como mide, mas el hueco. El
// hueco tiene que valer lo mismo que el column-gap de .rejilla en el CSS: son
// dos numeros que hay que mover a la vez.
const HUECO = 16;

let huellas = new WeakMap();
let pendienteDeAjuste = null;

// El temporizador del reajuste es UNO para quien lo pida: la rejilla al cambiar
// una tarjeta de alto y `arrancar` al cambiar la ventana de tamaño.
export const programarAjuste = (fn, ms) => {
  clearTimeout(pendienteDeAjuste);
  pendienteDeAjuste = setTimeout(fn, ms);
};

/**
 * El escudo del ORIGEN, pegado a su nombre tambien cuando el nombre ocupa dos renglones.
 *
 * Partido por el navegador, la caja del texto mide todo el ancho disponible aunque sus renglones no lo
 * llenen, y con el nombre pegado a la flecha ese sobrante separa el escudo. Se mira por donde ha partido
 * el, y se escribe ahi mismo el corte: la caja pasa a medir lo que su renglon mas largo. No cambia ni un
 * salto, asi que un nombre que cabe sigue en un renglon (Luismi, 31-12-2026: «el nombre de Melilla en la
 * procedencia sale mal»). Primero se lee todo y despues se escribe, para no recolocar fila a fila.
 */
const nombresEnteros = new WeakMap();
export const fijarRenglones = (raiz = document) => {
  for (const br of raiz.querySelectorAll('.lado.izq .txt br')) {
    const txt = br.parentElement;
    if (txt) txt.replaceChildren(nombresEnteros.get(txt));
  }
  const cortes = [];
  for (const txt of raiz.querySelectorAll('tr:not([hidden]) .lado.izq .txt')) {
    const nodo = txt.firstChild;
    if (nodo?.nodeType !== 3 || !txt.getClientRects().length) continue;
    const tramo = document.createRange();
    let alto = null;
    const inicios = [];
    // El navegador tambien parte detras de un guion: «ALTER ENERSUN AL- / QÁZERES EXTREMADURA».
    for (const { index } of nodo.data.matchAll(/[^\s-]*-+|[^\s-]+/g)) {
      tramo.setStart(nodo, index);
      tramo.setEnd(nodo, index + 1);
      const { top } = tramo.getBoundingClientRect();
      if (alto === null || top - alto > 2) inicios.push(index);
      alto = top;
    }
    const renglones = inicios.map((desde, n) => nodo.data.slice(desde, inicios[n + 1]).trimEnd());
    if (renglones.length > 1) cortes.push([txt, renglones]);
  }
  for (const [txt, renglones] of cortes) {
    nombresEnteros.set(txt, txt.textContent);
    txt.replaceChildren(...renglones.flatMap((r, i) => (i ? [document.createElement('br'), r] : [r])));
  }
};

// Cada tarjeta va a la columna que en ese momento va MAS CORTA. Eso es lo que
// hace que sea masonry de verdad y no dos listas independientes.
//
// El CSS solo no llega: ni `columns` ni la colocacion automatica de grid miran
// que columna va mas corta. `columns` reparte por reglas de flujo y grid coloca
// por orden —1 y 3 a la izquierda, 2 y 4 a la derecha—, asi que al encoger una
// tarjeta las de la otra columna no se enteran. Medido antes de esto: 1.306px
// de desequilibrio con solo cinco tarjetas.
//
// Se coloca con `grid-row-start` explicito, en filas de 1px, para poder decir
// exactamente donde empieza cada una.
//
// Hay UNA rejilla por grupo, asi que cada una se equilibra por su cuenta y la
// huella con la que se decide si hace falta recolocar va por rejilla, no global:
// si no, mover el grupo A obligaria a rehacer el B.
function ajustarRejilla(rejilla) {
  // Cuantas columnas hay lo dice el CSS por `--columnas`, y no se deduce
  // midiendo `grid-template-columns`. Esa medida esta contaminada por el propio
  // reparto: a las tarjetas se les escribe `grid-column: 2`, lo que crea una
  // columna implicita, y entonces una rejilla de UNA columna se mide como de
  // dos. Como la condicion para volver al modo de una columna es justo esa
  // medida, ya no se cumplia nunca: al estrechar la ventana las tarjetas se
  // quedaban con su posicion de dos columnas y se amontonaban unas sobre otras.
  const columnas = Number(getComputedStyle(rejilla).getPropertyValue('--columnas')) || 1;
  const tarjetas = [...rejilla.querySelectorAll('.equipo')];
  if (!tarjetas.length) return;

  // Una sola columna: no hay nada que repartir y sobra el posicionamiento.
  if (columnas < 2) {
    for (const tarjeta of tarjetas) {
      tarjeta.style.gridColumn = '';
      tarjeta.style.gridRow = '';
    }
    huellas.set(rejilla, `1|${tarjetas.length}`);
    return;
  }

  // Si nada ha cambiado de alto, no se recoloca. Sin esta comprobacion el
  // observador se realimentaba: `observe()` dispara el callback nada mas
  // observar, el callback recolocaba, y al recolocar se volvia a observar. Medido
  // antes del arreglo: 248 recolocaciones en 2 segundos con la pagina quieta, que
  // es lo que hacia rebotar el scroll al llegar abajo.
  const huella = `${columnas}|${tarjetas.map((x) => Math.round(x.getBoundingClientRect().height)).join(',')}`;
  if (huella === huellas.get(rejilla)) return;
  huellas.set(rejilla, huella);

  const finDeColumna = new Array(columnas).fill(0);
  for (const tarjeta of tarjetas) {
    // Se limpia antes de medir: con la colocacion anterior puesta, el ancho
    // podria no ser el que le toca.
    tarjeta.style.gridRow = '';
    const alto = Math.ceil(tarjeta.getBoundingClientRect().height);
    const corta = finDeColumna.indexOf(Math.min(...finDeColumna));
    tarjeta.style.gridColumn = String(corta + 1);
    tarjeta.style.gridRow = `${finDeColumna[corta] + 1} / span ${alto}`;
    finDeColumna[corta] += alto + HUECO;
  }
}

/**
 * Reparte el rayado entre las filas que SE VEN.
 *
 * `nth-child(even)` cuenta las escondidas, asi que al filtrar salian dos
 * blancas seguidas, dos grises seguidas o una tabla empezando en gris. CSS no
 * tiene forma de contar solo lo visible, asi que la clase se pone aqui.
 *
 * La visibilidad se pregunta con `offsetParent`, que es null cuando el
 * elemento -o un ancestro- esta en `display: none`. Se podria deducir de las
 * clases que hoy esconden filas, pero eso ataria esta funcion a QUE filtro
 * existe hoy: el dia que se añada otro, el rayado se descuadraria sin dar un
 * error. Preguntar al navegador vale para cualquiera.
 */
export function rayarVisibles() {
  for (const cuerpo of document.querySelectorAll('#equipos tbody')) {
    let n = 0;
    for (const fila of cuerpo.rows) {
      if (fila.offsetParent === null) { fila.classList.remove('fila-par'); continue; }
      n += 1;
      fila.classList.toggle('fila-par', n % 2 === 0);
    }
  }
}

/* ------------------------------------------------------------------ *
 *  La tabla con buscador y paginas
 * ------------------------------------------------------------------ */

/**
 * Buscador arriba, recuento a la derecha, filas por pagina y paginacion abajo.
 *
 * Por que hacia falta: la cronologia de una temporada son ~200 anuncios en LF2 y
 * ~190 en LFCh, todos en una sola tabla. Para llegar a una fila concreta no habia
 * mas herramienta que el scroll y el Ctrl+F del navegador —que busca en lo que se
 * ve, y aqui lo que se ve no es todo lo que hay que mirar—.
 *
 * Se pagina ESCONDIENDO filas, no repintando la tabla. La tabla ya se construye
 * entera de una vez en `tablaCronologica`, asi que las filas existen; hacerlas
 * aparecer y desaparecer es cambiar un atributo, y ademas deja intacto todo lo que
 * ya cuelga de ellas —fotos cargadas, `title`s, enlaces—. Repintar significaria
 * volver a resolver clubes y volver a pedir las imagenes en cada cambio de pagina.
 *
 * Y el rayado NO se pinta desde aqui: `rayarVisibles` ya sabe hacerlo mirando
 * cuales estan a la vista, que es exactamente esta pregunta. Se le llama al final
 * de cada refresco y las cebras siguen alternando dentro de cada pagina.
 */

// El cero es "todas". Es un valor y no un caso aparte: `filasPorPagina || casan.length`
// lo convierte en "una pagina con todo", y asi la paginacion no necesita saber que
// existe una opcion especial.
const TAMANOS = [10, 25, 50, 0];
// 25 y no 10: con ~200 anuncios, 10 son veinte paginas y esta vista se lee de
// corrido —"que ha pasado esta semana"— no se consulta fila a fila. Con 25 son ocho,
// que es un numero por el que se puede pasar.
const TAMANO_POR_DEFECTO = 25;
const CLAVE_TAMANO = 'mercato.filas';

// El tamaño se recuerda entre visitas porque es una preferencia de la PERSONA, no
// del enlace: quien revisa a diario y prefiere "todas" no tiene por que volver a
// decirlo cada mañana. Por eso no va en la direccion, que es para compartir lo que
// se esta mirando y no como se mira.
// En try/catch las dos: hay contextos donde el propio acceso a `localStorage` lanza
// —ventana privada, cookies bloqueadas— y quedarse sin memoria es aceptable; que la
// tabla no arranque, no.
// El `=== null` va ANTES de convertir, y no es una comprobacion de mas: sin clave
// guardada `getItem` devuelve null, `Number(null)` es 0, y 0 es una opcion VALIDA
// de esta lista —es "Todas"—. Asi que la comprobacion de rango daba por bueno el
// cero y todo el mundo estrenaba la tabla sin paginar. Se vio con la tabla
// delante: 211 filas y ninguna pagina.
const leerTamano = () => {
  try {
    const guardado = localStorage.getItem(CLAVE_TAMANO);
    if (guardado === null) return TAMANO_POR_DEFECTO;
    const v = Number(guardado);
    return TAMANOS.includes(v) ? v : TAMANO_POR_DEFECTO;
  } catch { return TAMANO_POR_DEFECTO; }
};

// Fuera del montaje a proposito: la tabla se repinta entera al tocar la temporada o
// los dias, y con el estado dentro se perdia lo tecleado en cada cambio. Quien esta
// siguiendo a una jugadora y cambia de temporada quiere seguir siguiendola.
let filasPorPagina = leerTamano();
let busquedaTabla = '';

/**
 * Las flechas de la paginacion, en SVG.
 *
 * Eran los caracteres tipograficos « ‹ › », y se veian pixelados y pequeños: son
 * GLIFOS DE UNA FUENTE DE TEXTO, asi que el navegador los rasteriza como una letra
 * de 13px —con hinting y todo— y ademas cada fuente los dibuja a su manera y a su
 * tamaño. Un trazo vectorial se pinta limpio a cualquier tamaño y mide lo que se le
 * diga. Es ademas lo que ya usaba el paso de temporada de la cabecera, asi que las
 * dos flechas de la pagina pasan a ser la misma flecha.
 */
const CHEVRON = {
  izq: '<polyline points="15 18 9 12 15 6"/>',
  der: '<polyline points="9 18 15 12 9 6"/>',
  izq2: '<polyline points="11 17 6 12 11 7"/><polyline points="18 17 13 12 18 7"/>',
  der2: '<polyline points="13 17 18 12 13 7"/><polyline points="6 17 11 12 6 7"/>',
};
const flechaPag = (d) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none"
  stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"
  aria-hidden="true">${CHEVRON[d]}</svg>`;

/** Los mandos, en HTML, para meterlos alrededor de la tabla al construirla. */
export const mandosDeTabla = (leyenda = '') => ({
  // El buscador va en su PROPIA tarjeta, encima de la de la tabla y separada de
  // ella. Dentro era una banda mas entre la cabecera de la pagina y el `thead`, y
  // con tres bandas seguidas no se distinguia cual era cual —«no se ve bien en
  // ninguna web, especialmente en LF2», con la captura delante—. Fuera y con
  // relleno de acento se lee de un golpe: esto son los mandos, debajo esta la
  // tabla.
  arriba: `<div class="card tabla-mandos tabla-jefe">
  <label class="campo tabla-buscar"><input type="search" placeholder="Buscar"
    autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Buscar por jugadora, equipo de origen o destino">
    <button type="button" class="btn btn--ghost btn--icon btn--sm borrar-buscar" aria-label="Borrar la búsqueda" title="Borrar" hidden><svg width="16" height="16"
      viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"
      aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button></label>
  <span class="tabla-cuenta" aria-live="polite"${leyenda ? ` title="${esc(leyenda)}"` : ''}></span>
</div>`,
  // La SEGUNDA paginacion, encima del `thead`.
  //
  // Con 19 paginas, tener los mandos solo al pie es una trampa: cada salto sube la
  // tabla al principio -que es lo correcto, si no te deja mirando el final de la
  // pagina nueva- y para dar el siguiente hay que volver a bajar la tabla ENTERA.
  // Lo dijo Luismi: «no puedo ir a la proxima hasta que no baje del todo». Con la
  // paginacion tambien arriba, el salto te deja justo encima de ella.
  sobreTabla: `<div class="tabla-mandos sobre">
  <span class="tabla-rango" aria-live="polite"></span>
  <nav class="tabla-paginas" aria-label="Paginación"></nav>
</div>`,
  abajo: `<div class="tabla-mandos abajo">
  <label class="campo tabla-porpagina"><select aria-label="Filas por página">${TAMANOS
    .map((n) => `<option value="${n}"${n === filasPorPagina ? ' selected' : ''}>${n || 'Todas'}</option>`)
    .join('')}</select><span>por página</span></label>
  <nav class="tabla-paginas" aria-label="Paginación"></nav>
</div>`,
});

/**
 * Engancha los mandos a una tabla ya pintada.
 *
 * `sustantivo` es como se llama lo que hay en las filas —«anuncio»/«anuncios»—:
 * la misma tabla cuenta anuncios en Cronologia y cosas por revisar en Revision, y
 * un recuento que dice "de 12" sin decir de que son los doce no dice nada.
 */
export function montarTabla(caja, sustantivo) {
  const cuerpo = caja?.querySelector('tbody');
  const entrada = caja?.querySelector('.tabla-buscar input');
  const cuenta = caja?.querySelector('.tabla-cuenta');
  const rango = caja?.querySelector('.tabla-rango');
  const selector = caja?.querySelector('.tabla-porpagina select');
  // DOS zonas de paginacion —encima del `thead` y al pie— y las dos con el mismo
  // contenido. Se pintan a la vez y se pulsan igual: quien decide es un solo
  // `pagina`, asi que no pueden separarse.
  const zonasPaginas = [...(caja?.querySelectorAll('.tabla-paginas') ?? [])];
  // El pie es OPCIONAL: una tabla que cabe entera en la pagina mas corta no lo
  // lleva, porque no hay ninguna eleccion que ofrecer. El buscador si va siempre.
  if (!cuerpo || !entrada || !cuenta) return;

  const filas = [...cuerpo.rows];
  const total = filas.length;

  // Una busqueda sin resultados tiene que DECIRLO. Sin esto la tabla se queda con
  // la cabecera flotando sobre nada y no se distingue de un fallo.
  // Se añade una sola vez, al montar, y vive dentro del <tbody> para que herede la
  // retícula: un cartel fuera de la tabla se descuadra con el scroll horizontal.
  const vacia = document.createElement('tr');
  vacia.className = 'sin-resultado';
  vacia.hidden = true;
  vacia.innerHTML = `<td colspan="${caja.querySelector('thead tr')?.cells.length ?? 1}"></td>`;
  cuerpo.append(vacia);

  let pagina = 1;
  // La ultima pagina, guardada: la necesitan el gesto lateral y `irA`, que corren
  // fuera de `refrescar` y no pueden recalcularla.
  let ultimaPagina = 1;
  entrada.value = busquedaTabla;

  // `extremo` marca los dos que se van en estrecho —primera y ultima—: son el
  // mismo salto que pulsar el «1» o el numero del final, que no se van nunca.
  const salto = (signo, destino, apagado, titulo, extremo = false) => `<button type="button"
    class="btn btn--icon pag salto${extremo ? ' extremo' : ''}" data-pagina="${destino}"${apagado ? ' disabled' : ''}
    title="${titulo}" aria-label="${titulo}">${flechaPag(signo)}</button>`;

  const pintarPaginas = (ultima) => {
    if (!zonasPaginas.length) return;
    // Con una sola pagina no hay nada que elegir, y una paginacion de un solo
    // boton solo sirve para que alguien lo pulse y no pase nada.
    if (ultima <= 1) { zonasPaginas.forEach((z) => { z.innerHTML = ''; }); return; }
    // La primera, la ultima y las vecinas de donde estamos. Con siete o menos
    // caben todas y los puntos suspensivos solo estorbarian.
    const cerca = new Set([1, ultima, pagina - 1, pagina, pagina + 1]);
    if (ultima <= 7) for (let n = 1; n <= ultima; n += 1) cerca.add(n);
    const nums = [...cerca].filter((n) => n >= 1 && n <= ultima).sort((a, b) => a - b);
    const trozos = [salto('izq2', 1, pagina === 1, 'Primera', true), salto('izq', pagina - 1, pagina === 1, 'Anterior'),
      // «5 / 9», la paginacion de MOVIL. Se pinta siempre y la hoja decide cual de
      // las dos se ve, como el recuento de arriba.
      //
      // En un movil la lista de numeros no cabe junto al desplegable: en la pagina 1
      // si —«‹ 1 2 … 9 ›»— pero en la 5 son nueve piezas y el pie se parte en dos
      // filas. Medido a 390px: 257px de botones contra 333 de sitio, con el
      // desplegable ya dentro.
      //
      // Y encogerlos no lo arregla, solo lo aplaza: a 360px no cabe ni con botones
      // de 24px, que ademas ya no se pueden pulsar. Lo que sobra no es el tamaño, es
      // la LISTA: en un telefono se pasa pagina a pagina con las flechas, y saltar a
      // la 7 de 9 pulsando un objetivo de 24px no es algo que nadie haga.
      // Con «‹ 5 / 9 ›» son tres piezas, 114px, y cabe en cualquier telefono.
      `<span class="pag-de">${pagina} / ${ultima}</span>`];
    let previo = 0;
    for (const n of nums) {
      if (n - previo > 1) trozos.push('<span class="hueco">…</span>');
      trozos.push(`<button type="button" class="btn pag${n === pagina ? ' btn--primary' : ''}" data-pagina="${n}"${n === pagina ? ' aria-current="page"' : ''}>${n}</button>`);
      previo = n;
    }
    trozos.push(salto('der', pagina + 1, pagina === ultima, 'Siguiente'), salto('der2', ultima, pagina === ultima, 'Última', true));
    const html = trozos.join('');
    zonasPaginas.forEach((z) => { z.innerHTML = html; });
  };

  const pie = caja.querySelector('.tabla-mandos.abajo');
  // La cruz de borrar. Es NUESTRA y no la nativa de `type=search`: la del navegador
  // solo existe en WebKit, se pinta con su propio color —casi invisible en tema
  // oscuro— y no hay forma de tocarle ni el tamaño ni el sitio. Esta se ve igual en
  // los tres navegadores y se apaga cuando no hay nada que borrar, que es lo que
  // evita una cruz permanente que no hace nada.
  const cruz = caja.querySelector('.borrar-buscar');
  cruz?.addEventListener('click', (ev) => {
    // El boton vive DENTRO del <label>, asi que su click tambien dispara el del
    // label; sin esto el navegador vuelve a mandar el foco al input por su cuenta y
    // se pelea con el `focus()` de aqui.
    ev.preventDefault();
    busquedaTabla = '';
    entrada.value = '';
    pagina = 1;
    refrescar();
    entrada.focus();
  });

  const refrescar = () => {
    const q = norm(busquedaTabla);
    const casan = q ? filas.filter((f) => f.dataset.buscar?.includes(q)) : filas;
    const tam = filasPorPagina || casan.length || 1;

    // EL PIE ENTERO SE VA cuando lo que queda cabe de una vez: ni paginacion ni
    // desplegable. Antes solo desaparecia la paginacion —que se vacia sola al haber
    // una sola pagina— y quedaba un «25 por página» colgado debajo de tres filas,
    // que es un mando que no hace nada e invita a pulsarlo. Lo pidio Luismi con esa
    // pantalla delante: «si hay menos de 25 resultados, los mostramos todos y
    // ocultamos el footer al completo».
    //
    // Se mide contra lo que CASA y no contra el total, que es lo que estaba mal: la
    // pregunta es cuantas filas quedan despues de buscar, no cuantas habia.
    //
    // Con "Todas" puesto se mide contra el tamaño MAS CORTO —el 0 no es un limite,
    // es la ausencia de limite— o el pie no volveria a aparecer nunca y no habria
    // forma de salir de "Todas".
    if (pie) pie.hidden = casan.length <= (filasPorPagina || TAMANOS[0]);
    const ultima = Math.max(1, Math.ceil(casan.length / tam));
    // Al teclear o al agrandar la pagina, la que se estaba mirando puede dejar de
    // existir. Sin esto la tabla se quedaba en blanco estando llena.
    pagina = Math.min(pagina, ultima);
    const desde = (pagina - 1) * tam;
    const hasta = Math.min(desde + tam, casan.length);
    const dentro = new Set(casan.slice(desde, hasta));
    for (const f of filas) f.hidden = !dentro.has(f);

    ultimaPagina = ultima;
    if (cruz) cruz.hidden = !busquedaTabla;
    vacia.hidden = casan.length > 0;
    vacia.firstElementChild.textContent = `Ninguna fila con «${busquedaTabla}».`;
    // El "(filtrados de N)" solo cuando se ha filtrado. Puesto siempre, la frase
    // repite el mismo numero dos veces y deja de leerse.
    // DOS redacciones del mismo recuento, y quien elige es el CSS.
    //
    // «Mostrando 1–25 de 27 anuncios por revisar (filtrados de 211)» no cabe en un
    // movil al lado del buscador, y partirlo en dos lineas gasta una linea entera de
    // pantalla en un dato de apoyo. En estrecho basta con los numeros, que es lo
    // unico que cambia al pasar de pagina.
    //
    // Se pintan las dos y la hoja esconde una, que es como ya se resuelven la fecha
    // de la cronologia y el nombre de la competicion en la cabecera: asi no hay que
    // medir nada desde aqui ni repintar al girar el movil.
    // DOS recuentos, y no son el mismo dato:
    //   la tarjeta dice CUANTOS HAY   -> «211 anuncios» / «3 de 211 anuncios»
    //   la barra dice CUALES SE VEN   -> «Mostrando 1–25 de 211»
    // Juntos contestan las dos preguntas que se hacen delante de una tabla paginada,
    // y separados no se pisan: el total no cambia al pasar de pagina y el rango si.
    const nombre = (n) => (n === 1 ? sustantivo.uno : sustantivo.varios);
    const dos = (largo, corto) => `<span class="cuenta-larga">${esc(largo)}</span><span class="cuenta-corta">${esc(corto)}</span>`;
    // En estrecho el sustantivo se acorta pero NO se cae: un «211» suelto al lado
    // del buscador no dice de que son los 211. «Anuncios» cabe; «anuncios por
    // revisar» no, y por eso la vista de Revision trae las dos formas.
    cuenta.innerHTML = q
      ? dos(`${casan.length} de ${total} ${nombre(total)}`, `${casan.length} de ${total} ${sustantivo.corto}`)
      : dos(`${total} ${nombre(total)}`, `${total} ${sustantivo.corto}`);
    if (rango) {
      rango.innerHTML = casan.length
        ? dos(`Mostrando ${desde + 1}–${hasta} de ${casan.length}`, `${desde + 1}–${hasta} de ${casan.length}`)
        : dos(`Ningún ${sustantivo.uno}`, '0');
    }
    pintarPaginas(ultima);
    rayarVisibles();
    fijarRenglones(cuerpo);
  };

  entrada.addEventListener('input', () => {
    busquedaTabla = entrada.value.trim();
    pagina = 1;
    refrescar();
  });
  selector?.addEventListener('change', () => {
    filasPorPagina = Number(selector.value);
    try { localStorage.setItem(CLAVE_TAMANO, String(filasPorPagina)); } catch { /* sin memoria, pero funcionando */ }
    pagina = 1;
    refrescar();
  });
  // Volver ARRIBA de la tabla al saltar. Sin esto se cambia de pagina y se sigue
  // mirando el final de la nueva, que es la unica parte que no ha cambiado de sitio
  // en la pantalla. Con la paginacion tambien arriba, el salto deja los botones a
  // mano para dar el siguiente.
  const sinMovimiento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const subir = () => caja.scrollIntoView({ block: 'start', behavior: sinMovimiento() ? 'auto' : 'smooth' });

  /**
   * EL DESLIZAMIENTO. La tabla se va por un lado y la nueva entra por el otro.
   *
   * Hace falta porque sin el no hay forma de saber que ha pasado: se pulsa y la
   * pantalla cambia de golpe, con las mismas columnas y el mismo aspecto. El
   * movimiento es lo que dice «has avanzado» y en que sentido, y con el gesto del
   * dedo ademas cierra el circulo: empujas y la tabla se va hacia donde empujaste.
   *
   * La pagina nueva ENTRA corrida desde el lado del que viene. Se anima `.scroll`
   * —la caja de la tabla— y no las filas: las filas no se mueven,
   * se esconden y se enseñan, asi que no hay nada que animar en ellas. Y el recorte
   * lo pone `.bloque.cronologia`, que ya era `overflow: hidden`, asi que la tabla se
   * va por debajo del borde de la tarjeta sin asomar por fuera ni crear scroll.
   *
   * Un 12% del ancho y no un 100%: con el recorrido entero la tabla desaparece del
   * todo y lo que se ve es un parpadeo blanco de media pantalla. Un empujon corto
   * con desvanecido se lee igual de bien como direccion y no marea al pasar cinco
   * paginas seguidas.
   *
   * Y la barra de arriba NO se mueve —es hermana, no hija—: los botones se quedan
   * quietos debajo del dedo, que es lo que hace falta para pulsar dos veces seguidas.
   *
   * `sentido` es +1 hacia adelante y -1 hacia atras. Con `prefers-reduced-motion` no
   * se anima nada y el cambio es seco, que es justo lo que pide esa preferencia.
   */
  let animacion = null;
  const deslizar = (sentido, hacer) => {
    // EL DATO CAMBIA PRIMERO Y SIEMPRE. La animacion es decoracion y va detras.
    //
    // Estuvo al reves —sacar la tabla, y al TERMINAR esa animacion cambiar de
    // pagina— y es un error de los que no se ven en el sitio donde estan: si la
    // animacion no corre, la promesa no se cumple y **la pagina no cambia nunca**.
    // Paso en el navegador de pruebas, que las tiene congeladas: se pulsaba
    // «siguiente» y la tabla se quedaba igual, sin un solo error en consola.
    //
    // Y no es solo el banco de pruebas: una pestaña en segundo plano, un motor que
    // las estrangula o un `prefers-reduced-motion` que cambia a media sesion dan lo
    // mismo. Colgar un cambio de estado de que termine una animacion es apostar el
    // funcionamiento a un adorno.
    //
    // Asi que ahora entra sola: la tabla nueva aparece corrida hacia el lado del que
    // viene y se coloca. Se pierde la salida de la vieja, que ademas nadie echa de
    // menos: lo que dice «has avanzado, y hacia alla» es la entrada.
    hacer();
    const lienzo = caja.querySelector('.scroll');
    if (!lienzo || sinMovimiento() || typeof lienzo.animate !== 'function') return;
    // Si habia otra a medias se corta: encadenar cinco saltos rapidos dejaria la
    // tabla acumulando desplazamientos y terminando torcida.
    animacion?.cancel();
    // Un 12% del ancho y no el 100%: con el recorrido entero la tabla desaparece del
    // todo y lo que se ve es un parpadeo blanco de media pantalla. Un empujon corto
    // se lee igual de bien como direccion y no marea al pasar cinco seguidas.
    const paso = Math.round(lienzo.getBoundingClientRect().width * 0.12);
    animacion = lienzo.animate(
      [{ transform: `translateX(${sentido > 0 ? paso : -paso}px)`, opacity: 0 },
        { transform: 'translateX(0)', opacity: 1 }],
      { duration: 220, easing: 'cubic-bezier(.22,.61,.36,1)' },
    );
  };

  const irA = (n) => {
    if (n < 1 || n > ultimaPagina || n === pagina) return;
    const sentido = n > pagina ? 1 : -1;
    pagina = n;
    deslizar(sentido, () => { refrescar(); subir(); });
  };

  // Delegado en la caja entera: hay DOS paginaciones y se repintan en cada refresco,
  // asi que enganchar boton a boton obligaria a re-enganchar en cada salto.
  caja.addEventListener('click', (ev) => {
    const boton = ev.target.closest('.tabla-paginas button[data-pagina]');
    if (!boton || boton.disabled) return;
    irA(Number(boton.dataset.pagina));
  });

  // PASAR PAGINA CON EL DEDO, como un carrusel. Sale casi gratis porque en estrecho
  // la tabla NO se desplaza a lo ancho -medido: 357px de contenido en 357 de caja-
  // asi que el gesto lateral esta libre.
  //
  // Aun asi se comprueba EN CADA GESTO y no una vez al arrancar: en una tableta o
  // con la letra muy grande la tabla si puede desbordar, y ahi el desplazamiento de
  // la tabla manda. Un gesto robado es peor que un gesto que falta.
  //
  // `passive` en los dos: esto no cancela nada, solo mira. Sin ello el navegador no
  // puede adelantar el desplazamiento y se nota al arrastrar.
  const zonaDedo = caja.querySelector('.scroll');
  let dedoX = null;
  let dedoY = null;
  zonaDedo?.addEventListener('touchstart', (ev) => {
    if (ev.touches.length !== 1) { dedoX = null; return; }
    dedoX = ev.touches[0].clientX;
    dedoY = ev.touches[0].clientY;
  }, { passive: true });
  zonaDedo?.addEventListener('touchend', (ev) => {
    if (dedoX === null) return;
    const t = ev.changedTouches[0];
    const dx = t.clientX - dedoX;
    const dy = t.clientY - dedoY;
    dedoX = null;
    if (zonaDedo.scrollWidth > zonaDedo.clientWidth + 1) return;
    // 60px de recorrido y que el gesto sea CLARAMENTE lateral: bajando por una lista
    // con el pulgar uno se va de lado sin querer, y pasar de pagina por eso seria
    // peor que no tener gesto.
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    irA(pagina + (dx < 0 ? 1 : -1));
  }, { passive: true });

  refrescar();
}

/**
 * Publica el alto real de la cabecera en `--alto-barra`.
 *
 * Lo usan los titulos de grupo, que en estrecho se quedan pegados JUSTO debajo.
 * No vale un numero fijo: la barra cambia de alto al abrir los filtros, al
 * girar el movil o si el nombre de la liga se parte en dos lineas, y un `top`
 * escrito a mano la solaparia o dejaria una franja de contenido colandose.
 */
export function medirBarra() {
  const barra = document.querySelector('.barra-sup');
  if (!barra) return;
  document.documentElement.style.setProperty('--alto-barra', `${Math.round(barra.getBoundingClientRect().height)}px`);
}

// El observador de titulos pegados. Se guarda para desmontarlo: sus margenes
// dependen del alto de la barra, asi que cuando esa cambia hay que rehacerlo.
let vigilaPegados = null;

/**
 * Marca con `.pegado` el titulo de grupo que esta tocando la cabecera.
 *
 * CSS no tiene forma de saber si un `position: sticky` esta pegado o suelto
 * —no hay `:stuck`— asi que se deduce: se observa el propio titulo con el
 * borde superior del area de observacion bajado hasta justo debajo de la
 * cabecera. Mientras se ve ENTERO (ratio 1) esta suelto; en cuanto empieza a
 * quedarse fuera por arriba, es que se ha pegado.
 *
 * El pixel de mas en el margen es lo que evita que el ratio se quede oscilando
 * en 0,999 y la clase parpadee mientras se arrastra.
 */
export function vigilarTitulosPegados() {
  vigilaPegados?.disconnect();
  const titulos = document.querySelectorAll('.titulo-grupo');
  if (!titulos.length || !('IntersectionObserver' in window)) return;
  const alto = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--alto-barra'), 10) || 56;
  vigilaPegados = new IntersectionObserver((entradas) => {
    for (const e of entradas) e.target.classList.toggle('pegado', e.intersectionRatio < 1);
  }, { threshold: [1], rootMargin: `-${alto + 1}px 0px 0px 0px` });
  for (const t of titulos) vigilaPegados.observe(t);
}

export function ajustarMasonry() {
  for (const rejilla of document.querySelectorAll('#equipos .rejilla')) ajustarRejilla(rejilla);
}

// Recolocar cuando cambie el alto de una tarjeta (filtrar filas, cargar fotos) o
// el ancho de la ventana. Asi no hay que acordarse de llamarlo desde cada sitio,
// que es justo lo que se olvida.
const vigilante = new ResizeObserver(() => {
  programarAjuste(ajustarMasonry, 60);
});

// Observar es cosa aparte de colocar: se hace UNA vez por repintado, no en cada
// recolocacion, que es lo que montaba el bucle.
export function observarTarjetas() {
  vigilante.disconnect();
  huellas = new WeakMap();
  for (const tarjeta of document.querySelectorAll('#equipos .equipo')) vigilante.observe(tarjeta);
}

