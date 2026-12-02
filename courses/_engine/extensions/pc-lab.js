// Extensión «pc-lab»: laboratorio «PC virtuale». Escritorio estilo Windows + ventana muy parecida a Excel.
// Todo simulado en el navegador (nada toca el ordenador real, funciona sin el Worker). Reutiliza el motor de
// fórmulas y los ejercicios de sheet-lab.js. Sin logos ni marcas de terceros: iconos propios y genéricos.
import { EXERCISES, FREE, restore, sheetOf, taskStatus, stickyStatus, parseRef, refName, colName, valueOf, display, fillDown, sortRows, isFormula, Err } from './sheet-lab.js';
import { autoFill, autoFillEnd, copyRange, pasteClip, pasteText, clipText, formatCell, decimalsOf, applyBorders, borderCss, BORDER_MODES, snapshot, restoreSnapshot } from './pc-edit.js';

export const COLS = 12;
export const ROWS = 30;
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Ayuda con el recorrido real de Excel (cinta, casella nome...). Las cadenas en `help` de sheet-lab son la alternativa corta.
export const PC_HELP = {
  forniture: [
    'Clicca la cella D2, scrivi =B2*C2 e premi Invio.',
    'Seleziona D2:D5 (trascina con il mouse oppure scrivi D2:D5 nella Casella nome), poi Home › Riempi › In basso. In alternativa, tocca due volte il quadratino verde di D2.',
    'Clicca D6, scrivi =SOMMA(D2:D5) e premi Invio. Oppure clicca D6 e usa Home › Somma automatica (∑).',
  ],
  iva: [
    'Clicca C2, scrivi =B2*$G$1 e premi Invio. Il simbolo $ blocca la cella G1.',
    'Seleziona C2:C5 e usa Home › Riempi › In basso (o tocca due volte il quadratino verde di C2).',
    'Clicca D2, scrivi =B2+C2, poi riempi verso il basso fino a D5.',
  ],
  ordina: [
    'Clicca una cella della colonna C (per esempio C2) e usa Dati › Dal più grande al più piccolo (Z→A).',
    'Dati › Filtro, poi clicca la freccia ▾ della colonna A e scegli «Economato».',
    'Clicca la freccia ▾ della colonna A e scegli «(Seleziona tutto)», oppure usa Dati › Cancella.',
  ],
  se: [
    'Clicca C2 e scrivi =SE(B2>1000;"Gara";"Sotto soglia"), poi Invio.',
    'Seleziona C2:C7 e usa Home › Riempi › In basso (o il quadratino verde di C2).',
    'Clicca F1 e scrivi =CONTA.SE(C2:C7;"Gara"), poi Invio.',
  ],
  'somma-se': [
    'Clicca E2 e scrivi =SOMMA.SE($A$2:$A$7;D2;$B$2:$B$7), poi Invio.',
    'Seleziona E2:E4 e usa Home › Riempi › In basso (o il quadratino verde di E2).',
  ],
  grafico: [
    'Seleziona A1:B5 (trascina con il mouse oppure scrivi A1:B5 nella Casella nome), poi Inserisci › Istogramma.',
    'Scrivi un nuovo numero in una cella della colonna B (per esempio B3): il grafico si aggiorna da solo.',
    'Seleziona di nuovo A1:B5 e scegli Inserisci › Grafico a torta.',
  ],
};

export const BOOK_FILE = 'Laboratorio_Excel.xlsx';
export const SHEET_NAMES = { forniture: 'Forniture', iva: 'IVA', ordina: 'Inventario', se: 'Procedure', 'somma-se': 'Ordini', grafico: 'Presenze' };
export const FUNCS = [
  ['SOMMA', 'Somma i numeri di un intervallo', 'num1; [num2]; …'],
  ['MEDIA', 'Calcola la media dei numeri', 'num1; [num2]; …'],
  ['MIN', 'Trova il numero più piccolo', 'num1; [num2]; …'],
  ['MAX', 'Trova il numero più grande', 'num1; [num2]; …'],
  ['CONTA.NUMERI', 'Conta le celle che contengono numeri', 'val1; [val2]; …'],
  ['CONTA.VALORI', 'Conta le celle non vuote', 'val1; [val2]; …'],
  ['CONTA.VUOTE', 'Conta le celle vuote', 'intervallo'],
  ['MEDIANA', 'Trova il valore centrale', 'num1; [num2]; …'],
  ['MEDIA.SE', 'Media delle celle che rispettano un criterio', 'intervallo; criterio; [int_media]'],
  ['ASS', 'Valore assoluto (senza segno)', 'num'],
  ['RADQ', 'Radice quadrata', 'num'],
  ['POTENZA', 'Eleva un numero a una potenza', 'num; potenza'],
  ['MAIUSC', 'Scrive il testo in maiuscolo', 'testo'],
  ['MINUSC', 'Scrive il testo in minuscolo', 'testo'],
  ['LUNGHEZZA', 'Conta i caratteri di un testo', 'testo'],
  ['SINISTRA', 'Prende i primi caratteri di un testo', 'testo; [num_caratteri]'],
  ['DESTRA', 'Prende gli ultimi caratteri di un testo', 'testo; [num_caratteri]'],
  ['CONCATENA', 'Unisce più testi in uno', 'testo1; [testo2]; …'],
  ['CERCA.VERT', 'Cerca un valore nella prima colonna e restituisce un’altra colonna', 'valore; matrice; indice; [intervallo]'],
  ['OGGI', 'La data di oggi', ''],
  ['ARROTONDA', 'Arrotonda un numero', 'num; num_cifre'],
  ['SE', 'Sceglie tra due risultati in base a una condizione', 'test; se_vero; [se_falso]'],
  ['SE.ERRORE', 'Mostra un altro valore se c’è un errore', 'valore; se_errore'],
  ['CONTA.SE', 'Conta le celle che rispettano un criterio', 'intervallo; criterio'],
  ['SOMMA.SE', 'Somma le celle che rispettano un criterio', 'intervallo; criterio; [int_somma]'],
  ['E', 'VERO se tutte le condizioni sono vere', 'val1; [val2]; …'],
  ['O', 'VERO se almeno una condizione è vera', 'val1; [val2]; …'],
];
const strip = (t) => t.replace(/"(?:[^"]|"")*"/g, (m) => ' '.repeat(m.length));
/** Funciones que empiezan por lo que se está escribiendo tras «=», «(», «;» u operador. */
export function suggestions(text, caret = text.length) {
  if (!text.startsWith('=')) return [];
  const m = /(?:^=|[(;+\-*/^&<>=])\s*([A-Za-z][A-Za-z.]*)$/.exec(strip(text.slice(0, caret)));
  if (!m) return [];
  const p = m[1].toUpperCase();
  return FUNCS.filter((f) => f[0].startsWith(p)).map((f) => ({ name: f[0], desc: f[1], prefix: m[1] }));
}
export function applySuggestion(text, caret, name) {
  const m = /([A-Za-z][A-Za-z.]*)$/.exec(text.slice(0, caret));
  const start = caret - (m ? m[1].length : 0);
  const out = `${text.slice(0, start)}${name}(`;
  return { text: out + text.slice(caret), caret: out.length };
}
/** Ayuda de sintaxis de la función en la que está el cursor: {name, args, arg}. */
export function hintFor(text, caret = text.length) {
  if (!text.startsWith('=')) return null;
  const t = strip(text.slice(0, caret)), stack = [];
  for (let i = 0; i < t.length; i++) {
    if (t[i] === '(') { const m = /([A-Za-z][A-Za-z.]*)$/.exec(t.slice(0, i)); stack.push({ name: m ? m[1].toUpperCase() : '', arg: 0 }); }
    else if (t[i] === ')') stack.pop();
    else if (t[i] === ';' && stack.length) stack[stack.length - 1].arg++;
  }
  for (let i = stack.length - 1; i >= 0; i--) {
    const f = FUNCS.find((x) => x[0] === stack[i].name);
    if (f) { const args = f[2] ? f[2].split('; ') : ['']; return { name: f[0], args, arg: Math.min(stack[i].arg, args.length - 1) }; }
  }
  return null;
}
export const REF_COLORS = ['#2e75b6', '#c00000', '#7030a0', '#00a050', '#ed7d31', '#bf9000'];
/** Referencias y rangos de una fórmula, cada uno con su color (como Excel mientras se edita). */
export function formulaRefs(text) {
  if (!text.startsWith('=')) return [];
  const re = /(^|[^A-Za-z0-9.$_])(\$?[A-La-l]\$?\d{1,3})(?::(\$?[A-La-l]\$?\d{1,3}))?(?![A-Za-z0-9(])/g, t = strip(text), out = [];
  for (let m; (m = re.exec(t));) {
    const a = m[2].replace(/\$/g, '').toUpperCase(), b = (m[3] || m[2]).replace(/\$/g, '').toUpperCase();
    if (!parseRef(a) || !parseRef(b)) continue;
    out.push({ a, b, color: REF_COLORS[out.length % REF_COLORS.length] });
    re.lastIndex = m.index + m[0].length - 0;
  }
  return out;
}
/** Datos de un gráfico: categorías (1.ª columna) y series (resto). La 1.ª fila es encabezado si es texto. */
export function chartData(sheet, range) {
  const [a, b] = range.split(':'), g = rangeOf(a, b);
  const txt = (c, r) => { const v = valueOf(sheet, refName(c, r)); return typeof v === 'string' && v !== ''; };
  const single = g.c1 === g.c2;
  const first = single ? g.c1 : g.c1 + 1;
  let header = true;
  for (let c = first; c <= g.c2; c++) if (!txt(c, g.r1)) header = false;
  const rows = []; for (let r = g.r1 + (header ? 1 : 0); r <= g.r2; r++) rows.push(r);
  const num = (c, r) => { const v = valueOf(sheet, refName(c, r)); return typeof v === 'number' ? v : 0; };
  const categories = rows.map((r, i) => (single ? String(i + 1) : display(sheet, refName(g.c1, r))));
  const series = [];
  for (let c = first; c <= g.c2; c++) series.push({ name: header ? display(sheet, refName(c, g.r1)) : `Serie${series.length + 1}`, values: rows.map((r) => num(c, r)) });
  return { categories, series };
}
export const CHART_COLORS = ['#4472c4', '#ed7d31', '#a5a5a5', '#ffc000', '#5b9bd5', '#70ad47'];
const nice = (max) => { if (max <= 0) return 1; const p = 10 ** Math.floor(Math.log10(max)), f = max / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; };
export function chartSvg(sheet, chart) {
  const d = chartData(sheet, chart.range), W = 380, H = 250, L = 44, R = 12, T = 34, B = 52 + (d.series.length > 1 || chart.type === 'pie' ? 14 : 0);
  const title = d.series.length === 1 ? d.series[0].name : 'Titolo del grafico';
  const fmt = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
  const parts = [`<text x="${W / 2}" y="20" text-anchor="middle" class="ch-title">${esc(title)}</text>`];
  const n = d.categories.length;
  if (!n || !d.series.length) return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafico vuoto"><text x="${W / 2}" y="${H / 2}" text-anchor="middle" class="ch-lab">Nessun dato</text></svg>`;
  if (chart.type === 'pie') {
    const vals = d.series[0].values.map((v) => Math.max(0, v)), tot = vals.reduce((x, y) => x + y, 0) || 1, cx = W / 2, cy = T + 78, r = 74;
    let ang = -Math.PI / 2;
    vals.forEach((v, i) => {
      const a2 = ang + (v / tot) * Math.PI * 2, large = a2 - ang > Math.PI ? 1 : 0;
      const pt = (a) => `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
      if (v > 0) parts.push(vals.filter((x) => x > 0).length === 1 ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${CHART_COLORS[i % 6]}"/>` : `<path d="M${cx} ${cy} L${pt(ang)} A${r} ${r} 0 ${large} 1 ${pt(a2)}Z" fill="${CHART_COLORS[i % 6]}" stroke="#fff" stroke-width="1.5"/>`);
      if (v / tot > 0.06) { const mid = (ang + a2) / 2; parts.push(`<text x="${(cx + r * 0.62 * Math.cos(mid)).toFixed(1)}" y="${(cy + r * 0.62 * Math.sin(mid) + 4).toFixed(1)}" text-anchor="middle" class="ch-pct">${Math.round((v / tot) * 100)}%</text>`); }
      ang = a2;
    });
    const lx = (i) => 14 + (i % 3) * 120, ly = (i) => H - 26 + Math.floor(i / 3) * 14;
    d.categories.forEach((c, i) => parts.push(`<rect x="${lx(i)}" y="${ly(i) - 8}" width="9" height="9" fill="${CHART_COLORS[i % 6]}"/><text x="${lx(i) + 13}" y="${ly(i)}" class="ch-lab">${esc(c.slice(0, 14))}</text>`));
    return `<svg viewBox="0 0 ${W} ${H + Math.floor((n - 1) / 3) * 14 - 14}" role="img" aria-label="Grafico a torta">${parts.join('')}</svg>`;
  }
  const max = nice(Math.max(...d.series.flatMap((x) => x.values), 0)), min0 = Math.min(0, ...d.series.flatMap((x) => x.values));
  const lo = min0 < 0 ? -nice(-min0) : 0, pw = W - L - R, ph = H - T - B, y = (v) => T + ph - ((v - lo) / (max - lo)) * ph, slot = pw / n;
  for (let i = 0; i <= 5; i++) { const v = lo + ((max - lo) * i) / 5; parts.push(`<line x1="${L}" x2="${W - R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" class="ch-grid"/><text x="${L - 6}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end" class="ch-lab">${fmt(v)}</text>`); }
  d.categories.forEach((c, i) => parts.push(`<text x="${(L + slot * (i + 0.5)).toFixed(1)}" y="${T + ph + 15}" text-anchor="middle" class="ch-lab">${esc(c.slice(0, Math.max(3, Math.floor(slot / 6))))}</text>`));
  if (chart.type === 'line') {
    d.series.forEach((sr, k) => { const pts = sr.values.map((v, i) => `${(L + slot * (i + 0.5)).toFixed(1)},${y(v).toFixed(1)}`); parts.push(`<polyline points="${pts.join(' ')}" fill="none" stroke="${CHART_COLORS[k % 6]}" stroke-width="2.5"/>${pts.map((q) => `<circle cx="${q.split(',')[0]}" cy="${q.split(',')[1]}" r="3.5" fill="${CHART_COLORS[k % 6]}"/>`).join('')}`); });
  } else {
    const bw = Math.min(46, (slot * 0.7) / d.series.length);
    d.series.forEach((sr, k) => sr.values.forEach((v, i) => { const x0 = L + slot * (i + 0.5) - (bw * d.series.length) / 2 + bw * k, yy = y(Math.max(v, 0)), h = Math.abs(y(v) - y(0)); parts.push(`<rect x="${x0.toFixed(1)}" y="${(v >= 0 ? yy : y(0)).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" fill="${CHART_COLORS[k % 6]}"/>`); }));
  }
  parts.push(`<line x1="${L}" x2="${W - R}" y1="${y(0).toFixed(1)}" y2="${y(0).toFixed(1)}" class="ch-axis"/>`);
  if (d.series.length > 1) d.series.forEach((sr, k) => parts.push(`<rect x="${L + k * 100}" y="${H - 14}" width="9" height="9" fill="${CHART_COLORS[k % 6]}"/><text x="${L + k * 100 + 13}" y="${H - 6}" class="ch-lab">${esc(sr.name.slice(0, 12))}</text>`));
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${chart.type === 'line' ? 'Grafico a linee' : 'Grafico a colonne'}">${parts.join('')}</svg>`;
}

const SVG = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const IC = {
  paste: SVG('<rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5V3h6v2M9 11h6M9 15h6"/>'),
  cut: SVG('<circle cx="7" cy="17" r="3"/><circle cx="17" cy="17" r="3"/><path d="M9 15 17 3M15 15 7 3"/>'),
  copy: SVG('<rect x="8" y="8" width="11" height="12" rx="1.5"/><path d="M5 16V5a1 1 0 0 1 1-1h9"/>'),
  sum: SVG('<path d="M18 5H7l6 7-6 7h11"/>'),
  fill: SVG('<rect x="5" y="4" width="14" height="16" rx="1"/><path d="M12 8v8m-3-3 3 3 3-3"/>'),
  az: SVG('<path d="M7 4v16m-3-3 3 3 3-3M14 6h6l-6 5h6M14 20l3-6 3 6m-5-2h4"/>'),
  za: SVG('<path d="M7 20V4m-3 3 3-3 3 3M14 20h6l-6-5h6M14 10l3-6 3 6m-5-2h4"/>'),
  filter: SVG('<path d="M4 5h16l-6 8v6l-4-2v-4z"/>'),
  clear: SVG('<path d="M4 5h12l-5 7v5l-3-1.5V12zM15 14l6 6m0-6-6 6"/>'),
  al: SVG('<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>'),
  ac: SVG('<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>'),
  ar: SVG('<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>'),
  table: SVG('<rect x="3" y="5" width="18" height="14"/><path d="M3 10h18M9 5v14"/>'),
  chart: SVG('<path d="M5 20V10m5 10V5m5 15v-8m5 8V8"/>'),
  border: SVG('<rect x="4" y="4" width="16" height="16"/><path d="M4 12h16M12 4v16" stroke-dasharray="2 2"/>'),
  bucket: SVG('<path d="m5 12 6-7 7 7-6 7z"/><path d="M20 16c0 1.6-1 2.6-1 2.6s-1-1-1-2.6"/>'),
  undo: SVG('<path d="M8 5 3 10l5 5"/><path d="M3 10h10a5 5 0 0 1 0 10h-3"/>'),
  redo: SVG('<path d="M16 5l5 5-5 5"/><path d="M21 10H11a5 5 0 0 0 0 10h3"/>'),
  line: SVG('<path d="M3 18 9 11l4 4 8-9"/><path d="M3 21h18"/>'),
  pie: SVG('<path d="M12 3v9h9a9 9 0 1 1-9-9Z"/>'),
  page: SVG('<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/>'),
  eye: SVG('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>'),
  abc: SVG('<path d="M4 17 8 6l4 11M5.5 13h5M15 17V7m0 0h3a2.5 2.5 0 0 1 0 5h-3m3 0a2.5 2.5 0 0 1 0 5h-3"/>'),
  help: SVG('<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17h.01"/>'),
};
const T = (t, cls = '') => `<b class="tx ${cls}">${t}</b>`;

// Cinta: pestañas → grupos → botones. dis = no disponible en la simulación.
const FNS = ['SOMMA', 'MEDIA', 'CONTA.NUMERI', 'MAX', 'MIN', 'SE', 'CONTA.SE', 'SOMMA.SE', 'CERCA.VERT', 'ARROTONDA'];
const RIBBON = {
  Home: [
    ['Appunti', [['paste', 'Incolla', IC.paste, 'big'], ['cut', 'Taglia', IC.cut, ''], ['copy', 'Copia', IC.copy, '']]],
    ['Carattere', [['bold', 'Grassetto', T('G', 'b'), ''], ['italic', 'Corsivo', T('C', 'i'), ''], ['under', 'Sottolineato', T('S', 'u'), ''], ['sz+', 'Aumenta dimensione carattere', T('A⁺'), ''], ['sz-', 'Riduci dimensione carattere', T('A⁻'), ''], ['pop:bd', 'Bordi', IC.border, ''], ['pop:bg', 'Colore di riempimento', IC.bucket, ''], ['pop:fg', 'Colore carattere', '<b class="tx fcol">A</b>', '']]],
    ['Allineamento', [['al-l', 'Allinea a sinistra', IC.al, ''], ['al-c', 'Centra', IC.ac, ''], ['al-r', 'Allinea a destra', IC.ar, ''], ['x', 'Unisci e centra', IC.table, 'dis']]],
    ['Numeri', [['gen', 'Generale', T('123'), ''], ['num', 'Numero (2 decimali)', T('0,00'), ''], ['eur', 'Formato Valuta', T('€'), ''], ['pct', 'Stile percentuale', T('%'), ''], ['dec+', 'Aumenta decimali', T(',0→'), ''], ['dec-', 'Riduci decimali', T('←,0'), '']]],
    ['Modifica', [['sum', 'Somma automatica', IC.sum, 'big'], ['fillDown', 'Riempi in basso', IC.fill, 'big'], ['asc', 'Dal più piccolo', IC.az, ''], ['desc', 'Dal più grande', IC.za, ''], ['filter', 'Filtro', IC.filter, '']]],
  ],
  Inserisci: [
    ['Tabelle', [['x', 'Tabella', IC.table, 'big dis'], ['x', 'Tabella pivot', IC.table, 'big dis']]],
    ['Grafici', [['chart:col', 'Istogramma', IC.chart, 'big'], ['chart:line', 'Grafico a linee', IC.line, 'big'], ['chart:pie', 'Grafico a torta', IC.pie, 'big']]],
  ],
  'Layout di pagina': [['Imposta pagina', [['x', 'Margini', IC.page, 'big dis'], ['x', 'Orientamento', IC.page, 'big dis'], ['x', 'Dimensioni', IC.page, 'big dis']]]],
  Formule: [
    ['Libreria di funzioni', [['fx', 'Inserisci funzione', T('fx', 'i'), 'big'], ['sum', 'Somma automatica', IC.sum, 'big'], ...FNS.map((f) => ['fn:' + f, f, '', 'fnb'])]],
  ],
  Dati: [
    ['Ordina e filtra', [['asc', 'Dal più piccolo al più grande', IC.az, 'big'], ['desc', 'Dal più grande al più piccolo', IC.za, 'big'], ['filter', 'Filtro', IC.filter, 'big'], ['clearFilter', 'Cancella', IC.clear, 'big']]],
  ],
  Revisione: [['Strumenti di correzione', [['x', 'Controllo ortografia', IC.abc, 'big dis'], ['x', 'Thesaurus', IC.abc, 'big dis']]]],
  Visualizza: [['Mostra', [['x', 'Linee della griglia', IC.eye, 'big dis'], ['x', 'Zoom', IC.eye, 'big dis']]]],
  Guida: [['Guida', [['x', 'Guida', IC.help, 'big dis']]]],
};
const TABS = ['File', ...Object.keys(RIBBON)];

// ---------- utilidades puras (probadas en los tests) ----------
export function usedArea(sheet) {
  let bottom = 1, right = 1;
  for (const k of Object.keys(sheet.cells)) { const p = parseRef(k); if (p && p.r >= 2 && sheet.cells[k] !== '') { bottom = Math.max(bottom, p.r); right = Math.max(right, p.c); } }
  return bottom >= 2 ? { top: 2, bottom, right } : null;
}
/** Rango (con el orden normalizado) entre dos celdas. */
export function rangeOf(a, b) {
  const x = parseRef(a), y = parseRef(b);
  return { c1: Math.min(x.c, y.c), c2: Math.max(x.c, y.c), r1: Math.min(x.r, y.r), r2: Math.max(x.r, y.r) };
}
export const rangeText = (a, b) => { const g = rangeOf(a, b); const s = refName(g.c1, g.r1), e = refName(g.c2, g.r2); return s === e ? s : `${s}:${e}`; };
/** Fórmula que propone «Somma automatica» para la celda `ref` (números encima; si no, a la izquierda). */
export function autoSum(sheet, ref) {
  const p = parseRef(ref);
  const isNum = (c, r) => typeof valueOf(sheet, refName(c, r)) === 'number';
  let n = 0; while (p.r - n - 1 >= 1 && isNum(p.c, p.r - n - 1)) n++;
  if (n) return `=SOMMA(${refName(p.c, p.r - n)}:${refName(p.c, p.r - 1)})`;
  n = 0; while (p.c - n - 1 >= 1 && isNum(p.c - n - 1, p.r)) n++;
  return n ? `=SOMMA(${refName(p.c - n, p.r)}:${refName(p.c - 1, p.r)})` : null;
}
/** Estado del paso a paso, con el paso «apri il file» delante. */
export function guideSteps(ex, sheet, opened, file = ex.file, statuses = null) {
  const tasks = statuses ?? taskStatus(ex, sheet);
  const help = PC_HELP[ex.id] || [];
  const steps = [{ title: `Apri il file «${file}»`, help: file === ex.file ? 'Sul desktop fai doppio clic sul file (sul telefono, toccalo due volte). Si apre Excel.' : `Sul desktop fai doppio clic sul file (sul telefono, toccalo due volte). Poi scegli in basso il foglio «${SHEET_NAMES[ex.id]}».`, done: opened }, ...tasks.map((t, i) => ({ ...t, help: help[i] || t.help }))];
  const next = steps.findIndex((s) => !s.done);
  return { steps, next, count: steps.filter((s) => s.done).length };
}

// ---------- interfaz ----------
const clock = () => { const d = new Date(); return { t: d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }), d: d.toLocaleDateString('it-IT') }; };
const fileIcon = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M10 3h20l9 9v33H10z" fill="#fff" stroke="#9aa5a0"/><path d="M30 3v9h9" fill="#e4e9e6" stroke="#9aa5a0"/><rect x="5" y="19" width="22" height="18" rx="2" fill="#1d6f42"/><path d="m11 24 10 8m0-8-10 8" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>';
const appIcon = '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="9" y="5" width="34" height="38" rx="4" fill="#fff" stroke="#c8d3cc"/><path d="M26 12h12M26 19h12M26 26h12M26 33h12" stroke="#7fbf9a" stroke-width="3"/><rect x="3" y="12" width="26" height="26" rx="4" fill="#1d6f42"/><path d="m10 19 12 12m0-12L10 31" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/></svg>';
const binIcon = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M13 14h22l-2 28H15z" fill="#e8eef2" stroke="#8aa0ae"/><path d="M10 14h28M19 14l1-5h8l1 5" fill="none" stroke="#8aa0ae" stroke-width="2"/></svg>';
const gridIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/></svg>';

export function mountPcLab(root, { storage, key, backHref = '#home', icon = { back: '' }, standalone = false, onClose = null }) {
  const st = restore(storage.get(key, null));
  const ui = { win: null, tab: 'Home', iconSel: null, lastTap: { ref: '', t: 0 }, anchor: st.selected || 'A1', focus: st.selected || 'A1', menu: null, editing: false, point: null, drag: false, msg: '' };
  if (!parseRef(ui.anchor)) ui.anchor = ui.focus = 'A1';
  const syncDone = () => { let ch = false; for (const x of EXERCISES) { const b = JSON.stringify(st.done?.[x.id]); stickyStatus(st, x); if (JSON.stringify(st.done[x.id]) !== b) ch = true; } if (ch) storage.set(key, st); };
  const save = () => { st.selected = ui.anchor; storage.set(key, st); };
  const byId = (id) => (id === FREE.id ? FREE : EXERCISES.find((e) => e.id === id));
  const curEx = () => EXERCISES[st.ex];
  const fileName = () => (ui.win?.book ? BOOK_FILE : winEx()?.file || '');
  const winEx = () => (ui.win ? byId(ui.win.id) : null);
  const winSheet = () => { const e = winEx(); return e ? (st.sheets[e.id] ??= sheetOf(st, e)) : null; };
  const styleOf = (s, ref) => (s.styles ??= {})[ref] || {};
  const fmtOf = (e, s, ref) => { const p = parseRef(ref); return s.styles?.[ref]?.fmt ?? (p.r > 1 ? e.fmt?.[colName(p.c)] : undefined); };
  const inp = () => root.querySelector('#xl-input');
  const grid = () => root.querySelector('.xl-scroll');
  const raw = () => winSheet()?.cells[ui.anchor] ?? '';

  // ----- HTML -----
  const guideHtml = () => {
    const e = curEx(), s = sheetOf(st, e), g = guideSteps(e, s, st.opened.includes(e.id), BOOK_FILE, stickyStatus(st, e));
    const all = g.count === g.steps.length;
    const nextEx = EXERCISES[st.ex + 1];
    return `<section class="lab-task-panel pc-guide"><h2>${esc(e.title)}</h2><p>${esc(e.intro)}</p><ol>${g.steps.map((t, i) => `<li class="${t.done ? 'done' : g.next === i ? 'current' : ''}"><span>${t.done ? '✓' : i + 1}</span><div><strong>${esc(t.title)}</strong>${g.next === i ? `<p>${esc(t.help)}</p>` : ''}</div></li>`).join('')}</ol><p class="lab-count">${g.count} di ${g.steps.length} passaggi completati</p>${all ? `<div class="lab-success" role="status">Esercizio completato! ${esc(e.success)}</div>` : ''}<div class="pc-guide-actions">${all && nextEx ? `<button class="btn btn-primary" type="button" data-ex="${st.ex + 1}">Vai all’esercizio successivo</button>` : ''}<button class="btn btn-quiet" type="button" data-act="reset">Ricomincia l’esercizio</button></div></section>`;
  };
  const desktopIcons = () => {
    const sel = (id) => (ui.iconSel === id ? ' sel' : '');
    return `<div class="pc-icons" role="group" aria-label="Icone del desktop"><button type="button" class="pc-icon${sel('app')}" data-dicon="app">${appIcon}<span>Excel</span></button><button type="button" class="pc-icon${sel('book')} target" data-dicon="book">${fileIcon}<span>${BOOK_FILE}</span></button><button type="button" class="pc-icon${sel('bin')}" data-dicon="bin">${binIcon}<span>Cestino</span></button></div>`;
  };
  const ribbonHtml = () => {
    if (ui.tab === 'File') return `<div class="xl-ribbon xl-file"><p>Il menu File (Salva, Stampa, Opzioni…) non è disponibile in questo laboratorio. I tuoi file reali non vengono toccati.</p></div>`;
    return `<div class="xl-ribbon" role="toolbar" aria-label="Barra multifunzione">${RIBBON[ui.tab].map(([name, items]) => `<div class="xl-group"><div class="xl-items">${items.map(([id, label, ic, cls]) => `<button type="button" class="xl-btn ${cls}" data-rb="${esc(id)}" title="${esc(label)}${cls.includes('dis') ? ' (non disponibile)' : ''}" aria-label="${esc(label)}" ${cls.includes('dis') ? 'aria-disabled="true"' : ''}><span class="xl-ic">${ic}</span><span class="xl-lb">${esc(label)}</span></button>`).join('')}</div><div class="xl-gname">${esc(name)}</div></div>`).join('')}</div>`;
  };
  const shownOf = (e, s, ref) => {
    if ((s.cells[ref] ?? '') === '') return '';
    const sty = s.styles?.[ref] || {}, f = fmtOf(e, s, ref);
    const alt = sty.dec !== undefined || sty.fmt ? formatCell(valueOf(s, ref), f, sty.dec) : null;
    return alt ?? display(s, ref, f);
  };
  const gridHtml = (e, s) => {
    const hidden = (r) => r > 1 && s.filter && display(s, refName(s.filter.col, r)) !== s.filter.value;
    const g = rangeOf(ui.anchor, ui.focus);
    const cols = Array.from({ length: COLS }, (_, i) => i + 1);
    const head = `<tr><th class="corner"></th>${cols.map((c) => `<th class="ch${c >= g.c1 && c <= g.c2 ? ' on' : ''}">${colName(c)}</th>`).join('')}</tr>`;
    const rows = [];
    for (let r = 1; r <= ROWS; r++) {
      if (hidden(r)) continue;
      rows.push(`<tr><th class="rh${r >= g.r1 && r <= g.r2 ? ' on' : ''}">${r}</th>${cols.map((c) => {
        const ref = refName(c, r), rawv = s.cells[ref] ?? '', v = valueOf(s, ref), sty = styleOf(s, ref);
        const inR = c >= g.c1 && c <= g.c2 && r >= g.r1 && r <= g.r2;
        const inClip = ui.clip && ui.clip.id === e.id && c >= ui.clip.c1 && c < ui.clip.c1 + ui.clip.w && r >= ui.clip.r1 && r < ui.clip.r1 + ui.clip.h;
        const cls = ['xl-cell', ref === ui.anchor ? 'sel' : '', inClip ? 'clip' : '', sty.u ? 'u' : '', inR && ref !== ui.anchor ? 'rng' : '', typeof v === 'number' ? 'num' : '', typeof v === 'boolean' ? 'ctr' : '', v instanceof Err ? 'err' : '', sty.b ? 'b' : '', sty.i ? 'i' : '', sty.al ? 'al-' + sty.al : ''].filter(Boolean).join(' ');
        const shown = shownOf(e, s, ref);
        const arrow = s.flags.filterOn && r === 1 && rawv !== '' ? `<button type="button" class="xl-arrow${s.filter?.col === c ? ' on' : ''}" data-filter-col="${c}" aria-label="Filtro colonna ${colName(c)}">▾</button>` : '';
        const css = [sty.fg ? `color:${sty.fg}` : '', sty.bg ? `--bg:${sty.bg}` : '', sty.sz ? `font-size:${Math.round(sty.sz * 1.333)}px` : '', borderCss(s, ref)].filter(Boolean).join(';');
        return `<td class="${cls}"${css ? ` style="${esc(css)}"` : ''} data-cell="${ref}" tabindex="${ref === ui.anchor ? 0 : -1}" aria-label="${ref}${rawv ? ': ' + esc(shown) : ', vuota'}"><span>${esc(shown)}</span>${arrow}${ref === refName(g.c2, g.r2) ? '<i class="xl-handle" data-handle="1"></i>' : ''}</td>`;
      }).join('')}</tr>`);
    }
    return `<table class="xl-grid" aria-label="Foglio di calcolo simulato">${head}${rows.join('')}</table>`;
  };
  const chartsHtml = (s) => (s.charts ?? []).map((c) => `<div class="xl-chart${ui.chartSel === c.id ? ' sel' : ''}" data-chart="${esc(c.id)}" style="left:${c.x}px;top:${c.y}px"><div class="xl-chart-bar" data-chart-drag="${esc(c.id)}"><span>${c.type === 'pie' ? 'Grafico a torta' : c.type === 'line' ? 'Grafico a linee' : 'Istogramma'} · ${esc(c.range)}</span><button type="button" data-chart-del="${esc(c.id)}" aria-label="Elimina il grafico">&#10005;</button></div>${chartSvg(s, c)}</div>`).join('');
  const menuHtml = (e, s) => {
    if (!ui.menu) return '';
    const c = ui.menu.col, area = usedArea(s) || { bottom: 1 };
    const vals = [];
    for (let r = 2; r <= area.bottom; r++) { const t = display(s, refName(c, r)); if (t !== '' && !vals.includes(t)) vals.push(t); }
    const left = Math.min(40 + (c - 1) * 88, 400);
    return `<div class="xl-menu" style="left:${left}px" role="menu"><button type="button" data-fv="" class="${s.filter ? '' : 'on'}" role="menuitem">(Seleziona tutto)</button>${vals.map((v) => `<button type="button" data-fv="${esc(v)}" class="${s.filter?.col === c && s.filter.value === v ? 'on' : ''}" role="menuitem">${esc(v)}</button>`).join('')}</div>`;
  };
  const PALETTE = ['#000000', '#7f7f7f', '#c00000', '#ff0000', '#ffc000', '#ffff00', '#92d050', '#00b050', '#00b0f0', '#0070c0', '#002060', '#7030a0', '#ffffff', '#e7e6e6', '#f8cbad', '#fff2cc', '#e2efda', '#ddebf7', '#d9e1f2', '#ed7d31', '#a5a5a5', '#4472c4'];
  const popHtml = () => {
    if (!ui.pop) return '';
    const pos = `style="left:${ui.pop.x}px;top:${ui.pop.y}px"`;
    if (ui.pop.kind === 'bd') return `<div class="xl-pop" ${pos} role="menu">${BORDER_MODES.map(([m, l]) => `<button type="button" data-bd="${m}" role="menuitem">${esc(l)}</button>`).join('')}</div>`;
    const prop = ui.pop.kind;
    return `<div class="xl-pop xl-pal" ${pos} role="menu"><p>${prop === 'fg' ? 'Colore carattere' : 'Colore di riempimento'}</p><div class="xl-swatches">${PALETTE.map((c) => `<button type="button" data-clr="${c}" data-prop="${prop}" style="background:${c}" aria-label="Colore ${c}"></button>`).join('')}</div><button type="button" data-clr="" data-prop="${prop}" class="xl-none">${prop === 'fg' ? 'Automatico' : 'Nessun riempimento'}</button></div>`;
  };
  const windowHtml = () => {
    if (!ui.win) return '';
    const e = winEx(), s = winSheet(), a = parseRef(ui.anchor);
    const g = guideSteps(curEx(), sheetOf(st, curEx()), st.opened.includes(curEx().id), BOOK_FILE, stickyStatus(st, curEx()));
    const tip = e.id === FREE.id ? 'Cartella di lavoro vuota: prova quello che vuoi.' : g.next >= 0 && e.id === curEx().id ? `Passo ${g.next + 1} di ${g.steps.length}: ${g.steps[g.next].title}` : '';
    const rangeLabel = rangeText(ui.anchor, ui.focus);
    return `<div class="xl-window${ui.win.max ? ' max' : ''}${ui.win.min ? ' min' : ''}" role="dialog" aria-label="${esc(fileName())} – Excel (simulato)">
<div class="xl-title"><span class="xl-tl"><span class="xl-logo" aria-hidden="true">${gridIcon}</span><button type="button" class="xl-qat" data-rb="undo" aria-label="Annulla (Ctrl+Z)" title="Annulla">${IC.undo}</button><button type="button" class="xl-qat" data-rb="redo" aria-label="Ripeti (Ctrl+Y)" title="Ripeti">${IC.redo}</button><span>Salvataggio automatico</span></span><span class="xl-name">${esc(fileName())} – Excel</span><span class="xl-search"><span aria-hidden="true">⌕</span> Cerca</span><span class="xl-wc"><button type="button" data-win="min" aria-label="Riduci a icona">&#8212;</button><button type="button" data-win="max" aria-label="Ingrandisci o ripristina">${ui.win.max ? '&#10064;' : '&#9744;'}</button><button type="button" data-win="close" class="x" aria-label="Chiudi">&#10005;</button></span></div>
<div class="xl-tabs" role="tablist">${TABS.map((t) => `<button type="button" role="tab" data-xtab="${esc(t)}" class="${t === ui.tab ? 'on' : ''}${t === 'File' ? ' file' : ''}" aria-selected="${t === ui.tab}">${esc(t)}</button>`).join('')}</div>
${ribbonHtml()}
<form class="xl-fbar" id="xl-form" autocomplete="off"><input class="xl-namebox" id="xl-name" value="${esc(rangeLabel)}" aria-label="Casella nome" spellcheck="false" autocapitalize="characters"><span class="xl-fbtns"><button type="button" data-fb="cancel" aria-label="Annulla" class="${ui.editing ? 'on' : ''}">&#10005;</button><button type="submit" aria-label="Conferma" class="${ui.editing ? 'on' : ''}">&#10003;</button><button type="button" data-rb="fx" aria-label="Inserisci funzione" class="fxb">fx</button></span><input class="xl-input" id="xl-input" type="text" maxlength="200" spellcheck="false" autocapitalize="off" aria-label="Barra della formula: contenuto della cella ${ui.anchor}" value="${esc(raw())}"><div class="xl-assist" id="xl-assist"></div></form>
<div class="xl-scroll"><div class="xl-gridwrap">${gridHtml(e, s)}${menuHtml(e, s)}${chartsHtml(s)}</div></div>${popHtml()}
<div class="xl-sheets">${ui.win.book ? EXERCISES.map((x) => `<button type="button" class="xl-sheettab${x.id === ui.win.id ? ' on' : ''}" data-sheet="${esc(x.id)}">${esc(SHEET_NAMES[x.id])}</button>`).join('') : '<span class="xl-sheettab on">Foglio1</span>'}<span class="xl-plus" aria-hidden="true">+</span></div>
<div class="xl-status"><span id="xl-msg" role="status">${esc(ui.msg || tip || 'Pronto')}</span><span class="xl-zoom" aria-hidden="true">100%</span></div></div>`;
  };
  const taskbarHtml = () => {
    const c = clock();
    return `<div class="pc-taskbar"><button type="button" class="pc-start" aria-label="Start (decorativo)" tabindex="-1">${gridIcon}</button><span class="pc-find" aria-hidden="true">⌕ Scrivi qui per eseguire la ricerca</span><button type="button" class="pc-tb-app${ui.win ? ' open' : ''}${ui.win && !ui.win.min ? ' active' : ''}" data-tb="excel" aria-label="Excel" ${ui.win ? '' : 'hidden'}>${appIcon}</button><span class="pc-clock" id="pc-clock" aria-hidden="true">${c.t}<br>${c.d}</span></div>`;
  };
  const render = () => {
    const keepL = grid()?.scrollLeft || 0, keepT = grid()?.scrollTop || 0;
    const e = curEx();
    syncDone();
    const allDone = EXERCISES.every((x) => stickyStatus(st, x).every((t) => t.done));
    const top = standalone ? `<div class="pc-topbar"><span>Laboratorio Excel · PC virtuale</span><button type="button" class="btn btn-secondary" data-close="1">Chiudi e torna all’aula</button></div>${allDone ? '<div class="lab-success pc-alldone" role="status"><strong>Laboratorio completato!</strong> Puoi chiudere questa finestra: nell’aula il laboratorio risulterà «completato».</div>' : ''}` : '';
    root.innerHTML = `${top}${standalone ? '' : `<a class="breadcrumb" href="${esc(backHref)}">${icon.back} Torna al corso</a>`}
<div class="lab-heading"><div><p class="eyebrow">LABORATORIO EXCEL · PC VIRTUALE</p><h1>Il tuo computer<br>di prova.</h1><p class="intro">Un computer simulato con il desktop e il programma Excel. Puoi scrivere, sbagliare e ricominciare: i tuoi file non vengono toccati.</p></div></div>
<nav class="sheet-steps" aria-label="Esercizi">${EXERCISES.map((x, i) => `<button type="button" data-ex="${i}" class="${i === st.ex ? 'active' : ''}" aria-pressed="${i === st.ex}"><small>Incontro ${x.lesson}</small>${esc(x.title)}${stickyStatus(st, x).every((t) => t.done) ? ' ✓' : ''}</button>`).join('')}</nav>
<div class="pc-layout">${guideHtml()}<section class="pc-desk" aria-label="Desktop del computer simulato">${desktopIcons()}${windowHtml()}${taskbarHtml()}</section></div>`;
    const sc = grid(); if (sc) { sc.scrollLeft = keepL; sc.scrollTop = keepT; }
    void e;
  };
  const focusCell = () => root.querySelector(`[data-cell="${ui.anchor}"]`)?.focus({ preventScroll: true });
  const say = (t) => { ui.msg = t; const el = root.querySelector('#xl-msg'); if (el) el.textContent = t || 'Pronto'; };

  // ----- selección -----
  const paintSel = () => {
    const g = rangeOf(ui.anchor, ui.focus);
    root.querySelectorAll('.xl-cell').forEach((td) => {
      const p = parseRef(td.dataset.cell), inR = p.c >= g.c1 && p.c <= g.c2 && p.r >= g.r1 && p.r <= g.r2, isA = td.dataset.cell === ui.anchor;
      td.classList.toggle('sel', isA); td.classList.toggle('rng', inR && !isA); td.tabIndex = isA ? 0 : -1;
      td.querySelector('.xl-handle')?.remove();
      if (td.dataset.cell === refName(g.c2, g.r2)) td.insertAdjacentHTML('beforeend', '<i class="xl-handle" data-handle="1"></i>');
    });
    root.querySelectorAll('.ch').forEach((th, i) => th.classList.toggle('on', i + 1 >= g.c1 && i + 1 <= g.c2));
    root.querySelectorAll('.rh').forEach((th) => th.classList.toggle('on', Number(th.textContent) >= g.r1 && Number(th.textContent) <= g.r2));
    const nb = root.querySelector('#xl-name'); if (nb && document.activeElement !== nb) nb.value = rangeText(ui.anchor, ui.focus);
    const i = inp(); if (i) { i.value = raw(); i.setAttribute('aria-label', `Barra della formula: contenuto della cella ${ui.anchor}`); }
    root.querySelectorAll('.xl-fbtns [data-fb],.xl-fbtns [type=submit]').forEach((b) => b.classList.toggle('on', ui.editing));
  };
  const selectCell = (ref, extend = false) => {
    if (!parseRef(ref)) return;
    ui.menu && (ui.menu = null, root.querySelector('.xl-menu')?.remove());
    if (extend) ui.focus = ref; else ui.anchor = ui.focus = ref;
    ui.editing = false; ui.point = null; save(); paintSel();
  };
  const pointMode = () => ui.editing && /^=/.test(inp()?.value || '') && (ui.point || /[=(;+\-*/^&<>]$/.test(inp().value));
  const pointInsert = (a, b) => {
    const i = inp(), text = rangeText(a, b);
    if (!ui.point) ui.point = { start: i.value.length };
    i.value = i.value.slice(0, ui.point.start) + text; ui.point.a = a;
    root.querySelector('.xl-cell.sel span')?.replaceChildren(document.createTextNode(i.value));
    paintRefs();
  };

  // ----- edición -----
  const startEdit = (seed) => { const i = inp(); if (!i) return; ui.editing = true; paintSel(); if (seed !== undefined) i.value = seed; i.focus(); const n = i.value.length; i.setSelectionRange(n, n); refreshEdit(); };
  const commit = (move) => {
    const e = winEx(), s = winSheet(); if (!s) return;
    const text = inp().value.trim();
    if (text !== (s.cells[ui.anchor] ?? '')) snap();
    if (text === '') delete s.cells[ui.anchor]; else s.cells[ui.anchor] = text.length > 200 ? text.slice(0, 200) : text;
    const v = valueOf(s, ui.anchor);
    ui.msg = isFormula(text) && v instanceof Err ? `Excel mostra ${v.code}. ${ERR_HELP[v.code] || 'Controlla la formula.'}` : '';
    ui.editing = false; ui.point = null;
    const p = parseRef(ui.anchor);
    const nx = move === 'right' ? refName(Math.min(COLS, p.c + 1), p.r) : move === 'down' ? refName(p.c, Math.min(ROWS, p.r + 1)) : ui.anchor;
    ui.anchor = ui.focus = nx; save(); render(); focusCell(); void e;
  };
  const cancel = () => { ui.editing = false; ui.point = null; const i = inp(); if (i) i.value = raw(); paintSel(); refreshEdit(); focusCell(); };

  // ----- ayuda al escribir: autocompletado, sintaxis y colores de las referencias -----
  const paintRefs = () => {
    root.querySelectorAll('.xl-cell').forEach((td) => { td.style.boxShadow = ''; td.style.removeProperty('--tint'); });
    if (!ui.editing || !inp()) return;
    for (const r of formulaRefs(inp().value)) {
      const g = rangeOf(r.a, r.b);
      for (let c = g.c1; c <= g.c2; c++) for (let rw = g.r1; rw <= g.r2; rw++) {
        const td = root.querySelector(`[data-cell="${refName(c, rw)}"]`); if (!td) continue;
        const sh = [];
        if (rw === g.r1) sh.push(`inset 0 2px 0 ${r.color}`); if (rw === g.r2) sh.push(`inset 0 -2px 0 ${r.color}`);
        if (c === g.c1) sh.push(`inset 2px 0 0 ${r.color}`); if (c === g.c2) sh.push(`inset -2px 0 0 ${r.color}`);
        td.style.boxShadow = sh.join(','); td.style.setProperty('--tint', `${r.color}1f`);
      }
    }
  };
  const updateAssist = () => {
    const box = root.querySelector('#xl-assist'), i = inp(); if (!box) return;
    const text = i && ui.editing ? i.value : '', caret = i ? i.selectionStart ?? text.length : 0;
    ui.sug = suggestions(text, caret); ui.sugIdx = Math.min(ui.sugIdx || 0, Math.max(0, ui.sug.length - 1));
    const h = hintFor(text, caret);
    box.innerHTML = (h ? `<div class="xl-hint">${esc(h.name)}(${h.args.map((a, k) => (k === h.arg ? `<b>${esc(a)}</b>` : esc(a))).join('; ')})</div>` : '') + (ui.sug.length ? `<div class="xl-sug" role="listbox">${ui.sug.map((x, k) => `<button type="button" role="option" data-sug="${esc(x.name)}" class="${k === ui.sugIdx ? 'on' : ''}"><b>${esc(x.name)}</b><span>${esc(x.desc)}</span></button>`).join('')}</div>` : '');
  };
  const refreshEdit = () => { paintRefs(); updateAssist(); };
  const insertSuggestion = (name) => {
    const i = inp(); if (!i) return;
    const r = applySuggestion(i.value, i.selectionStart ?? i.value.length, name);
    i.value = r.text; i.focus(); i.setSelectionRange(r.caret, r.caret); ui.point = null;
    root.querySelector('.xl-cell.sel span')?.replaceChildren(document.createTextNode(i.value));
    refreshEdit();
  };

  // ----- deshacer / rehacer -----
  const hist = {};
  const hOf = () => (hist[ui.win?.id] ??= { u: [], r: [] });
  const snap = () => { const s = winSheet(); if (!s) return; const h = hOf(); h.u.push(snapshot(s)); if (h.u.length > 60) h.u.shift(); h.r = []; };
  const undoRedo = (redo) => {
    const s = winSheet(), h = hOf(), from = redo ? h.r : h.u, to = redo ? h.u : h.r;
    if (!from.length) { ui.msg = redo ? 'Niente da ripetere.' : 'Niente da annullare.'; return; }
    to.push(snapshot(s)); restoreSnapshot(s, from.pop()); ui.editing = false; ui.chartSel = null; ui.msg = redo ? 'Ripetuto.' : 'Annullato.';
  };
  const selRange = () => rangeOf(ui.anchor, ui.focus);
  const setSel = (g) => { ui.anchor = refName(g.c1, g.r1); ui.focus = refName(g.c2, g.r2); };
  const doPaste = () => {
    const s = winSheet();
    if (!ui.clip) { ui.msg = 'Non c’è niente da incollare: prima copia o taglia delle celle (Ctrl+C / Ctrl+X).'; return; }
    snap(); const r = pasteClip(s, ui.clip, ui.anchor);
    if (ui.clip.cut) ui.clip = null;
    setSel(r.range); ui.msg = 'Incollato.';
  };
  const dblFill = () => {
    const e = winEx(), s = winSheet(), g = selRange();
    let end = autoFillEnd(s, g); if (end === g.r2 && e.fillTo > g.r2) end = e.fillTo;
    if (end <= g.r2) throw new Error('Non c’è altro da riempire: le colonne accanto non hanno altri dati.');
    snap(); setSel(autoFill(s, g, 'down', end - g.r2)); ui.msg = 'Riempimento automatico completato.';
  };
  const ERR_HELP = { '#NOME?': 'Excel non riconosce un nome: controlla come hai scritto la funzione (per esempio SOMMA, non SUM).', '#DIV/0!': 'Stai dividendo per zero o per una cella vuota.', '#VALORE!': 'Excel non capisce la formula: controlla parentesi, virgolette e punto e virgola.', '#RIF!': 'Riferimento non valido o circolare.', '#N/D': 'Il valore cercato non è stato trovato.', '#NUM!': 'Numero non valido per questa funzione.' };
  const openPop = (kind, btn) => {
    const w = root.querySelector('.xl-window').getBoundingClientRect(), b = btn.getBoundingClientRect();
    ui.pop = { kind, x: Math.max(4, Math.min(b.left - w.left, w.width - 230)), y: b.bottom - w.top + 2 }; render();
  };

  // ----- acciones de la cinta -----
  const cellsInRange = () => { const g = rangeOf(ui.anchor, ui.focus), out = []; for (let r = g.r1; r <= g.r2; r++) for (let c = g.c1; c <= g.c2; c++) out.push(refName(c, r)); return out; };
  const setStyle = (prop, val, toggle) => {
    const s = winSheet(), list = cellsInRange();
    const all = toggle && list.every((r) => styleOf(s, r)[prop]);
    for (const r of list) { const o = (s.styles[r] ??= {}); if (all || val === null) delete o[prop]; else o[prop] = val; if (!Object.keys(o).length) delete s.styles[r]; }
  };
  const area = (e, s) => e.area || usedArea(s);
  const fillRange = () => {
    const e = winEx(), s = winSheet(), g = rangeOf(ui.anchor, ui.focus);
    if (g.r2 > g.r1) { for (let c = g.c1; c <= g.c2; c++) fillDown(s, refName(c, g.r1), g.r2); return 'Formula copiata verso il basso.'; }
    if (!e.fillTo) throw new Error('Seleziona le celle da riempire, partendo da quella con la formula (per esempio D2:D5).');
    fillDown(s, ui.anchor, e.fillTo); return 'Formula copiata verso il basso.';
  };
  const run = (id) => {
    const e = winEx(), s = winSheet(); if (!s) return;
    s.styles ??= {};
    try {
      if (id === 'x') { say('Questa funzione non è disponibile nel laboratorio.'); return; }
      if (id === 'undo' || id === 'redo') { undoRedo(id === 'redo'); save(); render(); focusCell(); return; }
      if (id === 'copy' || id === 'cut') {
        const g = selRange(); ui.clip = { ...copyRange(s, g, id === 'cut'), id: e.id }; ui.msg = id === 'copy' ? 'Copiato. Clicca dove incollare e premi Ctrl+V (o Incolla). Esc per annullare.' : 'Tagliato. Clicca dove incollare e premi Ctrl+V (o Incolla).';
        try { navigator.clipboard?.writeText(clipText(ui.clip, (ref) => shownOf(e, s, ref))).catch(() => {}); } catch { /* sin permiso: queda el portapapeles interno */ }
        render(); return;
      }
      if (!['fx', 'sum'].includes(id) && !id.startsWith('fn:')) snap();
      if (id === 'paste') doPaste();
      else
      if (id === 'fx') { startEdit(inp().value.startsWith('=') ? inp().value : '='); return; }
      if (id.startsWith('fn:')) { startEdit(`=${id.slice(3)}(`); return; }
      if (id === 'sum') { const f = autoSum(s, ui.anchor); if (!f) throw new Error('Seleziona la cella sotto (o a destra) dei numeri da sommare.'); startEdit(f); say('Premi Invio per confermare la formula.'); return; }
      if (id.startsWith('chart:')) {
        let a = ui.anchor, b = ui.focus;
        if (a === b) { const ar = usedArea(s); if (!ar) throw new Error('Scrivi prima i dati da rappresentare.'); a = 'A1'; b = refName(ar.right, ar.bottom); }
        const g = rangeOf(a, b);
        if (g.r2 === g.r1) throw new Error('Seleziona i dati da rappresentare, per esempio A1:B5.');
        const wrap = root.querySelector('.xl-gridwrap'), td = root.querySelector(`[data-cell="${refName(1, Math.min(ROWS, g.r2 + 1))}"]`);
        const wr = wrap.getBoundingClientRect(), tr = td?.getBoundingClientRect();
        const cid = 'g' + Date.now().toString(36);
        const n = s.charts?.length ?? 0, wide = (root.querySelector('.xl-scroll')?.clientWidth ?? 0) > 760, ar2 = usedArea(s);
        (s.charts ??= []).push(wide ? { id: cid, type: id.slice(6), range: rangeText(a, b), x: 40 + 88 * (Math.max(ar2?.right ?? 1, g.c2) + 1) + 16 + 30 * n, y: 34 + 30 * n } : { id: cid, type: id.slice(6), range: rangeText(a, b), x: 48 + 36 * n, y: Math.round(tr ? tr.bottom - wr.top + 18 : 120) + 36 * n });
        if (s.charts.length > 4) s.charts.shift();
        ui.chartSel = cid; ui.msg = 'Grafico creato. Trascinalo dalla barra in alto; si aggiorna quando cambi i dati.';
      } else
      if (id === 'bold') setStyle('b', true, true);
      else if (id === 'italic') setStyle('i', true, true);
      else if (id === 'under') setStyle('u', true, true);
      else if (id === 'sz+' || id === 'sz-') {
        const SZ = [8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 28, 36];
        for (const r of cellsInRange()) { const cur = styleOf(s, r).sz || 11, i = SZ.findIndex((x) => x >= cur), k = id === 'sz+' ? Math.min(SZ.length - 1, (SZ[i] === cur ? i : i - 1) + 1) : Math.max(0, i - 1); const o = (s.styles[r] ??= {}); o.sz = SZ[k]; if (o.sz === 11) delete o.sz; if (!Object.keys(o).length) delete s.styles[r]; }
      } else if (id === 'dec+' || id === 'dec-') {
        for (const r of cellsInRange()) {
          const v = valueOf(s, r); if (typeof v !== 'number') continue;
          const o = (s.styles[r] ??= {}), f = fmtOf(e, s, r), cur = o.dec ?? (f === 'eur' ? 2 : f === 'pct' ? decimalsOf(v * 100) : f === 'num' ? 2 : decimalsOf(v));
          o.dec = Math.max(0, Math.min(8, cur + (id === 'dec+' ? 1 : -1)));
        }
      }
      else if (id.startsWith('al-')) setStyle('al', id.slice(3));
      else if (id === 'gen' || id === 'eur' || id === 'pct' || id === 'num') { setStyle('fmt', id); for (const r of cellsInRange()) { if (s.styles[r]) delete s.styles[r].dec; } }
      else if (id === 'fillDown') ui.msg = fillRange();
      else if (id === 'asc' || id === 'desc') {
        const a = area(e, s); if (!a) throw new Error('Non ci sono dati da ordinare.');
        const p = parseRef(ui.anchor);
        if (p.c > a.right) throw new Error('Seleziona una cella dentro la tabella dei dati.');
        sortRows(s, a, p.c, id === 'desc'); ui.msg = 'Elenco ordinato.';
      } else if (id === 'filter') { s.flags.filterOn = !s.flags.filterOn; if (!s.flags.filterOn) s.filter = null; ui.msg = s.flags.filterOn ? 'Clicca la freccia ▾ nell’intestazione di una colonna.' : 'Filtro disattivato.'; }
      else if (id === 'clearFilter') { s.filter = null; ui.msg = 'Tutte le righe sono visibili.'; }
    } catch (err) { ui.msg = err.message; }
    save(); render(); focusCell();
  };

  // ----- eventos -----
  const openFile = (id) => {
    const book = id === 'book', target = book ? curEx().id : id === 'app' ? FREE.id : id;
    ui.win = { id: target, book, min: false, max: window.matchMedia('(max-width: 760px)').matches };
    ui.tab = 'Home'; ui.anchor = ui.focus = 'A1'; ui.menu = null; ui.editing = false; ui.msg = ''; ui.chartSel = null;
    if (book) for (const x of EXERCISES) if (!st.opened.includes(x.id)) st.opened.push(x.id);
    winSheet(); save(); render(); focusCell();
  };
  root.addEventListener('click', (ev) => {
    const t = ev.target;
    const icn = t.closest('[data-dicon]');
    if (icn) {
      const id = icn.dataset.dicon, now = Date.now();
      if (id === 'bin') { ui.iconSel = id; render(); say('Il Cestino è vuoto.'); return; }
      if (ui.iconSel === id && now - ui.lastTap.t < 600) { ui.iconSel = null; openFile(id); return; }
      ui.iconSel = id; ui.lastTap = { ref: id, t: now }; render(); root.querySelector(`[data-dicon="${id}"]`)?.focus();
      return;
    }
    if (t.closest('[data-close]')) { onClose?.(); return; }
    const ex = t.closest('[data-ex]'); if (ex) { st.ex = Number(ex.dataset.ex); if (ui.win?.book) { ui.win.id = EXERCISES[st.ex].id; ui.anchor = ui.focus = 'A1'; ui.editing = false; ui.menu = null; } save(); render(); return; }
    const sh = t.closest('[data-sheet]'); if (sh) { if (ui.editing) commit(); st.ex = EXERCISES.findIndex((x) => x.id === sh.dataset.sheet); ui.win.id = sh.dataset.sheet; ui.anchor = ui.focus = 'A1'; ui.menu = null; ui.editing = false; ui.msg = ''; ui.chartSel = null; winSheet(); save(); render(); return; }
    const sug = t.closest('[data-sug]'); if (sug) { insertSuggestion(sug.dataset.sug); return; }
    const cdel = t.closest('[data-chart-del]'); if (cdel) { const s = winSheet(); s.charts = (s.charts ?? []).filter((c) => c.id !== cdel.dataset.chartDel); ui.chartSel = null; save(); render(); return; }
    const chart = t.closest('[data-chart]'); if (chart) { if (ui.chartSel !== chart.dataset.chart) { ui.chartSel = chart.dataset.chart; root.querySelectorAll('.xl-chart').forEach((c) => c.classList.toggle('sel', c === chart)); } return; }
    const act = t.closest('[data-act]');
    if (act && act.dataset.act === 'reset') { const e = curEx(); delete st.sheets[e.id]; delete st.done?.[e.id]; if (ui.win?.id === e.id) { ui.anchor = ui.focus = 'A1'; ui.editing = false; ui.chartSel = null; } save(); render(); return; }
    const tb = t.closest('[data-tb]'); if (tb && ui.win) { ui.win.min = !ui.win.min; render(); return; }
    const w = t.closest('[data-win]');
    if (w) { if (w.dataset.win === 'close') ui.win = null; else if (w.dataset.win === 'min') ui.win.min = true; else ui.win.max = !ui.win.max; ui.menu = null; render(); return; }
    const tab = t.closest('[data-xtab]'); if (tab) { ui.tab = tab.dataset.xtab; render(); return; }
    const clr = t.closest('[data-clr]');
    if (clr) { snap(); const s = winSheet(); const prev = ui.pop; ui.pop = null; if (clr.dataset.clr === '') setStyle(clr.dataset.prop, null); else setStyle(clr.dataset.prop, clr.dataset.clr); void prev; save(); render(); focusCell(); return; }
    const bdr = t.closest('[data-bd]');
    if (bdr) { snap(); applyBorders(winSheet(), selRange(), bdr.dataset.bd); ui.pop = null; save(); render(); focusCell(); return; }
    const rb = t.closest('[data-rb]'); if (rb && rb.dataset.rb.startsWith('pop:')) { if (ui.pop?.kind === rb.dataset.rb.slice(4)) { ui.pop = null; render(); } else openPop(rb.dataset.rb.slice(4), rb); return; }
    if (rb) { if (!rb.classList.contains('dis')) run(rb.dataset.rb); else say('Questa funzione non è disponibile nel laboratorio.'); return; }
    const fb = t.closest('[data-fb]'); if (fb) { cancel(); return; }
    const arrow = t.closest('[data-filter-col]');
    if (arrow) { const c = Number(arrow.dataset.filterCol); ui.menu = ui.menu?.col === c ? null : { col: c }; render(); return; }
    const fv = t.closest('[data-fv]');
    if (fv) { const s = winSheet(), c = ui.menu.col; if (fv.dataset.fv === '') s.filter = null; else { s.filter = { col: c, value: fv.dataset.fv }; s.flags.filtered = true; } ui.menu = null; ui.msg = s.filter ? `Vedi solo le righe con «${s.filter.value}». Le altre sono nascoste, non cancellate.` : 'Tutte le righe sono visibili.'; save(); render(); return; }
    if (ui.menu && !t.closest('.xl-menu')) { ui.menu = null; root.querySelector('.xl-menu')?.remove(); }
    if (ui.pop && !t.closest('.xl-pop')) { ui.pop = null; root.querySelector('.xl-pop')?.remove(); }
  });
  root.addEventListener('dblclick', (ev) => {
    const h = ev.target.closest('[data-handle]');
    if (h) { ev.preventDefault(); return; }
    if (ev.target.closest('[data-cell]') && !ev.target.closest('[data-filter-col]')) startEdit(raw());
  });
  root.addEventListener('pointerdown', (ev) => {
    const td = ev.target.closest('[data-cell]');
    if (!td || ev.target.closest('[data-filter-col]') || ev.button > 0) return;
    const ref = td.dataset.cell;
    if (ev.target.closest('[data-handle]')) {
      if (ui.editing) return;
      ev.preventDefault(); ui.fh = { g: selRange(), t: null, moved: false, x: ev.clientX, y: ev.clientY }; ev.target.closest('[data-handle]').setPointerCapture?.(ev.pointerId); return;
    }
    if (ui.editing && pointMode()) { ev.preventDefault(); pointInsert(ref, ref); ui.focus = ref; ui.drag = ev.pointerType === 'mouse'; return; }
    if (ui.editing) commit();
    const now = Date.now(), same = ui.lastTap.ref === ref && now - ui.lastTap.t < 450 && ev.pointerType !== 'mouse';
    ui.lastTap = { ref, t: now };
    if (ev.shiftKey) { selectCell(ref, true); return; }
    selectCell(ref);
    ui.drag = ev.pointerType === 'mouse';
    if (same) startEdit(raw());
  });
  const fhRect = (g, ref) => {
    const p = parseRef(ref), dv = p.r > g.r2 ? p.r - g.r2 : p.r < g.r1 ? p.r - g.r1 : 0, dh = p.c > g.c2 ? p.c - g.c2 : p.c < g.c1 ? p.c - g.c1 : 0;
    if (!dv && !dh) return null;
    const vert = Math.abs(dv) >= Math.abs(dh), d = vert ? dv : dh, dir = vert ? (d > 0 ? 'down' : 'up') : (d > 0 ? 'right' : 'left');
    const r = { ...g }; if (dir === 'down') r.r2 += d; else if (dir === 'up') r.r1 += d; else if (dir === 'right') r.c2 += d; else r.c1 += d;
    return { dir, count: Math.abs(d), rect: r };
  };
  const paintFillPrev = () => {
    root.querySelectorAll('.fillprev').forEach((td) => td.classList.remove('fillprev'));
    const f = ui.fh?.t && fhRect(ui.fh.g, ui.fh.t); if (!f) return;
    for (let r = f.rect.r1; r <= f.rect.r2; r++) for (let c = f.rect.c1; c <= f.rect.c2; c++) root.querySelector(`[data-cell="${refName(c, r)}"]`)?.classList.add('fillprev');
  };
  root.addEventListener('pointermove', (ev) => {
    if (ui.fh) {
      if (Math.hypot(ev.clientX - ui.fh.x, ev.clientY - ui.fh.y) > 6) ui.fh.moved = true;
      const td = document.elementFromPoint(ev.clientX, ev.clientY)?.closest?.('[data-cell]');
      if (ui.fh.moved && td && td.dataset.cell !== ui.fh.t) { ui.fh.t = td.dataset.cell; paintFillPrev(); }
      return;
    }
    if (!ui.drag) return;
    const td = document.elementFromPoint(ev.clientX, ev.clientY)?.closest?.('[data-cell]');
    if (!td || td.dataset.cell === ui.focus) return;
    if (ui.point?.a) { ui.focus = td.dataset.cell; pointInsert(ui.point.a, ui.focus); }
    else if (!ui.editing) { ui.focus = td.dataset.cell; paintSel(); }
  });
  const endFill = () => {
    const fh = ui.fh; if (!fh) return; ui.fh = null; root.querySelectorAll('.fillprev').forEach((td) => td.classList.remove('fillprev'));
    try {
      if (fh.moved && fh.t) {
        const f = fhRect(fh.g, fh.t); if (!f) return;
        snap(); setSel(autoFill(winSheet(), fh.g, f.dir, f.count)); ui.msg = 'Riempimento automatico: Excel continua la serie (numeri, mesi, giorni) o copia la formula.';
      } else {
        const now = Date.now();
        if (now - ui.lastTap.t < 500 && ui.lastTap.ref === 'handle') { ui.lastTap = { ref: '', t: 0 }; dblFill(); } else { ui.lastTap = { ref: 'handle', t: now }; return; }
      }
    } catch (err) { ui.msg = err.message; }
    save(); render(); focusCell();
  };
  root.addEventListener('pointerup', endFill); root.addEventListener('pointercancel', () => { ui.fh = null; });
  const endDrag = () => { if (ui.drag) { ui.drag = false; if (ui.editing && ui.point) { inp().focus(); } else focusCell(); } };
  root.addEventListener('pointerup', endDrag); root.addEventListener('pointercancel', endDrag);
  root.addEventListener('focusin', (ev) => { if (ev.target.id === 'xl-input') { ui.editing = true; root.querySelectorAll('.xl-fbtns [data-fb],.xl-fbtns [type=submit]').forEach((b) => b.classList.add('on')); refreshEdit(); } });
  root.addEventListener('input', (ev) => {
    if (ev.target.id !== 'xl-input') return;
    ui.editing = true; if (ev.inputType) ui.point = null;
    root.querySelector('.xl-cell.sel span')?.replaceChildren(document.createTextNode(ev.target.value));
    ui.sugIdx = 0; refreshEdit();
  });
  root.addEventListener('submit', (ev) => {
    if (ev.target.id === 'xl-form') { ev.preventDefault(); if (document.activeElement?.id === 'xl-name') return; commit('down'); }
  });
  root.addEventListener('keydown', (ev) => {
    const t = ev.target;
    if (t.id === 'xl-name') {
      if (ev.key === 'Enter') { ev.preventDefault(); const m = /^([A-L]\d{1,3})(?::([A-L]\d{1,3}))?$/.exec(t.value.trim().toUpperCase()); if (m && parseRef(m[1]) && parseRef(m[1]).r <= ROWS && (!m[2] || (parseRef(m[2]) && parseRef(m[2]).r <= ROWS))) { ui.anchor = m[1]; ui.focus = m[2] || m[1]; save(); paintSel(); focusCell(); } else { say('Riferimento non valido.'); t.value = rangeText(ui.anchor, ui.focus); } }
      return;
    }
    if (t.id === 'xl-input') {
      if (ui.sug?.length && (ev.key === 'ArrowDown' || ev.key === 'ArrowUp')) { ev.preventDefault(); ui.sugIdx = (ui.sugIdx + (ev.key === 'ArrowDown' ? 1 : ui.sug.length - 1)) % ui.sug.length; updateAssist(); return; }
      if (ui.sug?.length && ev.key === 'Tab') { ev.preventDefault(); insertSuggestion(ui.sug[ui.sugIdx].name); return; }
      if (ev.key === 'Escape') { ev.preventDefault(); cancel(); } else if (ev.key === 'Tab') { ev.preventDefault(); commit('right'); } else if (ev.key === 'Enter') { ev.preventDefault(); commit('down'); }
      return;
    }
    const icn = t.closest?.('[data-dicon]');
    if (icn && ev.key === 'Enter') { ev.preventDefault(); const id = icn.dataset.dicon; if (id !== 'bin') openFile(id); return; }
    const cell = t.closest?.('[data-cell]');
    if (!cell) return;
    if ((ev.ctrlKey || ev.metaKey) && !ev.altKey) {
      const k = ev.key.toLowerCase(), map = { c: 'copy', x: 'cut', z: ev.shiftKey ? 'redo' : 'undo', y: 'redo', b: 'bold', i: 'italic', u: 'under', d: 'fillDown' };
      if (k === 'v') { if (ui.clip) { ev.preventDefault(); run('paste'); } return; }
      if (k === 'a') { ev.preventDefault(); const ar = usedArea(winSheet()); ui.anchor = 'A1'; ui.focus = ar ? refName(ar.right, ar.bottom) : 'A1'; paintSel(); return; }
      if (map[k]) { ev.preventDefault(); run(map[k]); return; }
    }
    if (ev.key === 'Escape' && ui.clip) { ui.clip = null; render(); focusCell(); return; }
    const p = parseRef(ui.anchor);
    const mv = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], Tab: [ev.shiftKey ? -1 : 1, 0], Enter: [0, ev.shiftKey ? -1 : 1] }[ev.key];
    if (mv) {
      ev.preventDefault();
      const c = Math.min(COLS, Math.max(1, (ev.shiftKey && ui.focus ? parseRef(ui.focus).c : p.c) + mv[0])), r = Math.min(ROWS, Math.max(1, (ev.shiftKey && ev.key.startsWith('Arrow') ? parseRef(ui.focus).r : p.r) + mv[1]));
      if (ev.shiftKey && ev.key.startsWith('Arrow')) { selectCell(refName(c, r), true); } else selectCell(refName(c, r));
      focusCell(); return;
    }
    if (ev.key === 'F2') { ev.preventDefault(); startEdit(raw()); return; }
    if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); const s = winSheet(); for (const r of cellsInRange()) delete s.cells[r]; save(); render(); focusCell(); return; }
    if (ev.key.length === 1 && !ev.ctrlKey && !ev.metaKey && !ev.altKey) { ev.preventDefault(); startEdit(ev.key); }
  });
  let cd = null;
  root.addEventListener('pointerdown', (ev) => {
    const bar = ev.target.closest('[data-chart-drag]'); if (!bar || ev.target.closest('[data-chart-del]')) return;
    const el = bar.closest('.xl-chart'), c = (winSheet().charts ?? []).find((x) => x.id === bar.dataset.chartDrag); if (!c) return;
    cd = { c, el, sx: ev.clientX, sy: ev.clientY, x0: c.x, y0: c.y }; ui.chartSel = c.id; root.querySelectorAll('.xl-chart').forEach((q) => q.classList.toggle('sel', q === el));
    bar.setPointerCapture?.(ev.pointerId); ev.preventDefault();
  });
  root.addEventListener('pointermove', (ev) => { if (!cd) return; cd.c.x = Math.max(0, Math.round(cd.x0 + ev.clientX - cd.sx)); cd.c.y = Math.max(0, Math.round(cd.y0 + ev.clientY - cd.sy)); cd.el.style.left = cd.c.x + 'px'; cd.el.style.top = cd.c.y + 'px'; });
  const endChart = () => { if (cd) { cd = null; save(); } };
  root.addEventListener('pointerup', endChart); root.addEventListener('pointercancel', endChart);
  root.addEventListener('paste', (ev) => {
    if (!ui.win || ev.target.closest?.('input') || ui.clip) return;
    const text = ev.clipboardData?.getData('text/plain'); if (!text) return;
    ev.preventDefault(); snap(); setSel(pasteText(winSheet(), text, ui.anchor)); ui.msg = 'Incollato.'; save(); render(); focusCell();
  });
  const tick = setInterval(() => { if (!root.isConnected) { clearInterval(tick); return; } const c = clock(), el = root.querySelector('#pc-clock'); if (el) el.innerHTML = `${c.t}<br>${c.d}`; }, 20000);
  render();
  return { state: () => st, ui, open: openFile };
}
