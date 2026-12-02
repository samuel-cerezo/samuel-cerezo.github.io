// Extensión «pc-lab»: laboratorio «PC virtuale». Escritorio estilo Windows + ventana muy parecida a Excel.
// Todo simulado en el navegador (nada toca el ordenador real, funciona sin el Worker). Reutiliza el motor de
// fórmulas y los ejercicios de sheet-lab.js. Sin logos ni marcas de terceros: iconos propios y genéricos.
import { EXERCISES, FREE, restore, sheetOf, taskStatus, parseRef, refName, colName, valueOf, display, fillDown, sortRows, isFormula, Err } from './sheet-lab.js';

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
};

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
  pie: SVG('<path d="M12 3v9h9a9 9 0 1 1-9-9Z"/>'),
  page: SVG('<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/>'),
  eye: SVG('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>'),
  abc: SVG('<path d="M4 17 8 6l4 11M5.5 13h5M15 17V7m0 0h3a2.5 2.5 0 0 1 0 5h-3m3 0a2.5 2.5 0 0 1 0 5h-3"/>'),
  help: SVG('<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17h.01"/>'),
};
const T = (t, cls = '') => `<b class="tx ${cls}">${t}</b>`;

// Cinta: pestañas → grupos → botones. dis = no disponible en la simulación.
const FNS = ['SOMMA', 'MEDIA', 'CONTA.NUMERI', 'MAX', 'MIN', 'SE', 'CONTA.SE', 'SOMMA.SE'];
const RIBBON = {
  Home: [
    ['Appunti', [['paste', 'Incolla', IC.paste, 'big dis'], ['cut', 'Taglia', IC.cut, 'dis'], ['copy', 'Copia', IC.copy, 'dis']]],
    ['Carattere', [['bold', 'Grassetto', T('G', 'b'), ''], ['italic', 'Corsivo', T('C', 'i'), ''], ['under', 'Sottolineato', T('S', 'u'), 'dis']]],
    ['Allineamento', [['al-l', 'Allinea a sinistra', IC.al, ''], ['al-c', 'Centra', IC.ac, ''], ['al-r', 'Allinea a destra', IC.ar, '']]],
    ['Numeri', [['gen', 'Generale', T('123'), ''], ['eur', 'Formato Valuta', T('€'), ''], ['pct', 'Stile percentuale', T('%'), '']]],
    ['Modifica', [['sum', 'Somma automatica', IC.sum, 'big'], ['fillDown', 'Riempi in basso', IC.fill, 'big'], ['asc', 'Dal più piccolo', IC.az, ''], ['desc', 'Dal più grande', IC.za, ''], ['filter', 'Filtro', IC.filter, '']]],
  ],
  Inserisci: [
    ['Tabelle', [['x', 'Tabella', IC.table, 'big dis'], ['x', 'Tabella pivot', IC.table, 'big dis']]],
    ['Grafici', [['x', 'Istogramma', IC.chart, 'big dis'], ['x', 'Grafico a torta', IC.pie, 'big dis']]],
  ],
  'Layout di pagina': [['Imposta pagina', [['x', 'Margini', IC.page, 'big dis'], ['x', 'Orientamento', IC.page, 'big dis'], ['x', 'Dimensioni', IC.page, 'big dis']]]],
  Formule: [
    ['Libreria di funzioni', [['fx', 'Inserisci funzione', T('fx', 'i'), 'big'], ['sum', 'Somma automatica', IC.sum, 'big'], ...FNS.map((f) => ['fn:' + f, f, T(f.length > 6 ? f.slice(0, 5) + '.' : f), ''])]],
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
export function guideSteps(ex, sheet, opened) {
  const tasks = taskStatus(ex, sheet);
  const help = PC_HELP[ex.id] || [];
  const steps = [{ title: `Apri il file «${ex.file}»`, help: 'Sul desktop fai doppio clic sul file (sul telefono, toccalo due volte). Si apre Excel.', done: opened }, ...tasks.map((t, i) => ({ ...t, help: help[i] || t.help }))];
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
  const save = () => { st.selected = ui.anchor; storage.set(key, st); };
  const byId = (id) => (id === FREE.id ? FREE : EXERCISES.find((e) => e.id === id));
  const curEx = () => EXERCISES[st.ex];
  const winEx = () => (ui.win ? byId(ui.win.id) : null);
  const winSheet = () => { const e = winEx(); return e ? (st.sheets[e.id] ??= sheetOf(st, e)) : null; };
  const styleOf = (s, ref) => (s.styles ??= {})[ref] || {};
  const fmtOf = (e, s, ref) => { const p = parseRef(ref); return s.styles?.[ref]?.fmt ?? (p.r > 1 ? e.fmt?.[colName(p.c)] : undefined); };
  const inp = () => root.querySelector('#xl-input');
  const grid = () => root.querySelector('.xl-scroll');
  const raw = () => winSheet()?.cells[ui.anchor] ?? '';

  // ----- HTML -----
  const guideHtml = () => {
    const e = curEx(), s = sheetOf(st, e), g = guideSteps(e, s, st.opened.includes(e.id));
    const all = g.count === g.steps.length;
    const nextEx = EXERCISES[st.ex + 1];
    return `<section class="lab-task-panel pc-guide"><h2>${esc(e.title)}</h2><p>${esc(e.intro)}</p><ol>${g.steps.map((t, i) => `<li class="${t.done ? 'done' : g.next === i ? 'current' : ''}"><span>${t.done ? '✓' : i + 1}</span><div><strong>${esc(t.title)}</strong>${g.next === i ? `<p>${esc(t.help)}</p>` : ''}</div></li>`).join('')}</ol><p class="lab-count">${g.count} di ${g.steps.length} passaggi completati</p>${all ? `<div class="lab-success" role="status">Esercizio completato! ${esc(e.success)}</div>` : ''}<div class="pc-guide-actions">${all && nextEx ? `<button class="btn btn-primary" type="button" data-ex="${st.ex + 1}">Vai all’esercizio successivo</button>` : ''}<button class="btn btn-quiet" type="button" data-act="reset">Ricomincia l’esercizio</button></div></section>`;
  };
  const desktopIcons = () => {
    const sel = (id) => (ui.iconSel === id ? ' sel' : '');
    return `<div class="pc-icons" role="group" aria-label="Icone del desktop"><button type="button" class="pc-icon${sel('app')}" data-icon="app">${appIcon}<span>Excel</span></button>${EXERCISES.map((e) => `<button type="button" class="pc-icon${sel(e.id)}${st.ex === EXERCISES.indexOf(e) ? ' target' : ''}" data-icon="${esc(e.id)}">${fileIcon}<span>${esc(e.file)}</span></button>`).join('')}<button type="button" class="pc-icon${sel('bin')}" data-icon="bin">${binIcon}<span>Cestino</span></button></div>`;
  };
  const ribbonHtml = () => {
    if (ui.tab === 'File') return `<div class="xl-ribbon xl-file"><p>Il menu File (Salva, Stampa, Opzioni…) non è disponibile in questo laboratorio. I tuoi file reali non vengono toccati.</p></div>`;
    return `<div class="xl-ribbon" role="toolbar" aria-label="Barra multifunzione">${RIBBON[ui.tab].map(([name, items]) => `<div class="xl-group"><div class="xl-items">${items.map(([id, label, ic, cls]) => `<button type="button" class="xl-btn ${cls}" data-rb="${esc(id)}" title="${esc(label)}${cls.includes('dis') ? ' (non disponibile)' : ''}" aria-label="${esc(label)}" ${cls.includes('dis') ? 'aria-disabled="true"' : ''}><span class="xl-ic">${ic}</span><span class="xl-lb">${esc(label)}</span></button>`).join('')}</div><div class="xl-gname">${esc(name)}</div></div>`).join('')}</div>`;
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
        const cls = ['xl-cell', ref === ui.anchor ? 'sel' : '', inR && ref !== ui.anchor ? 'rng' : '', typeof v === 'number' ? 'num' : '', typeof v === 'boolean' ? 'ctr' : '', v instanceof Err ? 'err' : '', sty.b ? 'b' : '', sty.i ? 'i' : '', sty.al ? 'al-' + sty.al : ''].filter(Boolean).join(' ');
        const shown = rawv === '' ? '' : display(s, ref, fmtOf(e, s, ref));
        const arrow = s.flags.filterOn && r === 1 && rawv !== '' ? `<button type="button" class="xl-arrow${s.filter?.col === c ? ' on' : ''}" data-filter-col="${c}" aria-label="Filtro colonna ${colName(c)}">▾</button>` : '';
        return `<td class="${cls}" data-cell="${ref}" tabindex="${ref === ui.anchor ? 0 : -1}" aria-label="${ref}${rawv ? ': ' + esc(shown) : ', vuota'}"><span>${esc(shown)}</span>${arrow}${ref === ui.anchor ? '<i class="xl-handle" data-handle="1"></i>' : ''}</td>`;
      }).join('')}</tr>`);
    }
    return `<table class="xl-grid" aria-label="Foglio di calcolo simulato">${head}${rows.join('')}</table>`;
  };
  const menuHtml = (e, s) => {
    if (!ui.menu) return '';
    const c = ui.menu.col, area = usedArea(s) || { bottom: 1 };
    const vals = [];
    for (let r = 2; r <= area.bottom; r++) { const t = display(s, refName(c, r)); if (t !== '' && !vals.includes(t)) vals.push(t); }
    const left = Math.min(40 + (c - 1) * 88, 400);
    return `<div class="xl-menu" style="left:${left}px" role="menu"><button type="button" data-fv="" class="${s.filter ? '' : 'on'}" role="menuitem">(Seleziona tutto)</button>${vals.map((v) => `<button type="button" data-fv="${esc(v)}" class="${s.filter?.col === c && s.filter.value === v ? 'on' : ''}" role="menuitem">${esc(v)}</button>`).join('')}</div>`;
  };
  const windowHtml = () => {
    if (!ui.win) return '';
    const e = winEx(), s = winSheet(), a = parseRef(ui.anchor);
    const g = guideSteps(curEx(), sheetOf(st, curEx()), st.opened.includes(curEx().id));
    const tip = e.id === FREE.id ? 'Cartella di lavoro vuota: prova quello che vuoi.' : g.next >= 0 && e.id === curEx().id ? `Passo ${g.next + 1} di ${g.steps.length}: ${g.steps[g.next].title}` : '';
    const rangeLabel = rangeText(ui.anchor, ui.focus);
    return `<div class="xl-window${ui.win.max ? ' max' : ''}${ui.win.min ? ' min' : ''}" role="dialog" aria-label="${esc(e.file)} – Excel (simulato)">
<div class="xl-title"><span class="xl-tl"><span class="xl-logo" aria-hidden="true">${gridIcon}</span><span>Salvataggio automatico</span></span><span class="xl-name">${esc(e.file)} – Excel</span><span class="xl-search"><span aria-hidden="true">⌕</span> Cerca</span><span class="xl-wc"><button type="button" data-win="min" aria-label="Riduci a icona">&#8212;</button><button type="button" data-win="max" aria-label="Ingrandisci o ripristina">${ui.win.max ? '&#10064;' : '&#9744;'}</button><button type="button" data-win="close" class="x" aria-label="Chiudi">&#10005;</button></span></div>
<div class="xl-tabs" role="tablist">${TABS.map((t) => `<button type="button" role="tab" data-tab="${esc(t)}" class="${t === ui.tab ? 'on' : ''}${t === 'File' ? ' file' : ''}" aria-selected="${t === ui.tab}">${esc(t)}</button>`).join('')}</div>
${ribbonHtml()}
<form class="xl-fbar" id="xl-form" autocomplete="off"><input class="xl-namebox" id="xl-name" value="${esc(rangeLabel)}" aria-label="Casella nome" spellcheck="false" autocapitalize="characters"><span class="xl-fbtns"><button type="button" data-fb="cancel" aria-label="Annulla" class="${ui.editing ? 'on' : ''}">&#10005;</button><button type="submit" aria-label="Conferma" class="${ui.editing ? 'on' : ''}">&#10003;</button><button type="button" data-rb="fx" aria-label="Inserisci funzione" class="fxb">fx</button></span><input class="xl-input" id="xl-input" type="text" maxlength="200" spellcheck="false" autocapitalize="off" aria-label="Barra della formula: contenuto della cella ${ui.anchor}" value="${esc(raw())}"></form>
<div class="xl-scroll"><div class="xl-gridwrap">${gridHtml(e, s)}${menuHtml(e, s)}</div></div>
<div class="xl-sheets"><span class="xl-sheettab">Foglio1</span><span class="xl-plus" aria-hidden="true">+</span></div>
<div class="xl-status"><span id="xl-msg" role="status">${esc(ui.msg || tip || 'Pronto')}</span><span class="xl-zoom" aria-hidden="true">100%</span></div></div>`;
  };
  const taskbarHtml = () => {
    const c = clock();
    return `<div class="pc-taskbar"><button type="button" class="pc-start" aria-label="Start (decorativo)" tabindex="-1">${gridIcon}</button><span class="pc-find" aria-hidden="true">⌕ Scrivi qui per eseguire la ricerca</span><button type="button" class="pc-tb-app${ui.win ? ' open' : ''}${ui.win && !ui.win.min ? ' active' : ''}" data-tb="excel" aria-label="Excel" ${ui.win ? '' : 'hidden'}>${appIcon}</button><span class="pc-clock" id="pc-clock" aria-hidden="true">${c.t}<br>${c.d}</span></div>`;
  };
  const render = () => {
    const keepL = grid()?.scrollLeft || 0, keepT = grid()?.scrollTop || 0;
    const e = curEx();
    const allDone = EXERCISES.every((x) => taskStatus(x, sheetOf(st, x)).every((t) => t.done));
    const top = standalone ? `<div class="pc-topbar"><span>Laboratorio Excel · PC virtuale</span><button type="button" class="btn btn-secondary" data-close="1">Chiudi e torna all’aula</button></div>${allDone ? '<div class="lab-success pc-alldone" role="status"><strong>Laboratorio completato!</strong> Puoi chiudere questa finestra: nell’aula il laboratorio risulterà «completato».</div>' : ''}` : '';
    root.innerHTML = `${top}${standalone ? '' : `<a class="breadcrumb" href="${esc(backHref)}">${icon.back} Torna al corso</a>`}
<div class="lab-heading"><div><p class="eyebrow">LABORATORIO EXCEL · PC VIRTUALE</p><h1>Il tuo computer<br>di prova.</h1><p class="intro">Un computer simulato con il desktop e il programma Excel. Puoi scrivere, sbagliare e ricominciare: i tuoi file non vengono toccati.</p></div></div>
<nav class="sheet-steps" aria-label="Esercizi">${EXERCISES.map((x, i) => `<button type="button" data-ex="${i}" class="${i === st.ex ? 'active' : ''}" aria-pressed="${i === st.ex}"><small>Incontro ${x.lesson}</small>${esc(x.title)}${taskStatus(x, sheetOf(st, x)).every((t) => t.done) ? ' ✓' : ''}</button>`).join('')}</nav>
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
      if (isA) td.insertAdjacentHTML('beforeend', '<i class="xl-handle" data-handle="1"></i>');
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
  };

  // ----- edición -----
  const startEdit = (seed) => { const i = inp(); if (!i) return; ui.editing = true; paintSel(); if (seed !== undefined) i.value = seed; i.focus(); const n = i.value.length; i.setSelectionRange(n, n); };
  const commit = (move) => {
    const e = winEx(), s = winSheet(); if (!s) return;
    const text = inp().value.trim();
    if (text === '') delete s.cells[ui.anchor]; else s.cells[ui.anchor] = text.length > 200 ? text.slice(0, 200) : text;
    const v = valueOf(s, ui.anchor);
    ui.msg = isFormula(text) && v instanceof Err ? `Excel mostra ${v.code}: controlla la formula (parentesi, punto e virgola, maiuscole).` : '';
    ui.editing = false; ui.point = null;
    const p = parseRef(ui.anchor);
    const nx = move === 'right' ? refName(Math.min(COLS, p.c + 1), p.r) : move === 'down' ? refName(p.c, Math.min(ROWS, p.r + 1)) : ui.anchor;
    ui.anchor = ui.focus = nx; save(); render(); focusCell(); void e;
  };
  const cancel = () => { ui.editing = false; ui.point = null; const i = inp(); if (i) i.value = raw(); paintSel(); focusCell(); };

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
    try {
      if (id === 'x' || id === 'paste' || id === 'cut' || id === 'copy' || id === 'under') { say('Questa funzione non è disponibile nel laboratorio.'); return; }
      if (id === 'fx') { startEdit(inp().value.startsWith('=') ? inp().value : '='); return; }
      if (id.startsWith('fn:')) { startEdit(`=${id.slice(3)}(`); return; }
      if (id === 'sum') { const f = autoSum(s, ui.anchor); if (!f) throw new Error('Seleziona la cella sotto (o a destra) dei numeri da sommare.'); startEdit(f); say('Premi Invio per confermare la formula.'); return; }
      if (id === 'bold') setStyle('b', true, true);
      else if (id === 'italic') setStyle('i', true, true);
      else if (id.startsWith('al-')) setStyle('al', id.slice(3));
      else if (id === 'gen' || id === 'eur' || id === 'pct') setStyle('fmt', id);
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
    const target = id === 'app' ? FREE.id : id;
    ui.win = { id: target, min: false, max: window.matchMedia('(max-width: 760px)').matches };
    ui.tab = 'Home'; ui.anchor = ui.focus = 'A1'; ui.menu = null; ui.editing = false; ui.msg = '';
    const i = EXERCISES.findIndex((x) => x.id === target);
    if (i >= 0) { st.ex = i; if (!st.opened.includes(target)) st.opened.push(target); }
    winSheet(); save(); render(); focusCell();
  };
  root.addEventListener('click', (ev) => {
    const t = ev.target;
    const icn = t.closest('[data-icon]');
    if (icn) {
      const id = icn.dataset.icon, now = Date.now();
      if (id === 'bin') { ui.iconSel = id; render(); say('Il Cestino è vuoto.'); return; }
      if (ui.iconSel === id && now - ui.lastTap.t < 600) { ui.iconSel = null; openFile(id); return; }
      ui.iconSel = id; ui.lastTap = { ref: id, t: now }; render(); root.querySelector(`[data-icon="${id}"]`)?.focus();
      return;
    }
    if (t.closest('[data-close]')) { onClose?.(); return; }
    const ex = t.closest('[data-ex]'); if (ex) { st.ex = Number(ex.dataset.ex); save(); render(); return; }
    const act = t.closest('[data-act]');
    if (act && act.dataset.act === 'reset') { const e = curEx(); delete st.sheets[e.id]; st.opened = st.opened.filter((x) => x !== e.id); if (ui.win?.id === e.id) ui.win = null; save(); render(); return; }
    const tb = t.closest('[data-tb]'); if (tb && ui.win) { ui.win.min = !ui.win.min; render(); return; }
    const w = t.closest('[data-win]');
    if (w) { if (w.dataset.win === 'close') ui.win = null; else if (w.dataset.win === 'min') ui.win.min = true; else ui.win.max = !ui.win.max; ui.menu = null; render(); return; }
    const tab = t.closest('[data-tab]'); if (tab) { ui.tab = tab.dataset.tab; render(); return; }
    const rb = t.closest('[data-rb]'); if (rb) { if (!rb.classList.contains('dis')) run(rb.dataset.rb); else say('Questa funzione non è disponibile nel laboratorio.'); return; }
    const fb = t.closest('[data-fb]'); if (fb) { cancel(); return; }
    const arrow = t.closest('[data-filter-col]');
    if (arrow) { const c = Number(arrow.dataset.filterCol); ui.menu = ui.menu?.col === c ? null : { col: c }; render(); return; }
    const fv = t.closest('[data-fv]');
    if (fv) { const s = winSheet(), c = ui.menu.col; if (fv.dataset.fv === '') s.filter = null; else { s.filter = { col: c, value: fv.dataset.fv }; s.flags.filtered = true; } ui.menu = null; ui.msg = s.filter ? `Vedi solo le righe con «${s.filter.value}». Le altre sono nascoste, non cancellate.` : 'Tutte le righe sono visibili.'; save(); render(); return; }
    if (ui.menu && !t.closest('.xl-menu')) { ui.menu = null; root.querySelector('.xl-menu')?.remove(); }
  });
  root.addEventListener('dblclick', (ev) => {
    const h = ev.target.closest('[data-handle]');
    if (h) { ev.preventDefault(); run('fillDown'); return; }
    if (ev.target.closest('[data-cell]') && !ev.target.closest('[data-filter-col]')) startEdit(raw());
  });
  root.addEventListener('pointerdown', (ev) => {
    const td = ev.target.closest('[data-cell]');
    if (!td || ev.target.closest('[data-filter-col]') || ev.button > 0) return;
    const ref = td.dataset.cell;
    if (ev.target.closest('[data-handle]')) { const now = Date.now(); if (now - ui.lastTap.t < 500 && ui.lastTap.ref === 'handle') { ev.preventDefault(); run('fillDown'); ui.lastTap = { ref: '', t: 0 }; } else ui.lastTap = { ref: 'handle', t: now }; return; }
    if (ui.editing && pointMode()) { ev.preventDefault(); pointInsert(ref, ref); ui.focus = ref; ui.drag = ev.pointerType === 'mouse'; return; }
    if (ui.editing) commit();
    const now = Date.now(), same = ui.lastTap.ref === ref && now - ui.lastTap.t < 450 && ev.pointerType !== 'mouse';
    ui.lastTap = { ref, t: now };
    if (ev.shiftKey) { selectCell(ref, true); return; }
    selectCell(ref);
    ui.drag = ev.pointerType === 'mouse';
    if (same) startEdit(raw());
  });
  root.addEventListener('pointermove', (ev) => {
    if (!ui.drag) return;
    const td = document.elementFromPoint(ev.clientX, ev.clientY)?.closest?.('[data-cell]');
    if (!td || td.dataset.cell === ui.focus) return;
    if (ui.point?.a) { ui.focus = td.dataset.cell; pointInsert(ui.point.a, ui.focus); }
    else if (!ui.editing) { ui.focus = td.dataset.cell; paintSel(); }
  });
  const endDrag = () => { if (ui.drag) { ui.drag = false; if (ui.editing && ui.point) { inp().focus(); } else focusCell(); } };
  root.addEventListener('pointerup', endDrag); root.addEventListener('pointercancel', endDrag);
  root.addEventListener('focusin', (ev) => { if (ev.target.id === 'xl-input') { ui.editing = true; root.querySelectorAll('.xl-fbtns [data-fb],.xl-fbtns [type=submit]').forEach((b) => b.classList.add('on')); } });
  root.addEventListener('input', (ev) => {
    if (ev.target.id !== 'xl-input') return;
    ui.editing = true; if (ev.inputType) ui.point = null;
    root.querySelector('.xl-cell.sel span')?.replaceChildren(document.createTextNode(ev.target.value));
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
      if (ev.key === 'Escape') { ev.preventDefault(); cancel(); } else if (ev.key === 'Tab') { ev.preventDefault(); commit('right'); } else if (ev.key === 'Enter') { ev.preventDefault(); commit('down'); }
      return;
    }
    const icn = t.closest?.('[data-icon]');
    if (icn && ev.key === 'Enter') { ev.preventDefault(); const id = icn.dataset.icon; if (id !== 'bin') openFile(id); return; }
    const cell = t.closest?.('[data-cell]');
    if (!cell) return;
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
  const tick = setInterval(() => { if (!root.isConnected) { clearInterval(tick); return; } const c = clock(), el = root.querySelector('#pc-clock'); if (el) el.innerHTML = `${c.t}<br>${c.d}`; }, 20000);
  render();
  return { state: () => st, ui, open: openFile };
}
