// Piezas de interfaz comunes del PC virtual: iconos propios, cinta, menús, cuadros de diálogo y control de archivos.
const V = new URL(import.meta.url).search;
const { esc } = await import(`./pc-ops.js${V}`);
const ST = await import(`./pc-state.js${V}`);
export { esc };
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const bars = (a) => a.map(([x, w], i) => `<path d="M${x} ${6 + i * 4}h${w}"/>`).join('');
export const IC = Object.fromEntries(Object.entries({
  paste: '<rect x="5" y="4" width="14" height="17" rx="1.5"/><path d="M9 4V2.5h6V4"/><rect class="f" x="9" y="9" width="10" height="12"/>', cut: '<circle cx="7" cy="18" r="2.6"/><circle cx="17" cy="18" r="2.6"/><path d="M8.5 16 16 3M15.500 16 8 3"/>', copy: '<rect x="8" y="7" width="11" height="14"/><path d="M5 17V3h10"/>', brush: '<path d="M14 3v7h-4V3zM7 10h10v4H7zM9 14v6m3-6v7m3-7v6"/>',
  fill: '<path d="m5 13 7-8 7 7-7 7z"/><path class="a" d="M4 21h16"/>', border: '<rect x="4" y="4" width="16" height="16"/><path d="M4 12h16M12 4v16"/>', merge: '<rect x="3" y="5" width="18" height="14"/><path d="M6 12h4m8 0h-4M9 10l2 2-2 2m6-4-2 2 2 2"/>', wrap: '<path d="M4 5h16M4 11h13a3 3 0 0 1 0 6h-4m2-2-2 2 2 2M4 17h5"/>',
  al: bars([[4, 16], [4, 9], [4, 16], [4, 9]]), ac: bars([[4, 16], [7, 10], [4, 16], [7, 10]]), ar: bars([[4, 16], [11, 9], [4, 16], [11, 9]]), aj: bars([[4, 16], [4, 16], [4, 16], [4, 16]]), vt: '<path d="M4 4h16M8 8h8M8 12h8"/>', vm: '<path d="M4 5h16M8 10h8M8 14h8M4 19h16"/>', vb: '<path d="M8 12h8M8 16h8M4 20h16"/>',
  sum: '<path d="M18 5H7l6 7-6 7h11"/>', down: '<rect x="5" y="3" width="14" height="18"/><path d="M12 7v9m-3-3 3 3 3-3"/>', az: '<path d="M7 4v16m-3-3 3 3 3-3"/><path d="M14 10l3-7 3 7m-5-2h4M14 14h6l-6 6h6"/>', za: '<path d="M7 4v16m-3-3 3 3 3-3"/><path d="M14 4h6l-6 6h6M14 21l3-7 3 7m-5-2h4"/>', filter: '<path d="M4 5h16l-6 8v6l-4-2v-4z"/>', unfilter: '<path d="M4 5h12l-5 7v5l-3-1.500V12zM15 14l6 6m0-6-6 6"/>',
  table: '<rect x="3" y="4" width="18" height="16"/><path class="a" d="M3 6.500h18"/><path d="M3 10h18M3 15h18M9 10v10m6-10v10"/>', pivot: '<rect x="3" y="4" width="18" height="16"/><path d="M3 9h18M9 4v16"/><path class="a" d="M13 16h5v-4m-2 1.500 2-1.500 1.500 2"/>', chart: '<path d="M4 20h17"/><path class="a" d="M7 20v-8m5 8V5m5 15v-6"/>', bar: '<path d="M4 3v18"/><path class="a" d="M4 7h9M4 12h15M4 17h7"/>', line: '<path d="M4 3v17h17"/><path class="a" d="m6 15 5-6 4 4 5-8"/>', pie: '<circle cx="12" cy="12" r="9"/><path d="M12 12V3m0 9 7.500 5"/>',
  cf: '<rect x="3" y="4" width="18" height="16"/><path d="M3 9h18M3 14h18M10 4v16"/><path class="r" d="M12 6.500h7m-7 5h4"/>', tstyle: '<rect x="3" y="4" width="18" height="16"/><path class="a" d="M3 6h18"/><path d="M3 9h18M3 14h18M10 9v11"/>', insc: '<rect x="3" y="4" width="18" height="16"/><path d="M3 12h18M12 4v16"/><path class="a" d="M16 8h3m-1.500-1.500v3"/>', delc: '<rect x="3" y="4" width="18" height="16"/><path d="M3 12h18M12 4v16"/><path class="r" d="m15 6 4 4m0-4-4 4"/>', format: '<rect x="3" y="4" width="18" height="16"/><path d="M8 4v16M3 9h18"/><path class="a" d="M11 14h7m-2-2 2 2-2 2"/>', find: '<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>', eraser: '<path d="m4 15 9-10 7 6-8 9H8zM9 10l7 6"/>',
  valid: '<rect x="3" y="5" width="18" height="6"/><path d="m16 7 1.500 2L19 7"/><path class="a" d="m6 17 3 3 6-6"/>', page: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/>', land: '<path d="M3 7h13l5 4v8H3z"/><path d="M16 7v4h5"/>', fit: '<path d="M4 3h16v18H4z"/><path class="a" d="M8 12h8m-6-2-2 2 2 2m4-4 2 2-2 2"/>', freeze: '<rect x="3" y="4" width="18" height="16"/><path class="a" d="M3 9h18M9 4v16"/><path d="M3 14h18M15 4v16"/>', grid: '<path d="M3 4h18v16H3zM3 9h18M3 14h18M9 4v16m6-16v16"/>', fx: '<text x="3" y="18" class="t">fx</text>', zoom: '<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6M7.500 10h5M10 7.500v5"/>',
  undo: '<path d="M8 5 3 10l5 5"/><path d="M3 10h10a5 5 0 0 1 0 10h-3"/>', redo: '<path d="m16 5 5 5-5 5"/><path d="M21 10H11a5 5 0 0 0 0 10h3"/>', save: '<path d="M4 4h13l3 3v13H4z"/><path d="M8 4v5h7V4M8 20v-7h8v7"/>', newf: '<path d="M6 3h9l4 4v14H6z"/><path class="a" d="M12 11v6m-3-3h6"/>', open: '<path d="M3 6h7l2 2h8v3M3 6v13h15l3-8H7l-4 8"/>', print: '<path d="M7 9V3h10v6M7 17H4V9h16v8h-3"/><rect x="7" y="14" width="10" height="7"/>', dl: '<path d="M12 3v12m-5-5 5 5 5-5M4 20h16"/>', pdf: '<path d="M6 3h9l4 4v14H6z"/><path class="r" d="M9 16h6M9 12h6"/>', close: '<path d="m6 6 12 12M18 6 6 18"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.5"/>',
  slide: '<rect x="3" y="7" width="15" height="12"/><path d="M6 11h9m-9 4h6"/><path class="a" d="M19 3v6m-3-3h6"/>', layout: '<rect x="3" y="5" width="18" height="14"/><path d="M6 9h12M6 12h5v4H6zM13 12h5v4h-5z"/>', reset: '<path d="M5 8a8 8 0 1 1-1 5M5 3v5h5"/>', bul: '<path d="M9 6h11M9 12h11M9 18h11"/><path class="d" d="M4 6h.1M4 12h.1M4 18h.1"/>', numl: '<path d="M10 6h10M10 12h10M10 18h10"/><text x="2" y="9" class="s">1</text><text x="2" y="15" class="s">2</text><text x="2" y="21" class="s">3</text>', lvp: '<path d="M4 5h16M12 10h8M12 15h8M4 20h16"/><path class="a" d="m5 9.500 3 3-3 3"/>', lvm: '<path d="M4 5h16M12 10h8M12 15h8M4 20h16"/><path class="a" d="m8 9.500-3 3 3 3"/>',
  img: '<rect x="3" y="5" width="18" height="14"/><circle cx="8.500" cy="10" r="1.500"/><path class="a" d="m4 18 6-5 3 2 4-4 4 4"/>', shape: '<rect x="3" y="9" width="11" height="11"/><circle cx="15" cy="9" r="6"/>', tbox: '<rect x="3" y="5" width="18" height="14"/><path d="M8 9h8m-4 0v7"/>', num: '<rect x="4" y="4" width="16" height="16"/><path d="M9 8l-1 8m6-8-1 8M7 11h9M6.500 14h9"/>', front: '<rect x="8" y="8" width="12" height="12"/><rect class="f" x="4" y="4" width="11" height="11"/>', back: '<rect class="f" x="8" y="8" width="12" height="12"/><path d="M15 6V4H4v11h2"/>', all: '<rect x="3" y="4" width="8" height="7"/><rect x="13" y="4" width="8" height="7"/><rect x="3" y="14" width="8" height="7"/><rect x="13" y="14" width="8" height="7"/>', play: '<path d="M3 4h18M5 4v11h14V4M12 15v5m-4 0h8"/><path class="a" d="m10 7 5 2.500-5 2.500z"/>', playc: '<rect x="3" y="5" width="18" height="14"/><path class="a" d="m10 9 5 3-5 3z"/>', presenter: '<rect x="3" y="4" width="12" height="9"/><circle cx="18" cy="11" r="2.500"/><path d="M13 21c0-4 2-6 5-6s4 2 4 6"/>', notes: '<path d="M4 4h16v16H4zM7 13h10M7 16h7"/><path class="a" d="M4 10h16"/>', normal: '<rect x="3" y="5" width="18" height="14"/><path d="M8 5v14"/>', abc: '<text x="2" y="12" class="s">ABC</text><path class="a" d="m8 17 3 3 7-7"/>', hide: '<rect x="3" y="6" width="18" height="12"/><path class="r" d="M4 20 20 4"/>', rowp: '<rect x="3" y="12" width="18" height="8"/><path d="M9 12v8m6-8v8"/><path class="a" d="M12 2v7M8.500 5.500h7"/>', colp: '<rect x="12" y="3" width="8" height="18"/><path d="M12 9h8m-8 6h8"/><path class="a" d="M2 12h7M5.500 8.500v7"/>', del: '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>', anim: '<path class="a" d="m12 3 2.600 6 6.400.500-4.900 4.200 1.500 6.300L12 16.600 6.400 20l1.500-6.300L3 9.500 9.400 9z"/>', fulls: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', refresh: '<path d="M20 11a8 8 0 1 0-2 6M20 5v6h-6"/>',
}).map(([k, d]) => [k, svg(d)]));

// ---------- iconos de menús al estilo Office (dibujos propios) ----------
// Bordi: cuadrícula punteada gris + el borde activo en negro grueso, como en Excel.
const BD = (m) => {
  const dot = 'fill="none" stroke="#9aa3ab" stroke-width="1" stroke-dasharray="1.2 1.8"', bold = (w) => `fill="none" stroke="#1f1f1f" stroke-width="${w}" stroke-linecap="square"`;
  const grid = `<path ${dot} d="M4 4h16v16H4zM12 4v16M4 12h16"/>`, O = 'M4 4h16v16H4z';
  const on = { b: ['M4 20h16'], t: ['M4 4h16'], l: ['M4 4v16'], r: ['M20 4v16'], outer: [O], all: [O + 'M12 4v16M4 12h16'], outerThick: [O, 3.6], bThick: ['M4 19h16', 3.6], bDouble: ['M4 17.500h16M4 20.500h16', 1.600], tb: ['M4 4h16M4 20h16'], tbThick: ['M4 4.500h16M4 19.500h16', 3.4], tbDouble: ['M4 3h16M4 5.500h16M4 18.500h16M4 21h16', 1.400] }[m];
  return svg(grid + (on ? `<path ${bold(on[1] ?? 2.4)} d="${on[0]}"/>` : ''));
};
export const BORDER_IC = Object.fromEntries(['b', 't', 'l', 'r', 'none', 'all', 'outer', 'outerThick', 'bThick', 'bDouble', 'tb', 'tbThick', 'tbDouble'].map((m) => [m, BD(m)]));
const MORE = {
  rename: '<path d="m4 20 1-5L16 4l4 4L9 19zM14 6l4 4"/>', rowh: '<rect x="12" y="3" width="8" height="18"/><path d="M12 9h8M12 15h8M6 4v16m-2.500-3L6 20l2.500-3M3.500 7 6 4l2.500 3"/>', colw: '<rect x="3" y="12" width="18" height="8"/><path d="M9 12v8m6-8v8M4 6h16M7 3.500 4 6l3 2.500M17 3.500 20 6l-3 2.500"/>',
  rowi: '<rect x="3" y="4" width="18" height="16"/><path d="M3 12h18"/><path class="a" d="M12 7v3m-1.500-1.500h3"/>', coli: '<rect x="3" y="4" width="18" height="16"/><path d="M12 4v16"/><path class="a" d="M16.500 10v4m-2-2h4"/>', sheetp: '<path d="M4 6h8l2 3h6v11H4z"/><path class="a" d="M12 12v5m-2.500-2.500h5"/>',
  fdown: '<rect x="4" y="3" width="16" height="6"/><rect x="4" y="15" width="16" height="6" class="f"/><path d="M12 9v5m-2-2 2 2 2-2"/>', fup: '<rect x="4" y="15" width="16" height="6"/><rect x="4" y="3" width="16" height="6" class="f"/><path d="M12 15v-5m-2 2 2-2 2 2"/>', fright: '<rect x="3" y="4" width="6" height="16"/><rect x="15" y="4" width="6" height="16" class="f"/><path d="M9 12h5m-2-2 2 2-2 2"/>', fleft: '<rect x="15" y="4" width="6" height="16"/><rect x="3" y="4" width="6" height="16" class="f"/><path d="M15 12h-5m2-2-2 2 2 2"/>',
  clearf: '<path d="m4 15 9-10 7 6-8 9H8z"/><path class="a" d="M3 21h8"/>', clearc: '<rect x="4" y="5" width="16" height="14"/><path class="r" d="m8 9 8 6m0-6-8 6"/>', avg: '<path d="M5 18 9 6l3 9 3-9 4 12"/><path class="a" d="M4 12h16"/>', cnt: '<path d="M9 5 7 19m8-14-2 14M5 9h14M4 15h14"/>', mx: '<path d="M6 19V8m12 11V8M6 8l6 6 6-6"/><path class="a" d="M4 4h16"/>', mn: '<path d="M6 5v11m12-11v11M6 16l6-6 6 6"/><path class="a" d="M4 20h16"/>',
  more: '<circle cx="12" cy="12" r="9"/><path class="a" d="M8 12h8M12 8v8"/>', pastev: '<rect x="5" y="4" width="14" height="17" rx="1.500"/><path d="M9 4V2.500h6V4"/><text x="7.500" y="17" class="s" style="font-size:6px">123</text>', pastef: '<rect x="5" y="4" width="14" height="17" rx="1.500"/><path d="M9 4V2.500h6V4"/><path class="a" d="M8 11h8M8 15h8"/>', trans: '<rect x="3" y="3" width="8" height="12"/><rect x="13" y="13" width="8" height="8" class="f"/><path class="a" d="M14 8h5v3m-2-1.500 2 1.500 2-1.500"/>',
  up: '<path d="M12 20V5m-5 5 5-5 5 5"/>', dn: '<path d="M12 4v15m-5-5 5 5 5-5"/>', lft: '<path d="M20 12H5m5-5-5 5 5 5"/>', rgt: '<path d="M4 12h15m-5-5 5 5-5 5"/>', port: '<rect x="6" y="3" width="12" height="18"/>', land: '<rect x="3" y="6" width="18" height="12"/>', hrow: '<rect x="3" y="4" width="18" height="16"/><path class="r" d="M3 10h18M3 14h18"/>', goto: '<path d="M4 12h12m-4-4 4 4-4 4"/><rect x="18" y="5" width="3" height="14" class="f"/>', repl: '<circle cx="9" cy="9" r="5"/><path d="m13 13 4 4M15 4h5v5m-2-1.500L20 9l1.500-2"/>',
  aTop: '<path d="M4 4h16"/><rect x="7" y="8" width="10" height="9" class="f"/>', aMid: '<path d="M4 12h16" class="a"/><rect x="7" y="6" width="10" height="12" class="f"/>', aBot: '<path d="M4 20h16"/><rect x="7" y="7" width="10" height="9" class="f"/>', aL: '<path d="M4 4v16"/><rect x="8" y="7" width="10" height="10" class="f"/>', aC: '<path class="a" d="M12 3v18"/><rect x="6" y="7" width="12" height="10" class="f"/>', aR: '<path d="M20 4v16"/><rect x="6" y="7" width="10" height="10" class="f"/>',
  del: '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 11v6m4-6v6"/>', hid: '<path d="M3 12s3.500-6 9-6 9 6 9 6-3.500 6-9 6-9-6-9-6z"/><path class="r" d="M4 20 20 4"/>', show: '<path d="M3 12s3.500-6 9-6 9 6 9 6-3.500 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.500"/>', next: '<path d="M7 4v16l11-8z"/>', prev: '<path d="M17 4v16L6 12z"/>', stop: '<rect x="5" y="5" width="14" height="14"/>', dup: '<rect x="8" y="7" width="11" height="14"/><path d="M5 17V3h10"/>',
  txt: '<path d="M5 6h14M12 6v13M9 19h6"/>', gt: '<path d="m7 6 10 6-10 6"/>', lt: '<path d="m17 6-10 6 10 6"/>', eq: '<path d="M5 9h14M5 15h14"/>', bw: '<path d="M6 5v14m12-14v14M6 12h12"/>',
};
Object.assign(IC, Object.fromEntries(Object.entries(MORE).map(([k, d]) => [`m_${k}`, svg(d)])));
// Icono automático por texto de la voz (si el menú no pone uno propio): como en Office, casi todas las voces llevan dibujo.
const AUTO = [
  [/^Bordo inferiore$/, BORDER_IC.b], [/^Bordo superiore$/, BORDER_IC.t], [/^Bordo sinistro$/, BORDER_IC.l], [/^Bordo destro$/, BORDER_IC.r], [/^Nessun bordo$/, BORDER_IC.none], [/^Tutti i bordi$/, BORDER_IC.all], [/^Bordo esterno$/, BORDER_IC.outer], [/^Bordo esterno spesso$/, BORDER_IC.outerThick], [/^Bordo inferiore doppio$/, BORDER_IC.bDouble], [/^Bordo inferiore spesso$/, BORDER_IC.bThick], [/^Bordo superiore e inferiore$/, BORDER_IC.tb], [/^Bordo superiore e inferiore spesso$/, BORDER_IC.tbThick], [/^Bordo superiore e inferiore doppio$/, BORDER_IC.tbDouble],
  [/^Altezza righe|^Adatta altezza/, IC.m_rowh], [/^Larghezza colonne|^Adatta larghezza/, IC.m_colw], [/^Rinomina/, IC.m_rename], [/^Formato celle/, IC.format], [/^Inserisci righe foglio|^Riga intera$|^Inserisci righe/, IC.m_rowi], [/^Inserisci colonne foglio|^Colonna intera$|^Inserisci colonne/, IC.m_coli], [/^Inserisci foglio|^Inserisci\.\.\.$/, IC.m_sheetp],
  [/^Elimina righe|^Elimina colonne|^Elimina tabella|^Elimina foglio|^Elimina$/, IC.m_del], [/^Nascondi/, IC.m_hid], [/^Scopri/, IC.m_show], [/^In basso$/, IC.m_fdown], [/^In alto$/, IC.m_fup], [/^A destra$/, IC.m_fright], [/^A sinistra$/, IC.m_fleft],
  [/^Cancella tutto/, IC.eraser], [/^Cancella formati/, IC.m_clearf], [/^Cancella contenuto/, IC.m_clearc], [/^Cancella regole/, IC.eraser], [/^Media$/, IC.m_avg], [/^Conta numeri$/, IC.m_cnt], [/^Max$/, IC.m_mx], [/^Min$/, IC.m_mn], [/^Altre funzioni|^Inserisci funzione/, IC.fx],
  [/^Valori$|^Incolla valori/, IC.m_pastev], [/^Formattazione$/, IC.m_pastef], [/^Trasponi/, IC.m_trans], [/^Sostituisci/, IC.m_repl], [/^Vai a/, IC.m_goto], [/^Trova/, IC.find], [/^Ordinamento personalizzato/, IC.az],
  [/^Verticale$/, IC.m_port], [/^Orizzontale$/, IC.m_land], [/^Blocca|^Sblocca/, IC.freeze], [/^Aggiorna/, IC.reset], [/^Mostra elenco|^Nascondi elenco/, IC.pivot], [/^Sposta a sinistra|^Sposta in Colonne/, IC.m_lft], [/^Sposta a destra/, IC.m_rgt], [/^Sposta in Righe|^Sposta su/, IC.m_up], [/^Sposta in Valori|^Sposta giù/, IC.m_dn], [/^Crea una copia|^Duplica/, IC.copy],
  [/^Maggiore di/, IC.m_gt], [/^Minore di/, IC.m_lt], [/^Tra\.\.\./, IC.m_bw], [/^Uguale a/, IC.m_eq], [/^Testo contenente/, IC.m_txt], [/^Seleziona da elenco/, IC.valid],
  [/^Allinea a sinistra/, IC.m_aL], [/^Allinea al centro orizz/, IC.m_aC], [/^Allinea a destra/, IC.m_aR], [/^Allinea in alto/, IC.m_aTop], [/^Allinea al centro vert/, IC.m_aMid], [/^Allinea in basso/, IC.m_aBot],
  [/^Successiva/, IC.m_next], [/^Precedente/, IC.m_prev], [/^Termina presentazione/, IC.m_stop], [/^Mostra visualizzazione relatore/, IC.presenter], [/^Nuova diapositiva/, IC.slide], [/^Duplica diapositiva/, IC.copy], [/^Mantieni solo testo|^Immagine$/, IC.img], [/^Usa |^Mantieni formattazione|^Usa stili/, IC.paste], [/^Questo dispositivo|^Immagini online/, IC.img], [/^Apri$/, IC.open], [/^Svuota cestino/, IC.m_del], [/^Ripristina/, IC.undo], [/^Scarica/, IC.dl],
];
export const autoIc = (label) => AUTO.find(([re]) => re.test(label))?.[1] ?? '';

// ---------- iconos del escritorio (dibujos propios) ----------
const big = (d) => `<svg viewBox="0 0 48 48" aria-hidden="true">${d}</svg>`;
const sheetDoc = '<path d="M11 3h19l9 9v33H11z" fill="#fff" stroke="#a9b3b8"/><path d="M30 3v9h9" fill="#e6ebee" stroke="#a9b3b8"/>';
const letter = (c, t, x, y, s) => `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="3" fill="${c}"/><text x="${x + s / 2}" y="${y + s * 0.76}" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-weight="700" font-size="${s * 0.74}" fill="#fff">${t}</text>`;
export const APP = { xlsx: { name: 'Excel', color: '#107c41' }, pptx: { name: 'PowerPoint', color: '#c43e1c' } };
export const ICONS = {
  xlsx: big(`${sheetDoc}<path d="M20 20h14M20 26h14M20 32h14M27 17v18" stroke="#6bbf8e" stroke-width="2"/>${letter('#107c41', 'X', 4, 18, 19)}`),
  pptx: big(`${sheetDoc}<circle cx="28" cy="26" r="8.500" fill="#f3c0ae"/><path d="M28 26v-8.500a8.500 8.500 0 0 1 8.500 8.500z" fill="#d35230"/>${letter('#c43e1c', 'P', 4, 18, 19)}`),
  pdf: big(`${sheetDoc}<path d="M17 38h18M17 42h12" stroke="#c9d0d3" stroke-width="2"/><rect x="5" y="19" width="28" height="14" rx="2" fill="#d13438"/><text x="19" y="30" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-weight="700" font-size="11" fill="#fff">PDF</text>`),
  png: big('<rect x="5" y="9" width="38" height="30" rx="3" fill="#fff" stroke="#a9b3b8"/><rect x="8" y="12" width="32" height="24" fill="#bfe3fb"/><circle cx="16" cy="19" r="3" fill="#ffd45e"/><path d="m8 36 11-12 7 7 5-5 9 10z" fill="#4aa564"/>'),
  none: big(sheetDoc),
  folder: big('<path d="M4 11a3 3 0 0 1 3-3h11l5 5h18a3 3 0 0 1 3 3v4H4z" fill="#e0a02b"/><rect x="4" y="16" width="40" height="25" rx="3" fill="#ffd35c"/><path d="M4 36h40v2a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="#f3bd3d"/>'),
  bin: big('<path d="M12 13h24l-3 30H15z" fill="#e9f1f6" fill-opacity=".92" stroke="#7f95a3" stroke-width="1.500"/><path d="M10 12.500h28" stroke="#7f95a3" stroke-width="3" stroke-linecap="round"/><path d="m24 21 4 6h-8zm-6 9 3 6h-4zm12 0-3 6h4z" fill="#2f86c9"/>'),
  binFull: big('<path d="m14 12 4-8 7 5 5-6 5 9z" fill="#fff" stroke="#9aa9b3"/><path d="M12 13h24l-3 30H15z" fill="#e9f1f6" fill-opacity=".95" stroke="#7f95a3" stroke-width="1.500"/><path d="M10 12.500h28" stroke="#7f95a3" stroke-width="3" stroke-linecap="round"/><path d="m24 21 4 6h-8zm-6 9 3 6h-4zm12 0-3 6h4z" fill="#2f86c9"/>'),
  appXlsx: big(`<rect x="12" y="5" width="33" height="38" rx="4" fill="#21a366"/><path d="M12 9a4 4 0 0 1 4-4h12v13H12z" fill="#33c481"/><path d="M28 18h17v13H28z" fill="#107c41"/><path d="M12 31h16v12H16a4 4 0 0 1-4-4z" fill="#185c37"/>${letter('#107c41', 'X', 3, 13, 22)}`),
  appPptx: big(`<circle cx="27" cy="24" r="19" fill="#ed6c47"/><path d="M27 5a19 19 0 0 1 19 19H27z" fill="#ff8f6b"/><path d="M8 24h38a19 19 0 0 1-38 0z" fill="#d35230"/>${letter('#c43e1c', 'P', 3, 13, 22)}`),
};
export const winLogo = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 2h9.500v9.500H2zM12.500 2H22v9.500h-9.500zM2 12.500h9.500V22H2zM12.500 12.500H22V22h-9.500z"/></svg>';
/** Fondo de escritorio propio: ondas de luz azul con el logo de cuatro cuadros en el centro. */
export const wallpaper = () => `<svg class="wall" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="wb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#cfe6fb"/><stop offset=".45" stop-color="#7db8ee"/><stop offset="1" stop-color="#1b62c4"/></linearGradient><linearGradient id="w1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5fb2ff"/><stop offset="1" stop-color="#0a49b8"/></linearGradient><linearGradient id="w2" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd0ff"/><stop offset="1" stop-color="#0d5fd6"/></linearGradient><linearGradient id="wl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eaf7ff"/><stop offset="1" stop-color="#8fd3ff"/></linearGradient><radialGradient id="wg"><stop offset="0" stop-color="#ffffff" stop-opacity=".55"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient></defs><rect width="1600" height="900" fill="url(#wb)"/><g opacity=".85"><path d="M430 960C300 700 520 610 640 480S700 170 930 120s360 180 250 330-90 210 40 300 60 260-160 270z" fill="url(#w1)" opacity=".55"/><path d="M560 980C450 760 640 660 720 540s20-300 190-350 260 160 180 280-70 190 20 280 20 240-140 250z" fill="url(#w2)" opacity=".6"/><path d="M700 960c-90-170 50-260 90-360s-10-240 110-270 170 120 110 210-40 150 20 220 0 190-90 200z" fill="url(#w1)" opacity=".7"/></g><circle cx="800" cy="430" r="360" fill="url(#wg)"/><g fill="url(#wl)" transform="translate(690 320)"><path d="M0 0h105v105H0zM115 0h105v105H115zM0 115h105v105H0zM115 115h105v105H115z"/></g></svg>`;

// ---------- cinta de opciones ----------
// Grupo: { n: nombre, items: [...] } o { n, rows: [[...],[...]] }. Elemento: [id, etiqueta, icono, opciones]
// opciones: big (icono grande), txt (icono + texto), drop (abre menú), dis (no disponible), split
function item([id, label, ic, opt = '', extra], state) {
  const has = (k) => opt.split(' ').includes(k), s = state(id) ?? {}, dis = has('dis') || s.dis;
  if (has('html')) return typeof extra === 'function' ? extra(s) : extra ?? '';
  const tip = `${label}${typeof extra === 'string' ? ` (${extra})` : ''}${has('dis') ? ' – non disponibile nel laboratorio' : ''}`;
  return `<button type="button" class="rb ${has('big') ? 'big' : has('txt') ? 'txt' : 'sm'}${s.on ? ' on' : ''}" data-rb="${esc(id)}" title="${esc(tip)}" aria-label="${esc(tip)}"${s.on !== undefined ? ` aria-pressed="${Boolean(s.on)}"` : ''}${dis ? ' aria-disabled="true"' : ''} tabindex="-1"><span class="ic">${ic}</span>${has('big') || has('txt') ? `<span class="lb">${esc(label)}${has('drop') ? '<i class="ch"></i>' : ''}</span>` : has('drop') ? '<i class="ch"></i>' : ''}</button>`;
}
export const ribbon = (groups, state = () => ({})) => `<div class="ribbon" role="toolbar" aria-label="Barra multifunzione">${groups.map((g) => `<div class="rg"><div class="ri${g.rows ? ' rows' : ''}">${g.rows ? g.rows.map((r) => `<div class="rr">${r.map((i) => item(i, state)).join('')}</div>`).join('') : g.items.map((i) => item(i, state)).join('')}</div><div class="rn">${esc(g.n)}</div></div>`).join('')}</div>`;
/** Si la cinta no entra, flechas a los lados (como Office) en vez de una barra de desplazamiento que tapa los nombres de los grupos. */
export function ribbonNav(box) {
  const bar = () => box.querySelector('.ribbon');
  const paint = () => {
    const r = bar(); if (!r) return;
    for (const [d, cls, label, on] of [[-1, 'l', 'Scorri a sinistra', r.scrollLeft > 2], [1, 'r', 'Scorri a destra', r.scrollLeft + r.clientWidth < r.scrollWidth - 2]]) {
      let b = box.querySelector(`.rsc.${cls}`);
      if (!b) { b = Object.assign(document.createElement('button'), { type: 'button', className: `rsc ${cls}`, tabIndex: -1, innerHTML: `<svg viewBox="0 0 10 16" aria-hidden="true"><path d="${d < 0 ? 'M7 3 2 8l5 5' : 'M3 3l5 5-5 5'}" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>` }); b.setAttribute('aria-label', label); b.dataset.rsc = d; box.append(b); }
      b.hidden = !on;
    }
  };
  box.addEventListener('mousedown', (e) => { if (e.target.closest('.rsc')) e.preventDefault(); });
  box.addEventListener('click', (e) => { const b = e.target.closest('.rsc'); if (b) { e.stopPropagation(); const r = bar(); r.scrollBy({ left: b.dataset.rsc * r.clientWidth * 0.6, behavior: 'smooth' }); } });
  box.addEventListener('wheel', (e) => { const r = bar(); if (e.ctrlKey || !r || r.scrollWidth <= r.clientWidth || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return; e.preventDefault(); r.scrollLeft += e.deltaY; }, { passive: false });
  box.addEventListener('scroll', paint, true);
  new ResizeObserver(paint).observe(box); new MutationObserver((m) => { if (m.some((x) => [...x.addedNodes].some((n) => n.classList?.contains('ribbon')))) paint(); }).observe(box, { childList: true });
}
export const tx = (t, cls = '') => `<b class="tx ${cls}">${t}</b>`;
export const PALETTE = ['#ffffff', '#000000', '#e7e6e6', '#44546a', '#4472c4', '#ed7d31', '#a5a5a5', '#ffc000', '#5b9bd5', '#70ad47', '#f2f2f2', '#7f7f7f', '#d0cece', '#d6dce4', '#d9e1f2', '#fce4d6', '#ededed', '#fff2cc', '#ddebf7', '#e2efda', '#bfbfbf', '#404040', '#757171', '#8497b0', '#8ea9db', '#f4b084', '#c9c9c9', '#ffd966', '#9bc2e6', '#a9d08e'];
export const STANDARD = ['#c00000', '#ff0000', '#ffc000', '#ffff00', '#92d050', '#00b050', '#00b0f0', '#0070c0', '#002060', '#7030a0'];
export const paletteHtml = (none) => `<div class="pal"><button type="button" class="pal-none" data-c="">${esc(none)}</button><p>Colori tema</p><div class="sw">${PALETTE.map((c) => `<button type="button" data-c="${c}" style="background:${c}" aria-label="Colore ${c}"></button>`).join('')}</div><p>Colori standard</p><div class="sw">${STANDARD.map((c) => `<button type="button" data-c="${c}" style="background:${c}" aria-label="Colore ${c}"></button>`).join('')}</div></div>`;

// ---------- capas: menús, emergentes y diálogos ----------
export function createLayers(desk) {
  const layer = desk.querySelector('.layers'); let pop = null;
  const closePop = () => { if (pop) { const p = pop; pop = null; p.el.remove(); p.onClose?.(); } };
  const place = (el, x, y, alt) => { const d = desk.getBoundingClientRect(), r = el.getBoundingClientRect(); let l = x, t = y; if (l + r.width > d.width - 4) l = Math.max(4, d.width - r.width - 4); if (t + r.height > d.height - 4) t = Math.max(4, (alt ?? y) - r.height); el.style.left = `${l}px`; el.style.top = `${t}px`; };
  const at = (a) => { const d = desk.getBoundingClientRect(); if (a instanceof Element) { const r = a.getBoundingClientRect(); return [r.left - d.left, r.bottom - d.top + 2, r.top - d.top - 2]; } return [a.x - d.left, a.y - d.top]; };
  /** Emergente con HTML propio. onPick(elemento, evento) → devolver false para no cerrarlo. */
  const popup = (anchor, html, onPick, { cls = '', onClose } = {}) => {
    if (pop && pop.anchor === anchor && anchor instanceof Element) { closePop(); return null; }
    closePop(); const el = document.createElement('div'); el.className = `popup ${cls}`; el.innerHTML = html; layer.append(el); place(el, ...at(anchor));
    pop = { el, anchor, onClose };
    el.addEventListener('mousedown', (e) => { if (!e.target.closest('input,select,textarea')) e.preventDefault(); });
    el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && b.getAttribute('aria-disabled') !== 'true') { if (onPick?.(b, e) !== false && pop?.el === el) closePop(); } });
    el.addEventListener('contextmenu', (e) => e.preventDefault()); return el;
  };
  /** Menú: [{ label, ic, key, act, dis, on, sub }] o '-' */
  const menu = (anchor, items, opt = {}) => {
    const flat = [], html = (list) => list.map((m) => { if (m === '-') return '<hr>'; if (m.head) return `<p class="mh">${esc(m.head)}</p>`; const i = flat.push(m) - 1; return `<div class="mi"><button type="button" role="menuitem" data-m="${i}"${m.dis ? ' aria-disabled="true"' : ''}><span class="ic">${m.on ? '✓' : m.ic ?? autoIc(m.label)}</span><span class="ml">${esc(m.label)}</span>${m.key ? `<kbd>${esc(m.key)}</kbd>` : ''}${m.sub ? '<i class="arr">›</i>' : ''}</button>${m.sub ? `<div class="msub">${html(m.sub)}</div>` : ''}</div>`; }).join('');
    const el = popup(anchor, `<div role="menu">${html(items)}</div>`, (b) => { const m = flat[Number(b.dataset.m)]; if (!m) return false; if (m.sub) { const w = b.closest('.mi'); el.querySelectorAll('.mi.openm').forEach((x) => x !== w && !x.contains(w) && x.classList.remove('openm')); w.classList.toggle('openm'); place(el, parseFloat(el.style.left), parseFloat(el.style.top), desk.clientHeight - 4); return false; } closePop(); m.act?.(); return true; }, { cls: `ctx ${opt.cls ?? ''}` });
    if (!el) return null; const d = desk.getBoundingClientRect(); if (el.getBoundingClientRect().right + 230 > d.right) el.classList.add('subl');
    return el;
  };
  document.addEventListener('pointerdown', (e) => { if (pop && !pop.el.contains(e.target) && !(pop.anchor instanceof Element && pop.anchor.contains(e.target))) closePop(); }, true);

  const stack = [];
  /** Diálogo modal. buttons: [[id, etiqueta, 'primary'?]]. check(id, el) puede devolver false para dejarlo abierto. Resuelve con el id (o lo que devuelva check). */
  const dialog = ({ title, body, buttons = [['ok', 'OK', 'primary'], ['cancel', 'Annulla']], init, check, cls = '', cancel = 'cancel' }) => new Promise((ok) => {
    closePop(); const prev = document.activeElement, el = document.createElement('div'); el.className = 'modal';
    el.innerHTML = `<form class="dlg ${cls}" role="dialog" aria-modal="true" aria-label="${esc(title)}" autocomplete="off"><div class="dlg-t"><span>${esc(title)}</span><button type="button" data-b="${cancel}" aria-label="Chiudi" tabindex="-1">✕</button></div><div class="dlg-b">${body}</div><div class="dlg-f">${buttons.map(([id, l, p]) => `<button type="${p ? 'submit' : 'button'}" data-b="${esc(id)}" class="${p ? 'pri' : ''}">${esc(l)}</button>`).join('')}</div></form>`;
    layer.append(el); const dlg = el.firstElementChild;
    const finish = (id) => { let v = id; if (check && id !== cancel) { const c = check(id, dlg); if (c === false) return; if (c !== undefined) v = c; } stack.splice(stack.indexOf(entry), 1); el.remove(); if (prev?.isConnected) prev.focus({ preventScroll: true }); ok(v); };
    const entry = { el, finish, cancel }; stack.push(entry);
    dlg.addEventListener('submit', (e) => { e.preventDefault(); finish(buttons.find((b) => b[2])?.[0] ?? 'ok'); });
    dlg.addEventListener('click', (e) => { const b = e.target.closest('[data-b]'); if (b && b.type !== 'submit') finish(b.dataset.b); });
    dlg.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); finish(cancel); } if (e.key === 'Tab') { const f = [...dlg.querySelectorAll('button,input,select,textarea')].filter((x) => !x.disabled && x.tabIndex >= 0), i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f.at(e.shiftKey ? -1 : 0)?.focus(); } } });
    let dr = null; const bar = dlg.querySelector('.dlg-t'); bar.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const m = /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(dlg.style.transform); dr = { x: e.clientX - (m ? +m[1] : 0), y: e.clientY - (m ? +m[2] : 0) }; bar.setPointerCapture(e.pointerId); });
    bar.addEventListener('pointermove', (e) => { if (dr) dlg.style.transform = `translate(${e.clientX - dr.x}px, ${e.clientY - dr.y}px)`; }); bar.addEventListener('pointerup', () => { dr = null; });
    init?.(dlg, finish); (dlg.querySelector('[autofocus]') ?? dlg.querySelector('.dlg-f .pri') ?? dlg.querySelector('button')).focus({ preventScroll: true }); dlg.querySelector('input[autofocus]')?.select?.();
  });
  const msg = (title, text, buttons = [['ok', 'OK', 'primary']], icon = '!') => dialog({ title, cls: 'msg', body: `<div class="msg-i ${icon === 'x' ? 'err' : icon === '?' ? 'ask' : icon === 'i' ? 'inf' : ''}" aria-hidden="true">${icon === 'x' ? '✕' : icon}</div><p>${esc(text).replace(/\n/g, '<br>')}</p>`, buttons, cancel: buttons.some((b) => b[0] === 'cancel') ? 'cancel' : buttons.at(-1)[0] });
  return { popup, menu, closePop, dialog, msg, isOpen: () => stack.length > 0, hasPop: () => Boolean(pop), top: () => stack.at(-1), popEl: () => pop?.el };
}

// ---------- archivo abierto en un programa: cambios, guardar, cerrar ----------
export function fileControl(win, host, kind) {
  const { st, ui } = host, node = () => st.nodes[win.node], app = APP[kind];
  let doc = node().draft ?? ST.clone(node().data);
  const ctl = {
    get doc() { return doc; }, set doc(v) { doc = v; },
    dirty: () => Boolean(node()?.draft), isNew: () => node()?.parent === 'tmp',
    name: () => { const n = node(); if (!n) return ''; const e = ST.extOf(n.name); return n.parent === 'tmp' ? n.name : e ? n.name.slice(0, -e.length - 1) : n.name; },
    changed() { const n = node(); if (!n) return; n.draft = doc; host.persist(); win.app?.retitle?.(); },
    async save() {
      const n = node(); if (!n) return false; win.app?.flush?.();
      if (n.parent === 'tmp') return ctl.saveAs();
      n.data = ST.clone(doc); delete n.draft; n.at = Date.now(); host.persist(true); win.app?.retitle?.(); host.refreshIcons(); return true;
    },
    async saveAs() {
      win.app?.flush?.(); const n = node(), ext = kind, label = kind === 'xlsx' ? 'Cartella di lavoro di Excel (*.xlsx)' : 'Presentazione di PowerPoint (*.pptx)';
      const base = n.parent === 'tmp' && kind === 'pptx' && win.app?.suggest?.() ? win.app.suggest() : ctl.name(), files = ST.children(st, null);
      let target = null;
      const r = await ui.dialog({ title: 'Salva con nome', cls: 'saveas', cancel: 'cancel', buttons: [['save', 'Salva', 'primary'], ['cancel', 'Annulla']], body: `<div class="sa-path"><span class="ic">${ICONS.folder}</span><b>Desktop</b></div><div class="sa-list" role="list">${files.filter((f) => f.k === kind).map((f) => `<button type="button" tabindex="-1" data-pick="${esc(f.name)}"><span class="ic">${ICONS[f.k]}</span>${esc(f.name)}</button>`).join('') || '<p>Nessun elemento corrisponde ai criteri di ricerca.</p>'}</div><label>Nome file:<input name="n" value="${esc(base)}" maxlength="80" autofocus spellcheck="false"></label><label>Salva come:<select name="t"><option>${esc(label)}</option></select></label><p class="dlg-err" role="alert"></p>`,
        init: (el) => el.querySelector('.sa-list').addEventListener('click', (e) => { const b = e.target.closest('[data-pick]'); if (b) el.elements.n.value = b.dataset.pick; }),
        check: (id, el) => { let t = el.elements.n.value.trim(); const er = ST.checkName(t); if (er) { el.querySelector('.dlg-err').textContent = er; el.elements.n.focus(); return false; } if (ST.extOf(t) !== ext) t += `.${ext}`; target = t; return 'save'; } });
      if (r !== 'save') return false;
      const clash = ST.sameName(st, null, target, n.parent === null ? n.id : undefined);
      if (clash) {
        if (host.isOpen(clash.id)) { await ui.msg(`Microsoft ${app.name}`, `Impossibile salvare: il file «${clash.name}» è già aperto. Scegli un altro nome oppure chiudi il file.`, undefined, 'x'); return false; }
        const y = await ui.msg('Conferma salvataggio con nome', `${clash.name} esiste già.\nSostituirlo?`, [['yes', 'Sì', 'primary'], ['cancel', 'No']], '!'); if (y !== 'yes') return ctl.saveAs();
        if (clash.k === 'folder') return false;
      }
      if (n.parent === 'tmp') { if (clash) { clash.data = ST.clone(doc); clash.at = Date.now(); delete clash.draft; delete st.nodes[n.id]; win.node = clash.id; } else { n.parent = null; n.name = target; n.data = ST.clone(doc); delete n.draft; n.at = Date.now(); } }
      else if (n.parent === null && n.name.toLowerCase() === target.toLowerCase()) return ctl.save();
      else { delete n.draft; const m = clash ?? ST.addNode(st, { k: kind, name: target }); m.data = ST.clone(doc); m.at = Date.now(); delete m.draft; win.node = m.id; }
      host.syncWins(); host.persist(true); win.app?.retitle?.(); host.refreshIcons(); return true;
    },
    async canClose() {
      win.app?.flush?.(); const n = node(); if (!n) return true;
      if (n.draft) {
        host.activate(win);
        const r = await ui.msg(`Microsoft ${app.name}`, `Salvare le modifiche apportate a «${n.name}»?`, [['save', 'Salva', 'primary'], ['no', 'Non salvare'], ['cancel', 'Annulla']], '!');
        if (r === 'cancel') return false;
        if (r === 'save') { if (!(await ctl.save())) return false; } else delete n.draft;
      }
      const m = node(); if (m?.parent === 'tmp') delete st.nodes[m.id];
      host.persist(true); return true;
    },
    /** Menú File a pantalla completa, común a los dos programas. */
    backstage(page = 'info') {
      const old = win.body.querySelector('.backstage'); old?.remove(); const n = node(), el = document.createElement('div'); el.className = 'backstage'; el.tabIndex = -1;
      const recent = Object.values(st.nodes).filter((x) => x.k === kind && !['tmp', 'bin'].includes(x.parent));
      const nav = [['new', 'Nuovo'], ['open', 'Apri'], ['info', 'Informazioni'], ['save', 'Salva'], ['saveas', 'Salva con nome'], ['print', 'Stampa'], ['export', 'Esporta'], ['close', 'Chiudi']];
      const P = {
        info: () => `<h2>Informazioni</h2><h3>${esc(n.name)}</h3><p>${n.parent === 'tmp' ? 'Non ancora salvato' : n.parent ? `Desktop › ${esc(st.nodes[n.parent]?.name ?? '')}` : 'Desktop'}</p><dl><dt>Tipo</dt><dd>${esc(ST.KIND_NAME[kind])}</dd><dt>Ultima modifica</dt><dd>${new Date(n.at).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })}</dd><dt>Stato</dt><dd>${n.draft ? 'Ci sono modifiche non salvate' : n.parent === 'tmp' ? 'Nuovo' : 'Salvato'}</dd></dl>`,
        new: () => `<h2>Nuovo</h2><button type="button" class="bs-card" data-bs="blank"><span class="bs-thumb ${kind}"></span>${kind === 'xlsx' ? 'Cartella di lavoro vuota' : 'Presentazione vuota'}</button>`,
        open: () => `<h2>Apri</h2><p>File sul desktop</p>${recent.map((x) => `<button type="button" class="bs-file" data-open="${esc(x.id)}"><span class="ic">${ICONS[kind]}</span><span>${esc(x.name)}<small>${x.parent ? `Desktop › ${esc(st.nodes[x.parent]?.name ?? '')}` : 'Desktop'}</small></span></button>`).join('')}`,
        print: () => `<h2>Stampa</h2><div class="bs-print"><div class="bs-opts">${win.app.printOptions?.() ?? ''}<button type="button" class="bs-act" data-bs="print">${IC.print}Stampa</button><p>Nel laboratorio non c’è una stampante: puoi creare il PDF da Esporta.</p></div><div class="bs-prev">${host.pagesHtml(win.app.pages())}</div></div>`,
        export: () => `<h2>Esporta</h2><div class="bs-ex"><div><h3>Crea documento PDF/XPS</h3><ul><li>Mantiene layout, formattazione, caratteri e immagini</li><li>Il contenuto non si modifica facilmente</li><li>Si apre ovunque, anche senza ${app.name}</li></ul><button type="button" class="bs-act" data-bs="pdf">${IC.pdf}Crea PDF/XPS</button></div><div class="bs-dl"><h3>Scarica sul tuo computer vero</h3><p>Il file .${kind} si apre con il vero ${app.name}.</p><button type="button" class="bs-act" data-bs="dl">${IC.dl}Scarica il file</button></div></div>`,
      };
      el.innerHTML = `<nav><button type="button" class="bs-back" data-bs="back" aria-label="Torna al documento">←</button>${nav.map(([id, l]) => `<button type="button" data-pg="${id}" class="${id === page ? 'on' : ''}">${l}</button>`).join('')}</nav><section>${(P[page] ?? P.info)()}</section>`;
      const close = () => { el.remove(); win.app.focus(); };
      el.addEventListener('click', async (e) => {
        const pg = e.target.closest('[data-pg]')?.dataset.pg, op = e.target.closest('[data-open]')?.dataset.open, bs = e.target.closest('[data-bs]')?.dataset.bs;
        if (pg === 'save') { close(); ctl.save(); } else if (pg === 'saveas') { close(); ctl.saveAs(); } else if (pg === 'close') { close(); host.closeWin(win); } else if (pg) ctl.backstage(pg);
        if (op) { close(); host.open(op); }
        if (bs === 'back') close(); if (bs === 'blank') { close(); host.newDoc(kind); } if (bs === 'dl') host.download(node().id); if (bs === 'pdf') { close(); ctl.exportPdf(); }
        if (bs === 'print') ui.msg('Stampa', 'In questo laboratorio non è installata nessuna stampante.\nPer inviare il documento usa File › Esporta › Crea documento PDF/XPS.', undefined, 'i');
      });
      el.addEventListener('change', (e) => { if (win.app.setPrint?.(e.target)) ctl.backstage('print'); });
      win.body.append(el); el.focus({ preventScroll: true });
    },
    async exportPdf() {
      win.app.flush?.(); let name = null;
      const r = await ui.dialog({ title: 'Pubblica come file PDF o XPS', cls: 'saveas', buttons: [['save', 'Pubblica', 'primary'], ['cancel', 'Annulla']], body: `<div class="sa-path"><span class="ic">${ICONS.folder}</span><b>Desktop</b></div><label>Nome file:<input name="n" value="${esc(ctl.name())}" maxlength="80" autofocus spellcheck="false"></label><label>Salva come:<select><option>PDF (*.pdf)</option></select></label><label class="ck"><input type="checkbox" name="o" checked> Apri file dopo la pubblicazione</label><p class="dlg-err" role="alert"></p>`, check: (id, el) => { let t = el.elements.n.value.trim(); const er = ST.checkName(t); if (er) { el.querySelector('.dlg-err').textContent = er; return false; } if (ST.extOf(t) !== 'pdf') t += '.pdf'; name = t; return el.elements.o.checked ? 'open' : 'save'; } });
      if (r === 'cancel') return;
      const clash = ST.sameName(st, null, name); if (clash) { if (clash.k !== 'pdf') name = ST.freeName(st, null, name); else if ((await ui.msg('Conferma salvataggio con nome', `${name} esiste già.\nSostituirlo?`, [['yes', 'Sì', 'primary'], ['cancel', 'No']])) !== 'yes') return ctl.exportPdf(); else { host.forceClose(clash.id); delete st.nodes[clash.id]; } }
      const f = ST.addNode(st, { k: 'pdf', name, data: { src: win.node, pages: win.app.pages() } }); host.persist(true); host.refreshIcons(); if (r === 'open') host.open(f.id);
    },
  };
  return ctl;
}

/** Cabecera de la ventana de Office: logo de la aplicación y «Salvataggio automatico» (solo para archivos en OneDrive: aquí siempre apagado). */
export const titleLead = (kind) => `<span class="tb-ap" aria-hidden="true">${kind === 'xlsx' ? 'X' : 'P'}</span><span class="tb-as" role="switch" aria-checked="false" aria-disabled="true" title="Il salvataggio automatico è disponibile solo per i file salvati su OneDrive. Qui usa Salva (Ctrl+S)."><span>Salvataggio automatico</span><i></i></span>`;
