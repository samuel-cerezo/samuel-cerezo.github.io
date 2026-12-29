// Dibujo vectorial propio: una lista de operaciones se convierte en SVG (pantalla), en canvas (PNG) o en PDF.
// Con esto se dibujan gráficos, logos y páginas exportadas sin bibliotecas externas.
// Operaciones: rect{x,y,w,h,r?,fill,stroke,sw} line{x1,y1,x2,y2,stroke,sw} poly{pts,fill,stroke,sw,open} circle{cx,cy,r,fill,stroke,sw}
//              text{x,y,t,sz,fill,b,i,u,al:'l'|'c'|'r'} group{x,y,s,ops}  (y de text = línea base)
const V = new URL(import.meta.url).search;
const { refName, parseRef, valueOf } = await import(`./sheet-lab.js${V}`);
const { textOf } = await import(`./pc-edit.js${V}`);
export const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n2 = (v) => String(Math.round(v * 100) / 100);

let ctx2d = null;
/** Ancho de un texto en Arial/Helvetica (misma métrica que el PDF). Sin canvas (tests) usa una aproximación. */
export function measure(t, sz, b = false, i = false) {
  if (typeof document === 'undefined') return t.length * sz * (b ? 0.56 : 0.51);
  ctx2d ??= document.createElement('canvas').getContext('2d');
  ctx2d.font = `${i ? 'italic ' : ''}${b ? 'bold ' : ''}100px Arial, Helvetica, "Liberation Sans", sans-serif`;
  return (ctx2d.measureText(t).width * sz) / 100;
}

export function opsSvg(ops, font = 'Arial,Helvetica,sans-serif') {
  const stroke = (o) => (o.stroke ? ` stroke="${esc(o.stroke)}" stroke-width="${n2(o.sw ?? 1)}"` : '');
  return ops.map((o) => {
    if (o.k === 'rect') return `<rect x="${n2(o.x)}" y="${n2(o.y)}" width="${n2(Math.max(0, o.w))}" height="${n2(Math.max(0, o.h))}"${o.r ? ` rx="${n2(o.r)}"` : ''} fill="${esc(o.fill ?? 'none')}"${stroke(o)}/>`;
    if (o.k === 'line') return `<line x1="${n2(o.x1)}" y1="${n2(o.y1)}" x2="${n2(o.x2)}" y2="${n2(o.y2)}"${stroke(o)}/>`;
    if (o.k === 'poly') return `<${o.open ? 'polyline' : 'polygon'} points="${o.pts.map((p) => `${n2(p[0])},${n2(p[1])}`).join(' ')}" fill="${esc(o.fill ?? 'none')}"${stroke(o)}/>`;
    if (o.k === 'circle') return `<circle cx="${n2(o.cx)}" cy="${n2(o.cy)}" r="${n2(o.r)}" fill="${esc(o.fill ?? 'none')}"${stroke(o)}/>`;
    if (o.k === 'text') return `<text x="${n2(o.x)}" y="${n2(o.y)}" font-size="${n2(o.sz)}" fill="${esc(o.fill ?? '#000')}" font-family="${esc(font)}"${o.b ? ' font-weight="700"' : ''}${o.i ? ' font-style="italic"' : ''}${o.u ? ' text-decoration="underline"' : ''}${o.al === 'c' ? ' text-anchor="middle"' : o.al === 'r' ? ' text-anchor="end"' : ''} xml:space="preserve">${esc(o.t)}</text>`;
    if (o.k === 'group') return `<g transform="translate(${n2(o.x)} ${n2(o.y)}) scale(${o.s ?? 1} ${o.sy ?? o.s ?? 1})">${opsSvg(o.ops, font)}</g>`;
    return '';
  }).join('');
}
export function drawOps(c, ops) {
  for (const o of ops) {
    c.save();
    if (o.k === 'group') { c.translate(o.x, o.y); c.scale(o.s ?? 1, o.sy ?? o.s ?? 1); drawOps(c, o.ops); c.restore(); continue; }
    if (o.k === 'text') { c.font = `${o.i ? 'italic ' : ''}${o.b ? 'bold ' : ''}${o.sz}px Arial, sans-serif`; c.fillStyle = o.fill ?? '#000'; c.textAlign = o.al === 'c' ? 'center' : o.al === 'r' ? 'right' : 'left'; c.fillText(o.t, o.x, o.y); c.restore(); continue; }
    c.beginPath();
    if (o.k === 'rect') { const r = Math.min(o.r ?? 0, o.w / 2, o.h / 2); if (r) { c.moveTo(o.x + r, o.y); c.arcTo(o.x + o.w, o.y, o.x + o.w, o.y + o.h, r); c.arcTo(o.x + o.w, o.y + o.h, o.x, o.y + o.h, r); c.arcTo(o.x, o.y + o.h, o.x, o.y, r); c.arcTo(o.x, o.y, o.x + o.w, o.y, r); c.closePath(); } else c.rect(o.x, o.y, o.w, o.h); }
    if (o.k === 'line') { c.moveTo(o.x1, o.y1); c.lineTo(o.x2, o.y2); }
    if (o.k === 'poly') { o.pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); if (!o.open) c.closePath(); }
    if (o.k === 'circle') c.arc(o.cx, o.cy, o.r, 0, Math.PI * 2);
    if (o.fill && o.fill !== 'none') { c.fillStyle = o.fill; c.fill(); }
    if (o.stroke) { c.strokeStyle = o.stroke; c.lineWidth = o.sw ?? 1; c.stroke(); }
    c.restore();
  }
}

// ---------- imágenes incluidas en el PC virtual (dibujos propios) ----------
export const IMAGES = {
  logo: { w: 300, h: 200, ops: [
    { k: 'rect', x: 0, y: 0, w: 300, h: 200, r: 22, fill: '#0f6b5c' }, { k: 'circle', cx: 84, cy: 100, r: 52, fill: '#ffffff' },
    { k: 'rect', x: 60, y: 82, w: 48, h: 44, fill: '#0f6b5c' }, { k: 'poly', pts: [[52, 84], [84, 58], [116, 84]], fill: '#f2a33a' }, { k: 'rect', x: 77, y: 102, w: 14, h: 24, fill: '#ffffff' },
    { k: 'text', x: 152, y: 94, t: 'Ufficio', sz: 38, b: true, fill: '#ffffff' }, { k: 'text', x: 152, y: 132, t: 'Acquisti', sz: 32, fill: '#cfeae3' }] },
  foto: { w: 480, h: 320, ops: [
    { k: 'rect', x: 0, y: 0, w: 480, h: 320, fill: '#dcebf5' }, { k: 'rect', x: 0, y: 240, w: 480, h: 80, fill: '#c9b79c' },
    { k: 'rect', x: 40, y: 30, w: 130, h: 110, fill: '#a9d3ee', stroke: '#ffffff', sw: 8 }, { k: 'line', x1: 105, y1: 30, x2: 105, y2: 140, stroke: '#ffffff', sw: 6 },
    { k: 'rect', x: 340, y: 40, w: 100, h: 14, fill: '#8a6f4d' }, { k: 'rect', x: 350, y: 6, w: 16, h: 34, fill: '#c0504d' }, { k: 'rect', x: 368, y: 10, w: 14, h: 30, fill: '#4f81bd' }, { k: 'rect', x: 384, y: 4, w: 18, h: 36, fill: '#9bbb59' }, { k: 'rect', x: 404, y: 12, w: 14, h: 28, fill: '#f2a33a' },
    { k: 'rect', x: 90, y: 206, w: 300, h: 16, r: 3, fill: '#8a6f4d' }, { k: 'rect', x: 106, y: 222, w: 14, h: 70, fill: '#6d5638' }, { k: 'rect', x: 360, y: 222, w: 14, h: 70, fill: '#6d5638' },
    { k: 'rect', x: 180, y: 116, w: 120, h: 74, r: 5, fill: '#33424f' }, { k: 'rect', x: 187, y: 123, w: 106, h: 60, fill: '#eaf5fb' }, { k: 'rect', x: 200, y: 158, w: 14, h: 20, fill: '#1d8f5a' }, { k: 'rect', x: 222, y: 146, w: 14, h: 32, fill: '#1d8f5a' }, { k: 'rect', x: 244, y: 134, w: 14, h: 44, fill: '#1d8f5a' }, { k: 'rect', x: 232, y: 190, w: 16, h: 12, fill: '#33424f' }, { k: 'rect', x: 212, y: 200, w: 56, h: 6, fill: '#33424f' },
    { k: 'rect', x: 326, y: 176, w: 22, h: 30, r: 3, fill: '#c0504d' }, { k: 'line', x1: 332, y1: 176, x2: 328, y2: 152, stroke: '#f2a33a', sw: 4 }, { k: 'line', x1: 340, y1: 176, x2: 344, y2: 150, stroke: '#2f6fb3', sw: 4 }] },
};
export const imageSvg = (key) => { const m = IMAGES[key]; return m ? `<svg viewBox="0 0 ${m.w} ${m.h}" preserveAspectRatio="none" aria-hidden="true">${opsSvg(m.ops)}</svg>` : ''; };
/** PNG de una imagen incluida (solo en el navegador). */
export async function imagePng(key, scale = 2) {
  const m = IMAGES[key]; if (!m) return new Uint8Array();
  const cv = document.createElement('canvas'); cv.width = m.w * scale; cv.height = m.h * scale;
  const c = cv.getContext('2d'); c.scale(scale, scale); drawOps(c, m.ops);
  const blob = await new Promise((ok) => cv.toBlob(ok, 'image/png'));
  return new Uint8Array(await blob.arrayBuffer());
}

// ---------- gráficos ----------
export const CHART_COLORS = ['#4472c4', '#ed7d31', '#a5a5a5', '#ffc000', '#5b9bd5', '#70ad47', '#264478', '#9e480e'];
export const CHART_TYPES = { col: 'Istogramma a colonne raggruppate', bar: 'Grafico a barre', line: 'Grafico a linee', pie: 'Grafico a torta' };
/** Datos de un gráfico: categorías (1.ª columna) y series (resto). La 1.ª fila es encabezado si es texto. */
export function chartData(sheet, range) {
  const [a, b = a] = range.split(':'), x = parseRef(a), y = parseRef(b), g = { c1: Math.min(x.c, y.c), c2: Math.max(x.c, y.c), r1: Math.min(x.r, y.r), r2: Math.max(x.r, y.r) };
  const isTxt = (c, r) => { const v = valueOf(sheet, refName(c, r)); return typeof v === 'string' && v !== ''; };
  const single = g.c1 === g.c2, first = single ? g.c1 : g.c1 + 1;
  let header = g.r2 > g.r1;
  for (let c = first; c <= g.c2; c++) if (!isTxt(c, g.r1)) header = false;
  const rows = []; for (let r = g.r1 + (header ? 1 : 0); r <= g.r2; r++) if (!sheet.hiddenRows?.[r]) rows.push(r);
  const num = (c, r) => { const v = valueOf(sheet, refName(c, r)); return typeof v === 'number' ? v : 0; };
  const categories = rows.map((r, i) => (single ? String(i + 1) : textOf(sheet, refName(g.c1, r))));
  const series = [];
  for (let c = first; c <= g.c2; c++) series.push({ name: header ? textOf(sheet, refName(c, g.r1)) : `Serie${series.length + 1}`, values: rows.map((r) => num(c, r)) });
  return { categories, series };
}
/** Título automático, como en Excel: nombre de la serie si es una sola. */
export const chartTitle = (chart, d) => (chart.title !== undefined ? chart.title : d.series.length === 1 ? d.series[0].name : 'Titolo del grafico');
function axisMax(max) {
  if (max <= 0) return { top: 1, step: 0.2 };
  const raw = (max * 1.05) / 6, p = 10 ** Math.floor(Math.log10(raw)), f = raw / p, step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
  return { top: Math.ceil((max * 1.02) / step) * step, step };
}
const numFmt = (v) => { const [i, d] = String(Math.round(Math.abs(v) * 100) / 100).split('.'); return `${v < 0 ? '-' : ''}${i.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}${d ? ',' + d : ''}`; };
const clip = (t, w, sz) => { if (measure(t, sz) <= w) return t; let s = t; while (s.length > 1 && measure(`${s}…`, sz) > w) s = s.slice(0, -1); return `${s}…`; };
export function chartOps(chart, d, W, H, { fg = '#595959', bg = '#ffffff', colors = CHART_COLORS, k = 1 } = {}) {
  const ops = bg ? [{ k: 'rect', x: 0, y: 0, w: W, h: H, fill: bg }] : [], t = 11 * k, title = chartTitle(chart, d), n = d.categories.length;
  if (title) ops.push({ k: 'text', x: W / 2, y: 26 * k, t: clip(title, W - 20, 17 * k), sz: 17 * k, fill: fg, al: 'c' });
  if (!n || !d.series.length) { ops.push({ k: 'text', x: W / 2, y: H / 2, t: 'Nessun dato', sz: 13 * k, fill: fg, al: 'c' }); return ops; }
  const legend = chart.type === 'pie' ? d.categories : d.series.length > 1 ? d.series.map((s) => s.name) : [];
  const top = (title ? 42 : 14) * k, bottom = H - (legend.length ? 28 : 8) * k;
  if (legend.length) {
    const ws = legend.map((x) => 16 * k + Math.min(110 * k, measure(x, t)) + 14 * k), tot = ws.reduce((a, b) => a + b, 0), f = Math.min(1, (W - 10) / tot);
    let x = (W - tot * f) / 2;
    legend.forEach((lb, i) => { ops.push({ k: 'rect', x, y: H - 19 * k, w: 9 * k, h: 9 * k, fill: colors[i % colors.length] }, { k: 'text', x: x + 13 * k, y: H - 11 * k, t: clip(lb, ws[i] * f - 18 * k, t), sz: t, fill: fg }); x += ws[i] * f; });
  }
  if (chart.type === 'pie') {
    const vals = d.series[0].values.map((v) => Math.max(0, v)), tot = vals.reduce((x, y) => x + y, 0) || 1, cx = W / 2, cy = (top + bottom) / 2, r = Math.max(10, Math.min(W * 0.42, (bottom - top) / 2 - 4 * k));
    let a0 = -Math.PI / 2;
    vals.forEach((v, i) => {
      if (v <= 0) return;
      const a1 = a0 + (v / tot) * Math.PI * 2, steps = Math.max(2, Math.ceil((a1 - a0) / 0.06)), pts = v === tot ? [] : [[cx, cy]];
      for (let s = 0; s <= steps; s++) { const a = a0 + ((a1 - a0) * s) / steps; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
      ops.push({ k: 'poly', pts, fill: colors[i % colors.length], stroke: '#ffffff', sw: 1.5 * k });
      if (v / tot > 0.05) { const m = (a0 + a1) / 2; ops.push({ k: 'text', x: cx + r * 0.65 * Math.cos(m), y: cy + r * 0.65 * Math.sin(m) + 5 * k, t: `${Math.round((v / tot) * 100)}%`, sz: 13 * k, b: true, fill: '#ffffff', al: 'c' }); }
      a0 = a1;
    });
    return ops;
  }
  const all = d.series.flatMap((s) => s.values), ax = axisMax(Math.max(...all, 0)), lowest = Math.min(...all, 0), lo = lowest < 0 ? -Math.ceil(-lowest / ax.step) * ax.step : 0;
  const ticks = []; for (let v = lo; v <= ax.top + ax.step / 1000; v += ax.step) ticks.push(v);
  if (chart.type === 'bar') {
    const L = Math.min(W * 0.35, Math.max(...d.categories.map((c) => measure(c, t))) + 14 * k), pw = W - L - 22 * k, b = bottom - 18 * k, slot = (b - top) / n, X = (v) => L + ((v - lo) / (ax.top - lo)) * pw;
    ticks.forEach((v) => ops.push({ k: 'line', x1: X(v), x2: X(v), y1: top, y2: b, stroke: '#d9d9d9', sw: k }, { k: 'text', x: X(v), y: b + 14 * k, t: numFmt(v), sz: t, fill: fg, al: 'c' }));
    d.categories.forEach((c, i) => { const cy = b - slot * (i + 0.5); ops.push({ k: 'text', x: L - 6 * k, y: cy + 4 * k, t: clip(c, L - 8 * k, t), sz: t, fill: fg, al: 'r' }); const bh = (slot * 0.62) / d.series.length; d.series.forEach((s, j) => { const x0 = X(Math.min(0, s.values[i])), x1 = X(Math.max(0, s.values[i])); ops.push({ k: 'rect', x: x0, y: cy + (slot * 0.62) / 2 - bh * (j + 1), w: x1 - x0, h: bh, fill: colors[j % colors.length] }); }); });
    return ops;
  }
  const L = Math.max(...ticks.map((v) => measure(numFmt(v), t))) + 14 * k, pw = W - L - 12 * k, b = bottom - 20 * k, slot = pw / n, Y = (v) => b - ((v - lo) / (ax.top - lo)) * (b - top);
  ticks.forEach((v) => ops.push({ k: 'line', x1: L, x2: W - 12 * k, y1: Y(v), y2: Y(v), stroke: Math.abs(v) < 1e-9 ? '#bfbfbf' : '#d9d9d9', sw: k }, { k: 'text', x: L - 6 * k, y: Y(v) + 4 * k, t: numFmt(v), sz: t, fill: fg, al: 'r' }));
  d.categories.forEach((c, i) => ops.push({ k: 'text', x: L + slot * (i + 0.5), y: b + 15 * k, t: clip(c, slot - 2, t), sz: t, fill: fg, al: 'c' }));
  if (chart.type === 'line') d.series.forEach((s, j) => { const pts = s.values.map((v, i) => [L + slot * (i + 0.5), Y(v)]), col = colors[j % colors.length]; ops.push({ k: 'poly', open: true, pts, stroke: col, sw: 2.6 * k }); pts.forEach((p) => ops.push({ k: 'circle', cx: p[0], cy: p[1], r: 3 * k, fill: col })); });
  else { const bw = (slot * 0.55) / d.series.length; d.series.forEach((s, j) => s.values.forEach((v, i) => { const y0 = Y(Math.max(0, v)), y1 = Y(Math.min(0, v)); ops.push({ k: 'rect', x: L + slot * (i + 0.5) - (bw * d.series.length) / 2 + bw * j, y: y0, w: bw * 0.96, h: y1 - y0, fill: colors[j % colors.length] }); })); }
  return ops;
}
export function chartSvgOf(chart, d, W, H, opt) {
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(CHART_TYPES[chart.type] ?? 'Grafico')}: ${esc(chartTitle(chart, d))}">${opsSvg(chartOps(chart, d, W, H, opt))}</svg>`;
}
export const chartSvg = (sheet, chart) => chartSvgOf(chart, chartData(sheet, chart.range), chart.w ?? 460, chart.h ?? 276);

// ---------- PDF ----------
const WIN = { '€': 128, '‚': 130, '„': 132, '…': 133, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151 };
const pdfText = (t) => { let o = ''; for (const ch of t) { const c = WIN[ch] ?? ch.codePointAt(0); const b = c < 256 ? c : 63; o += b === 40 || b === 41 || b === 92 ? `\\${String.fromCharCode(b)}` : b < 32 || b > 126 ? `\\${b.toString(8).padStart(3, '0')}` : String.fromCharCode(b); } return o; };
const rgb = (hex) => { const h = /^#([0-9a-f]{6})$/i.exec(hex ?? '')?.[1] ?? '000000'; return [0, 2, 4].map((i) => n2(parseInt(h.slice(i, i + 2), 16) / 255)).join(' '); };
function pdfOps(ops) {
  const out = [];
  for (const o of ops) {
    if (o.k === 'group') { out.push('q', `${o.s ?? 1} 0 0 ${o.sy ?? o.s ?? 1} ${n2(o.x)} ${n2(o.y)} cm`, pdfOps(o.ops), 'Q'); continue; }
    if (o.k === 'text') {
      const w = o.al || o.u ? measure(o.t, o.sz, o.b, o.i) : 0, x = o.al === 'c' ? o.x - w / 2 : o.al === 'r' ? o.x - w : o.x;
      out.push('BT', `${rgb(o.fill)} rg`, `/F${1 + (o.b ? 1 : 0) + (o.i ? 2 : 0)} ${n2(o.sz)} Tf`, `1 0 0 -1 ${n2(x)} ${n2(o.y)} Tm`, `(${pdfText(o.t)}) Tj`, 'ET');
      if (o.u) out.push(`${rgb(o.fill)} rg ${n2(x)} ${n2(o.y + o.sz * 0.1)} ${n2(w)} ${n2(Math.max(0.6, o.sz * 0.06))} re f`);
      continue;
    }
    const fill = o.fill && o.fill !== 'none', st = Boolean(o.stroke);
    if (fill) out.push(`${rgb(o.fill)} rg`);
    if (st) out.push(`${rgb(o.stroke)} RG ${n2(o.sw ?? 1)} w`);
    const arc = (cx, cy, r) => { const q = r * 0.5523; return `${n2(cx + r)} ${n2(cy)} m ${n2(cx + r)} ${n2(cy + q)} ${n2(cx + q)} ${n2(cy + r)} ${n2(cx)} ${n2(cy + r)} c ${n2(cx - q)} ${n2(cy + r)} ${n2(cx - r)} ${n2(cy + q)} ${n2(cx - r)} ${n2(cy)} c ${n2(cx - r)} ${n2(cy - q)} ${n2(cx - q)} ${n2(cy - r)} ${n2(cx)} ${n2(cy - r)} c ${n2(cx + q)} ${n2(cy - r)} ${n2(cx + r)} ${n2(cy - q)} ${n2(cx + r)} ${n2(cy)} c h`; };
    if (o.k === 'rect') {
      const r = Math.min(o.r ?? 0, o.w / 2, o.h / 2), q = r * 0.4477, { x, y, w, h } = o;
      out.push(r ? `${n2(x + r)} ${n2(y)} m ${n2(x + w - r)} ${n2(y)} l ${n2(x + w - q)} ${n2(y)} ${n2(x + w)} ${n2(y + q)} ${n2(x + w)} ${n2(y + r)} c ${n2(x + w)} ${n2(y + h - r)} l ${n2(x + w)} ${n2(y + h - q)} ${n2(x + w - q)} ${n2(y + h)} ${n2(x + w - r)} ${n2(y + h)} c ${n2(x + r)} ${n2(y + h)} l ${n2(x + q)} ${n2(y + h)} ${n2(x)} ${n2(y + h - q)} ${n2(x)} ${n2(y + h - r)} c ${n2(x)} ${n2(y + r)} l ${n2(x)} ${n2(y + q)} ${n2(x + q)} ${n2(y)} ${n2(x + r)} ${n2(y)} c h` : `${n2(x)} ${n2(y)} ${n2(w)} ${n2(h)} re`);
    }
    if (o.k === 'line') out.push(`${n2(o.x1)} ${n2(o.y1)} m ${n2(o.x2)} ${n2(o.y2)} l`);
    if (o.k === 'poly') out.push(o.pts.map((p, i) => `${n2(p[0])} ${n2(p[1])} ${i ? 'l' : 'm'}`).join(' ') + (o.open ? '' : ' h'));
    if (o.k === 'circle') out.push(arc(o.cx, o.cy, o.r));
    out.push(fill && st ? 'B' : fill ? 'f' : st ? 'S' : 'n');
  }
  return out.join('\n');
}
/** pages: [{w,h,ops}] en puntos (72 por pulgada). Devuelve los bytes de un PDF con texto real. */
export function makePdf(pages, title = 'Documento') {
  const objs = [], add = (s) => objs.push(s);
  const kids = pages.map((_, i) => `${7 + i * 2} 0 R`).join(' ');
  add('<< /Type /Catalog /Pages 2 0 R >>');
  add(`<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>`);
  for (const f of ['Helvetica', 'Helvetica-Bold', 'Helvetica-Oblique', 'Helvetica-BoldOblique']) add(`<< /Type /Font /Subtype /Type1 /BaseFont /${f} /Encoding /WinAnsiEncoding >>`);
  pages.forEach((p, i) => {
    const body = `1 0 0 -1 0 ${n2(p.h)} cm\n${pdfOps(p.ops)}`;
    add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n2(p.w)} ${n2(p.h)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R /F4 6 0 R >> >> /Contents ${8 + i * 2} 0 R >>`);
    add(`<< /Length ${body.length} >>\nstream\n${body}\nendstream`);
  });
  add(`<< /Title (${pdfText(title)}) /Producer (Laboratorio PC virtuale) >>`);
  let out = '%PDF-1.4\n'; const pos = [];
  objs.forEach((o, i) => { pos.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${pos.map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Info ${objs.length} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Uint8Array.from(out, (c) => c.charCodeAt(0));
}
