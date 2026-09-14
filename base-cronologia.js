/* GENERADO — NO EDITAR AQUI.
   Copia de mercato-motor/web/base-cronologia.js. Se reescribe sola cada vez que se sirve o se publica el
   sitio, asi que cualquier cambio hecho en este fichero se pierde sin avisar.
   Lo compartido se toca en el motor; lo propio de esta liga, en web/mercato.js. */
// La vista cronologica y la de revision: la tabla de anuncios, el bloque de
// publicaciones sin nadie y la opcion REVISAR del desplegable de vistas. Parte de
// web/base.js; ver su cabecera.
//
// Va como funcion que recibe lo que `arrancar` ya tiene (el desplegable de vista y
// los dias pedidos) y devuelve lo que `arrancar` usa. El cuerpo es el que estaba
// dentro de `arrancar`, con su misma sangria.

import { ICONOS, cajaFoto, canteraJuntoAlNombre, d, esc, faldonCantera, fechaCorta, fuentesBajoNombre, hace, nombreDeFuente, nombrePersona, seAnuncio, t, tipoCronologia } from './base-comun.js';
import { ligaEmpezada, motivoDeRevision, pendienteDeMano, porConfirmarPorGemini } from './revision.js';
import { enElMismoDia, esCantera, frase } from './base-frase.js';
import { mandosDeTabla } from './base-tabla.js';
import { NOTA_POR_CONFIRMAR, claveDeBusqueda, comoLaLlamaElClub, fotoAnuncio } from './base-equipos.js';

export function montarCronologia({ fVista, diasPedidos }) {

  /**
   * Por que la cuenta de la cronologia no cuadra con los totales de arriba.
   *
   * No es un descuadre, son dos unidades: arriba se cuentan MOVIMIENTOS y aqui
   * ANUNCIOS. Un traspaso dentro de la liga son dos movimientos —el alta de
   * quien ficha y la baja derivada de quien la pierde— y un solo anuncio, asi
   * que la baja derivada no entra: nadie la publico, se dedujo. Sin decirlo, la
   * resta no sale y parece que falten filas.
   */
  const leyendaDeAnuncios = () => {
    const movimientos = t.total.altas + t.total.bajas + t.total.renovaciones;
    const derivadas = t.equipos.reduce((n, e) => n + e.bajas.filter((m) => m.vaA).length, 0);
    const partes = [`${movimientos} movimientos en la temporada`];
    if (derivadas) {
      partes.push(`${derivadas} ${derivadas === 1
        ? 'es una baja deducida del fichaje de otro club, y no se anunció por separado'
        : 'son bajas deducidas del fichaje de otro club, y no se anunciaron por separado'}`);
    }
    partes.push('Aquí solo salen los anuncios, con su fecha y su enlace');
    return `${partes.join('. ')}.`;
  };

  /**
   * ¿Se esta viendo esto desde el taller? Loopback y red local: nada de eso
   * puede ser el sitio publicado, que vive en un hosting.
   */
  const enElTaller = () => ['localhost', '127.0.0.1', '::1', '[::1]'].includes(location.hostname)
    || /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname);

  /**
   * La vista REVISAR se ofrece sola, y solo en el taller.
   *
   * No se declara en el `index.html` de cada liga como las otras dos: asi la
   * tienen las tres sin tocarles nada, y no depende de que nadie se acuerde de
   * quitarla de una.
   *
   * **Se miro primero si bastaba con el DATO**, que es lo que manda la casa
   * —`armarSitio` poda las marcas al construir `publico/`, y esconder por
   * `hostname` lo que sigue estando en el fuente es justo lo que alli se dice
   * que no se haga—. **No basta, y esta medido**: de 21 movimientos marcados en
   * LF2, en `publico/` sobreviven 14. Lo que se poda es `origenDudoso` y sus
   * candidatas; `confianza`, `genero` y `reclasificadoContraElAnuncio` se
   * quedan, porque son los que pintan la pastilla ambar, y esa SI es publica
   * por decision anterior. Colgar la opcion del dato la habria enseñado a todo
   * el mundo.
   *
   * Y aqui la regla de la casa no aplica, aunque lo parezca: alli se hablaba de
   * esconder un DATO que se sigue sirviendo. Esta vista no enseña ni un dato que
   * no estuviera ya en la pagina —las mismas filas, en ambar, en la cronologia—;
   * lo unico que añade es la comodidad de verlas juntas, que es una herramienta
   * de trabajo y no tiene por que salir en la web.
   *
   * Se pide ADEMAS que haya algo marcado: un desplegable con una opcion que
   * siempre sale vacia es ruido.
   *
   * Se llama ANTES de restaurar la URL, para que `?vista=revisar` funcione: esa
   * restauracion comprueba que la opcion exista y si no, se cae a la de siempre.
   */
  const ofrecerRevisar = () => {
    if (!fVista || !enElTaller() || [...fVista.options].some((o) => o.value === 'revision')) return;
    // En TODAS las temporadas, no solo en la que se este viendo: si la marca
    // esta en la 25/26 y arrancas en la 26/27, la opcion tiene que estar ahi
    // para poder cambiar de temporada y encontrarla.
    //
    // Y `sinPersona` cuenta IGUAL que un movimiento marcado. Sin esto la opcion
    // no salia en N1 —que no tiene ni un movimiento pendiente de mano— y sus
    // seis publicaciones del Careba seguian sin sitio donde verse, que es el
    // fallo que se venia a arreglar. La lista de trabajo son las dos cosas.
    const hay = (d.temporadas ?? []).some((x) => (x.sinPersona ?? []).length
      || (x.equipos ?? []).some((e) => ['altas', 'bajas', 'renovaciones']
        .some((k) => (e[k] ?? []).some((m) => pendienteDeMano(m, { cerrada: x.cerrada, empezada: ligaEmpezada(x) })))));
    if (!hay) return;
    const op = document.createElement('option');
    op.value = 'revision';
    // 'Revisión' y no 'Revisar': las otras dos opciones nombran una VISTA
    // -Equipos, Cronología- y no una accion. El desplegable se lee "Vista:
    // Revisión", que es lo que es.
    op.textContent = 'Revisión';
    fVista.append(op);
  };

  // Una rejilla POR GRUPO, cada una con su titulo fuera de las tarjetas. Con los
  // 28 seguidos no se sabe donde acaba uno y empieza el otro, y la clasificacion
  // —que es contra lo que se lee esto— va por grupo.
  /**
   * La vista CRONOLOGICA: una sola tabla con todos los anuncios, el mas
   * reciente arriba.
   *
   * La de tarjetas responde a "que ha hecho este club"; esta responde a "que ha
   * pasado esta semana", que es otra pregunta y no se puede contestar mirando
   * 28 tarjetas a la vez.
   *
   * Solo entran ANUNCIOS: movimientos con enlace y no derivados. Una baja
   * derivada no la anuncio nadie —se dedujo del fichaje de otro club— asi que
   * en una lista de anuncios seria una linea que no existio. En las tarjetas si
   * esta, porque alli la pregunta es por el club.
   *
   * Aqui NO se filtra por grupo, provincia ni equipo: esos desplegables se
   * esconden en esta vista (ver `aplicarVista`), y un filtro escondido que
   * sigue recortando la lista es la peor clase de filtro. Lo unico que la
   * recorta es la temporada y el numero de dias, que son los dos controles que
   * quedan a la vista.
   */
  // `cerrada` viaja porque decide QUE se echa en falta: en la temporada en curso
  // una baja sin destino no es un hueco, es que aun no ha fichado. Ver
  // `faltaElOtroExtremo`.
  /**
   * Las publicaciones con señal de fichaje en las que no se reconocio a NADIE.
   *
   * Van debajo de la tabla y en su propio bloque, no mezcladas con ella, porque
   * no son lo mismo: la tabla lleva movimientos con una duda encima y esto son
   * anuncios de los que no salio ni una fila. Meterlas dentro obligaria a
   * inventarles jugadora y tipo, que es justo lo que no se ha podido decidir.
   *
   * Solo en la vista REVISAR y solo en el taller, como el resto de la vista:
   * `armarSitio` las poda de `publico/` antes de publicar.
   *
   * Lo pidio Luismi al no encontrar las seis del Careba —«no aparecen en ningun
   * sitio»—, y tenia razon: existian en `datos/revisar.json` y no las leia nadie.
   */
  const bloqueSinPersona = (t) => {
    const lista = t.sinPersona ?? [];
    if (!lista.length) return '';
    const icono = (p) => {
      const red = p.url?.includes('instagram.com') ? 'instagram' : (p.url?.includes('x.com') || p.url?.includes('twitter.com') ? 'x' : null);
      if (!p.url || !red || !ICONOS[red]) return '';
      return `<a class="fuente" href="${esc(p.url)}" target="_blank" rel="noopener" title="Ver ${esc(nombreDeFuente(red))}">${ICONOS[red]}</a>`;
    };
    // EL CARTEL, delante de quien revisa.
    //
    // Estas filas enseñaban solo el texto, y el texto es justo lo que ha fallado
    // aqui: por eso no hay nadie reconocido. El cartel suele traer lo que le
    // falta —el nombre rotulado, un «FICHAJE» o un «RENOVADA», o la camiseta del
    // club anterior—, y sin verlo hay que abrir el post uno a uno.
    //
    // Medido el 14-08 abriendo doce de la cola: la mitad se resolvia mirando la
    // imagen. Las seis del Careba fueron el caso tipo —el texto decia «¡Andrea
    // jugará en el Senior Femenino Nacional!» y el apellido estaba rotulado—.
    //
    // La MISMA `cajaFoto` que la plantilla y la tabla de movimientos: si no hay
    // cartel se pinta la silueta y no un hueco, y si la imagen se cae se quita
    // ella sola. Sin insignia, que aqui no hay movimiento del que dar semaforo.
    // Dentro de la celda del club y con `.jugadora`/`.foto-anuncio`, que es
    // EXACTAMENTE como la pinta la tabla de movimientos. Ni columna nueva ni CSS
    // nuevo: la hoja de estilos ya sabe apilar retrato y nombre, y en movil ya
    // sabe encogerlo. Sin insignia, que aqui no hay movimiento del que dar
    // semaforo.
    const cartel = (p) => {
      const caja = cajaFoto(p.imagenLocal ? `./datos/anuncios/${p.imagenLocal}` : null);
      return p.url ? `<a class="foto-anuncio" href="${esc(p.url)}" target="_blank" rel="noopener" title="Ver el anuncio">${caja}</a>` : caja;
    };
    const conCartel = lista.filter((p) => p.imagenLocal).length;
    return `<div class="titulo-bloque">
  <h4>Con señal y sin reconocer a nadie <span class="pista">(${lista.length}, no son dato: se anotan en revisiones.json o se dejan${conCartel ? `; ${conCartel} con cartel, míralo antes de dejarla` : ''})</span></h4>
</div>
<div class="card bloque cronologia sin-persona">
<div class="scroll"><table>
  <thead><tr><th class="jug">Club</th><th class="desc">Anuncio</th><th class="cuando">Fecha</th><th class="col-fuente"></th></tr></thead>
  <tbody>${lista.map((p) => `<tr>
    <td class="jug"><span class="jugadora">${cartel(p)}<span class="nombre">${esc(p.club ?? '—')}</span></span></td>
    <td class="desc">${esc(p.texto ?? '')}<span class="cuando-linea">${esc(fechaCorta(p.fecha))}</span></td>
    <td class="cuando">${esc(fechaCorta(p.fecha))}</td>
    <td class="col-fuente">${icono(p)}</td>
  </tr>`).join('')}</tbody>
</table></div></div>`;
  };

  // `silenciarVacio`: no cantar "nada pendiente" cuando DEBAJO va el bloque de
  // publicaciones sin nadie. Las dos cosas juntas se contradicen en la misma
  // pantalla —"nada pendiente" encima de seis cosas pendientes— y la que sobra
  // es la de arriba, porque habla solo de los movimientos.
  const tablaCronologica = (equipos, { soloRevisar = false, cerrada = true, empezada = false, silenciarVacio = false } = {}) => {
    const todos = equipos.flatMap((e) => [
      ...e.altas.map((m) => ({ ...m, tipo: 'alta', equipo: e })),
      ...e.bajas.map((m) => ({ ...m, tipo: 'baja', equipo: e })),
      ...e.renovaciones.map((m) => ({ ...m, tipo: 'renovacion', equipo: e })),
    ])
      .filter((m) => m.fecha && !m.vaA && seAnuncio(m))
      // La vista REVISAR es esta misma lista con un filtro mas. No se le quita
      // el de arriba a proposito: para juzgar una fila hay que poder abrir el
      // anuncio, y una derivada no tiene ninguno que abrir.
      //
      // Filtra por `pendienteDeMano` y no por `motivoDeRevision`: aqui entran
      // tambien las que estan BIEN pero incompletas —un fichaje del que nadie
      // dijo de donde viene—, que no llevan ambar y no se podan de `publico/`
      // pero son justo lo que queda por hacer. Sin ellas la vista decia "nada
      // pendiente" con 62 altas sin procedencia sin sitio donde trabajarlas.
      .filter((m) => !soloRevisar || pendienteDeMano(m, { cerrada, empezada }))
      // Y dentro del MISMO DIA, por el codigo de la publicacion.
      //
      // La fecha se guarda sin hora, asi que dos anuncios del mismo dia
      // quedaban en el orden en que salieron del archivo — o sea, en ninguno: la
      // renovacion de Lucia Cruzado salia por encima de la de Eva de Meyer
      // siendo anterior, en LF2 y en N1. Y no hace falta guardar la hora,
      // porque el identificador de cada red ya la lleva dentro: los ids de X son
      // snowflakes crecientes y los codigos de Instagram son un contador en
      // base64url. Se comparan los de la MISMA red, que son los unicos
      // comparables entre si.
      .sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)) || enElMismoDia(b, a));

    // La ventana cuenta HACIA ATRAS desde hoy e incluye hoy: 1 dia es hoy, 7 son
    // esta semana. Cero es "todo", que es como arranca.
    const dias = diasPedidos();
    const corte = dias ? hace(dias - 1) : null;
    const filas = corte ? todos.filter((m) => m.fecha >= corte) : todos;

    if (!filas.length) {
      // Una lista vacia por una ventana corta no es lo mismo que una vacia
      // porque no hay nada, y con el numero puesto arriba las dos se ven igual.
      // Si hay anuncios fuera de la ventana se dice cual es el ultimo: eso
      // contesta "¿no hay nada nuevo?" sin tener que ir probando numeros.
      if (corte && todos.length) {
        return `<div class="card vacio">Ningún anuncio en ${dias === 1 ? 'el último día' : `los últimos ${dias} días`}.
          El más reciente es del <b>${esc(fechaCorta(todos[0].fecha))}</b>.</div>`;
      }
      if (soloRevisar) return silenciarVacio ? '' : '<div class="card vacio">Nada pendiente de revisar con estos filtros.</div>';
      return '<div class="card vacio">Ningún anuncio con estos filtros.</div>';
    }

    // La frase se pinta DOS veces a proposito: en su columna y bajo el nombre.
    // En estrecho no caben cinco columnas, asi que la columna se esconde y la
    // linea de debajo ocupa su sitio; en ancho, al reves. Quien decide cual se
    // ve es el CSS, y asi no hay que medir nada desde aqui ni repintar al girar
    // el movil. Es el mismo truco que la linea de iconos de fuentes.
    // El pie se pinta SIEMPRE y lo esconde `refrescar` cuando no hace falta; ver
    // alli. Decidirlo aqui no vale: aqui solo se sabe cuantas filas hay en total y
    // la pregunta es cuantas quedan DESPUES de buscar.
    const mandos = mandosDeTabla(leyendaDeAnuncios());
    // La envoltura existe para que las DOS tarjetas —la de mandos y la de la
    // tabla— sigan siendo una sola cosa para `montarTabla`, que busca el buscador
    // y el cuerpo dentro de una misma caja. Sin ella habria que pasarle dos raices
    // y emparejarlas por fuera.
    return `<div class="tabla-envoltura">
${mandos.arriba}
<div class="card bloque cronologia">
${mandos.sobreTabla}
<div class="scroll"><table>
  <thead><tr><th class="jug">Jugadora</th><th class="desc">Descripción</th><th class="tipo">Movimiento</th><th class="cuando">Fecha</th><th class="col-fuente"></th></tr></thead>
  <tbody>${filas.map((m) => {
    const cuenta = frase(m);
    const dice = cuenta.pista ? ` title="${esc(cuenta.pista)}"` : '';
    // La fila dudosa va en ambar aqui tambien. Se marcaba solo en las tarjetas,
    // asi que la MISMA fila salia señalada en una vista y normal en la otra: la
    // pastilla "revisar" aparecia suelta, sin el fondo que la acompaña, y no se
    // entendia de que hablaba.
    return `<tr${motivoDeRevision(m) ? ' class="dudoso"' : ''} data-buscar="${esc(claveDeBusqueda(m))}">
    <td class="jug"><span class="jugadora">${fotoAnuncio(m, faldonCantera(esCantera(m)))}<span class="nombre">${esc(nombrePersona(comoLaLlamaElClub(m)))}${canteraJuntoAlNombre(esCantera(m))}
      <span class="desc-linea"${dice}>${cuenta.html}</span><span class="estado-linea">${tipoCronologia(m)}<span class="estado-fecha">${esc(fechaCorta(m.fecha))}</span></span>${fuentesBajoNombre(m)}</span></span></td>
    <td class="desc"${dice}><span class="frase-rejilla">${cuenta.html}</span>${soloRevisar
      // El motivo, VISIBLE. En la cronologia vive en el `title` del semaforo, que
      // vale para "ojo con esta" pero no para revisarla: hay que pasar el raton
      // fila a fila para saber cual es cual, y en movil no hay raton.
      ? `<span class="motivo-revisar">${esc(pendienteDeMano(m, { cerrada, empezada }))}</span>` : ''}</td>
    <td class="tipo">${tipoCronologia(m)}<span class="cuando-linea">${esc(fechaCorta(m.fecha))}</span></td>
    <td class="cuando">${esc(fechaCorta(m.fecha))}</td>
    <td class="col-fuente">${(m.fuentes ?? [m.fuente]).filter((f) => f?.red && ICONOS[f.red]).map((f) => (f.url
    ? `<a class="fuente" href="${esc(f.url)}" target="_blank" rel="noopener" title="Ver ${esc(nombreDeFuente(f.red))}">${ICONOS[f.red]}</a>`
    : '')).join('')}</td>
  </tr>`;
  }).join('')}</tbody>
</table></div>
${filas.some(porConfirmarPorGemini) ? NOTA_POR_CONFIRMAR : ''}
${mandos.abajo}</div></div>`;
  };
  return { ofrecerRevisar, bloqueSinPersona, tablaCronologica };
}

