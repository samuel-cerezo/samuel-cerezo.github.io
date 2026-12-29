// Operaciones de hoja del Excel simulado (sin DOM, con tests): combinar, insertar/eliminar, ordenar, filtrar,
// tablas, formato condicional, listas desplegables y tablas dinámicas.
const V = new URL(import.meta.url).search;
const { parseRef, refName, valueOf, isFormula, colName, Err, createSheet } = await import(`./sheet-lab.js${V}`);
const { shiftFormula, textOf, applyBorders } = await import(`./pc-edit.js${V}`);
export const COLS = 26, ROWS = 100, COL_W = 72, ROW_H = 20;

export function rangeOf(a, b = a) { const x = parseRef(a), y = parseRef(b); return { c1: Math.min(x.c, y.c), c2: Math.max(x.c, y.c), r1: Math.min(x.r, y.r), r2: Math.max(x.r, y.r) }; }
export const rangeText = (a, b = a) => gText(rangeOf(a, b));
export const gText = (g) => { const s = refName(g.c1, g.r1), e = refName(g.c2, g.r2); return s === e ? s : `${s}:${e}`; };
export const parseRange = (t) => { const m = /^\$?([A-Z])\$?(\d{1,3})(?::\$?([A-Z])\$?(\d{1,3}))?$/.exec(String(t).trim().toUpperCase()); if (!m) return null; const g = rangeOf(m[1] + m[2], (m[3] ?? m[1]) + (m[4] ?? m[2])); return g.r1 >= 1 && g.r2 <= ROWS ? g : null; };
export const inG = (g, c, r) => c >= g.c1 && c <= g.c2 && r >= g.r1 && r <= g.r2;
export const hits = (a, b) => a.c1 <= b.c2 && b.c1 <= a.c2 && a.r1 <= b.r2 && b.r1 <= a.r2;
export function* cellsIn(g) { for (let r = g.r1; r <= g.r2; r++) for (let c = g.c1; c <= g.c2; c++) yield refName(c, r); }
export const newSheet = (name, cells = {}) => Object.assign(createSheet(cells), { id: 's' + Math.random().toString(36).slice(2, 8), name, styles: {}, charts: [], merges: [], cols: {}, rows: {}, filters: {}, cf: [], dv: [], page: {} });
export const colW = (s, c) => s.cols?.[c] ?? COL_W;
export const rowH = (s, r) => {
  if (s.rows?.[r]) return s.rows[r];
  let h = ROW_H; for (let c = 1; c <= COLS; c++) { const st = s.styles?.[refName(c, r)]; if (st?.sz > 11) h = Math.max(h, Math.round(st.sz * 1.8)); if (st?.wrap) { const t = textOf(s, refName(c, r)); const w = colW(s, c) - 8; h = Math.max(h, Math.ceil((t.length * (st.sz ?? 11) * 0.68) / w) * ROW_H); } }
  return h;
};
/** Texto que se ve en una fila oculta por filtros o a mano. */
export function rowHidden(s, r) {
  if (s.hiddenRows?.[r]) return true;
  const fr = s.filterRange; if (!fr || r <= fr.r1 || r > fr.r2) return false;
  return Object.entries(s.filters ?? {}).some(([c, vals]) => !vals.includes(textOf(s, refName(Number(c), r))));
}

// ---------- región de datos ----------
const has = (s, c, r) => c >= 1 && r >= 1 && c <= COLS && r <= ROWS && (s.cells[refName(c, r)] ?? '') !== '';
/** Área de datos alrededor de una celda (Ctrl+Maiusc+*), rodeada de filas y columnas vacías. */
export function region(s, ref) {
  const p = parseRef(ref), g = { c1: p.c, c2: p.c, r1: p.r, r2: p.r };
  for (let ch = true; ch;) {
    ch = false;
    const row = (r) => { for (let c = g.c1 - 1; c <= g.c2 + 1; c++) if (has(s, c, r)) return true; return false; };
    const col = (c) => { for (let r = g.r1 - 1; r <= g.r2 + 1; r++) if (has(s, c, r)) return true; return false; };
    if (g.r1 > 1 && row(g.r1 - 1)) { g.r1--; ch = true; } if (g.r2 < ROWS && row(g.r2 + 1)) { g.r2++; ch = true; }
    if (g.c1 > 1 && col(g.c1 - 1)) { g.c1--; ch = true; } if (g.c2 < COLS && col(g.c2 + 1)) { g.c2++; ch = true; }
  }
  const empty = (vertical, k) => { for (const f of vertical ? cellsIn({ ...g, c1: k, c2: k }) : cellsIn({ ...g, r1: k, r2: k })) if ((s.cells[f] ?? '') !== '') return false; return true; };
  while (g.r2 > g.r1 && empty(false, g.r2)) g.r2--; while (g.r1 < g.r2 && empty(false, g.r1)) g.r1++;
  while (g.c2 > g.c1 && empty(true, g.c2)) g.c2--; while (g.c1 < g.c2 && empty(true, g.c1)) g.c1++;
  return [...cellsIn(g)].some((f) => (s.cells[f] ?? '') !== '') ? g : null;
}
export function usedRange(s) {
  let g = null;
  for (const k of Object.keys(s.cells)) { if ((s.cells[k] ?? '') === '') continue; const p = parseRef(k); if (!p) continue; g = g ? { c1: Math.min(g.c1, p.c), c2: Math.max(g.c2, p.c), r1: Math.min(g.r1, p.r), r2: Math.max(g.r2, p.r) } : { c1: p.c, c2: p.c, r1: p.r, r2: p.r }; }
  return g;
}
/** ¿La primera fila es de encabezados? Todo texto y, o bien hay números/fechas debajo, o bien está en negrita. */
export function hasHeader(s, g) {
  if (g.r2 === g.r1) return false;
  const top = [...cellsIn({ ...g, r2: g.r1 })];
  if (!top.every((f) => { const v = valueOf(s, f); return v === '' || typeof v === 'string'; })) return false;
  return true;
}
const rank = (v) => (v === '' ? 3 : v instanceof Err ? 2 : typeof v === 'number' ? 0 : 1);
export function compare(a, b) { const x = rank(a), y = rank(b); if (x !== y) return x - y; if (x === 0) return a - b; if (x === 1) return String(a).localeCompare(String(b), 'it', { sensitivity: 'base' }); return 0; }
/** Ordena las filas de `g` por la columna `col`. Mueve también los formatos y ajusta las fórmulas de la fila. */
export function sortRange(s, g, col, desc) {
  const rows = [];
  for (let r = g.r1; r <= g.r2; r++) rows.push({ r, key: valueOf(s, refName(col, r)), cells: Array.from({ length: g.c2 - g.c1 + 1 }, (_, i) => { const f = refName(g.c1 + i, r); return { raw: s.cells[f], st: s.styles?.[f] }; }) });
  rows.sort((x, y) => { const e1 = rank(x.key) === 3, e2 = rank(y.key) === 3; if (e1 || e2) return e1 - e2 || x.r - y.r; return (desc ? -1 : 1) * compare(x.key, y.key) || x.r - y.r; });
  rows.forEach((row, i) => row.cells.forEach((c, j) => { const r = g.r1 + i, f = refName(g.c1 + j, r); if (c.raw === undefined || c.raw === '') delete s.cells[f]; else s.cells[f] = shiftFormula(c.raw, 0, r - row.r); if (c.st) s.styles[f] = c.st; else delete s.styles[f]; }));
  s.flags.sorted = { col, desc };
}

// ---------- filtros ----------
export function toggleFilter(s, ref) {
  if (s.flags.filterOn) { s.flags.filterOn = false; s.filters = {}; s.filterRange = null; s.filter = null; return false; }
  const g = region(s, ref); if (!g) throw new Error('Impossibile applicare il comando. Fai clic su una cella dell’elenco e riprova.');
  s.flags.filterOn = true; s.filterRange = g; s.filters = {}; s.filter = null; return true;
}
export const filterValues = (s, c) => { const out = [], g = s.filterRange; for (let r = g.r1 + 1; r <= g.r2; r++) { const v = valueOf(s, refName(c, r)), t = textOf(s, refName(c, r)); if (!out.some((x) => x.t === t)) out.push({ t, v }); } return out.sort((a, b) => compare(a.v, b.v)).map((x) => x.t); };
/** vals = textos visibles; null quita el filtro de la columna. */
export function setFilter(s, c, vals) {
  s.filters ??= {};
  if (!vals || vals.length === filterValues(s, c).length) delete s.filters[c]; else { s.filters[c] = vals; s.flags.filtered = true; if (c === s.filterRange.c1 && vals.length === 1) s.flags.filterOne = vals[0]; }
  const k = Object.keys(s.filters)[0]; s.filter = k ? { col: Number(k), value: s.filters[k][0] ?? '' } : null;
}

// ---------- combinar ----------
export const mergeAt = (s, c, r) => (s.merges ?? []).find((m) => inG(m, c, r)) ?? null;
export function toggleMerge(s, g, center = true) {
  s.merges ??= []; const old = s.merges.filter((m) => hits(m, g));
  if (old.length) { s.merges = s.merges.filter((m) => !hits(m, g)); return false; }
  if (g.c1 === g.c2 && g.r1 === g.r2) throw new Error('Seleziona almeno due celle da unire.');
  const full = [...cellsIn(g)].filter((f) => (s.cells[f] ?? '') !== ''), tl = refName(g.c1, g.r1);
  const keep = full.length ? s.cells[full[0]] : undefined; for (const f of full) delete s.cells[f]; if (keep !== undefined) s.cells[tl] = keep;
  s.merges.push({ ...g }); if (center) (s.styles[tl] ??= {}).al = 'c';
  return true;
}

// ---------- insertar y eliminar filas/columnas ----------
const LIM = { r: ROWS, c: COLS };
/** Desplaza una línea (fila o columna) al insertar (n>0) o eliminar (n<0) en `at`. null = desaparece. */
const moveLine = (v, at, n, lim) => (n > 0 ? (v >= at ? (v + n > lim ? null : v + n) : v) : v >= at && v < at - n ? null : v >= at - n ? v + n : v);
function moveRange(g, ax, at, n) {
  const k1 = ax + '1', k2 = ax + '2', o = { ...g };
  if (n > 0) { if (g[k1] >= at) o[k1] += n; if (g[k2] >= at) o[k2] += n; } else { const end = at - n - 1; if (g[k1] >= at && g[k2] <= end) return null; o[k1] = g[k1] > end ? g[k1] + n : Math.min(g[k1], at); o[k2] = g[k2] > end ? g[k2] + n : g[k2] >= at ? at - 1 : g[k2]; }
  o[k2] = Math.min(o[k2], LIM[ax]); return o[k1] > LIM[ax] ? null : o;
}
export function moveFormula(raw, ax, at, n) {
  if (!isFormula(raw)) return raw;
  return raw.split(/("(?:[^"]|"")*")/).map((part, i) => (i % 2 ? part : part.replace(/(^|[^A-Za-z0-9.$_!])(\$?)([A-Za-z])(\$?)(\d{1,3})(?::(\$?)([A-Za-z])(\$?)(\d{1,3}))?(?![A-Za-z0-9(])/g, (m, pre, a1, c1, b1, r1, a2, c2, b2, r2) => {
    const p = parseRef(c1.toUpperCase() + r1); if (!p) return m;
    if (!c2) { const o = { c: p.c, r: p.r }; o[ax] = moveLine(o[ax], at, n, LIM[ax]); return o[ax] === null ? `${pre}#RIF!` : `${pre}${a1}${colName(o.c)}${b1}${o.r}`; }
    const q = parseRef(c2.toUpperCase() + r2), g = moveRange({ c1: p.c, c2: q.c, r1: p.r, r2: q.r }, ax, at, n);
    return g ? `${pre}${a1}${colName(g.c1)}${b1}${g.r1}:${a2}${colName(g.c2)}${b2}${g.r2}` : `${pre}#RIF!`;
  }))).join('');
}
export function shiftLines(s, ax, at, n) {
  const mv = (obj, fx) => { const out = {}; for (const [k, v] of Object.entries(obj ?? {})) { const p = parseRef(k); p[ax] = moveLine(p[ax], at, n, LIM[ax]); if (p[ax] !== null) out[refName(p.c, p.r)] = fx ? moveFormula(v, ax, at, n) : v; } return out; };
  s.cells = mv(s.cells, true); s.styles = mv(s.styles);
  const lines = ax === 'r' ? 'rows' : 'cols', ln = {}; for (const [k, v] of Object.entries(s[lines] ?? {})) { const t = moveLine(Number(k), at, n, LIM[ax]); if (t !== null) ln[t] = v; } s[lines] = ln;
  if (n > 0 && at > 1) for (let i = 0; i < n; i++) for (let j = 1; j <= (ax === 'r' ? COLS : ROWS); j++) { const src = ax === 'r' ? refName(j, at - 1) : refName(at - 1, j), dst = ax === 'r' ? refName(j, at + i) : refName(at + i, j); if (s.styles[src]) s.styles[dst] = structuredClone(s.styles[src]); }
  const rg = (list) => (list ?? []).map((x) => { const g = parseRange(x.range), o = g && moveRange(g, ax, at, n); return o ? { ...x, range: gText(o) } : null; }).filter(Boolean);
  s.merges = (s.merges ?? []).map((m) => moveRange(m, ax, at, n)).filter((m) => m && (m.c2 > m.c1 || m.r2 > m.r1));
  s.charts = rg(s.charts); s.cf = rg(s.cf); s.dv = rg(s.dv); if (s.table) s.table = rg([s.table])[0] ?? null;
  if (s.filterRange) { s.filterRange = moveRange(s.filterRange, ax, at, n); if (!s.filterRange || ax === 'c') { s.filters = {}; s.filter = null; if (!s.filterRange) s.flags.filterOn = false; } }
}

// ---------- tabla (Ctrl+T) ----------
export const TABLE_STYLES = { blu: ['#4472c4', '#d9e1f2'], verde: ['#70ad47', '#e2efda'], arancio: ['#ed7d31', '#fce4d6'], grigio: ['#7f7f7f', '#ededed'] };
export function makeTable(s, g, style = 'blu', header = true) {
  if (!header) { shiftLines(s, 'r', g.r1, 1); for (let c = g.c1; c <= g.c2; c++) s.cells[refName(c, g.r1)] = `Colonna${c - g.c1 + 1}`; g = { ...g, r2: Math.min(ROWS, g.r2 + 1) }; }
  s.table = { range: gText(g), style }; s.flags.filterOn = true; s.filterRange = g; s.filters = {}; s.filter = null;
}
export function tableStyle(s, c, r) {
  if (!s.table) return null; const g = (s.table.g = s.table.g?.t === s.table.range ? s.table.g : { ...parseRange(s.table.range), t: s.table.range });
  if (!inG(g, c, r)) return null; const [a, b] = TABLE_STYLES[s.table.style] ?? TABLE_STYLES.blu;
  return r === g.r1 ? { bg: a, fg: '#ffffff', b: true } : (r - g.r1) % 2 ? { bg: b } : {};
}
/** Al escribir justo debajo de una tabla, la tabla crece y copia sus fórmulas de columna. */
export function growTable(s, ref) {
  if (!s.table) return false; const p = parseRef(ref), g = parseRange(s.table.range);
  if (p.r !== g.r2 + 1 || p.c < g.c1 || p.c > g.c2 || p.r > ROWS) return false;
  for (let c = g.c1; c <= g.c2; c++) { const up = refName(c, g.r2), me = refName(c, p.r); if (s.styles[up] && !s.styles[me]) s.styles[me] = structuredClone(s.styles[up]); if (c !== p.c && !s.cells[me] && isFormula(s.cells[up])) s.cells[me] = shiftFormula(s.cells[up], 0, 1); }
  g.r2++; s.table.range = gText(g); s.filterRange = g; return true;
}

// ---------- formato condicional y convalida ----------
export const CF_STYLES = [['Riempimento rosso chiaro con testo rosso scuro', '#ffc7ce', '#9c0006'], ['Riempimento giallo con testo giallo scuro', '#ffeb9c', '#9c5700'], ['Riempimento verde con testo verde scuro', '#c6efce', '#006100'], ['Riempimento rosso chiaro', '#ffc7ce', ''], ['Testo rosso', '', '#9c0006']];
export const CF_OPS = { gt: 'Maggiore di', lt: 'Minore di', eq: 'Uguale a', bw: 'Tra', txt: 'Testo contenente' };
export function cfStyle(s, c, r, num) {
  let out = null; const v = valueOf(s, refName(c, r));
  for (const k of s.cf ?? []) {
    const g = parseRange(k.range); if (!g || !inG(g, c, r) || v === '' || v instanceof Err) continue;
    const a = num(k.v), b = num(k.v2 ?? ''), n = typeof v === 'number';
    const ok = k.op === 'gt' ? n && a !== null && v > a : k.op === 'lt' ? n && a !== null && v < a : k.op === 'bw' ? n && a !== null && b !== null && v >= Math.min(a, b) && v <= Math.max(a, b) : k.op === 'eq' ? (n && a !== null ? v === a : String(v).toLowerCase() === String(k.v).toLowerCase()) : String(textOf(s, refName(c, r))).toLowerCase().includes(String(k.v).toLowerCase());
    if (ok) { const st = CF_STYLES[k.st] ?? CF_STYLES[0]; out = { ...out, ...(st[1] ? { bg: st[1] } : {}), ...(st[2] ? { fg: st[2] } : {}) }; }
  }
  return out;
}
export const dvAt = (s, ref) => { const p = parseRef(ref); return (s.dv ?? []).find((d) => { const g = parseRange(d.range); return g && inG(g, p.c, p.r); }) ?? null; };

// ---------- tabla pivot ----------
const MESI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
const pivotSort = (a, b) => { const i = MESI.indexOf(String(a).toLowerCase().slice(0, 3)), j = MESI.indexOf(String(b).toLowerCase().slice(0, 3)); return i >= 0 && j >= 0 ? i - j : compare(a, b); };
export const AGG = { sum: 'Somma', count: 'Conteggio', avg: 'Media', max: 'Max', min: 'Min' };
/** Lee la tabla de origen: { fields, rows:[{campo: valor}], fmt } */
export function readSource(s, g) {
  const fields = []; for (let c = g.c1; c <= g.c2; c++) { const n = textOf(s, refName(c, g.r1)); if (!n) throw new Error('Il nome di campo della tabella pivot non è valido: ogni colonna dell’elenco deve avere un’intestazione.'); fields.push(n); }
  const rows = []; for (let r = g.r1 + 1; r <= g.r2; r++) rows.push(fields.map((_, i) => { const f = refName(g.c1 + i, r), v = valueOf(s, f); return { v: v instanceof Err ? v.code : v, t: textOf(s, f) }; }));
  return { fields, rows };
}
export const defaultAgg = (data, i) => (data.rows.every((r) => typeof r[i].v === 'number') ? 'sum' : 'count');
export const valLabel = (x) => `${AGG[x.agg]} di ${x.f}`;
/** Escribe el resultado de la pivot en la hoja (como valores), con la disposición compacta de Excel. */
export function drawPivot(s) {
  const p = s.pivot, d = p.data, ix = (f) => d.fields.indexOf(f), R0 = 3; s.cells = {}; s.styles = {}; s.flags = {};
  if (!p.rows.length && !p.cols.length && !p.vals.length) return;
  const put = (c, r, v, st) => { if (c > COLS || r > ROWS) return; const f = refName(c, r); if (v !== '' && v !== undefined) s.cells[f] = typeof v === 'number' ? String(Math.round(v * 1e6) / 1e6).replace('.', ',') : String(v); if (st) s.styles[f] = { ...st }; };
  const agg = (rows, x) => { const vals = rows.map((r) => r[ix(x.f)].v).filter((v) => v !== ''); if (x.agg === 'count') return vals.length || ''; const n = vals.filter((v) => typeof v === 'number'); if (!n.length) return ''; return x.agg === 'sum' ? n.reduce((a, b) => a + b, 0) : x.agg === 'avg' ? n.reduce((a, b) => a + b, 0) / n.length : Math[x.agg](...n); };
  const uniq = (rows, f) => { const m = new Map(); for (const r of rows) { const c = r[ix(f)]; if (!m.has(c.t)) m.set(c.t, c.v); } return [...m].sort((a, b) => pivotSort(a[1], b[1])).map((x) => x[0]); };
  const HD = { bg: '#d9e1f2', b: true }, one = p.vals.length === 1;
  const colKeys = p.cols.length ? uniq(d.rows, p.cols[0]).map((k) => ({ t: k, rows: (rs) => rs.filter((r) => r[ix(p.cols[0])].t === k) })) : [];
  const groups = [...colKeys, { t: 'Totale complessivo', rows: (rs) => rs }]; let head = R0;
  if (p.cols.length) {
    put(1, head, one ? valLabel(p.vals[0]) : '', HD); put(2, head, 'Etichette di colonna', HD);
    head++; if (p.vals.length > 1) { groups.forEach((g, i) => put(2 + i * p.vals.length, head, i < colKeys.length ? g.t : 'Totale', HD)); head++; groups.forEach((g, i) => p.vals.forEach((x, j) => put(2 + i * p.vals.length + j, head, valLabel(x), HD))); } else groups.forEach((g, i) => put(2 + i, head, g.t, HD));
  } else p.vals.forEach((x, j) => put(2 + j, head, valLabel(x), HD));
  if (p.rows.length) put(1, head, 'Etichette di riga', HD);
  let r = head + 1;
  const line = (label, rows, st, lvl = 0) => { put(1, r, label, { ...st, ...(lvl ? { ind: lvl } : {}) }); (p.cols.length ? groups : [groups[0]]).forEach((g, i) => p.vals.forEach((x, j) => put(2 + i * p.vals.length + j, r, agg(g.rows(rows), x), { ...st, ...(p.fmt?.[x.f] && x.agg !== 'count' ? { fmt: p.fmt[x.f] } : {}) }))); r++; };
  const walk = (rows, lvl) => { for (const k of uniq(rows, p.rows[lvl])) { const sub = rows.filter((x) => x[ix(p.rows[lvl])].t === k); line(k || '(vuoto)', sub, lvl < p.rows.length - 1 ? { b: true } : {}, lvl); if (lvl < p.rows.length - 1) walk(sub, lvl + 1); } };
  if (p.rows.length) { walk(d.rows, 0); line('Totale complessivo', d.rows, HD); } else if (p.vals.length) line(p.cols.length ? '' : 'Totale', d.rows, {});
  s.cols = { ...s.cols, 1: Math.max(colW(s, 1), 150) };
  const last = usedRange(s); if (last) for (let c = 2; c <= last.c2; c++) s.cols[c] = Math.max(s.cols[c] ?? 0, 138);
}
export function setPivotField(s, f, area) {
  const p = s.pivot; p.rows = p.rows.filter((x) => x !== f); p.cols = p.cols.filter((x) => x !== f); if (area !== 'vals') p.vals = p.vals.filter((x) => x.f !== f);
  if (area === 'rows') p.rows.push(f); else if (area === 'cols') p.cols = [f]; else if (area === 'vals' && !p.vals.some((x) => x.f === f)) p.vals.push({ f, agg: defaultAgg(p.data, p.data.fields.indexOf(f)) });
  drawPivot(s);
}
export { applyBorders };
