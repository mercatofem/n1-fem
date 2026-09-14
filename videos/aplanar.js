// Convierte un vídeo HLS en fMP4 (init + trozos .m4s, como los de FAB TV) en un MP4 NORMAL, sin recodificar.
//
// Por qué: pegar init + trozos da un MP4 fragmentado. Se ve, pero la cabecera dice duración 0: no deja
// avanzar bien y los editores lo rechazan. En el PC lo arregla ffmpeg (`-c copy -movflags +faststart`);
// en el navegador no hay ffmpeg, así que aquí se hace a mano lo mismo que hace él al reempaquetar:
//   · los datos de cada trozo (las muestras de imagen y sonido) se escriben seguidos en un único `mdat`;
//   · de cada `moof/traf/trun` se apuntan duración, tamaño, si es fotograma clave y dónde cae en el fichero;
//   · al final se escribe un `moov` con las tablas completas (stts, ctts, stsc, stsz, co64, stss).
// El `moov` va al FINAL (no hay sitio delante sin saber el tamaño): es un MP4 válido y los reproductores y
// editores lo abren igual; solo no sirve para empezar a verlo por internet antes de bajarlo entero.
//
// Sin dependencias y sin DOM: lo usa la página y lo prueba Node contra ffmpeg con los mismos trozos.

const CONTENEDORES = new Set(['moov', 'trak', 'mdia', 'minf', 'stbl', 'edts']);
const txt = (b, p) => String.fromCharCode(b[p], b[p + 1], b[p + 2], b[p + 3]);
const vista = (b) => new DataView(b.buffer, b.byteOffset, b.byteLength);

function* cajas(b, ini = 0, fin = b.length) {
  const dv = vista(b);
  for (let p = ini; p + 8 <= fin;) {
    let tam = dv.getUint32(p), cab = 8;
    if (tam === 1) { tam = Number(dv.getBigUint64(p + 8)); cab = 16; } else if (tam === 0) tam = fin - p;
    if (tam < cab || p + tam > fin) throw new Error(`caja ${txt(b, p + 4)} rota en ${p}`);
    yield { tipo: txt(b, p + 4), ini: p, dat: p + cab, fin: p + tam };
    p += tam;
  }
}

// Árbol editable del moov: { tipo, hijos } o { tipo, cuerpo } (cuerpo = todo menos la cabecera de 8 bytes).
function arbol(b, ini, fin) {
  return [...cajas(b, ini, fin)].map((c) => (CONTENEDORES.has(c.tipo)
    ? { tipo: c.tipo, hijos: arbol(b, c.dat, c.fin) }
    : { tipo: c.tipo, cuerpo: b.slice(c.dat, c.fin) }));
}
function serializar(n) {
  const cuerpo = n.hijos ? unir(n.hijos.map(serializar)) : n.cuerpo;
  const out = new Uint8Array(8 + cuerpo.length);
  vista(out).setUint32(0, out.length);
  for (let i = 0; i < 4; i++) out[4 + i] = n.tipo.charCodeAt(i);
  out.set(cuerpo, 8);
  return out;
}
function unir(partes) {
  const out = new Uint8Array(partes.reduce((s, p) => s + p.length, 0));
  let o = 0; for (const p of partes) { out.set(p, o); o += p.length; }
  return out;
}
const hijo = (n, tipo) => n.hijos.find((h) => h.tipo === tipo);

// Caja «full» (versión + flags) a partir de una lista de enteros [bytes, valor].
function completa(tipo, version, flags, campos) {
  const tam = 4 + campos.reduce((s, [n]) => s + n, 0);
  const c = new Uint8Array(tam), dv = vista(c);
  dv.setUint32(0, (version << 24) | flags);
  let o = 4;
  for (const [n, v] of campos) {
    if (n === 8) dv.setBigUint64(o, BigInt(v)); else if (n === 4) dv.setUint32(o, v >>> 0); else if (n === 2) dv.setUint16(o, v);
    o += n;
  }
  return { tipo, cuerpo: c };
}

// Lee/escribe los campos de tiempo de mvhd / tkhd / mdhd según su versión.
function tiempos(cuerpo, tipo) {
  const dv = vista(cuerpo), v1 = cuerpo[0] === 1;
  if (tipo === 'tkhd') return { id: dv.getUint32(v1 ? 20 : 12), offDur: v1 ? 28 : 20, v1 };
  return { escala: dv.getUint32(v1 ? 20 : 12), offDur: v1 ? 24 : 16, v1 };
}
function ponerDuracion(cuerpo, tipo, dur) {
  const t = tiempos(cuerpo, tipo), dv = vista(cuerpo);
  if (t.v1) dv.setBigUint64(t.offDur, BigInt(Math.round(dur)));
  else if (dur > 0xffffffff) throw new Error(`${tipo}: duración demasiado larga para la versión 0`);
  else dv.setUint32(t.offDur, Math.round(dur));
}

const FLAG_NO_CLAVE = 0x10000;

export class Aplanador {
  /** @param {Uint8Array} init — el init.mp4 (ftyp + moov con mvex) */
  constructor(init) {
    const moov = [...cajas(init)].find((c) => c.tipo === 'moov');
    if (!moov) throw new Error('el init no tiene moov');
    this.moov = { tipo: 'moov', hijos: arbol(init, moov.dat, moov.fin) };
    const trex = new Map();
    const mvex = hijo(this.moov, 'mvex');
    if (mvex) for (const c of cajas(mvex.cuerpo)) {
      if (c.tipo !== 'trex') continue;
      const dv = vista(mvex.cuerpo);
      trex.set(dv.getUint32(c.dat + 4), { dur: dv.getUint32(c.dat + 12), tam: dv.getUint32(c.dat + 16), flags: dv.getUint32(c.dat + 20) });
    }
    this.pistas = new Map();
    for (const trak of this.moov.hijos.filter((h) => h.tipo === 'trak')) {
      const { id } = tiempos(hijo(trak, 'tkhd').cuerpo, 'tkhd');
      const mdia = hijo(trak, 'mdia');
      const { escala } = tiempos(hijo(mdia, 'mdhd').cuerpo, 'mdhd');
      const hdlr = hijo(mdia, 'hdlr').cuerpo;
      this.pistas.set(id, {
        id, trak, escala, tipo: txt(hdlr, 8), defecto: trex.get(id) ?? { dur: 0, tam: 0, flags: 0 },
        durs: [], tams: [], cts: [], claves: [], hayCts: false, trozos: [], // trozos: [offset, nMuestras]
        inicio: null, siguiente: null, desfase: 0, alinearA: null, huecos: 0,
      });
    }
    this.FTYP = serializar({ tipo: 'ftyp', cuerpo: unir([...['isom', '\0\0\x02\0', 'isom', 'iso2', 'avc1', 'mp41'].map((s) => Uint8Array.from(s, (c) => c.charCodeAt(0)))]) });
    this.pos = this.FTYP.length + 16; // ftyp + cabecera larga de mdat
    this.datos = 0;
  }

  /** Bytes del principio del fichero: ftyp + cabecera del mdat (su tamaño se corrige en `cerrar`). */
  cabecera() {
    const c = new Uint8Array(this.FTYP.length + 16);
    c.set(this.FTYP);
    const dv = vista(c);
    dv.setUint32(this.FTYP.length, 1);
    c.set([109, 100, 97, 116], this.FTYP.length + 4); // 'mdat'
    return c;
  }

  /** Emisión cortada: lo siguiente puede venir con otro reloj. Se pega detrás de lo que ya hay, sin perder la sincronía. */
  corte() {
    const fin = Math.max(...[...this.pistas.values()].filter((p) => p.siguiente != null).map((p) => p.siguiente / p.escala));
    if (Number.isFinite(fin)) for (const p of this.pistas.values()) p.alinearA = fin;
  }

  /**
   * Un trozo .m4s. Devuelve los bytes que hay que AÑADIR al fichero, en orden.
   * @param {Uint8Array} b
   * @returns {Uint8Array[]}
   */
  trozo(b) {
    const salida = [];
    for (const moof of cajas(b)) {
      if (moof.tipo !== 'moof') continue;
      for (const traf of cajas(b, moof.dat, moof.fin)) {
        if (traf.tipo !== 'traf') continue;
        salida.push(...this.#traf(b, moof, traf));
      }
    }
    return salida;
  }

  #traf(b, moof, traf) {
    const dv = vista(b);
    let pista = null, base = moof.ini, dDur, dTam, dFlags, dts = null;
    const salida = [];
    let fin = null; // fin de los datos del trun anterior (para trun sin data_offset)
    for (const c of cajas(b, traf.dat, traf.fin)) {
      if (c.tipo === 'tfhd') {
        const f = dv.getUint32(c.dat) & 0xffffff;
        pista = this.pistas.get(dv.getUint32(c.dat + 4));
        if (!pista) return [];
        let o = c.dat + 8;
        // Lee 4 bytes y avanza: los campos opcionales van seguidos, cada uno solo si su bit está puesto.
        const u32 = () => { const x = dv.getUint32(o); o += 4; return x; };
        if (f & 0x1) { base = Number(dv.getBigUint64(o)); o += 8; }
        if (f & 0x2) o += 4;
        dDur = f & 0x8 ? u32() : pista.defecto.dur;
        dTam = f & 0x10 ? u32() : pista.defecto.tam;
        dFlags = f & 0x20 ? u32() : pista.defecto.flags;
      } else if (c.tipo === 'tfdt') {
        dts = b[c.dat] === 1 ? Number(dv.getBigUint64(c.dat + 4)) : dv.getUint32(c.dat + 4);
        this.#reloj(pista, dts);
      } else if (c.tipo === 'trun') {
        if (!pista) continue;
        if (dts == null) throw new Error('trun sin tfdt');
        const v = b[c.dat], f = dv.getUint32(c.dat) & 0xffffff, n = dv.getUint32(c.dat + 4);
        let o = c.dat + 8;
        const u32 = () => { const x = dv.getUint32(o); o += 4; return x; };
        const i32 = () => { const x = dv.getInt32(o); o += 4; return x; };
        let datos = fin ?? base;
        if (f & 0x1) { datos = base + dv.getInt32(o); o += 4; }
        let primeras = null;
        if (f & 0x4) { primeras = dv.getUint32(o); o += 4; }
        let total = 0;
        for (let i = 0; i < n; i++) {
          const dur = f & 0x100 ? u32() : dDur;
          const tam = f & 0x200 ? u32() : dTam;
          const fl = f & 0x400 ? u32() : (i === 0 && primeras != null ? primeras : dFlags);
          const cts = f & 0x800 ? (v === 1 ? i32() : u32()) : 0;
          pista.durs.push(dur); pista.tams.push(tam); pista.cts.push(cts);
          if (cts) pista.hayCts = true;
          if (!(fl & FLAG_NO_CLAVE)) pista.claves.push(pista.durs.length);
          pista.siguiente += dur;
          total += tam;
        }
        if (datos < 0 || datos + total > b.length) throw new Error(`datos fuera del trozo (pista ${pista.id})`);
        pista.trozos.push([this.pos, n]);
        salida.push(b.subarray(datos, datos + total));
        this.pos += total; this.datos += total;
        fin = datos + total;
      }
    }
    return salida;
  }

  // Mantiene una línea de tiempo continua por pista: hueco → se alarga la muestra anterior; reloj que vuelve
  // atrás o corte → se pega detrás. Sin esto, un trozo perdido desincroniza imagen y sonido.
  #reloj(p, dts) {
    if (p.inicio == null) { p.inicio = dts; p.siguiente = dts; return; }
    const real = dts + p.desfase;
    // Tras un corte solo se realinea si el reloj vuelve atrás (emisión reiniciada). Si sigue adelante es el
    // mismo reloj: se trata como un hueco normal, que ya conserva la sincronía.
    if (p.alinearA != null && real >= p.siguiente) p.alinearA = null;
    if (p.alinearA != null) {
      const objetivo = Math.round(p.alinearA * p.escala);
      if (p.durs.length && objetivo > p.siguiente) p.durs[p.durs.length - 1] += objetivo - p.siguiente;
      p.siguiente = Math.max(p.siguiente, objetivo);
      p.desfase = p.siguiente - dts; p.alinearA = null; return;
    }
    if (real > p.siguiente) { if (p.durs.length) p.durs[p.durs.length - 1] += real - p.siguiente; p.huecos++; p.siguiente = real; }
    else if (real < p.siguiente) { p.desfase += p.siguiente - real; }
  }

  /** Duración en segundos de la pista más larga. */
  duracion() {
    return Math.max(0, ...[...this.pistas.values()].map((p) => (p.siguiente - (p.inicio ?? 0)) / p.escala || 0));
  }

  /**
   * Cierra: devuelve el moov (a AÑADIR al final) y el parche del tamaño del mdat (a escribir en `parche.pos`).
   */
  cerrar() {
    const mvhd = hijo(this.moov, 'mvhd');
    const escalaPeli = tiempos(mvhd.cuerpo, 'mvhd').escala;
    const usadas = [...this.pistas.values()].filter((p) => p.durs.length);
    if (!usadas.length) throw new Error('no hay muestras');
    const t0 = Math.min(...usadas.map((p) => p.inicio / p.escala));
    let durPeli = 0;
    const traks = [];
    for (const p of usadas) {
      const durMedia = p.durs.reduce((s, d) => s + d, 0);
      const retraso = Math.round((p.inicio / p.escala - t0) * escalaPeli);
      const durPista = Math.round(durMedia / p.escala * escalaPeli) + retraso;
      durPeli = Math.max(durPeli, durPista);
      ponerDuracion(hijo(p.trak, 'tkhd').cuerpo, 'tkhd', durPista);
      const mdia = hijo(p.trak, 'mdia');
      ponerDuracion(hijo(mdia, 'mdhd').cuerpo, 'mdhd', durMedia);
      const stbl = hijo(hijo(mdia, 'minf'), 'stbl');
      stbl.hijos = [hijo(stbl, 'stsd'), ...this.#tablas(p)];
      // Lista de edición: retraso inicial de la pista (sincronía imagen/sonido) y, con B-frames, el primer cts.
      const desdeMedia = p.hayCts ? p.cts[0] : 0;
      const hijos = p.trak.hijos.filter((h) => h.tipo !== 'edts');
      if (retraso > 0 || desdeMedia) {
        const ediciones = [];
        if (retraso > 0) ediciones.push([retraso, -1]);
        ediciones.push([durPista - retraso, desdeMedia]);
        const elst = completa('elst', 1, 0, [[4, ediciones.length], ...ediciones.flatMap(([d, m]) => [[8, d], [8, m < 0 ? 0xffffffffffffffffn : m], [2, 1], [2, 0]])]);
        hijos.splice(1, 0, { tipo: 'edts', hijos: [elst] });
      }
      p.trak.hijos = hijos;
      traks.push(p.trak);
    }
    ponerDuracion(mvhd.cuerpo, 'mvhd', durPeli);
    const moov = { tipo: 'moov', hijos: this.moov.hijos.filter((h) => h.tipo !== 'mvex' && (h.tipo !== 'trak' || traks.includes(h))) };
    const parche = new Uint8Array(8);
    vista(parche).setBigUint64(0, BigInt(16 + this.datos));
    return { moov: serializar(moov), parche: { pos: this.FTYP.length + 8, bytes: parche }, tamano: this.pos };
  }

  #tablas(p) {
    const rle = (vals) => { const r = []; for (const v of vals) { const u = r[r.length - 1]; if (u && u[1] === v) u[0]++; else r.push([1, v]); } return r; };
    const stts = rle(p.durs);
    const out = [completa('stts', 0, 0, [[4, stts.length], ...stts.flatMap(([n, d]) => [[4, n], [4, d]])])];
    if (p.hayCts) {
      const ctts = rle(p.cts);
      out.push(completa('ctts', p.cts.some((c) => c < 0) ? 1 : 0, 0, [[4, ctts.length], ...ctts.flatMap(([n, c]) => [[4, n], [4, c]])]));
    }
    const stsc = [];
    p.trozos.forEach(([, n], i) => { if (!stsc.length || stsc[stsc.length - 1][1] !== n) stsc.push([i + 1, n]); });
    out.push(completa('stsc', 0, 0, [[4, stsc.length], ...stsc.flatMap(([c, n]) => [[4, c], [4, n], [4, 1]])]));
    const igual = p.tams.every((t) => t === p.tams[0]);
    out.push(completa('stsz', 0, 0, [[4, igual ? p.tams[0] : 0], [4, p.tams.length], ...(igual ? [] : p.tams.map((t) => [4, t]))]));
    out.push(completa('co64', 0, 0, [[4, p.trozos.length], ...p.trozos.map(([o]) => [8, o])]));
    if (p.claves.length < p.durs.length) out.push(completa('stss', 0, 0, [[4, p.claves.length], ...p.claves.map((k) => [4, k])]));
    return out;
  }
}

// ── La lista HLS ────────────────────────────────────────────────────────────

/**
 * Lee el index.m3u8 en grupos por EXT-X-MAP. Devuelve { grupos: [{init, trozos:[url], fecha}], cerrada, cifrada }.
 */
export function leerLista(texto) {
  const grupos = []; let g = null, fecha = null;
  for (const l of texto.split(/\r?\n/)) {
    const map = l.match(/^#EXT-X-MAP:URI="([^"]+)"/);
    if (map) { g = { init: map[1], trozos: [], fecha: null }; grupos.push(g); continue; }
    const pdt = l.match(/^#EXT-X-PROGRAM-DATE-TIME:(.+)/);
    if (pdt) { fecha = pdt[1]; continue; }
    if (g && l && !l.startsWith('#')) { g.trozos.push(l.trim()); g.fecha ??= fecha; }
  }
  return { grupos, cerrada: /#EXT-X-ENDLIST/.test(texto), cifrada: /#EXT-X-(SESSION-)?KEY/.test(texto) };
}

/**
 * Qué se baja: los grupos con el MISMO init que el grupo más largo (el partido), en su orden. Los de otro init
 * (la cortinilla del principio) se dejan fuera. Igual que bajar.mjs en el PC, pero una emisión cortada en
 * varios grupos con el mismo init se une entera, que es lo que allí hace ffmpeg.
 */
export function elegirGrupos(grupos) {
  const mayor = grupos.reduce((a, b) => (b.trozos.length > (a?.trozos.length ?? -1) ? b : a), null);
  if (!mayor?.trozos.length) return [];
  return grupos.filter((g) => g.init === mayor.init && g.trozos.length);
}
