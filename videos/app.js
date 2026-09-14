// Página de descarga de partidos de FAB TV. Todo pasa en el navegador de quien la usa: no hay servidor.
// Ficha y vídeo salen de los mismos servicios públicos que usa la web de FAB TV (sin sesión ni DRM);
// los trozos se escriben directos al disco (File System Access) y `aplanar.js` deja un MP4 normal.
// `?v=ac87a58dbe`: build-sitio.mjs lo cambia por la huella del contenido. GitHub Pages sirve con max-age=600 y un
// navegador mezcló el HTML nuevo con el app.js viejo (30-11-26: botón apagado en Firefox).
import { Aplanador, leerLista, elegirGrupos } from './aplanar.js?v=ac87a58dbe';

const API = 'https://api.livearenasports.com/broadcast/';
const CDN = (id) => `https://lasbroadcastsprod-standard.b-cdn.net/broadcasts/${id}/pgm/index.m3u8`;
const A_LA_VEZ = 6;          // trozos pidiéndose a la vez por partido
const VENTANA = 30;          // trozos como mucho por delante del que toca escribir (memoria acotada)
const MB_POR_TROZO = 0.9;    // medido en FAB TV (2 s a ~3,6 Mb/s)
const params = new URLSearchParams(location.search);
const LIMITE = +params.get('limite') || 0;   // solo pruebas: corta a N trozos
// Dos maneras de escribir al disco (30-11-26):
//  · 'dialogo' (Chrome/Edge): «Guardar como» y se escribe directo en el fichero elegido.
//  · 'almacen' (Firefox y el resto): se escribe en el almacén privado de la web (OPFS) y al terminar se pasa a
//    Descargas como una descarga normal; la copia temporal se borra después. Ocupa el doble mientras dura.
// `?opfs` fuerza 'almacen' también en Chrome (pruebas).
const ALMACEN_OK = 'storage' in navigator && 'getDirectory' in navigator.storage && 'createWritable' in (globalThis.FileSystemFileHandle?.prototype ?? {});
const MODO = !params.has('opfs') && 'showSaveFilePicker' in window ? 'dialogo' : ALMACEN_OK ? 'almacen' : null;
const DIAS_COPIA = 1;                        // copias temporales olvidadas: se borran al abrir la página

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const gb = (b) => (b / 1e9).toLocaleString('es-ES', { maximumFractionDigits: 2, minimumFractionDigits: 2 }) + ' GB';
const mins = (s) => `${Math.floor(s / 3600) ? Math.floor(s / 3600) + ' h ' : ''}${Math.round((s % 3600) / 60)} min`;
const hhmm = (s) => { s = Math.max(0, Math.round(s)); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s`; };
const idDe = (t) => t.match(/[0-9a-f]{24}/i)?.[0]?.toLowerCase() ?? null;
const puede = MODO != null;

// ── Consultar un partido ────────────────────────────────────────────────────

async function consultar(id) {
  const [ficha, lista] = await Promise.all([
    fetch(API + id, { headers: { 'site-id': 'ES_FABBSKT' } }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    fetch(CDN(id)).then(async (r) => ({ estado: r.status, texto: r.ok ? await r.text() : '' })).catch(() => ({ estado: 0, texto: '' })),
  ]);
  if (lista.estado !== 200) {
    const alta = new Date(parseInt(id.slice(0, 8), 16) * 1000);
    const vieja = alta < new Date('2026-07-01');
    throw new Error(lista.estado === 0 ? 'No se pudo conectar con FAB TV. Comprueba la conexión.'
      : vieja ? 'Es un partido de una temporada anterior: FAB TV los tiene tras su pasarela de pago y no se pueden bajar.'
        : 'Este partido no tiene vídeo (o todavía no se ha emitido).');
  }
  const l = leerLista(lista.texto);
  if (l.cifrada) throw new Error('El vídeo de este partido viene cifrado: no se descarga.');
  const grupos = elegirGrupos(l.grupos);
  if (!grupos.length) throw new Error('La lista del partido no tiene trozos de vídeo.');
  const total = l.grupos.reduce((s, g) => s + g.trozos.length, 0);
  let trozos = grupos.flatMap((g, gi) => g.trozos.map((t, i) => ({ url: new URL(t, CDN(id)).href, corte: gi > 0 && i === 0 })));
  if (LIMITE) trozos = trozos.slice(0, LIMITE);
  const local = ficha?.homeTeam?.name?.trim(), visitante = ficha?.awayTeam?.name?.trim();
  const cuando = ficha?.streamStart || ficha?.start || grupos[0].fecha;
  const dia = cuando ? new Date(cuando).toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' }) : 'sin-fecha';
  const cat = ficha?.competition?.playerLevel?.name?.trim();
  const nombre = (local && visitante ? [dia, cat ? `${cat} ·` : '', `${local} vs ${visitante}`].filter(Boolean).join(' ') : `FABTV-${dia}-${id}`)
    .replace(/[<>:"/\\|?*]/g, '-') + '.mp4';
  return {
    id, nombre, local, visitante, cat, cuando, competicion: ficha?.competition?.name, marcador: ficha?.score,
    trozos, init: new URL(grupos[0].init, CDN(id)).href, enDirecto: !l.cerrada,
    tramos: grupos.length, cortada: grupos.reduce((m, g) => Math.max(m, g.trozos.length), 0) < 0.7 * total,
  };
}

// ── Bajar un partido ────────────────────────────────────────────────────────

const trabajos = [];

async function pedir(url, señal, intentos = 6) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { signal: señal });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return new Uint8Array(await r.arrayBuffer());
    } catch (e) {
      if (señal.aborted || i >= intentos) throw e;
      await new Promise((s) => setTimeout(s, 1000 * i));
    }
  }
}

async function destino(nombre, bytes) {
  if (MODO === 'dialogo') {
    const manejador = await window.showSaveFilePicker({ suggestedName: nombre, types: [{ description: 'Vídeo MP4', accept: { 'video/mp4': ['.mp4'] } }] });
    return { manejador, nombre: manejador.name };
  }
  // Almacén privado: antes de empezar, que quepa (si no, se pide guardarlo de forma persistente, que da más cupo).
  const libre = async () => { const e = await navigator.storage.estimate(); return (e.quota ?? Infinity) - (e.usage ?? 0); };
  if (await libre() < bytes * 1.05 && !(await navigator.storage.persist?.().catch(() => false) && await libre() >= bytes * 1.05)) {
    throw new Error(`No hay sitio para guardarlo: hacen falta unos ${gb(bytes)} libres (el doble mientras se pasa a Descargas).`);
  }
  const dir = await navigator.storage.getDirectory();
  let unico = nombre;
  for (let n = 2; await dir.getFileHandle(unico).then(() => true, () => false); n++) unico = nombre.replace(/\.mp4$/, ` (${n}).mp4`);
  return { manejador: await dir.getFileHandle(unico, { create: true }), nombre: unico, dir };
}

// Pasa la copia del almacén a Descargas (descarga normal del navegador).
function aDescargas(t) {
  const a = Object.assign(document.createElement('a'), { href: t.url, download: t.nombre });
  document.body.append(a); a.click(); a.remove();
}
async function borrarCopia(t) {
  if (t.url) URL.revokeObjectURL(t.url);
  t.url = null; t.copiaBorrada = true;
  await t.dir?.removeEntry(t.nombre).catch(() => {});
  pintar();
}
// Copias temporales que se quedaron (pestaña cerrada a mitad, o sin borrar): fuera si llevan más de un día.
async function limpiarAlmacen() {
  if (!ALMACEN_OK) return;
  try {
    const dir = await navigator.storage.getDirectory();
    for await (const [n, h] of dir.entries()) {
      if (h.kind !== 'file') continue;
      const f = await h.getFile();
      if (Date.now() - f.lastModified > DIAS_COPIA * 864e5) await dir.removeEntry(n);
    }
  } catch { /* sin almacén: nada que limpiar */ }
}

async function bajar(p) {
  const { manejador, nombre, dir } = await destino(p.nombre, p.trozos.length * MB_POR_TROZO * 1e6);
  const t = { p, nombre, dir, estado: 'bajando', fase: 'Empezando…', hechos: 0, total: p.trozos.length, bytes: 0, inicio: Date.now(), ctrl: new AbortController(), error: '' };
  trabajos.unshift(t); pintar();
  let escritor = null, bloqueo = null;
  try {
    bloqueo = await navigator.wakeLock?.request('screen').catch(() => null);
    escritor = await manejador.createWritable();
    const a = new Aplanador(await pedir(p.init, t.ctrl.signal));
    let pos = 0;
    const escribir = async (b) => { await escritor.write({ type: 'write', position: pos, data: b }); pos += b.length; };
    await escribir(a.cabecera());
    t.fase = 'Bajando';
    // Se piden varios a la vez pero se escriben en orden: el fichero se va llenando de principio a fin.
    const listos = new Map(); let siguiente = 0, aviso = null;
    const avisar = () => { aviso?.(); aviso = null; };
    const obreros = Array.from({ length: A_LA_VEZ }, async () => {
      for (;;) {
        const i = siguiente++;
        if (i >= p.trozos.length) return;
        while (i - t.hechos > VENTANA && !t.ctrl.signal.aborted) await new Promise((s) => setTimeout(s, 200));
        listos.set(i, await pedir(p.trozos[i].url, t.ctrl.signal));
        avisar();
      }
    });
    const fallo = Promise.all(obreros).catch((e) => { t.ctrl.abort(); throw e; });
    fallo.catch(() => {}); // se relanza abajo; esto solo evita el aviso de promesa sin atender
    for (let i = 0; i < p.trozos.length; i++) {
      while (!listos.has(i)) {
        if (t.ctrl.signal.aborted) { await fallo; throw new DOMException('cancelado', 'AbortError'); }
        await new Promise((s) => { aviso = s; setTimeout(s, 500); });
      }
      const b = listos.get(i); listos.delete(i);
      if (p.trozos[i].corte) a.corte();
      for (const parte of a.trozo(b)) await escribir(parte);
      t.hechos = i + 1; t.bytes = pos;
    }
    t.fase = 'Cerrando el MP4…';
    const { moov, parche } = a.cerrar();
    await escribir(moov);
    await escritor.write({ type: 'write', position: parche.pos, data: parche.bytes });
    t.fase = 'Guardando en el disco…'; pintar();
    await escritor.close();
    t.estado = 'hecho'; t.duracion = a.duracion(); t.fin = Date.now();
    if (t.dir) { t.url = URL.createObjectURL(await manejador.getFile()); aDescargas(t); }
  } catch (e) {
    t.fin = Date.now();
    if (t.ctrl.signal.aborted && t.estado === 'cancelado') t.fase = 'Cancelado: el fichero a medias se ha descartado.';
    else { t.estado = 'error'; t.error = e.name === 'AbortError' ? 'Se cortó la descarga.' : `No se pudo bajar: ${e.message}`; }
    await escritor?.abort().catch(() => {});
    await t.dir?.removeEntry(t.nombre).catch(() => {});
  } finally {
    bloqueo?.release?.().catch(() => {});
    pintar();
  }
}

// ── Página ──────────────────────────────────────────────────────────────────

let consultado = null;

async function alPegar() {
  const id = idDe($('#enlace').value);
  $('#aviso').textContent = ''; $('#ficha').hidden = true; consultado = null;
  if (!id) { if ($('#enlace').value.trim()) $('#aviso').textContent = 'No encuentro el partido en ese enlace. Tiene que ser de fabtv.es/es/game/…'; return; }
  $('#ficha').hidden = false; $('#ficha').innerHTML = '<div class="esqueleto"></div><div class="esqueleto corto"></div>';
  try {
    const p = await consultar(id);
    if (idDe($('#enlace').value) !== id) return;
    consultado = p;
    const fecha = p.cuando ? new Date(p.cuando).toLocaleString('es-ES', { timeZone: 'Europe/Madrid', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '';
    const segs = p.trozos.length * 2;
    $('#ficha').innerHTML = `
      <div class="equipos"><span>${esc(p.local ?? 'Local')}</span><b>${p.marcador && !p.enDirecto ? `${p.marcador.home} – ${p.marcador.away}` : 'vs'}</b><span>${esc(p.visitante ?? 'Visitante')}</span></div>
      <p class="meta">${esc([fecha, p.cat].filter(Boolean).join(' · '))}</p>
      <p class="meta">${mins(segs)} de vídeo · unos ${gb(p.trozos.length * MB_POR_TROZO * 1e6)}</p>
      ${p.enDirecto ? '<p class="nota">Partido en directo o sin cerrar: se baja lo emitido hasta ahora.</p>' : ''}
      ${p.cortada ? `<p class="nota">La emisión se cortó en ${p.tramos} tramos: se unen todos, pero lo que FAB TV no grabó no se puede recuperar.</p>` : ''}
      <div class="fila"><code>${esc(p.nombre)}</code><button id="guardar" ${puede ? '' : 'disabled'}>Guardar como…</button></div>`;
    $('#guardar').onclick = () => { const x = consultado; $('#enlace').value = ''; $('#ficha').hidden = true; consultado = null; bajar(x).catch((e) => { if (e.name !== 'AbortError') $('#aviso').textContent = e.message; }); };
  } catch (e) {
    $('#ficha').hidden = true; $('#aviso').textContent = e.message;
  }
}

function pintar() {
  const activos = trabajos.filter((t) => t.estado === 'bajando').length;
  $('#lista-cab').hidden = !trabajos.length;
  $('#resumen').textContent = activos ? `Bajando ${activos}` : 'Descargas';
  $('#lista').innerHTML = trabajos.map((t, i) => {
    const pct = Math.round((100 * t.hechos) / t.total);
    const seg = ((t.fin ?? Date.now()) - t.inicio) / 1000;
    const vel = t.bytes / Math.max(seg, 1);
    const falta = t.hechos ? (seg / t.hechos) * (t.total - t.hechos) : null;
    const estado = t.estado === 'hecho' ? `Terminado · ${hhmm(seg)}` : t.estado === 'error' ? 'Error' : t.estado === 'cancelado' ? 'Cancelado' : `${pct} %`;
    const det = t.estado === 'bajando'
      ? `${t.fase} · ${t.hechos}/${t.total} trozos · ${gb(t.bytes)} · ${(vel / 1e6).toFixed(1).replace('.', ',')} MB/s${falta != null && t.hechos < t.total ? ` · faltan ${hhmm(falta)}` : ''}`
      : t.estado === 'hecho' ? `${gb(t.bytes)} · ${mins(t.duracion)} · ${!t.dir ? 'guardado donde elegiste'
        : t.copiaBorrada ? 'en tu carpeta de Descargas; copia temporal borrada'
          : 'enviado a tu carpeta de Descargas. Cuando acabe de copiarse, borra la copia temporal para recuperar el espacio'}` : t.fase;
    return `<li class="${t.estado}"><div class="arriba"><span class="titulo">${esc(t.nombre)}</span><span class="estado">${esc(estado)}</span></div>
      <div class="barra"><i style="width:${t.estado === 'hecho' ? 100 : pct}%"></i></div>
      ${det && t.estado !== 'error' ? `<div class="det">${esc(det)}</div>` : ''}${t.error ? `<div class="err">${esc(t.error)}</div>` : ''}
      ${t.estado === 'bajando' ? `<div><button class="sec" data-cancelar="${i}">Cancelar</button></div>` : ''}
      ${t.estado === 'hecho' && t.url ? `<div class="acc"><button class="sec" data-descargar="${i}">Pasar otra vez a Descargas</button><button class="sec" data-borrar="${i}">Borrar copia temporal</button></div>` : ''}</li>`;
  }).join('');
}

$('#lista').onclick = (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const t = trabajos[+(b.dataset.cancelar ?? b.dataset.descargar ?? b.dataset.borrar)]; if (!t) return;
  if (b.dataset.cancelar != null) { t.estado = 'cancelado'; t.ctrl.abort(); pintar(); }
  else if (b.dataset.descargar != null && t.url) aDescargas(t);
  else if (b.dataset.borrar != null) borrarCopia(t);
};
let espera;
$('#enlace').addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(alPegar, 250); });
$('#f').onsubmit = (e) => { e.preventDefault(); clearTimeout(espera); alPegar(); };
addEventListener('beforeunload', (e) => { if (trabajos.some((t) => t.estado === 'bajando')) e.preventDefault(); });
setInterval(() => trabajos.some((t) => t.estado === 'bajando') && pintar(), 1000);
if (!puede) {
  // Qué falta, dicho en la página: si vuelve a pasar, se sabe sin adivinar.
  const falta = !('storage' in navigator) ? 'navigator.storage' : !('getDirectory' in navigator.storage) ? 'storage.getDirectory'
    : !globalThis.FileSystemFileHandle ? 'FileSystemFileHandle' : 'createWritable';
  $('#sin-soporte').hidden = false;
  $('#sin-soporte').append(` (falta: ${falta})`);
}
limpiarAlmacen();
if (params.get('id')) { $('#enlace').value = params.get('id'); alPegar(); }
