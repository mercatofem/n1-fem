/* GENERADO — NO EDITAR AQUI.
   Copia de mercato-motor/web/base.js. Se reescribe sola cada vez que se sirve o se publica el
   sitio, asi que cualquier cambio hecho en este fichero se pierde sin avisar.
   Lo compartido se toca en el motor; lo propio de esta liga, en web/mercato.js. */
// Motor de la pagina de los Mercato.
// =====================================================================
// Todo lo que se ve igual en N1 FEM Mercato, LF2 Mercato y el que venga detras: el
// semaforo, la tabla de plantilla, la de movimientos, el masonry, los filtros,
// el plegado, la cabecera de temporada y el aviso de hasta donde se ha barrido.
//
// Se copia tal cual a <repo>/web/base.js al servir y al publicar, igual que
// base.css (mercato-motor/compartido.mjs). Esa copia esta gitignorada y NO se
// edita: el sitio para tocar esto es este.
//
// Va por COPIA y no por import del paquete porque este fichero lo ejecuta el
// NAVEGADOR: no hay empaquetador que resuelva 'mercato-motor/...', y aunque lo
// hubiera, publico/ no puede enlazar a un directorio hermano del repo.
//
// El criterio de reparto es el del CONTRATO: ¿cambiaria esta linea si la liga
// fuese otra? Si no, vive aqui. Si si, entra como DATO por `arrancar(liga)` y
// nunca como bandera: aqui dentro no hay un solo `if (liga === ...)`. Lo que una
// liga no declare, sencillamente no se pinta — una liga sin provincias no es un
// caso especial, es una clave que no viene. Y una liga de UN grupo pinta una
// rejilla por la misma razon que una de dos pinta dos: los grupos salen del
// JSON, no de una constante.
//
// Lo que trae cada liga. Todo es opcional salvo `etiqueta` y `equipo.nombre`:
//
//   etiqueta              'LF2', 'N1'. Sale en el aviso de "sin plantilla previa".
//   competicion(d)        El nombre largo, para el tooltip de la cabecera.
//   cuartoTotal(t)        [titulo, valor] de la cuarta baldosa. Las otras tres
//                         —altas, renovaciones, bajas— son de todas.
//   filtros[]             Filtros propios: { id, param, vacio, valor(e) }.
//   equipo.nombre(e)      Como se llama el equipo esta temporada. Obligatorio.
//   equipo.club(e)        El nombre estable del club, cuando es otro.
//   equipo.localidad(e)   De donde es.
//   equipo.pabellon(e)    Donde juega; sale como tooltip de la localidad.
//   equipo.ficha(e)       URL de la ficha federativa del equipo, si la hay.
//   equipo.escudo(e)      Fichero dentro de datos/escudos/.
//   clubDeFuera(club, d)  Lo que sepamos de un club que NO juega esta categoria,
//                         por el nombre con el que aparece en el anuncio:
//                         { escudo, liga }. Recibe tambien el mercato entero,
//                         porque ese catalogo suele ser dato del JSON y no
//                         codigo. Opcional.
//   equipo.tinte(e)       Color del club, en #rrggbb.
//   equipo.tinteClaro(e)  Si ese color no se distingue del panel.
//   equipo.redes(e)       { instagram, x, web, facebook } con lo que haya.
//   foto(j)               Retrato oficial de una jugadora de la plantilla.
//   fotoDelMovimiento(m)  Retrato oficial de quien protagoniza un movimiento.
//   plantilla.antes[]     Columnas propias antes de la de Jugadora, y
//   plantilla.despues[]   despues: { th, clase, celda(j) }. Es `filaDePlantilla`
//                         del CONTRATO: lo que entrega cada federacion, no una
//                         decision nuestra.
//   plantilla.ficha(j)    La linea pequeña bajo el nombre, para lo que no
//                         merece columna propia.
//   notaCuentaCompartida  Texto de la nota cuando un club anuncia dos equipos
//                         por la misma cuenta.

//
// Esta pagina esta partida en modulos para no pasar de 1.000 lineas: base-comun.js,
// base-frase.js, base-equipos.js, base-tabla.js, base-cronologia.js y
// base-filtros-plegables.js. Aqui queda `arrancar`, que los une. Todos se copian a
// cada liga (compartido.mjs) y se cargan con `import`, asi que el `mercato.js` de
// cada liga sigue importando solo de './base.js'.

import { L, d, esc, fijarDatos, fijarLiga, fijarTemporada, t } from './base-comun.js';
import { equiposDelGrupo, gruposDe, rango, seccion, tieneMovimientos } from './base-equipos.js';
import { montarCronologia } from './base-cronologia.js';
import { ligaEmpezada } from './revision.js';
import { ajustarMasonry, fijarRenglones, medirBarra, montarTabla, observarTarjetas, programarAjuste, rayarVisibles, vigilarTitulosPegados } from './base-tabla.js';
import { montarFiltrosPlegables } from './base-filtros-plegables.js';
export { esc } from './base-comun.js';

// Una transicion de vista a la vez: ver `aplicarSolo`.
let enTransicion = false;


/**
 * Monta la pagina. Se llama una sola vez desde el mercato.js de cada repo, que
 * es lo unico que sabe de que liga se trata.
 */
export async function arrancar(liga) {
  fijarLiga(liga);

  // El service worker, que es lo que hace el sitio instalable. Registrarlo aqui
  // no bloquea nada: la promesa no se espera.
  //
  // La condicion es que la PAGINA DECLARE UN MANIFIESTO, y no un try/catch: una
  // liga que no quiera PWA no pone el <link rel="manifest"> y aqui no se
  // intenta nada. Con `register()` a pelo, LF2 —que no tiene sw.js— pedia un
  // fichero que no existe y el 404 salia en su consola en cada carga: el
  // `.catch` calla la promesa, pero el navegador registra el error igual.
  // Sin https tampoco existe `serviceWorker`, asi que en una LAN por IP no se
  // instala y la pagina va igual. Que la web funcione NO depende de esto.
  if ('serviceWorker' in navigator && document.querySelector('link[rel="manifest"]')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  // Los datos van SIEMPRE en su fichero, igual en local que publicado. Se probo
  // empotrarlos en la pagina y se descarto: no protegia nada —en una web
  // estatica lo que se pinta esta al alcance de quien mire el fuente— y a cambio
  // obligaba a resubir el HTML entero en cada actualizacion. Asi solo viaja el
  // JSON, y la pagina se queda quieta y cacheable.
  // El no-store es a proposito: los datos cambian cada hora y el HTML no.
  fijarDatos(await (await fetch('./datos/mercato.json', { cache: 'no-store' })).json());

  // Los filtros viven en la URL para que al recargar siga viendose lo mismo. Se
  // leen ANTES de montar nada, porque de la temporada dependen los equipos y de
  // los equipos dependen los grupos y los filtros propios de cada liga.
  const paramsUrl = new URLSearchParams(location.search);

  // La mas reciente es lo normal, asi que es la que se asume cuando la URL no
  // dice nada. En la URL la barra se escribe con guion ("2026-27") para no
  // acabar con un %2F, y al leer se aceptan las dos formas.
  const enUrl = (id) => id.replace('/', '-');
  const PORDEFECTO = d.temporadas[d.temporadas.length - 1];
  const pedida = paramsUrl.get('temporada');
  fijarTemporada(d.temporadas.find((x) => x.id === pedida || enUrl(x.id) === pedida) ?? PORDEFECTO);

  const fTemporada = document.getElementById('fTemporada');
  const fGrupo = document.getElementById('fGrupo');
  const fMovimientos = document.getElementById('fMovimientos');
  // Este no decide QUE equipos se ven sino que filas de sus plantillas: esconde
  // a las jugadoras de las que todavia no se sabe nada.
  const fSolo = document.getElementById('fSoloAnuncios');
  // Opcional: la liga que no lo declare en su HTML se queda con la vista de
  // tarjetas y aqui no pasa nada.
  const fVista = document.getElementById('fVista');
  // `cronologia` y `revisar` son la MISMA vista con distinto filtro: una tabla a
  // todo lo ancho, ordenada por fecha, con los desplegables de equipo escondidos
  // y la ventana de dias a la vista. Todo lo que preguntaba "¿es la cronologia?"
  // pregunta esto, para que la vista nueva no se quede fuera de nada por olvido.
  const esVistaDeTabla = () => fVista?.value === 'cronologia' || fVista?.value === 'revision';
  const soloRevisar = () => fVista?.value === 'revision';
  // Cual es la de por defecto lo dice el HTML, no el motor: la PRIMERA <option>,
  // que es a la que cae un <select> al que nadie ha tocado. Se leia igual cuando
  // se marcaba con `selected`, y se quito: una marca que hay que ver para
  // entender el orden, cuando el orden ya lo dice todo.
  // Se guarda ANTES de tocar nada para que la URL solo tenga que escribir la
  // vista cuando NO es esa, igual que con la temporada.
  const vistaPorDefecto = fVista?.value ?? null;
  // Va con el anterior: los dos son la vista cronologica. Si falta, la
  // cronologia sale entera, que es lo mismo que este puesto a cero.
  const fDias = document.getElementById('fDias');
  // Desplegable propio de Equipo. Expone `.value` igual que un <select>, asi que
  // pintar(), guardarEnUrl() y la restauracion desde la URL siguen sin cambios.
  const comboBtn = document.getElementById('fEquipoBtn');
  const comboLista = document.getElementById('fEquipoLista');
  const fEquipo = { value: '' };

  // Filtros propios de una liga: la N1 andaluza es regional y la provincia dice
  // algo, la LF2 es estatal y no declara ninguno. Clave opcional, no caso
  // especial. Se ignora en silencio el que no tenga su <select> en el HTML.
  const propios = (L.filtros ?? [])
    .map((filtro) => ({ ...filtro, campo: document.getElementById(filtro.id) }))
    .filter((filtro) => filtro.campo);

  const cerrarCombo = () => {
    comboLista.hidden = true;
    // Se limpia el ajuste: si no, el desplazamiento calculado para una posicion se
    // arrastra a la siguiente apertura, y la barra puede haberse reorganizado.
    comboLista.style.left = '';
    comboLista.style.right = '';
    comboBtn.setAttribute('aria-expanded', 'false');
    for (const x of comboLista.querySelectorAll('.activo')) x.classList.remove('activo');
  };
  /**
   * Mete la lista DENTRO de la pantalla si se sale por algun lado.
   *
   * La hoja la ancla por la derecha —`right: 0`— para que crezca hacia dentro y no
   * se salga por el borde derecho, que es de donde cuelga en escritorio. Pero en
   * estrecho el campo Equipo se va a la izquierda de la barra, y anclada por la
   * derecha la lista crece hacia FUERA: en LFCh se salia y los nombres aparecian
   * cortados por la mitad —«ZERES EXTREMADURA», «SEVILLA FEMENINO»—. Lo vio Luismi.
   *
   * No se arregla en la hoja porque depende de DONDE haya caido el campo, y eso lo
   * decide el reparto de la barra al envolverse. Se mide despues de enseñarla, que
   * es el unico momento en que la respuesta existe.
   *
   * Se toca `left` con `right: auto` y no `transform`: el desplazamiento tiene que
   * contar para el proximo calculo, y una transformacion no cambia la caja.
   */
  const meterEnPantalla = () => {
    comboLista.style.left = '';
    comboLista.style.right = '';
    const margen = 8;
    const caja = comboLista.getBoundingClientRect();
    const ancho = document.documentElement.clientWidth;
    if (caja.left >= margen && caja.right <= ancho - margen) return;
    // Del borde de la lista al del campo, que es contra quien esta posicionada.
    const ancla = comboLista.offsetParent?.getBoundingClientRect() ?? caja;
    const izquierdaQueQuiero = Math.min(
      Math.max(margen, caja.left),
      Math.max(margen, ancho - margen - caja.width),
    );
    comboLista.style.right = 'auto';
    comboLista.style.left = `${izquierdaQueQuiero - ancla.left}px`;
  };

  const abrirCombo = () => {
    comboLista.hidden = false;
    comboBtn.setAttribute('aria-expanded', 'true');
    meterEnPantalla();
    const sel = comboLista.querySelector('.sel') ?? comboLista.firstElementChild;
    sel?.classList.add('activo');
    sel?.scrollIntoView({ block: 'nearest' });
  };

  const elegirEquipo = (valor) => {
    fEquipo.value = valor;
    cerrarCombo();
    poblarEquipos();
    pintar();
    comboBtn.focus();
  };

  comboBtn.addEventListener('click', () => (comboLista.hidden ? abrirCombo() : cerrarCombo()));
  comboLista.addEventListener('click', (ev) => {
    const li = ev.target.closest('li');
    if (li) elegirEquipo(li.dataset.valor);
  });
  // Clic fuera y Escape: sin esto una lista abierta se queda flotando.
  document.addEventListener('click', (ev) => {
    if (!comboLista.hidden && !ev.target.closest('.combo')) cerrarCombo();
  });
  comboBtn.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowDown' || ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); abrirCombo(); comboLista.focus?.(); }
  });
  document.addEventListener('keydown', (ev) => {
    if (comboLista.hidden) return;
    if (ev.key === 'Escape') { cerrarCombo(); comboBtn.focus(); return; }
    const items = [...comboLista.children];
    const i = items.findIndex((x) => x.classList.contains('activo'));
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      ev.preventDefault();
      const sig = items[Math.min(items.length - 1, Math.max(0, i + (ev.key === 'ArrowDown' ? 1 : -1)))];
      items[i]?.classList.remove('activo');
      sig?.classList.add('activo');
      sig?.scrollIntoView({ block: 'nearest' });
    } else if (ev.key === 'Enter' && i >= 0) {
      ev.preventDefault();
      elegirEquipo(items[i].dataset.valor);
    }
  });

  fTemporada.innerHTML = d.temporadas
    .map((x) => `<option${x.id === t.id ? ' selected' : ''}>${esc(x.id)}</option>`).join('');

  /**
   * VISTA y TEMPORADA fuera de la barra de filtros.
   *
   * Son los dos unicos controles visibles en las tres vistas, y no son un
   * filtro mas: son DONDE ESTAS. Metidos en la barra plegable habia que
   * desplegar para saber si mirabas Cronologia o Revision, y otra vez para
   * cambiarlo. Ahora la vista vive abajo en una isla siempre visible y la
   * temporada arriba, donde ya estaba escrita.
   *
   * ── Por que NO se rewirea nada ──
   *
   * Los dos `<select>` de siempre siguen siendo la fuente de verdad: esto solo
   * les cambia el valor y dispara su `change`. Con eso, la URL, `aplicarVista`,
   * `soloRevisar`, los filtros propios y todo lo demas siguen funcionando sin
   * enterarse. Y si un dia estorba, basta con no llamar a esto.
   *
   * Sale en las TRES ligas sin tocar un solo `index.html`: las tres cabeceras
   * tienen la misma forma —`.marca-texto`, `#sub`, `#fVista`, `#fTemporada`—
   * y todo se construye leyendo las opciones que ya hay.
   */
  const ICONO_VISTA = {
    cronologia: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="3.5" cy="6" r="1.3" fill="currentColor" stroke="none"/><circle cx="3.5" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="3.5" cy="18" r="1.3" fill="currentColor" stroke="none"/>',
    revision: '<path d="M4 21V4h11l-1 3h6v9h-8l-1-3H6"/>',
    equipos: '<rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/>',
  };
  const dibujo = (v) => (ICONO_VISTA[v]
    ? `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONO_VISTA[v]}</svg>`
    : '');

  let isla = null;

  /** El paso de temporada, donde antes iba «Temporada 2026/27 · en curso». */
  function pintaPaso(donde) {
    const ids = [...fTemporada.options].map((o) => o.value);
    const i = ids.indexOf(fTemporada.value);
    const flecha = (d) => `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="${d < 0 ? '15 18 9 12 15 6' : '9 18 15 12 9 6'}"/></svg>`;
    donde.innerHTML = `<span class="paso-temporada">
      <button type="button" class="btn btn--ghost btn--icon btn--sm" data-temp="-1"${i <= 0 ? ' disabled' : ''} aria-label="Temporada anterior">${flecha(-1)}</button>
      <span class="val" aria-live="polite">${esc(fTemporada.value)}</span>
      <button type="button" class="btn btn--ghost btn--icon btn--sm" data-temp="1"${i >= ids.length - 1 ? ' disabled' : ''} aria-label="Temporada siguiente">${flecha(1)}</button>
    </span>`;
    donde.querySelectorAll('[data-temp]').forEach((b) => { b.addEventListener('click', () => {
      const n = ids.indexOf(fTemporada.value) + Number(b.dataset.temp);
      if (n < 0 || n >= ids.length) return;
      fTemporada.value = ids[n];
      fTemporada.dispatchEvent(new Event('change', { bubbles: true }));
    }); });
  }

  /** La isla de vistas, y el nombre de la activa pegado al titulo. */
  function pintaIsla() {
    if (!fVista) return;
    const ops = [...fVista.options];
    if (!isla) {
      isla = document.createElement('nav');
      isla.className = 'isla-vistas segmented segmented--accent';
      isla.setAttribute('aria-label', 'Vista');
      document.body.append(isla);
      document.body.classList.add('con-isla');
    }
    isla.innerHTML = ops.map((o) => `<button type="button" data-vista="${esc(o.value)}"
      aria-pressed="${o.value === fVista.value}" aria-label="${esc(o.text)}">${dibujo(o.value)}<span>${esc(o.text)}</span></button>`).join('');
    isla.querySelectorAll('[data-vista]').forEach((b) => { b.addEventListener('click', () => {
      fVista.value = b.dataset.vista;
      fVista.dispatchEvent(new Event('change', { bubbles: true }));
    }); });
    // El texto se cae por ANCHO y no por dispositivo: se mide lo que ocuparia
    // con palabras contra lo que hay. Asi en un movil con las DOS vistas del
    // publico las palabras siguen ahi, y solo desaparecen cuando no caben.
    isla.classList.remove('solo-iconos');
    if (isla.scrollWidth > document.documentElement.clientWidth - 24) isla.classList.add('solo-iconos');
    // El nombre de la vista NO se repite en el titulo.
    //
    // Estuvo un rato: la isla iba a ser de iconos y hacia falta una etiqueta que
    // dijera donde estabas. Al caber el texto en los botones dejo de hacer falta
    // y se quito -lo pidio Luismi- para que la cabecera vuelva a decir solo
    // «LF2 Mercato». Repetir en dos sitios lo que ya se lee en uno es ruido.
    //
    // Queda un hueco conocido: cuando la isla se queda en iconos por falta de
    // ancho, el nombre no esta en ninguna parte. Ahi lo dice el boton pulsado y
    // su `aria-label`, que es lo que lee un lector de pantalla.
    // Y los dos desplegables de origen dejan de ofrecerse en la barra: ya no son
    // el mando. `inservible` para que `aplicarVista` no los resucite.
    for (const campo of [fVista.closest('.campo'), fTemporada.closest('.campo')]) {
      if (!campo) continue;
      campo.dataset.inservible = '1';
      campo.hidden = true;
    }
    // Y con esos dos fuera puede que la barra se quede sin nada. Ver `ajustarChevron`.
    ajustarChevron();
  }

  const cabeceraTemporada = () => {
    // El rango real de la temporada no cabe en la cabecera —y no es el que uno
    // espera: va de marzo a febrero o de junio a mayo segun la federacion— pero
    // se conserva como tooltip para no perderlo.
    const linea = document.getElementById('sub');
    // Partido en trozos con clase propia para que en un movil se pueda dejar
    // solo "Temp. 2026/27", que es lo unico que cambia y hay que ver. Con el
    // texto de una pieza no habria forma: el CSS no puede recortar una frase.
    // El año tambien se abrevia: "2026/27" -> "26/27". Las dos cifras de delante
    // no distinguen nada —no hay dos temporadas que empiecen por 20 distintas—
    // y en la cabecera estrecha cada caracter cuenta.
    // El subtitulo ya no es texto: es el PASO de temporada. Ver `pintaPaso`.
    // Y sin «en curso»: el bloque baja de dos renglones a uno y la cabecera
    // pierde 14px de alto, que en movil se notan. Lo pidio Luismi.
    pintaPaso(linea);
    linea.title = [L.competicion?.(d), rango(t)].filter(Boolean).join(' · ');
    document.getElementById('totales').innerHTML = [
      ['Altas', t.total.altas], ['Renovaciones', t.total.renovaciones], ['Bajas', t.total.bajas],
      L.cuartoTotal?.(t),
    ].filter(Boolean).map(([k, v]) => `<div class="card tile"><b>${esc(v)}</b><span>${esc(k)}</span></div>`).join('');

    // El aviso solo aparece cuando hay algo que avisar. Barrida la temporada, la
    // linea "Barrido hasta el X" no le dice nada a quien viene a mirar fichajes:
    // es contabilidad nuestra.
    //
    // Lo que NO se quita es el aviso de cuando esta a medias, y no es lo mismo
    // aunque lo pinte el mismo elemento. Ese existe porque el silencio se lee
    // como dato: una tabla vacia porque no hay fichajes y otra vacia porque no
    // hemos mirado se ven igual, y no lo son. Mientras `sueloReal` sea null la
    // pagina lo sigue diciendo en primera persona.
    // Cuelga de `cobertura`, que trae la MISMA cuenta que publica ESTADO.md
    // —margen del vigilante incluido—, y no de `sueloReal`, que era un campo a
    // mano. Con el campo a mano el aviso se quedo encendido despues de que la
    // 26/27 quedara barrida entera: la pagina decia «no se ha barrido entera
    // todavia» con las 27 cuentas cerradas y las 24 de X tambien. Un aviso que
    // miente hacia arriba se termina ignorando, y entonces tampoco avisa el dia
    // que dice la verdad.
    // `sueloReal` se conserva como respaldo para una temporada sin cobertura
    // calculada: mejor avisar de mas que callar un hueco.
    const barrido = document.getElementById('barrido');
    // UNA TEMPORADA ACABADA NO LLEVA AVISO (Luismi, 03-12). Lo que falte de
    // ella ya no se va a barrer y no cambia nada para quien mira fichajes.
    const completa = t.cerrada || (t.cobertura ? t.cobertura.completa : Boolean(t.sueloReal));
    barrido.hidden = completa;
    barrido.className = 'barrido incompleto';
    // Y se dice CUANTO falta, no solo que falta. "No se ha barrido entera" es
    // verdad tanto con un club pendiente como con veinte, y son dos cosas muy
    // distintas para quien lee la tabla.
    // Con el nombre de la red como se escribe y no como se guarda: la clave
    // interna es `x` e `instagram`, en minusculas, y salia tal cual en la pagina
    // -«Faltan 3 de 24 en x»-. Lo vio Luismi.
    const NOMBRE_DE_RED = { x: 'X', instagram: 'Instagram', facebook: 'Facebook' };
    // Y CON LOS CLUBES, que es lo unico accionable. «3 de 24» es verdad y no
    // sirve para nada: no dice a quien hay que ir a mirar ni si es cosa de un
    // dia o de un mes. Se dicen los nombres y el retraso, y a partir de cuatro
    // se corta -el aviso tiene que caber en una linea-.
    const falta = t.cobertura
      ? Object.entries(t.cobertura.porRed)
        .filter(([, r]) => r.cerrados < r.total)
        .map(([red, r]) => {
          const nombre = NOMBRE_DE_RED[red] ?? red;
          const quienes = (r.pendientes ?? []).slice(0, 3).map((p) => p.club);
          const dias = Math.max(0, ...(r.pendientes ?? []).map((p) => p.dias ?? 0));
          const cola = r.pendientes?.length > 3 ? ` y ${r.pendientes.length - 3} más` : '';
          const detalle = quienes.length ? ` (${quienes.join(', ')}${cola}${dias ? `: ${dias} días` : ''})` : '';
          return `${r.total - r.cerrados} de ${r.total} en ${nombre}${detalle}`;
        })
        .join(' y ')
      : '';
    barrido.innerHTML = completa ? ''
      : `<b>Esta temporada no se ha barrido entera todavía.</b> ${falta ? `Faltan ${falta}. ` : ''}`
        + `Lo que no aparece puede ser que no exista o que aún no se haya mirado. `
        + `${t.publicaciones} publicaciones archivadas dentro de la temporada.`;

    // El aviso de "informacion no oficial" es de la temporada EN CURSO. Ahi los
    // movimientos se publican segun los anuncia cada club, antes de que existan
    // las licencias, y pueden cambiar o no llegar a concretarse: hay que
    // decirlo.
    //
    // En una temporada CERRADA ya no aplica, y no por antiguedad sino porque el
    // dato ha pasado por otro sitio: con las plantillas oficiales en la mano,
    // el motor descarta el anuncio que no case con ninguna ficha —es lo que
    // significa `cerrada`—. Lo que queda ahi ha sido contrastado contra la
    // federacion, asi que advertir de que "puede no llegar a concretarse" sobre
    // una temporada ya jugada es avisar de un riesgo que ya no existe.
    const aviso = document.getElementById('avisoFuentes');
    if (aviso) aviso.hidden = Boolean(t.cerrada);
  };

  // Solo se escriben los filtros que estan puestos: con todo en "Todos" la URL
  // queda limpia.
  //
  // HISTORIAL: la VISTA empuja entrada, los filtros no.
  //
  // Aqui ponia que todo iba con `replaceState` "para que cambiar de filtro no
  // llene el boton de atras de pasos intermedios", y para los filtros sigue
  // siendo verdad: escribir "7" en los dias son dos pulsaciones y serian dos
  // entradas. Pero cambiar de vista NO es afinar un filtro, es ir a otro sitio,
  // y sin entrada el boton de atras del movil se sale de la web —que es donde
  // hace falta, porque alli no hay pestañas ni barra de direcciones a mano—.
  //
  // Con `pushState` hay que escuchar `popstate` a la fuerza: al volver, el
  // navegador cambia la URL pero no repinta nada, y la pagina se quedaria
  // enseñando la vista de la que acabas de salir con la direccion de la otra.
  const guardarEnUrl = () => {
    const p = new URLSearchParams();
    const cronologica = esVistaDeTabla();
    // La temporada solo se escribe si NO es la de por defecto: mirar la actual
    // es el caso comun y no tiene por que ensuciar la URL. Vale para las dos
    // vistas, que es el unico filtro que sobrevive a las dos.
    if (fTemporada.value && fTemporada.value !== PORDEFECTO.id) p.set('temporada', enUrl(fTemporada.value));
    // La vista, solo si NO es la de por defecto de esta liga. Con la cronologia
    // de arranque, la direccion limpia es la cronologia y `?vista=equipos` la
    // otra: la URL dice en que se DIFERENCIA lo que estas viendo de lo normal.
    if (fVista && fVista.value !== vistaPorDefecto) p.set('vista', fVista.value);
    if (cronologica) {
      if (diasPedidos()) p.set('dias', String(diasPedidos()));
    } else {
      // Y aqui SOLO los de esta vista. En la cronologia estos filtros ni se ven
      // ni se aplican, asi que dejarlos en la direccion la convierte en una
      // promesa falsa: quien la comparta —o la guarde— estara mandando un
      // enlace que dice "grupo A, equipo tal" y no enseña nada de eso.
      if (fGrupo.value) p.set('grupo', fGrupo.value);
      for (const filtro of propios) if (filtro.campo.value) p.set(filtro.param, filtro.campo.value);
      if (fEquipo.value) p.set('equipo', fEquipo.value);
      if (fMovimientos.checked) p.set('movimientos', '1');
      if (fSolo.checked) p.set('anuncios', '1');
    }
    const q = p.toString();
    const destino = q ? `?${q}` : location.pathname;
    if (destino === `${location.search || location.pathname}`) return;
    // Solo cuenta como navegacion el cambio de VISTA. Se compara contra lo que
    // habia en la direccion, no contra una variable aparte: asi no hay dos
    // verdades que puedan separarse.
    const vistaAnterior = new URLSearchParams(location.search).get('vista') ?? vistaPorDefecto;
    const vistaAhora = fVista?.value ?? vistaPorDefecto;
    if (vistaAhora !== vistaAnterior) history.pushState(null, '', destino);
    else history.replaceState(null, '', destino);
  };

  // Volver atras tiene que REPINTAR. Sin esto, `pushState` deja la direccion
  // cambiada y la pagina igual, que es peor que no tener historial.
  addEventListener('popstate', () => {
    const p = new URLSearchParams(location.search);
    const pedida = p.get('vista') ?? vistaPorDefecto;
    if (fVista && [...fVista.options].some((o) => o.value === pedida)) fVista.value = pedida;
    const temp = p.get('temporada');
    const cual = d.temporadas.find((x) => x.id === temp || enUrl(x.id) === temp);
    if (cual) { fijarTemporada(cual); fTemporada.value = cual.id; }
    if (fDias) fDias.value = p.get('dias') ?? '';
    if (fGrupo) fGrupo.value = p.get('grupo') ?? '';
    for (const filtro of propios) filtro.campo.value = p.get(filtro.param) ?? '';
    if (fMovimientos) fMovimientos.checked = p.get('movimientos') === '1';
    if (fSolo) fSolo.checked = p.get('anuncios') === '1';
    pintar();
  });

  const pasaFiltros = (e) => propios.every((filtro) => !filtro.campo.value || filtro.valor(e) === filtro.campo.value)
    && (!fEquipo.value || L.equipo.nombre(e) === fEquipo.value)
    && (!fMovimientos.checked || tieneMovimientos(e));

  /** Cuantos dias hacia atras pide la cronologia. 0 —o sin campo— es todo. */
  const diasPedidos = () => {
    const n = Math.trunc(Number(fDias?.value));
    if (!Number.isFinite(n) || n <= 0) return 0;
    // El tope sale del propio <input>, que es donde esta escrito, en vez de
    // repetir el 30 aqui: cambiarlo en el HTML basta. Se recorta y no se ignora
    // porque el `max` del navegador no impide teclear 900 ni llegar por la URL.
    return Math.min(n, Number(fDias.max) || n);
  };

  /**
   * Que controles tienen sentido en cada vista.
   *
   * En la cronologia sobran los que eligen EQUIPOS —grupo, provincia, el propio
   * equipo, "solo con movimientos"— porque alli no se pintan equipos sino
   * anuncios sueltos, y "solo con anuncio" no filtra nada: la lista ya es solo
   * anuncios. Quedan los dos que sirven: la temporada y la ventana de dias.
   *
   * Se esconden Y dejan de aplicarse, las dos cosas. Esconder un filtro que
   * sigue recortando es peor que dejarlo a la vista: la lista sale corta y no
   * hay nada en pantalla que explique por que.
   *
   * La lista de los que SOBREVIVEN se saca de los tres controles conocidos, no
   * de una lista escrita a mano de los que se esconden: asi el filtro que una
   * liga añada mañana —o el que se invente en el motor— se esconde solo, sin
   * que nadie tenga que acordarse de venir aqui.
   */
  /**
   * El chevron y su caja, fuera cuando no queda ni un filtro que enseñar.
   *
   * Va aparte de `aplicarVista` porque hay DOS momentos que cambian la respuesta y
   * no ocurren a la vez: `aplicarVista` reparte los `hidden` de la vista, y
   * `pintaIsla` marca Vista y Temporada como inservibles —se mudaron a la isla y a
   * la cabecera— y eso pasa DESPUES del primer pintado. Con la cuenta hecha solo
   * dentro de `aplicarVista`, el primer pintado la hacia con los dos todavia
   * visibles y el chevron se quedaba puesto para siempre abriendo una barra vacia.
   * Se vio contando: siete campos, cero visibles, y el boton ahi.
   */
  const ajustarChevron = () => {
    const alguno = [...document.querySelectorAll('.filtros .campo, .filtros .interruptor')]
      .some((c) => !c.hidden);
    btnFiltros.hidden = !alguno;
    cajaFiltros.hidden = !alguno;
  };

  const aplicarVista = (cronologica) => {
    // `fDias` ya NO esta entre los que sobreviven a la cronologia: era el ultimo
    // filtro de esa vista y Luismi lo mando quitar. Con eso queda escondido en las
    // dos vistas, o sea muerto.
    const suyos = [fVista, fTemporada].filter(Boolean).map((c) => c.closest('.campo'));
    const campoDias = fDias?.closest('.campo');
    // Y ESCONDIDO SIGNIFICA VACIO. Un `?dias=7` en la direccion seguiria recortando
    // la lista desde un campo que ya no se ve, que es la peor clase de filtro y
    // esta escrito asi en el comentario de `tablaCronologica`. Se limpia una sola
    // vez, cuando aun tiene algo: `pintar` lee `diasPedidos()` despues de esto.
    if (fDias?.value) fDias.value = '';
    for (const campo of document.querySelectorAll('.filtros .campo, .filtros .interruptor')) {
      // En la cronologia sobrevive lo suyo; en las tarjetas sobrevive todo
      // MENOS los dias, que alli no significan nada.
      // `inservible` primero, y no es un caso especial: es que hay DOS dueños de
      // este `hidden` y hasta hoy ganaba el ultimo en correr.
      //
      // `poblarGrupos` esconde el desplegable de grupo cuando la liga tiene uno
      // solo -en LF Challenge, «A» y nada mas- y aqui se volvia a mostrar, porque
      // en la vista de tarjetas esta linea decia «visible todo menos los dias».
      // Lo vio Luismi: «quita el desplegable de grupo, que es unico y no tiene
      // sentido en esa Liga». Estaba quitado… y esta linea lo resucitaba al
      // cambiar de vista.
      //
      // Un filtro que se declara inservible lo es en TODAS las vistas: no depende
      // de lo que se pinte sino de lo que traiga el JSON. Se marca en el propio
      // elemento para que esto no tenga que saber cuales existen, igual que la
      // lista de los que sobreviven se saca de los controles y no a mano.
      campo.hidden = campo.dataset.inservible === '1'
        || (cronologica ? !suyos.includes(campo) : campo === campoDias);
    }
    // Y EL CHEVRON, cuando no queda ni un filtro que enseñar.
    //
    // En Cronologia y Revision los dos unicos mandos son Vista y Temporada, y esos
    // se mudaron a la isla de abajo y a la cabecera; el de dias se acaba de quitar.
    // Asi que la caja queda vacia y el chevron abre una barra en blanco. Lo pidio
    // Luismi junto con lo de los dias: «y el chevron porque ya no habra nada para
    // expandir».
    //
    // Se pregunta por lo que hay A LA VISTA en vez de listar las vistas que no
    // tienen filtros: asi una liga que declare un filtro nuevo en su HTML recupera
    // el chevron sola, sin que esto tenga que enterarse.
    ajustarChevron();
    // El desplegable de equipo puede quedarse abierto al cambiar de vista, y su
    // lista flota por encima de la pagina: escondida la caja, seguiria ahi.
    if (cronologica) cerrarCombo();
  };
  // La tabla cronologica y el bloque de publicaciones sin nadie viven en
  // base-cronologia.js.
  const { ofrecerRevisar, bloqueSinPersona, tablaCronologica } = montarCronologia({ fVista, diasPedidos });

  const pintar = () => {
    // La vista cronologica solo existe donde la liga la declare en su HTML: sin
    // el <select> no hay nada que elegir y se pinta la de siempre. Es la misma
    // regla que el resto —lo que una liga no declara, no se pinta— y evita
    // tener que tocar el index.html de las tres a la vez.
    const cronologica = esVistaDeTabla();
    aplicarVista(cronologica);
    guardarEnUrl();
    const contenedor = document.getElementById('equipos');
    contenedor.classList.toggle('en-cronologia', cronologica);
    // La vista de Revision es la cronologia con otro filtro, asi que comparte
    // `en-cronologia`; esta clase suya es para lo poco que difiere. Ver el fondo
    // ambar en la hoja: alli TODAS las filas estan por revisar y el fondo deja
    // de distinguir nada.
    contenedor.classList.toggle('en-revision', soloRevisar());

    if (cronologica) {
      // Sin `pasaFiltros` ni `fGrupo`: en esta vista esos desplegables no se
      // ven, y lo que no se ve no puede recortar. La temporada entera.
      const sinNadie = soloRevisar() ? bloqueSinPersona(t) : '';
      contenedor.innerHTML = tablaCronologica(t.equipos, {
        soloRevisar: soloRevisar(), cerrada: t.cerrada, empezada: ligaEmpezada(t), silenciarVacio: Boolean(sinNadie),
      }) + sinNadie;
      // Sin el bloque de abajo: aqui se cuentan MOVIMIENTOS, y las publicaciones
      // que no reconocieron a nadie no lo son. Van aparte en el mismo renglon
      // para no sumar peras con manzanas.
      // El recuento se MUDA a la tabla, y con el la explicacion de por que no
      // cuadra con los totales de arriba —`leyendaDeAnuncios`, que viaja como
      // `title` de la etiqueta nueva—.
      //
      // Estaba en la barra superior, y alli tenia dos problemas. Uno: en estrecho
      // no se veia, porque la hoja lo esconde por debajo de 560px para que no se
      // coma una linea entera de la cabecera. Y dos: hablaba de una tabla que ahora
      // se filtra y se pagina, asi que un numero suelto —"197 anuncios"— dejaria de
      // contestar la pregunta que se hace de verdad, que es cuantos de esos se
      // estan viendo ahora mismo.
      //
      // La cuenta de "sin reconocer a nadie" no se pierde: la lleva el titulo de su
      // propio bloque, que es donde estan las filas de las que habla.
      const cuenta = document.getElementById('cuenta');
      cuenta.textContent = '';
      cuenta.title = '';
      // `corto` es el nombre para pantallas estrechas: el largo dice de que va la
      // vista y ahi no cabe, pero el numero solo no dice de que son.
      montarTabla(contenedor.querySelector('.tabla-envoltura'), soloRevisar()
        ? { uno: 'anuncio por revisar', varios: 'anuncios por revisar', corto: 'por revisar' }
        : { uno: 'anuncio', varios: 'anuncios', corto: 'anuncios' });
    } else {
      const visibles = gruposDe(t).filter((g) => !fGrupo.value || g === fGrupo.value);
      let mostrados = 0;
      contenedor.innerHTML = visibles.map((g) => {
        const lista = equiposDelGrupo(t, g).filter(pasaFiltros);
        mostrados += lista.length;
        // Con un solo grupo no hay titulo: no hay nada que distinguir de nada, y
        // "Grupo A" encabezando la unica rejilla de la pagina solo ocupa sitio.
        // El recuento no se pierde, lo lleva `#cuenta`.
        const titulo = visibles.length > 1
          ? `<h2 class="titulo-grupo">Grupo ${esc(g)} <span>${lista.length} ${lista.length === 1 ? 'equipo' : 'equipos'}</span></h2>`
          : '';
        return lista.length
          ? `${titulo}<div class="rejilla">${lista.map((e, i) => seccion(e, `${g}-${i}`)).join('')}</div>`
          : `${titulo}<div class="card vacio">${visibles.length > 1
            ? `Ningún equipo del grupo ${esc(g)} pasa estos filtros.`
            : 'Ningún equipo pasa estos filtros.'}</div>`;
      }).join('');
      document.getElementById('cuenta').textContent = `${mostrados} de ${t.equipos.length} equipos`;
    }
    // Las tarjetas son nuevas: hay que rayarlas, medirlas y volver a vigilarlas.
    // El rayado va PRIMERO porque el filtro de "solo con anuncio" puede seguir
    // puesto de antes: las filas se pintan y se esconden en el mismo golpe.
    rayarVisibles();
    medirBarra();
    vigilarTitulosPegados();
    ajustarMasonry();
    observarTarjetas();
  };

  // El desplegable de grupo tambien sale del JSON. Asi una liga de un solo grupo
  // no tiene que retocar su index.html, y un grupo que desaparece de una
  // temporada no se queda ofreciendose.
  const poblarGrupos = () => {
    const previo = fGrupo.value;
    const gs = gruposDe(t);
    fGrupo.innerHTML = `<option value="">Todos</option>${gs
      .map((g) => `<option value="${esc(g)}"${g === previo ? ' selected' : ''}>Grupo ${esc(g)}</option>`).join('')}`;
    if (previo && !gs.includes(previo)) fGrupo.value = '';
    // Con UN solo grupo la palabra "grupo" no significa nada: no separa a nadie
    // de nadie. El desplegable se esconde entero -no vacio- y con el su etiqueta,
    // porque un filtro con una sola opcion es ruido que ademas invita a pulsarlo.
    // Sale del JSON, asi que una liga no tiene que declarar que no tiene grupos:
    // le basta con traer uno.
    const unico = gs.length <= 1;
    const caja = fGrupo.closest('label, .filtro, div');
    // Se marca ADEMAS de esconderlo: `aplicarVista` reparte el `hidden` de todos
    // los filtros al cambiar de vista y sin la marca deshacia esto. Ver alli.
    if (caja) {
      caja.toggleAttribute('hidden', unico);
      if (unico) caja.dataset.inservible = '1'; else delete caja.dataset.inservible;
    }
    if (unico) fGrupo.value = '';
  };

  const poblarPropios = () => {
    for (const filtro of propios) {
      const previo = filtro.campo.value;
      const valores = [...new Set(t.equipos.map((e) => filtro.valor(e)).filter(Boolean))].sort();
      filtro.campo.innerHTML = `<option value="">${esc(filtro.vacio ?? 'Todos')}</option>${valores
        .map((v) => `<option${v === previo ? ' selected' : ''}>${esc(v)}</option>`).join('')}`;
    }
  };

  function poblarEquipos() {
    // Por el nombre del EQUIPO, igual que la cabecera de la tarjeta: si el
    // desplegable dijera "Agrupacion Deportiva Baloncesto Aviles" y la tarjeta
    // "Aceites Abril ADBA Sanfer", nadie relacionaria una cosa con la otra.
    const nombres = t.equipos
      .filter((e) => (!fGrupo.value || e.grupo === fGrupo.value)
        && propios.every((filtro) => !filtro.campo.value || filtro.valor(e) === filtro.campo.value))
      .map((e) => L.equipo.nombre(e)).sort();
    // Si el equipo elegido ya no esta en la lista —porque cambio el grupo, la
    // temporada o un filtro propio— se vuelve a "Todos" en vez de dejar un
    // filtro invisible puesto.
    if (fEquipo.value && !nombres.includes(fEquipo.value)) fEquipo.value = '';
    comboLista.innerHTML = ['', ...nombres].map((n) => {
      const sel = n === fEquipo.value;
      return `<li role="option" data-valor="${esc(n)}" aria-selected="${sel}"${sel ? ' class="sel"' : ''}>${esc(n || 'Todos')}</li>`;
    }).join('');
    comboBtn.textContent = fEquipo.value || 'Todos';
    comboBtn.title = fEquipo.value || '';
  }

  fTemporada.addEventListener('change', () => {
    fijarTemporada(d.temporadas.find((x) => x.id === fTemporada.value) ?? t);
    cabeceraTemporada(); poblarGrupos(); poblarPropios(); poblarEquipos(); pintar();
  });
  fGrupo.addEventListener('change', () => { poblarEquipos(); pintar(); });
  for (const filtro of propios) filtro.campo.addEventListener('change', () => { poblarEquipos(); pintar(); });
  fMovimientos.addEventListener('change', pintar);
  fVista?.addEventListener('change', () => { pintar(); pintaIsla(); });
  // `input` y no `change`: con `change` el numero no surte efecto hasta salir
  // del campo, y uno se queda mirando una lista que no le hace caso. El respiro
  // es para no repintar la tabla entera tres veces al teclear "15" o al dejar
  // pulsada la flechita.
  let pendienteDeDias;
  fDias?.addEventListener('input', () => {
    clearTimeout(pendienteDeDias);
    pendienteDeDias = setTimeout(pintar, 150);
  });

  window.addEventListener('resize', () => {
    programarAjuste(() => { medirBarra(); vigilarTitulosPegados(); ajustarMasonry(); fijarRenglones(); }, 120);
  });

  // "Ver solo anuncios" es UNO para toda la pagina, no uno por tarjeta. Con
  // media liga anunciando, ir marcandolo equipo por equipo era una pesadilla: lo
  // que uno quiere ver es quien se mueve, en todas partes a la vez.
  //
  // La marca va en el CONTENEDOR y no en cada bloque a proposito: `pintar()`
  // rehace el HTML de dentro con cada filtro, asi que una marca puesta en las
  // tarjetas se perderia en el siguiente repintado y habria que volver a
  // ponerla. El contenedor no lo toca nadie.
  //
  // El cambio va envuelto en una transicion de vista para que las tarjetas se
  // recoloquen deslizandose en vez de saltar. Donde la API no exista, el cambio
  // es instantaneo y todo sigue funcionando.
  const aplicarSolo = () => {
    const hazlo = () => {
      document.getElementById('equipos').classList.toggle('solo-activo', fSolo.checked);
      rayarVisibles();
      ajustarMasonry();
    };
    // Una transicion a la vez: si se pulsa varias veces seguidas, la anterior se
    // cancela y el navegador avisa por consola. Con una en marcha el cambio se
    // aplica directo, que es lo que iba a acabar pasando igualmente.
    if (document.startViewTransition && !enTransicion) {
      enTransicion = true;
      document.startViewTransition(hazlo).finished
        .catch(() => {})
        .finally(() => { enTransicion = false; });
    } else hazlo();
  };
  fSolo.addEventListener('change', () => { aplicarSolo(); guardarEnUrl(); });
  // Los paneles plegables (filtros, informacion y globo de cifras de cada tarjeta) viven en
  // base-filtros-plegables.js; se montan aqui, donde estaban, para que los oyentes
  // se cuelguen en el mismo orden.
  const { cajaFiltros, btnFiltros, miraSiFlota, plegarFiltros, comoArranca } = montarFiltrosPlegables();

  // Restaurar en el mismo orden en que se encadenan: el grupo y los filtros
  // propios deciden que equipos hay, asi que hay que ponerlos ANTES de poblar el
  // desplegable de equipos. Un valor que ya no exista —un grupo o una provincia
  // sin equipos en esa temporada— se cae solo a "Todos", que es la caida
  // correcta.
  ofrecerRevisar();
  cabeceraTemporada();
  poblarGrupos();
  fGrupo.value = paramsUrl.get('grupo') ?? '';
  poblarPropios();
  for (const filtro of propios) filtro.campo.value = paramsUrl.get(filtro.param) ?? '';
  fMovimientos.checked = paramsUrl.get('movimientos') === '1';
  // Sin transicion de vista: en el primer pintado no hay nada de lo que salir.
  fSolo.checked = paramsUrl.get('anuncios') === '1';
  // La vista de arranque NO se decide aqui: es la PRIMERA <option> que declare
  // la liga en su HTML. El motor solo la pisa si la direccion pide otra, y solo
  // si esa otra existe en el desplegable —por la URL entra cualquier cosa, y un
  // valor inventado dejaria el <select> en blanco—.
  if (fVista && paramsUrl.has('vista')) {
    const pedida = paramsUrl.get('vista');
    if ([...fVista.options].some((o) => o.value === pedida)) fVista.value = pedida;
  }
  // Recortado al rango del propio <input>: por la URL entra cualquier cosa, y un
  // "dias=900" o un "dias=-3" dejarian el campo enseñando un numero que la lista
  // no obedece.
  if (fDias) {
    const pedidos = Math.trunc(Number(paramsUrl.get('dias')));
    // Vacio y no "0": asi se ve el `placeholder`, que dice "todo" con palabras.
    // Un 0 a secas al lado de "ULTIMOS DIAS" se lee como "cero dias", que es lo
    // contrario de lo que hace.
    fDias.value = Number.isFinite(pedidos) && pedidos > 0
      ? String(Math.min(pedidos, Number(fDias.max) || pedidos)) : '';
  }
  document.getElementById('equipos').classList.toggle('solo-activo', fSolo.checked);
  fEquipo.value = paramsUrl.get('equipo') ?? '';
  poblarEquipos();
  pintar();
  // Al final: la transicion no debe correr en el primer pintado.
  cajaFiltros.style.transition = 'none';
  // Va despues de `pintar()` porque `miraSiFlota` necesita la barra ya maquetada
  // para preguntarle su `position`. Antes decia ademas que `comoArranca` leia la
  // URL en canonico; ya no la lee —solo mira si el panel flota— asi que ese
  // motivo se fue con `hayFiltroEnUrl`.
  miraSiFlota();
  plegarFiltros(comoArranca());
  // Al final del arranque: aqui `fVista` ya tiene su valor definitivo y, en el
  // taller, ya se le ha añadido la opcion de Revision. Antes la isla saldria
  // con una opcion de menos.
  pintaIsla();
  requestAnimationFrame(() => { cajaFiltros.style.transition = ''; });
}

