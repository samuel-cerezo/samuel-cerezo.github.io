// Modelo de las presentaciones del PowerPoint simulado (sin DOM, con tests). Medidas en px de una diapositiva 1280×720
// (13,333 × 7,5 pulgadas: 96 px = 1 pulgada). Tamaños de letra en puntos.
const V = new URL(import.meta.url).search;
const { esc, measure, IMAGES, chartOps, chartData, opsSvg } = await import(`./pc-ops.js${V}`);
export const SW = 1280, SH = 720, PT = 96 / 72;
let seq = 0;
export const uid = (p = 'e') => p + Date.now().toString(36).slice(-5) + (seq++).toString(36) + Math.random().toString(36).slice(2, 5);

// ---------- temas (diseños propios) ----------
const rect = (x, y, w, h, fill, r) => ({ k: 'rect', x, y, w, h, fill, ...(r ? { r } : {}) });
export const THEMES = {
  office: { name: 'Tema di Office', bg: '#ffffff', fg: '#000000', head: '#000000', acc: ['#4472c4', '#ed7d31', '#a5a5a5', '#ffc000', '#5b9bd5', '#70ad47'], hf: 'Calibri Light', bf: 'Calibri', deco: () => [] },
  verde: { name: 'Verde ufficio', bg: '#ffffff', fg: '#2f3b37', head: '#0f6b5c', acc: ['#0f6b5c', '#f2a33a', '#5aa897', '#c0504d', '#8fb8ae', '#33424f'], hf: 'Calibri', bf: 'Calibri', deco: (l) => (l === 'title' ? [rect(0, 0, 60, SH, '#0f6b5c'), rect(60, 0, 12, SH, '#f2a33a')] : [rect(0, 0, 20, SH, '#0f6b5c'), rect(88, 170, 130, 5, '#f2a33a')]) },
  blu: { name: 'Blu istituzionale', bg: '#ffffff', fg: '#1f2a3a', head: '#1f3f77', acc: ['#1f3f77', '#4f8fd0', '#f0a030', '#7f8fa6', '#2aa39a', '#c0504d'], hf: 'Calibri', bf: 'Calibri', deco: (l) => (l === 'title' ? [rect(0, 560, SW, 160, '#1f3f77'), rect(0, 550, SW, 10, '#4f8fd0')] : [rect(0, 0, SW, 22, '#1f3f77'), rect(0, 22, SW, 5, '#4f8fd0')]) },
  notte: { name: 'Notte', bg: '#1b2433', fg: '#e8edf5', head: '#ffffff', acc: ['#5fb3ff', '#ffc857', '#7ee0b8', '#ff8f70', '#b9a5ff', '#9fb0c6'], hf: 'Calibri Light', bf: 'Calibri', deco: (l) => (l === 'title' ? [rect(160, 366, 180, 5, '#5fb3ff')] : [rect(88, 172, 90, 4, '#5fb3ff')]) },
  crema: { name: 'Crema', bg: '#fbf6ea', fg: '#4a3f35', head: '#8a4b2a', acc: ['#8a4b2a', '#d9a441', '#6f8f5f', '#b86b4b', '#4f7f8f', '#a89a86'], hf: 'Georgia', bf: 'Calibri', deco: (l) => (l === 'title' ? [rect(40, 40, 1200, 3, '#d9a441'), rect(40, 677, 1200, 3, '#d9a441')] : [rect(40, 680, 1200, 3, '#d9a441')]) },
  mattone: { name: 'Mattone', bg: '#ffffff', fg: '#3b3b3b', head: '#ffffff', acc: ['#b7472a', '#e8a33d', '#6b7a8f', '#4f8f6f', '#d9775a', '#8f8f8f'], hf: 'Calibri', bf: 'Calibri', deco: (l) => (l === 'title' || l === 'sec' ? [rect(0, 0, SW, SH, '#b7472a')] : l === 'blank' ? [] : [rect(0, 0, SW, 165, '#b7472a')]), titleFg: '#ffffff' },
};
export const themeOf = (doc) => THEMES[doc.theme] ?? THEMES.office;
const darkText = (th, layout) => (th === THEMES.mattone && (layout === 'title' || layout === 'sec') ? '#ffffff' : null);

// ---------- layouts ----------
const TITLE = { ph: 'title', x: 88, y: 38, w: 1104, h: 130, sz: 44, anchor: 'm' };
export const LAYOUTS = {
  title: { name: 'Diapositiva titolo', ph: [{ ph: 'title', x: 160, y: 118, w: 960, h: 240, sz: 60, anchor: 'b', al: 'c' }, { ph: 'sub', x: 160, y: 384, w: 960, h: 150, sz: 24, anchor: 't', al: 'c' }] },
  obj: { name: 'Titolo e contenuto', ph: [TITLE, { ph: 'body', x: 88, y: 192, w: 1104, h: 456, sz: 28, bul: true }] },
  sec: { name: 'Intestazione sezione', ph: [{ ph: 'title', x: 88, y: 180, w: 1104, h: 260, sz: 60, anchor: 'b' }, { ph: 'sub', x: 88, y: 454, w: 1104, h: 140, sz: 24 }] },
  two: { name: 'Due contenuti', ph: [TITLE, { ph: 'body', x: 88, y: 192, w: 540, h: 456, sz: 28, bul: true }, { ph: 'body2', x: 652, y: 192, w: 540, h: 456, sz: 28, bul: true }] },
  titleOnly: { name: 'Solo titolo', ph: [TITLE] },
  blank: { name: 'Vuota', ph: [] },
};
export const PROMPT = { title: 'Fare clic per inserire il titolo', sub: 'Fare clic per inserire il sottotitolo', body: 'Fare clic per inserire testo', body2: 'Fare clic per inserire testo', text: '' };
export const phDef = (slide, el) => (el.ph ? (LAYOUTS[slide.layout]?.ph.find((p) => p.ph === el.ph) ?? { sz: el.ph === 'title' ? 44 : 28, bul: el.ph.startsWith('body') }) : { sz: 18 });
const para = (t = '', o = {}) => ({ runs: t ? [{ t }] : [], ...o });
export const textEl = (o, lines = ['']) => ({ id: uid(), t: 'text', x: 0, y: 0, w: 300, h: 60, paras: (Array.isArray(lines) ? lines : [lines]).map((l) => para(l)), ...o });
const phEl = (d, lines) => textEl({ ph: d.ph, x: d.x, y: d.y, w: d.w, h: d.h }, lines);
export const newSlide = (layout = 'obj', texts = {}) => ({ id: uid('d'), layout, els: LAYOUTS[layout].ph.map((d) => phEl(d, texts[d.ph])), notes: '', trans: 'none' });
export const newDeck = () => ({ theme: 'office', slides: [newSlide('title')] });
export const plain = (el) => (el?.t === 'text' ? el.paras.map((p) => p.runs.map((r) => r.t).join('')).join('\n') : '');
export const isEmptyText = (el) => el.t === 'text' && plain(el).trim() === '';
export const titleOf = (s) => plain(s.els.find((e) => e.ph === 'title')).replace(/\n/g, ' ').trim();
/** Cambia el diseño: recoloca los marcadores con contenido y crea los que faltan. */
export function setLayout(slide, layout) {
  const defs = LAYOUTS[layout].ph, old = slide.els.filter((e) => e.ph), rest = slide.els.filter((e) => !e.ph), used = new Set();
  const pick = (ph) => { const fam = (x) => (x === 'title' ? 't' : 'b'); const e = old.find((x) => !used.has(x) && x.ph === ph) ?? old.find((x) => !used.has(x) && fam(x.ph) === fam(ph) && !isEmptyText(x)); if (e) used.add(e); return e; };
  const els = defs.map((d) => { const e = pick(d.ph); return e ? { ...e, ph: d.ph, x: d.x, y: d.y, w: d.w, h: d.h } : phEl(d); });
  for (const e of old) if (!used.has(e) && !isEmptyText(e)) els.push(e);
  slide.els = [...els, ...rest]; slide.layout = layout;
}
export const tableEl = (cols, rows, data = null) => { const w = Math.min(1104, Math.max(360, cols * 276)); return { id: uid(), t: 'table', x: Math.round((SW - w) / 2), y: 210, w, h: rows * 50, sz: 18, header: true, cw: Array(cols).fill(1), rows: Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => ({ t: data?.[r]?.[c]?.t ?? data?.[r]?.[c] ?? '', ...(data?.[r]?.[c]?.al ? { al: data[r][c].al } : {}) }))) }; };
export const imageEl = (key, file) => { const m = IMAGES[key], k = Math.min(1, 420 / m.w); return { id: uid(), t: 'img', key, file, x: Math.round((SW - m.w * k) / 2), y: Math.round((SH - m.h * k) / 2), w: Math.round(m.w * k), h: Math.round(m.h * k) }; };
/** Deformación de una imagen: 1 = proporciones correctas. */
export const distortion = (el) => { const m = IMAGES[el.key]; if (!m) return 1; const r = el.w / el.h / (m.w / m.h); return r >= 1 ? r : 1 / r; };
export const SHAPES = { rect: 'Rettangolo', round: 'Rettangolo arrotondato', oval: 'Ovale', tri: 'Triangolo isoscele', arrow: 'Freccia a destra', star: 'Stella a 5 punte', line: 'Linea' };
export const shapeEl = (shape) => ({ id: uid(), t: 'text', shape, x: 500, y: 280, w: 280, h: shape === 'line' ? 4 : 160, anchor: 'm', al: 'c', paras: [para()] });
export function shapePts(shape, w, h) {
  if (shape === 'tri') return [[w / 2, 0], [w, h], [0, h]];
  if (shape === 'arrow') { const a = Math.min(h / 2, w / 2); return [[0, h * 0.25], [w - a, h * 0.25], [w - a, 0], [w, h / 2], [w - a, h], [w - a, h * 0.75], [0, h * 0.75]]; }
  if (shape === 'star') return Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? 0.4 : 1; return [w / 2 + (w / 2) * k * Math.cos(a), h * 0.53 + h * 0.53 * k * Math.sin(a)]; });
  return null;
}

// ---------- estilo efectivo del texto ----------
export function runStyle(doc, slide, el, r) {
  const th = themeOf(doc), d = phDef(slide, el), head = el.ph === 'title';
  return { sz: (r.sz ?? d.sz) * (el.scale ?? 1), b: r.b ?? false, i: Boolean(r.i), u: Boolean(r.u), fg: r.fg ?? darkText(th, slide.layout) ?? (el.shape && el.shape !== 'line' ? (el.fill === 'none' ? th.fg : '#ffffff') : head ? th.titleFg ?? th.head : th.fg), font: r.ff ?? (head ? th.hf : th.bf) };
}
export const paraBullet = (slide, el, p) => (p.bul !== undefined ? p.bul : phDef(slide, el).bul ? '•' : false);
export const paraAlign = (slide, el, p) => p.al ?? el.al ?? phDef(slide, el).al ?? 'l';
export const anchorOf = (slide, el) => el.anchor ?? phDef(slide, el).anchor ?? 't';
export const shapeFill = (doc, el) => (el.fill === 'none' ? null : el.fill ?? (el.shape && el.shape !== 'line' ? themeOf(doc).acc[0] : null));

// ---------- dibujo HTML (editor, miniaturas y presentación) ----------
const FONT = { Calibri: 'Calibri,Carlito,"Source Sans 3",Arial,sans-serif', 'Calibri Light': '"Calibri Light",Calibri,Carlito,"Source Sans 3",Arial,sans-serif', Georgia: 'Georgia,"Times New Roman",serif' };
export const FONTS = ['Arial', 'Calibri', 'Calibri Light', 'Cambria', 'Georgia', 'Segoe UI', 'Times New Roman', 'Verdana'];
export const fontStack = (f) => FONT[f] ?? (FONTS.includes(f) ? `"${f}",Carlito,"Source Sans 3",sans-serif` : FONT.Calibri);
const runCss = (st, r, force) => [r.sz || force ? `font-size:${(st.sz * PT).toFixed(2)}px` : '', r.fg ? `color:${st.fg}` : '', r.b !== undefined ? `font-weight:${r.b ? 700 : 400}` : '', r.i ? 'font-style:italic' : '', r.u ? 'text-decoration:underline' : '', r.ff ? `font-family:${fontStack(r.ff)}` : ''].filter(Boolean).join(';');
export function parasHtml(doc, slide, el) {
  let num = 0;
  return el.paras.map((p) => {
    const bul = paraBullet(slide, el, p), al = paraAlign(slide, el, p); num = bul === '1' ? num + 1 : 0;
    const runs = p.runs.map((r) => { const css = runCss(runStyle(doc, slide, el, r), r); return css ? `<span style="${esc(css)}">${esc(r.t)}</span>` : esc(r.t); }).join('') || '<br>';
    const s0 = p.runs[0]?.sz ? `font-size:${(runStyle(doc, slide, el, p.runs[0]).sz * PT).toFixed(2)}px;` : '';
    return `<p data-lvl="${p.lvl ?? 0}"${bul ? ` data-bul="${bul === '1' ? `${num}.` : '•'}"` : ''} data-pb="${p.bul === undefined ? '' : p.bul === false ? 'no' : p.bul}" data-al="${p.al ?? ''}" style="${s0}text-align:${{ l: 'left', c: 'center', r: 'right', j: 'justify' }[al]};--lvl:${p.lvl ?? 0}">${runs}</p>`;
  }).join('');
}
export function resolveChart(el, link) { const live = el.mode === 'link' ? link?.(el.link) : null; return live ?? { chart: el.chart, d: el.data }; }
export function elHtml(doc, slide, el, o = {}) {
  const box = `left:${el.x}px;top:${el.y}px;width:${el.w}px;height:${el.h}px`, th = themeOf(doc), attr = o.edit ? ` data-el="${esc(el.id)}"` : '';
  if (el.t === 'img') return `<div class="pp-el pp-img"${attr} style="${box}">${`<svg viewBox="0 0 ${IMAGES[el.key].w} ${IMAGES[el.key].h}" preserveAspectRatio="none">${opsSvg(IMAGES[el.key].ops)}</svg>`}</div>`;
  if (el.t === 'chart') { const c = resolveChart(el, o.link); return `<div class="pp-el pp-chart"${attr} style="${box}"><svg viewBox="0 0 ${el.w} ${el.h}">${opsSvg(chartOps(c.chart, c.d, el.w, el.h, { bg: el.mode === 'image' ? '#ffffff' : null, fg: el.mode === 'image' ? '#595959' : th.fg, colors: el.mode === 'image' ? undefined : th.acc, k: Math.min(2.2, el.w / 460, el.h / 270) }))}</svg></div>`; }
  if (el.t === 'table') {
    const tot = el.cw.reduce((a, b) => a + b, 0);
    return `<div class="pp-el pp-table"${attr} style="${box}"><table style="font-size:${el.sz * PT}px;color:#1f1f1f"><colgroup>${el.cw.map((w) => `<col style="width:${(w / tot) * 100}%">`).join('')}</colgroup>${el.rows.map((row, r) => `<tr style="height:${el.h / el.rows.length}px">${row.map((c, i) => { const h = el.header && r === 0, bg = c.bg ?? (h ? th.acc[0] : (r - (el.header ? 1 : 0)) % 2 ? '#f3f5f8' : '#e4e9f1'); return `<td data-tc="${r},${i}" style="background:${esc(bg)};color:${esc(c.fg ?? (h ? '#fff' : '#1f1f1f'))};font-weight:${c.b ?? h ? 700 : 400};text-align:${{ l: 'left', c: 'center', r: 'right' }[c.al ?? 'l']}${c.i ? ';font-style:italic' : ''}">${esc(c.t)}</td>`; }).join('')}</tr>`).join('')}</table></div>`;
  }
  const base = runStyle(doc, slide, el, {}), fill = shapeFill(doc, el), pts = shapePts(el.shape, el.w, el.h), empty = isEmptyText(el);
  if (empty && !o.edit && !el.shape && !fill) return '';
  const bg = el.shape === 'line' ? `<svg class="pp-shape" viewBox="0 0 ${el.w} ${el.h}"><line x1="0" y1="${el.h / 2}" x2="${el.w}" y2="${el.h / 2}" stroke="${esc(el.line ?? th.acc[0])}" stroke-width="4"/></svg>` : pts ? `<svg class="pp-shape" viewBox="0 0 ${el.w} ${el.h}"><polygon points="${pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}" fill="${esc(fill ?? 'none')}"${el.line ? ` stroke="${esc(el.line)}" stroke-width="2"` : ''}/></svg>` : '';
  const css = `${box};${!pts && el.shape !== 'line' ? `${fill ? `background:${esc(fill)};` : ''}${el.line ? `border:2px solid ${esc(el.line)};` : ''}${el.shape === 'round' ? 'border-radius:26px;' : el.shape === 'oval' ? 'border-radius:50%;' : ''}` : ''}`;
  const tcss = `font-family:${esc(fontStack(base.font))};font-size:${(base.sz * PT).toFixed(2)}px;color:${base.fg}`;
  return `<div class="pp-el pp-text a-${anchorOf(slide, el)}${el.ph ? ' ph' : ''}${empty ? ' empty' : ''}"${attr} style="${css}">${bg}<div class="pp-tx" style="${tcss}">${empty && o.edit && el.ph ? `<p class="pp-prompt" style="text-align:${{ l: 'left', c: 'center', r: 'right' }[paraAlign(slide, el, el.paras[0] ?? {})]}"${phDef(slide, el).bul ? ' data-bul="•"' : ''}>${PROMPT[el.ph]}</p>` : parasHtml(doc, slide, el)}</div></div>`;
}
/** HTML de una diapositiva (1280×720); quien la usa la escala con CSS. */
export function slideHtml(doc, slide, o = {}) {
  const th = themeOf(doc), n = doc.slides.indexOf(slide) + 1;
  return `<div class="pp-slide" style="background:${th.bg}"><svg class="pp-deco" viewBox="0 0 ${SW} ${SH}">${opsSvg(th.deco(slide.layout))}</svg>${slide.els.map((e) => elHtml(doc, slide, e, o)).join('')}${doc.numbers ? `<div class="pp-num" style="color:${th.fg}">${n}</div>` : ''}</div>`;
}

// ---------- dibujo vectorial (PDF) ----------
function wrap(runs, width) {
  const lines = [[]]; let w = 0;
  for (const r of runs) for (const tok of r.t.split(/(\s+)/)) {
    if (!tok) continue; const tw = measure(tok, r.sz * PT, r.b, r.i);
    if (w + tw > width && w > 0 && tok.trim()) { lines.push([]); w = 0; }
    if (!tok.trim() && w === 0 && lines.length > 1) continue;
    lines.at(-1).push({ ...r, t: tok, w: tw }); w += tw;
  }
  return lines;
}
export function slideOps(doc, slide, link) {
  const th = themeOf(doc), ops = [rect(0, 0, SW, SH, th.bg), ...th.deco(slide.layout)];
  const textBlock = (el, x, y, w, h) => {
    const out = []; let cy = 0, num = 0;
    for (const p of el.paras) {
      const bul = paraBullet(slide, el, p), al = paraAlign(slide, el, p), lvl = p.lvl ?? 0, ind = bul ? 30 + lvl * 36 : lvl * 36; num = bul === '1' ? num + 1 : 0;
      const runs = (p.runs.length ? p.runs : [{ t: '' }]).map((r) => ({ t: r.t, ...runStyle(doc, slide, el, r) })), lines = wrap(runs, w - ind);
      lines.forEach((ln, i) => {
        const sz = Math.max(...(ln.length ? ln : runs).map((r) => r.sz)) * PT, tw = ln.reduce((a, r) => a + r.w, 0); cy += sz * 1.08;
        let lx = x + ind + (al === 'c' ? (w - ind - tw) / 2 : al === 'r' ? w - ind - tw : 0);
        if (i === 0 && bul && ln.length) out.push({ k: 'text', x: x + ind - 28, y: cy - sz * 0.2, t: bul === '1' ? `${num}.` : '•', sz, fill: runs[0].fg });
        for (const r of ln) { out.push({ k: 'text', x: lx, y: cy - sz * 0.2, t: r.t, sz: r.sz * PT, b: r.b, i: r.i, u: r.u, fill: r.fg }); lx += r.w; }
      });
      cy += runs[0].sz * PT * 0.25;
    }
    const a = anchorOf(slide, el), dy = a === 'm' ? (h - cy) / 2 : a === 'b' ? h - cy : 0;
    return out.map((o) => ({ ...o, y: o.y + y + dy }));
  };
  for (const el of slide.els) {
    if (el.t === 'img') { const m = IMAGES[el.key]; ops.push({ k: 'group', x: el.x, y: el.y, s: el.w / m.w, sy: el.h / m.h, ops: m.ops }); continue; }
    if (el.t === 'chart') { const c = resolveChart(el, link); ops.push({ k: 'group', x: el.x, y: el.y, s: 1, ops: chartOps(c.chart, c.d, el.w, el.h, { bg: el.mode === 'image' ? '#ffffff' : null, fg: el.mode === 'image' ? '#595959' : th.fg, colors: el.mode === 'image' ? undefined : th.acc, k: Math.min(2.2, el.w / 460, el.h / 270) }) }); continue; }
    if (el.t === 'table') {
      const tot = el.cw.reduce((a, b) => a + b, 0), rh = el.h / el.rows.length, sz = el.sz * PT;
      el.rows.forEach((row, r) => { let x = el.x; row.forEach((c, i) => { const w = (el.cw[i] / tot) * el.w, h = el.header && r === 0; ops.push({ ...rect(x, el.y + r * rh, w, rh, c.bg ?? (h ? th.acc[0] : (r - (el.header ? 1 : 0)) % 2 ? '#f3f5f8' : '#e4e9f1')), stroke: '#ffffff', sw: 1.5 }); const ls = c.t.split('\n').flatMap((q) => wrap([{ t: q, sz: el.sz, b: c.b ?? h, i: c.i }], w - 16).map((l) => l.map((z) => z.t).join(''))); ls.forEach((t, j) => ops.push({ k: 'text', x: c.al === 'r' ? x + w - 8 : c.al === 'c' ? x + w / 2 : x + 8, y: el.y + r * rh + rh / 2 + sz * 0.35 + (j - (ls.length - 1) / 2) * sz * 1.15, t, sz, b: c.b ?? h, i: c.i, fill: c.fg ?? (h ? '#ffffff' : '#1f1f1f'), al: c.al })); x += w; }); });
      continue;
    }
    const fill = shapeFill(doc, el), pts = shapePts(el.shape, el.w, el.h), empty = isEmptyText(el);
    if (el.shape === 'line') ops.push({ k: 'line', x1: el.x, y1: el.y + el.h / 2, x2: el.x + el.w, y2: el.y + el.h / 2, stroke: el.line ?? th.acc[0], sw: 4 });
    else if (pts) ops.push({ k: 'poly', pts: pts.map((p) => [p[0] + el.x, p[1] + el.y]), fill, stroke: el.line });
    else if (el.shape === 'oval') ops.push({ k: 'poly', pts: Array.from({ length: 60 }, (_, i) => [el.x + (el.w / 2) * (1 + Math.cos((i * Math.PI) / 30)), el.y + (el.h / 2) * (1 + Math.sin((i * Math.PI) / 30))]), fill, stroke: el.line });
    else if (fill || el.line) ops.push({ ...rect(el.x, el.y, el.w, el.h, fill ?? 'none', el.shape === 'round' ? 26 : 0), stroke: el.line });
    if (!empty) ops.push(...textBlock(el, el.x + 10, el.y + 5, el.w - 20, el.h - 10));
  }
  if (doc.numbers) ops.push({ k: 'text', x: SW - 88, y: 694, t: String(doc.slides.indexOf(slide) + 1), sz: 16, fill: th.fg, al: 'r' });
  return ops;
}
export const deckPages = (doc, link) => doc.slides.filter((s) => !s.hidden).map((s) => ({ w: 960, h: 540, ops: [{ k: 'group', x: 0, y: 0, s: 0.75, ops: slideOps(doc, s, link) }] }));
export const TRANS = { none: 'Nessuna', fade: 'Dissolvenza', push: 'Spinta', wipe: 'A comparsa', split: 'Dividi', zoom: 'Zoom' };

// ---------- edición de texto (puro): posiciones { p: párrafo, o: carácter } ----------
export const paraLen = (p) => p.runs.reduce((a, r) => a + r.t.length, 0);
const KEYS = ['b', 'i', 'u', 'sz', 'fg', 'ff'], styleOf = (r) => Object.fromEntries(KEYS.filter((k) => r?.[k] !== undefined).map((k) => [k, r[k]]));
const joinRuns = (l) => { const out = []; for (const r of l) { if (!r.t) continue; const q = out.at(-1); if (q && KEYS.every((k) => q[k] === r[k])) q.t += r.t; else out.push({ ...r }); } return out; };
export const sliceRuns = (p, a, b) => { const out = []; let n = 0; for (const r of p.runs) { const s = Math.max(a, n), e = Math.min(b, n + r.t.length); if (e > s) out.push({ ...r, t: r.t.slice(s - n, e - n) }); n += r.t.length; } return out; };
export const styleAt = (p, o) => { let n = 0; for (const r of p.runs) { n += r.t.length; if (o <= n) return styleOf(r); } return styleOf(p.runs.at(-1)); };
export function deleteRange(el, a, b) { const p = el.paras[a.p], q = el.paras[b.p]; p.runs = joinRuns([...sliceRuns(p, 0, a.o), ...sliceRuns(q, b.o, 1e9)]); el.paras.splice(a.p + 1, b.p - a.p); return { ...a }; }
/** Escribe texto en una posición; los saltos de línea crean párrafos con el mismo formato. */
export function insertText(el, at, text, style) {
  let { p, o } = at; const st = style ?? styleAt(el.paras[p], o);
  text.replace(/\r/g, '').split('\n').forEach((t, i) => { if (i) { splitPara(el, { p, o }); p++; o = 0; } const q = el.paras[p]; q.runs = joinRuns([...sliceRuns(q, 0, o), { ...st, t }, ...sliceRuns(q, o, 1e9)]); o += t.length; });
  return { p, o };
}
export function splitPara(el, { p, o }) { const q = el.paras[p]; el.paras.splice(p + 1, 0, { ...q, runs: sliceRuns(q, o, 1e9) }); q.runs = sliceRuns(q, 0, o); return { p: p + 1, o: 0 }; }
/** Cambia el formato de un trozo; un valor undefined quita ese formato. */
export function styleRange(el, a, b, patch) { for (let i = a.p; i <= b.p; i++) { const p = el.paras[i], s = i === a.p ? a.o : 0, e = i === b.p ? b.o : paraLen(p); p.runs = joinRuns([...sliceRuns(p, 0, s), ...sliceRuns(p, s, e).map((r) => { const n = { ...r, ...(typeof patch === 'function' ? patch(r) : patch) }; for (const k of KEYS) if (n[k] === undefined) delete n[k]; return n; }), ...sliceRuns(p, e, 1e9)]); } }

// ---------- validación de datos guardados ----------
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : ''), hex = (v) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : undefined), numIn = (v, lo, hi, d) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const tidy = (o) => { for (const k of Object.keys(o)) if (o[k] === undefined) delete o[k]; return o; };
const cleanParas = (list) => { const out = (Array.isArray(list) ? list : []).slice(0, 80).map((p) => tidy({ runs: (Array.isArray(p?.runs) ? p.runs : []).slice(0, 80).map((r) => tidy({ t: str(r?.t, 2000), b: typeof r?.b === 'boolean' ? r.b : undefined, i: r?.i === true || undefined, u: r?.u === true || undefined, sz: Number.isFinite(r?.sz) ? numIn(r.sz, 6, 200) : undefined, fg: hex(r?.fg), ff: FONTS.includes(r?.ff) ? r.ff : undefined })).filter((r) => r.t), lvl: Number.isInteger(p?.lvl) && p.lvl > 0 ? Math.min(4, p.lvl) : undefined, al: ['l', 'c', 'r', 'j'].includes(p?.al) ? p.al : undefined, bul: ['•', '1', false].includes(p?.bul) ? p.bul : undefined })); return out.length ? out : [para()]; };
const cleanChart = (c) => ({ type: ['col', 'bar', 'line', 'pie'].includes(c?.type) ? c.type : 'col', ...(typeof c?.title === 'string' ? { title: c.title.slice(0, 120) } : {}) });
const cleanData = (d) => ({ categories: (d?.categories ?? []).slice(0, 60).map((x) => str(String(x), 60)), series: (d?.series ?? []).slice(0, 8).map((s) => ({ name: str(String(s?.name ?? ''), 60), values: (s?.values ?? []).slice(0, 60).map((v) => (Number.isFinite(v) ? v : 0)) })) });
export function cleanDeck(d) {
  if (!d || !Array.isArray(d.slides)) return newDeck();
  const slides = d.slides.slice(0, 60).map((s) => ({
    id: str(s?.id, 24) || uid('d'), layout: LAYOUTS[s?.layout] ? s.layout : 'blank', notes: str(s?.notes, 4000), trans: TRANS[s?.trans] ? s.trans : 'none', ...(s?.hidden === true ? { hidden: true } : {}),
    els: (Array.isArray(s?.els) ? s.els : []).slice(0, 60).map((e) => {
      const b = { id: str(e?.id, 24) || uid(), t: e?.t, x: numIn(e?.x, -1280, 1280, 0), y: numIn(e?.y, -720, 720, 0), w: numIn(e?.w, 4, 2560, 300), h: numIn(e?.h, 4, 1440, 60) };
      if (e?.t === 'text') return tidy({ ...b, ph: PROMPT[e.ph] ? e.ph : undefined, shape: SHAPES[e.shape] ? e.shape : undefined, fill: e.fill === 'none' ? 'none' : hex(e.fill), line: hex(e.line), anchor: ['t', 'm', 'b'].includes(e.anchor) ? e.anchor : undefined, al: ['l', 'c', 'r'].includes(e.al) ? e.al : undefined, scale: e.scale < 1 ? numIn(e.scale, 0.3, 1) : undefined, paras: cleanParas(e.paras) });
      if (e?.t === 'img' && IMAGES[e.key]) return { ...b, key: e.key, file: str(e.file, 80) };
      if (e?.t === 'chart') return { ...b, mode: ['link', 'embed', 'image'].includes(e.mode) ? e.mode : 'embed', chart: cleanChart(e.chart), data: cleanData(e.data), ...(e.link ? { link: { node: str(e.link.node, 24), sheet: str(e.link.sheet, 24), chart: str(e.link.chart, 24) } } : {}) };
      if (e?.t === 'table' && Array.isArray(e.rows) && e.rows.length) { const n = Math.min(10, Math.max(1, e.rows[0]?.length ?? 1)); return { ...b, sz: numIn(e.sz, 6, 96, 18), header: e.header !== false, cw: Array.from({ length: n }, (_, i) => numIn(e.cw?.[i], 0.1, 10, 1)), rows: e.rows.slice(0, 40).map((r) => Array.from({ length: n }, (_, i) => tidy({ t: str(r?.[i]?.t, 400), al: ['l', 'c', 'r'].includes(r?.[i]?.al) ? r[i].al : undefined, b: typeof r?.[i]?.b === 'boolean' ? r[i].b : undefined, i: r?.[i]?.i === true || undefined, fg: hex(r?.[i]?.fg), bg: hex(r?.[i]?.bg) }))) }; }
      return null;
    }).filter(Boolean),
  }));
  return { theme: THEMES[d.theme] ? d.theme : 'office', slides, ...(d.numbers === true ? { numbers: true } : {}) };
}
export { chartData };
