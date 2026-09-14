/* GENERADO — NO EDITAR AQUI.
   Copia de mercato-motor/web/base-filtros-plegables.js. Se reescribe sola cada vez que se sirve o se publica el
   sitio, asi que cualquier cambio hecho en este fichero se pierde sin avisar.
   Lo compartido se toca en el motor; lo propio de esta liga, en web/mercato.js. */
// Los paneles plegables de la pagina: filtros (flotantes en movil), informacion y
// globo de cifras de cada tarjeta. Parte de web/base.js; ver su cabecera.
//
// Va como funcion sin parametros que `arrancar` llama donde antes estaba este
// bloque, para que los oyentes se cuelguen en el mismo orden. El cuerpo es el que
// estaba dentro de `arrancar`, con su misma sangria.

import { medirBarra, vigilarTitulosPegados } from './base-tabla.js';

export function montarFiltrosPlegables() {

  // El chevron pliega y despliega los filtros. Arranca PLEGADO salvo que la URL
  // traiga alguno puesto: si hay filtros activos hay que verlos, o uno se queda
  // mirando una lista recortada sin saber por que.
  const cajaFiltros = document.getElementById('cajaFiltros');
  const btnFiltros = document.getElementById('verFiltros');

  // ¿Esta el panel en su modo FLOTANTE? Es la unica pregunta que separa el
  // comportamiento de movil del de escritorio, y no se contesta con un ancho
  // repetido aqui: se mira si la container query de la hoja lo ha sacado del
  // flujo. Asi el punto de corte vive en un solo sitio.
  //
  // Se guarda en vez de preguntarlo cada vez porque quien lo consulta es el
  // scroll, y un `getComputedStyle` por evento de scroll obliga al navegador a
  // recalcular el diseño en el peor momento. Se refresca al cambiar de tamaño,
  // que es lo unico que puede cambiar la respuesta.
  let flota = false;
  const miraSiFlota = () => { flota = getComputedStyle(cajaFiltros).position === 'absolute'; };

  /**
   * Como tiene que estar el panel cuando NADIE lo ha tocado todavia.
   *
   * Donde flota, plegado siempre: abrirlo al cargar es tapar los equipos justo
   * cuando uno llega a verlos.
   *
   * Donde no flota, plegado TAMBIEN, salvo que la direccion traiga algun filtro
   * puesto. Ahi si hay que abrirlo, porque si no uno se queda mirando una lista
   * recortada sin nada en pantalla que diga por que.
   *
   * `vista` NO cuenta como filtro, y esa es la unica sutileza: elegir COMO se
   * lee la lista —tarjetas o cronologia— no recorta nada. Un enlace a la
   * cronologia enseña todo lo que hay, asi que no tiene nada que explicar y no
   * hay motivo para abrir la barra. Lo mismo vale para cualquier parametro que
   * se invente mañana y no filtre: la lista de aqui abajo dice quien SI.
   *
   * Se mira `location.search` en vivo y no los parametros de la carga porque
   * `guardarEnUrl` la reescribe en canonico: la temporada por defecto, por
   * ejemplo, se borra sola, y con razon —no filtra nada—.
   */
  /**
   * Plegado SOLO donde el panel flota, o sea en movil.
   *
   * Antes se plegaba tambien en tablet y en escritorio —hasta 1024px siempre, y
   * por encima salvo que la URL trajera un filtro—. La idea era no comerse la
   * primera pantalla, pero el precio lo puso Luismi:
   *
   *   «asi es dificil saber si estamos en Cronologia o en Revision, y para
   *    cambiar hay que expandir y seleccionar»
   *
   * Y tiene razon: la barra no es solo para FILTRAR, es donde se lee EN QUE
   * VISTA estas. Plegada, el estado de la pagina deja de estar en la pagina y
   * hay que abrir un panel para averiguarlo. Dos clics para algo que deberia
   * verse.
   *
   * Donde flota —por debajo de 560— se sigue plegando, y ahi el argumento
   * original sigue valiendo entero: alli el panel se pone ENCIMA de los equipos,
   * asi que abrirlo al llegar es tapar justo lo que uno viene a ver.
   *
   * Con esto se van `hayFiltroEnUrl` y `FILTRAN`: existian para abrir la barra
   * en escritorio cuando la lista salia recortada y no habia nada que lo
   * explicara. Si la barra esta siempre abierta, el filtro puesto se ve solo.
   */
  const comoArranca = () => flota;

  // Al cambiar de modo —girar una tableta, arrastrar el borde de la ventana— el
  // panel vuelve a como arrancaria en el modo nuevo. Solo en el CAMBIO: dentro
  // de un mismo modo manda lo que haya hecho el chevron, y volver a plegarlo en
  // cada pixel de arrastre seria pelearse con quien lo abrio.
  //
  // Hace falta en los dos sentidos. Pasar a estrecho con el panel abierto deja
  // un panel flotando encima de los equipos; pasar a ancho con el plegado puede
  // dejar escondido el filtro que explica lo que se esta viendo.
  window.addEventListener('resize', () => {
    const antes = flota;
    miraSiFlota();
    // Un solo umbral otra vez, el de flotar: es el unico del que depende ahora
    // como arranca. Volvio a uno al quitar el plegado de tablet y escritorio.
    if (flota !== antes) plegarFiltros(comoArranca());
  });

  const plegarFiltros = (plegado) => {
    cajaFiltros.classList.toggle('plegado', plegado);
    btnFiltros.setAttribute('aria-expanded', String(!plegado));
    // La barra cambia de alto al plegar y desplegar; los titulos pegajosos se
    // apoyan en ese alto, asi que hay que volver a medirlo Y rehacer el
    // observador, cuyos margenes salen de esa misma medida.
    medirBarra();
    vigilarTitulosPegados();
  };
  btnFiltros.addEventListener('click', () => plegarFiltros(!cajaFiltros.classList.contains('plegado')));

  // Y se pliega solo al bajar o al tocar fuera, PERO SOLO DONDE FLOTA. Ahi
  // abierto TAPA el contenido, asi que dejarlo abierto mientras se navega es
  // tener media pantalla inutil, y el gesto natural para "ya he elegido" es
  // ponerse a mirar la lista, no volver a buscar el chevron.
  //
  // En escritorio no tapa nada: es una linea mas de la barra, con sitio de
  // sobra. Ahi plegarse solo no resuelve ningun problema y crea uno —los
  // filtros desaparecen sin que nadie los haya cerrado, y para volver a tocar
  // uno hay que ir a buscar el chevron— asi que se queda quieto. El chevron
  // sigue plegandolo a mano en las dos.
  const plegaSolo = () => {
    if (flota && !cajaFiltros.classList.contains('plegado')) plegarFiltros(true);
  };

  // `passive` porque esto no cancela el scroll: solo mira. Sin ello el navegador
  // no puede adelantar el desplazamiento y se nota al arrastrar.
  // El umbral evita que el propio salto de la pagina al plegarse -el contenido
  // sube unos pixeles- cuente como "el usuario ha bajado" en pantallas donde el
  // panel si empuja.
  let desde = window.scrollY;
  window.addEventListener('scroll', () => {
    if (Math.abs(window.scrollY - desde) > 24) plegaSolo();
    desde = window.scrollY;
  }, { passive: true });

  // Fuera de la barra ENTERA, no solo fuera del panel: el chevron vive en la
  // barra y contarlo como "fuera" plegaria y desplegaria en el mismo gesto.
  // `pointerdown` y no `click`: se cierra en cuanto el dedo toca, sin esperar a
  // que levante, que es lo que hace que parezca inmediato.
  document.addEventListener('pointerdown', (ev) => {
    if (!ev.target.closest('.barra-sup')) plegaSolo();
  });

  // El panel "Informacion": los totales y los dos avisos. En una pantalla ancha
  // se ve entero; en un movil ocupaba la pantalla ENTERA, asi que al cargar lo
  // unico que se veia era el resumen y no habia ni rastro de los equipos, que
  // son a lo que viene uno.
  //
  // Es un <dialog>, y donde se ve de una forma o de otra lo decide ENTERO el
  // CSS: en ancho, un bloque mas de la pagina; en estrecho, un modal que abre la
  // linea "Informacion". Aqui no se mide ningun ancho —si se midiera habria dos
  // umbrales que mantener de acuerdo— solo se abre y se cierra.
  const cajaInfo = document.getElementById('cajaInfo');
  const btnInfo = document.getElementById('verInfo');
  if (cajaInfo && btnInfo) {
    // La cabecera del modal la pone el JS y no el HTML de cada liga: es parte
    // del mecanismo y no del contenido, asi que las dos webs no pueden
    // desviarse una de otra sin querer.
    const cabInfo = document.createElement('div');
    cabInfo.className = 'cab-info';
    cabInfo.innerHTML = `<span>Información</span>
      <button type="button" class="btn btn--ghost btn--icon cerrar-info" aria-label="Cerrar">
        <svg viewBox="0 0 24 24" aria-hidden="true" data-trazo stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>
      </button>`;
    cajaInfo.prepend(cabInfo);
    cabInfo.querySelector('.cerrar-info').addEventListener('click', () => cajaInfo.close());

    btnInfo.addEventListener('click', () => cajaInfo.showModal());
    // Pulsar FUERA de la hoja tambien cierra. El ::backdrop no recibe clicks
    // propios —llegan al <dialog>— asi que hay que mirar dos cosas: que lo
    // pulsado sea el dialogo y no algo de dentro, y que el punto caiga fuera de
    // su caja. Lo segundo a solas cerraria tambien al activar el boton con el
    // teclado, que llega como un click en el (0,0).
    cajaInfo.addEventListener('click', (ev) => {
      if (ev.target !== cajaInfo) return;
      const c = cajaInfo.getBoundingClientRect();
      const fuera = ev.clientX < c.left || ev.clientX > c.right
        || ev.clientY < c.top || ev.clientY > c.bottom;
      if (fuera) cajaInfo.close();
    });
  }

  // El globo de cifras de cada tarjeta. Un solo oyente delegado en el contenedor
  // y no uno por tarjeta: las tarjetas se repintan enteras con cada filtro, asi
  // que los oyentes propios habria que volver a colgarlos cada vez.
  const equiposEl = document.getElementById('equipos');
  const cerrarCifras = () => equiposEl.querySelectorAll('.cifras.abierta')
    .forEach((c) => {
      c.classList.remove('abierta');
      c.previousElementSibling?.setAttribute('aria-expanded', 'false');
    });
  equiposEl.addEventListener('click', (ev) => {
    const boton = ev.target.closest('.info-equipo');
    if (!boton) { if (!ev.target.closest('.cifras')) cerrarCifras(); return; }
    const cifras = boton.nextElementSibling;
    const abierto = cifras?.classList.contains('abierta');
    cerrarCifras();
    if (!abierto) {
      cifras?.classList.add('abierta');
      boton.setAttribute('aria-expanded', 'true');
    }
  });
  document.addEventListener('click', (ev) => { if (!ev.target.closest('.cab')) cerrarCifras(); });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') cerrarCifras(); });
  return { cajaFiltros, btnFiltros, miraSiFlota, plegarFiltros, comoArranca };
}

