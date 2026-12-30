// Funciones puras del laboratorio «PC virtuale»: relleno automático (series), copiar/pegar, formatos, bordes y deshacer.
// Sin DOM: se prueban con node --test. Usa el modelo de sheet-lab.js (sheet.cells, sheet.styles).
const { parseRef, refName, colName, colNum, isFormula, parseNumber, valueOf, inferFormat, dateText, serialDate, Err } = await import(`./sheet-lab.js${new URL(import.meta.url).search}`);

export const MAX_COLS = 26;
export const MAX_ROWS = 100;
const MONTHS = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const MONTHS_S = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
const DAYS = ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica'];
const DAYS_S = ['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom'];
const LISTS = [MONTHS, MONTHS_S, DAYS, DAYS_S];
const DATE = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
const TRAIL = /^(.*?)(\d+)$/;

/** Copia una fórmula desplazando las referencias relativas (dc columnas, dr filas). Los $ bloquean. */
export function shiftFormula(raw, dc, dr) {
  if (!isFormula(raw)) return raw;
  return raw.split(/("(?:[^"]|"")*")/).map((part, i) => (i % 2 ? part : part.replace(/(^|[^A-Za-z0-9.$_])(\$?)([A-Za-z])(\$?)(\d{1,3})(?![A-Za-z0-9(])/g, (m, pre, ac, c, ar, row) => {
    const col = ac ? colNum(c.toUpperCase()) : colNum(c.toUpperCase()) + dc, r = ar ? Number(row) : Number(row) + dr;
    if (col < 1 || col > MAX_COLS || r < 1 || r > 999) return `${pre}#RIF!`;
    return `${pre}${ac}${colName(col)}${ar}${r}`;
  }))).join('');
}

const cleanNum = (n) => String(Math.round(n * 1e9) / 1e9).replace('.', ',');
const matchCase = (src, out) => (src.length > 1 && src === src.toUpperCase() ? out.toUpperCase() : src[0] === src[0].toUpperCase() ? out[0].toUpperCase() + out.slice(1) : out);
const listOf = (txt) => { const w = txt.toLowerCase(); for (const L of LISTS) { const i = L.indexOf(w); if (i >= 0) return { L, i }; } return null; };
const pad = (n) => String(n).padStart(2, '0');
function addDays(txt, n) {
  const m = DATE.exec(txt), d = new Date(Date.UTC(Number(m[3]), Number(m[2]) - 1, Number(m[1]) + n));
  return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
}
const isNumRaw = (v) => !isFormula(v) && parseNumber(String(v)) !== null;

/**
 * Valores que continúan una línea de celdas `vals` (en el orden del relleno), `count` pasos más.
 * Devuelve [{ from: índice de la celda origen, raw }].
 */
export function seriesFor(vals, count) {
  const L = vals.length, out = [];
  const cycle = (k) => ({ from: (k - 1) % L, raw: vals[(k - 1) % L] });
  if (vals.some(isFormula)) { for (let k = 1; k <= count; k++) out.push(cycle(k)); return out; }
  if (vals.every((v) => v !== undefined && v !== '' && isNumRaw(v))) {
    const nums = vals.map((v) => parseNumber(String(v))), step = L > 1 ? (nums[L - 1] - nums[0]) / (L - 1) : 0;
    for (let k = 1; k <= count; k++) out.push({ from: (k - 1) % L, raw: L > 1 ? cleanNum(nums[L - 1] + step * k) : vals[0] });
    return out;
  }
  if (vals.every((v) => typeof v === 'string' && DATE.test(v))) {
    const t = (v) => { const m = DATE.exec(v); return Date.UTC(Number(m[3]), Number(m[2]) - 1, Number(m[1])) / 864e5; };
    const step = L > 1 ? Math.round((t(vals[L - 1]) - t(vals[0])) / (L - 1)) : 1;
    for (let k = 1; k <= count; k++) out.push({ from: (k - 1) % L, raw: addDays(vals[L - 1], step * k) });
    return out;
  }
  const lists = vals.map((v) => (typeof v === 'string' ? listOf(v) : null));
  if (lists.every((x) => x && x.L === lists[0].L)) {
    const n = lists[0].L.length, step = L > 1 ? (((lists[1].i - lists[0].i) % n) + n) % n || 1 : 1;
    for (let k = 1; k <= count; k++) out.push({ from: (k - 1) % L, raw: matchCase(vals[L - 1], lists[0].L[(lists[L - 1].i + step * k) % n]) });
    return out;
  }
  const trails = vals.map((v) => (typeof v === 'string' ? TRAIL.exec(v) : null));
  if (trails.every((m) => m && m[1] === trails[0][1])) {
    const nums = trails.map((m) => Number(m[2])), width = trails[0][2].length, step = L > 1 ? (nums[L - 1] - nums[0]) / (L - 1) : 1;
    for (let k = 1; k <= count; k++) out.push({ from: (k - 1) % L, raw: `${trails[0][1]}${String(Math.max(0, Math.round(nums[L - 1] + step * k))).padStart(width, '0')}` });
    return out;
  }
  for (let k = 1; k <= count; k++) out.push(cycle(k));
  return out;
}

/** Rellena desde el rango `g` {c1,c2,r1,r2} hacia `dir` (down|up|right|left) `count` celdas. Devuelve el rango final. */
export function autoFill(sheet, g, dir, count) {
  sheet.styles ??= {};
  const vertical = dir === 'down' || dir === 'up', fwd = dir === 'down' || dir === 'right';
  const lines = vertical ? g.c2 - g.c1 + 1 : g.r2 - g.r1 + 1, len = vertical ? g.r2 - g.r1 + 1 : g.c2 - g.c1 + 1;
  const at = (line, pos) => (vertical ? refName(g.c1 + line, fwd ? g.r1 + pos : g.r2 - pos) : refName(fwd ? g.c1 + pos : g.c2 - pos, g.r1 + line));
  for (let line = 0; line < lines; line++) {
    const refs = Array.from({ length: len }, (_, i) => at(line, i)), vals = refs.map((r) => sheet.cells[r]);
    const gen = seriesFor(vals, count);
    gen.forEach((item, k) => {
      const pos = len + k, tgt = at(line, pos), p = parseRef(tgt);
      if (!p || p.r < 1 || p.r > MAX_ROWS || p.c > MAX_COLS) return;
      const src = refs[item.from], sp = parseRef(src);
      const off = pos - item.from, sign = fwd ? 1 : -1;
      const raw = isFormula(item.raw) ? shiftFormula(item.raw, vertical ? 0 : off * sign, vertical ? off * sign : 0) : item.raw;
      if (raw === undefined || raw === '') delete sheet.cells[tgt]; else sheet.cells[tgt] = raw;
      if (sheet.styles[src]) sheet.styles[tgt] = JSON.parse(JSON.stringify(sheet.styles[src])); else delete sheet.styles[tgt];
      void sp;
    });
  }
  const e = { ...g };
  if (dir === 'down') e.r2 += count; else if (dir === 'up') e.r1 -= count; else if (dir === 'right') e.c2 += count; else e.c1 -= count;
  e.r1 = Math.max(1, e.r1); e.c1 = Math.max(1, e.c1); e.r2 = Math.min(MAX_ROWS, e.r2); e.c2 = Math.min(MAX_COLS, e.c2);
  return e;
}

/** Última fila a la que llega el doble clic en el cuadradito: sigue la columna vecina con datos. */
export function autoFillEnd(sheet, g) {
  for (const c of [g.c1 - 1, g.c2 + 1]) {
    if (c < 1 || c > MAX_COLS) continue;
    let r = g.r2;
    while (r + 1 <= MAX_ROWS && sheet.cells[refName(c, r + 1)] !== undefined && sheet.cells[refName(c, r + 1)] !== '') r++;
    if (r > g.r2) return r;
  }
  return g.r2;
}

// ---------- copiar / cortar / pegar ----------
export function copyRange(sheet, g, cut = false) {
  const cells = [];
  for (let r = g.r1; r <= g.r2; r++) { const row = []; for (let c = g.c1; c <= g.c2; c++) { const ref = refName(c, r); row.push({ raw: sheet.cells[ref], style: sheet.styles?.[ref] ? JSON.parse(JSON.stringify(sheet.styles[ref])) : undefined }); } cells.push(row); }
  return { c1: g.c1, r1: g.r1, w: g.c2 - g.c1 + 1, h: g.r2 - g.r1 + 1, cells, cut };
}
export const clipText = (clip, display) => clip.cells.map((row, i) => row.map((_, j) => display(refName(clip.c1 + j, clip.r1 + i))).join('\t')).join('\n');
/** Pega `clip` con su esquina en `at`. Si se cortó, las fórmulas no se desplazan y el origen se vacía. */
export function pasteClip(sheet, clip, at) {
  sheet.styles ??= {};
  const p = parseRef(at), written = [];
  if (clip.cut) for (let i = 0; i < clip.h; i++) for (let j = 0; j < clip.w; j++) { const ref = refName(clip.c1 + j, clip.r1 + i); delete sheet.cells[ref]; delete sheet.styles[ref]; }
  clip.cells.forEach((row, i) => row.forEach((cell, j) => {
    const c = p.c + j, r = p.r + i;
    if (c > MAX_COLS || r > MAX_ROWS) return;
    const ref = refName(c, r), raw = cell.raw === undefined || cell.raw === '' ? undefined : clip.cut ? cell.raw : shiftFormula(cell.raw, c - (clip.c1 + j), r - (clip.r1 + i));
    if (raw === undefined) delete sheet.cells[ref]; else sheet.cells[ref] = raw;
    if (cell.style) sheet.styles[ref] = JSON.parse(JSON.stringify(cell.style)); else delete sheet.styles[ref];
    written.push(ref);
  }));
  return { range: { c1: p.c, r1: p.r, c2: Math.min(MAX_COLS, p.c + clip.w - 1), r2: Math.min(MAX_ROWS, p.r + clip.h - 1) }, written };
}
/** Pega texto de otra aplicación (columnas con tabulador, filas con salto de línea) como valores. */
export function pasteText(sheet, text, at) {
  const p = parseRef(at), rows = text.replace(/\r/g, '').replace(/\n$/, '').split('\n').slice(0, MAX_ROWS);
  let w = 1;
  rows.forEach((line, i) => line.split('\t').slice(0, MAX_COLS).forEach((v, j) => {
    const c = p.c + j, r = p.r + i; w = Math.max(w, j + 1);
    if (c > MAX_COLS || r > MAX_ROWS) return;
    const ref = refName(c, r); if (v === '') delete sheet.cells[ref]; else sheet.cells[ref] = v.slice(0, 200);
  }));
  return { c1: p.c, r1: p.r, c2: Math.min(MAX_COLS, p.c + w - 1), r2: Math.min(MAX_ROWS, p.r + rows.length - 1) };
}

// ---------- formatos ----------
const group = (s) => s.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
function fixed(n, d) { const neg = n < 0 && Math.round(Math.abs(n) * 10 ** d) > 0 ? '-' : ''; const [i, f] = Math.abs(n).toFixed(d).split('.'); return `${neg}${group(i)}${f ? ',' + f : ''}`; }
/** Texto de un número según el formato elegido; null si se usa la visualización predeterminada. */
export function formatCell(v, fmt, dec) {
  if (typeof v !== 'number') return null;
  if (fmt === 'date') return dateText(v);
  if (fmt === 'datel') { const x = serialDate(v); return `${DAYS[x.w]} ${x.d} ${MONTHS[x.m - 1]} ${x.y}`; }
  if (fmt === 'cont') return `${fixed(v, dec ?? 2)} € `;
  if (fmt === 'sci') return v.toExponential(dec ?? 2).toUpperCase().replace('.', ',').replace(/E([+-])(\d)$/, 'E$10$2');
  if (fmt === 'pct') return `${fixed(v * 100, dec ?? 0)}%`;
  if (fmt === 'eur') return `${fixed(v, dec ?? 2)} €`;
  if (fmt === 'num') return fixed(v, dec ?? 2);
  if (dec !== undefined && dec !== null) return fixed(v, dec);
  return null;
}
/** Texto que muestra una celda, con su formato (propio o el que Excel deduce). */
export function textOf(sheet, ref) {
  const v = valueOf(sheet, ref);
  if (v === '') return '';
  if (v instanceof Err) return v.code;
  if (typeof v === 'boolean') return v ? 'VERO' : 'FALSO';
  if (typeof v !== 'number') return String(v);
  const st = sheet.styles?.[ref], f = st?.fmt === 'gen' ? undefined : st?.fmt ?? inferFormat(sheet, ref), raw = sheet.cells[ref];
  const dec = st?.dec ?? (!st?.fmt && f === 'pct' && !isFormula(raw) ? (/,(\d+)\s*%/.exec(raw)?.[1].length ?? 0) : undefined);
  return formatCell(v, f, dec) ?? generalText(v);
}
/** Formato Generale: sin puntos de millar, hasta 9 decimales. */
export function generalText(v) {
  const a = Math.abs(v);
  if (a !== 0 && (a >= 1e11 || a < 1e-9)) return v.toExponential(5).toUpperCase().replace(/\.?0+E/, 'E').replace('.', ',');
  return String(Number(v.toPrecision(11))).replace('.', ',');
}
/** Cantidad de decimales que muestra hoy un valor (para «Aumenta decimali»). */
export const decimalsOf = (v) => { const s = String(Math.round(v * 1e6) / 1e6).split('.')[1]; return s ? s.length : 0; };

// ---------- bordes ----------
export const BORDER_MODES = [['b', 'Bordo inferiore'], ['t', 'Bordo superiore'], ['l', 'Bordo sinistro'], ['r', 'Bordo destro'], ['none', 'Nessun bordo'], ['all', 'Tutti i bordi'], ['outer', 'Bordo esterno'], ['outerThick', 'Bordo esterno spesso'], ['bDouble', 'Bordo inferiore doppio'], ['bThick', 'Bordo inferiore spesso'], ['tb', 'Bordo superiore e inferiore'], ['tbThick', 'Bordo superiore e inferiore spesso'], ['tbDouble', 'Bordo superiore e inferiore doppio']];
// modo -> [lados base, estilo]; el estilo es true (sottile), 'thick' o 'double'
const BORDER_SPEC = { b: ['b', true], t: ['t', true], l: ['l', true], r: ['r', true], all: ['all', true], outer: ['outer', true], outerThick: ['outer', 'thick'], bDouble: ['b', 'double'], bThick: ['b', 'thick'], tb: ['tb', true], tbThick: ['tb', 'thick'], tbDouble: ['tb', 'double'] };
export function applyBorders(sheet, g, mode) {
  sheet.styles ??= {};
  const [base, style] = BORDER_SPEC[mode] ?? ['', true];
  for (let r = g.r1; r <= g.r2; r++) for (let c = g.c1; c <= g.c2; c++) {
    const ref = refName(c, r), o = (sheet.styles[ref] ??= {}), bd = { ...(o.bd || {}) };
    if (mode === 'none') { delete o.bd; } else {
      const top = r === g.r1, bot = r === g.r2, lef = c === g.c1, rig = c === g.c2;
      const sides = { all: ['t', 'b', 'l', 'r'], outer: [top && 't', bot && 'b', lef && 'l', rig && 'r'], tb: [top && 't', bot && 'b'], b: [bot && 'b'], t: [top && 't'], l: [lef && 'l'], r: [rig && 'r'] }[base].filter(Boolean);
      for (const sd of sides) bd[sd] = style;
      if (Object.keys(bd).length) o.bd = bd;
    }
    if (!Object.keys(o).length) delete sheet.styles[ref];
  }
}
/** Estilo CSS de un lado: true = 1px, 'thick' = 2px, 'double' = 3px double. */
const sideCss = (v) => (v === 'thick' ? '2px solid #000' : v === 'double' ? '3px double #000' : '1px solid #000');
/** CSS inline de los bordes de una celda; un borde inferior también puede venir del superior de la celda de abajo. */
export function borderCss(sheet, ref) {
  const p = parseRef(ref), st = (c, r) => sheet.styles?.[refName(c, r)]?.bd || {};
  const own = st(p.c, p.r), below = p.r < MAX_ROWS ? st(p.c, p.r + 1) : {}, right = p.c < MAX_COLS ? st(p.c + 1, p.r) : {};
  const css = [];
  if (own.b || below.t) css.push(`border-bottom:${sideCss(own.b || below.t)}`);
  if (own.r || right.l) css.push(`border-right:${sideCss(own.r || right.l)}`);
  if (own.t && p.r === 1) css.push(`border-top:${sideCss(own.t)}`);
  if (own.l && p.c === 1) css.push(`border-left:${sideCss(own.l)}`);
  return css.join(';');
}

// ---------- deshacer ----------
export const snapshot = (sheet) => JSON.stringify({ cells: sheet.cells, styles: sheet.styles ?? {}, charts: sheet.charts ?? [], filter: sheet.filter, flags: sheet.flags });
export function restoreSnapshot(sheet, text) {
  const o = JSON.parse(text);
  sheet.cells = o.cells; sheet.styles = o.styles; sheet.charts = o.charts; sheet.filter = o.filter; sheet.flags = o.flags;
}
