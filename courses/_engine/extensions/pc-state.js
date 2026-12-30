// Estado del PC virtual: archivos del escritorio, papelera, ejercicios y su avance. Sin DOM (con tests).
// Versión 2. Migra la versión 1 (solo Excel) sin perder ejercicios hechos ni datos escritos.
const V = new URL(import.meta.url).search;
const { EXERCISES: XL, restore: restoreV1, stickyStatus: stickyV1, linkBook } = await import(`./sheet-lab.js${V}`);
const S = await import(`./pc-sheet.js${V}`);
const P = await import(`./pc-slides.js${V}`);
export const EXT = { xlsx: 'xlsx', pptx: 'pptx', pdf: 'pdf', png: 'png' };
export const KIND_NAME = { folder: 'Cartella di file', xlsx: 'Foglio di lavoro di Microsoft Excel', pptx: 'Presentazione di Microsoft PowerPoint', pdf: 'Documento PDF', png: 'File PNG', none: 'File' };
export const extOf = (name) => /\.([a-z0-9]{1,5})$/i.exec(name)?.[1].toLowerCase() ?? '';
export const clone = (o) => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));

// ---------- contenidos iniciales ----------
const SHEET_NAMES = { forniture: 'Forniture', iva: 'IVA', ordina: 'Inventario', se: 'Procedure', 'somma-se': 'Ordini', grafico: 'Presenze' };
function labSheet(ex) {
  const s = S.newSheet(SHEET_NAMES[ex.id], ex.cells); s.id = ex.id;
  for (const [col, fmt] of Object.entries(ex.fmt ?? {})) for (let r = fmt === 'pct' ? 1 : 2; r <= (fmt === 'pct' ? 1 : ex.rows); r++) s.styles[`${col}${r}`] = { fmt };
  for (const f of Object.keys(ex.cells)) if (/^[A-Z]1$/.test(f) && f !== 'G1') (s.styles[f] ??= {}).b = true;
  const w = {}; for (const [f, t] of Object.entries(ex.cells)) if (!String(t).startsWith('=')) w[f[0]] = Math.max(w[f[0]] ?? 0, String(t).length * 7.4 + (ex.id === 'ordina' ? 30 : 12));
  for (const [c, n] of Object.entries(w)) if (n > 72) s.cols[c.charCodeAt(0) - 64] = Math.round(n);
  return s;
}
export const newDeck = P.newDeck;
export const emptyBook = () => ({ sheets: [S.newSheet('Foglio1')], active: 0 });
const labBook = () => ({ sheets: XL.map(labSheet), active: 0 });
const SPESE = [['09/01/2026', 'Gen', 'Cartoleria Rossi', '700'], ['16/01/2026', 'Gen', 'Tecnoufficio Srl', '1500'], ['27/01/2026', 'Gen', 'Pulizie Serena', '1000'], ['06/02/2026', 'Feb', 'Cartoleria Rossi', '500'], ['13/02/2026', 'Feb', 'Tecnoufficio Srl', '1300'], ['25/02/2026', 'Feb', 'Pulizie Serena', '1000'], ['05/03/2026', 'Mar', 'Cartoleria Rossi', '600'], ['17/03/2026', 'Mar', 'Tecnoufficio Srl', '2500'], ['26/03/2026', 'Mar', 'Pulizie Serena', '1000']];
function reportBook() {
  const a = S.newSheet('Spese'), b = S.newSheet('Riepilogo'), HD = { b: true, bg: '#d9e1f2' }; a.id = 'spese'; b.id = 'riepilogo';
  ['Data', 'Mese', 'Fornitore', 'Importo'].forEach((t, i) => { a.cells[`${'ABCD'[i]}1`] = t; a.styles[`${'ABCD'[i]}1`] = { ...HD }; });
  SPESE.forEach((row, r) => row.forEach((v, i) => { const f = `${'ABCD'[i]}${r + 2}`; a.cells[f] = v; if (i === 3) a.styles[f] = { fmt: 'eur' }; }));
  a.cols = { 1: 88, 3: 128, 4: 92 };
  Object.assign(b.cells, { A1: 'Report spese · primo trimestre 2026', A3: 'Fornitore', B3: 'Totale', D3: 'Mese', E3: 'Spesa', A7: 'Totale', B7: '=SOMMA(B4:B6)', D7: 'Totale', E7: '=SOMMA(E4:E6)' });
  ['Cartoleria Rossi', 'Pulizie Serena', 'Tecnoufficio Srl'].forEach((n, i) => { b.cells[`A${i + 4}`] = n; b.cells[`B${i + 4}`] = `=SOMMA.SE(Spese!$C$2:$C$10;A${i + 4};Spese!$D$2:$D$10)`; });
  ['Gen', 'Feb', 'Mar'].forEach((n, i) => { b.cells[`D${i + 4}`] = n; b.cells[`E${i + 4}`] = `=SOMMA.SE(Spese!$B$2:$B$10;D${i + 4};Spese!$D$2:$D$10)`; });
  b.styles = { A1: { b: true, sz: 14 }, A3: { ...HD }, B3: { ...HD }, D3: { ...HD }, E3: { ...HD }, A7: { b: true }, D7: { b: true } };
  for (const c of 'BE') for (let r = 4; r <= 7; r++) b.styles[`${c}${r}`] = { fmt: 'eur', ...(r === 7 ? { b: true } : {}) };
  b.cols = { 1: 128, 2: 92, 5: 92 }; b.charts = [{ id: 'g-mesi', type: 'col', range: 'D3:E6', title: 'Spesa mensile · primo trimestre', x: 20, y: 172, w: 460, h: 270 }];
  return { sheets: [a, b], active: 0 };
}
const deck = (slides, theme = 'office') => ({ theme, slides });
const SEED = {
  'f-lab': () => ({ k: 'xlsx', name: 'Laboratorio_Excel.xlsx', data: labBook() }),
  'f-report': () => ({ k: 'xlsx', name: 'Report_mensile.xlsx', data: reportBook() }),
  'f-ufficio': () => ({ k: 'pptx', name: 'Il_mio_ufficio.pptx', data: P.newDeck() }),
  'f-ordine': () => ({ k: 'pptx', name: 'Nuovi_colleghi.pptx', data: deck([P.newSlide('title', { title: 'Benvenuti in ufficio', sub: 'Guida per i nuovi colleghi' }), P.newSlide('obj', { title: 'A chi rivolgersi', body: ['Segreteria: interno 101', 'Acquisti: interno 104', 'Personale: interno 110'] }), P.newSlide('obj'), P.newSlide('obj', { title: 'Di che cosa ci occupiamo', body: ['Acquisti e forniture', 'Gestione dei contratti', 'Controllo delle spese'] })], 'blu') }),
  'f-pres': () => ({ k: 'pptx', name: 'Report_trimestre.pptx', data: deck([P.newSlide('title', { title: 'Spese del trimestre', sub: 'Gennaio – marzo 2026' }), P.newSlide('obj', { title: 'Abbiamo speso 10.100 €', body: ['3 fornitori', 'Metà della spesa a Tecnoufficio', 'Marzo è il mese più alto'] }), P.newSlide('titleOnly'), P.newSlide('titleOnly', { title: 'Tecnoufficio pesa per metà' })], 'verde') }),
  'f-old': () => ({ k: 'xlsx', name: 'Bozza_vecchia.xlsx', data: (() => { const b = emptyBook(); b.sheets[0].cells = { A1: 'Bozza da buttare', A2: 'Prova 1', A3: 'Prova 2' }; return b; })() }),
  'f-logo': () => ({ k: 'png', name: 'Logo_ufficio.png', data: { key: 'logo' } }),
  'f-foto': () => ({ k: 'png', name: 'Foto_ufficio.png', data: { key: 'foto' } }),
};

// ---------- ejercicios ----------
const words = (t) => t.trim().split(/\s+/).filter(Boolean).length;
const filled = (d) => (d?.slides ?? []).filter((s) => s.els.some((e) => e.t !== 'text' || P.plain(e).trim()));
const bullets = (s) => s.els.filter((e) => e.ph?.startsWith('body')).flatMap((e) => P.plain(e).split('\n')).filter((l) => l.trim()).length;
const slideWith = (d, fn) => d?.slides.find((s) => s.els.some(fn));
const live = (n) => n && n.parent !== 'bin' && n.parent !== 'tmp';
const byName = (st, k, re) => Object.values(st.nodes).find((n) => n.k === k && live(n) && re.test(n.name));
const isChart = (e) => e.t === 'chart' && (e.mode === 'link' || e.mode === 'image');
const XH = {
  forniture: ['Clicca la cella D2, scrivi =B2*C2 e premi Invio.', 'Clicca D2 e trascina fino a D5 il quadratino in basso a destra della cella. Oppure seleziona D2:D5 e premi Home › Riempimento › In basso.', 'Clicca D6 e premi Home › Somma automatica (∑), poi Invio. Oppure scrivi =SOMMA(D2:D5).'],
  iva: ['Clicca C2, scrivi =B2*G1 e premi F4: compaiono i simboli $. Poi Invio. La formula finita è =B2*$G$1.', 'Clicca C2 e trascina il quadratino fino a C5: G1 resta ferma, B cambia riga.', 'Clicca D2, scrivi =B2+C2 e premi Invio. Poi trascina il quadratino di D2 fino a D5.'],
  ordina: ['Clicca una cella della colonna C (per esempio C2) e premi Dati › Ordina dal più grande al più piccolo (Z→A).', 'Premi Dati › Filtro. Apri la freccia della colonna A, togli la spunta a «(Seleziona tutto)», lascia solo «Economato» e premi OK.', 'Premi Dati › Cancella: tornano tutte le righe.'],
  se: ['Clicca C2, scrivi =SE(B2>1000;"Gara";"Sotto soglia") e premi Invio.', 'Clicca C2 e fai doppio clic sul quadratino in basso a destra: la formula arriva fino a C7.', 'Clicca F1, scrivi =CONTA.SE(C2:C7;"Gara") e premi Invio.'],
  'somma-se': ['Clicca E2, scrivi =SOMMA.SE($A$2:$A$7;D2;$B$2:$B$7) e premi Invio.', 'Clicca E2 e trascina il quadratino fino a E4.'],
  grafico: ['Seleziona A1:B5 trascinando con il mouse, poi premi Inserisci › Istogramma.', 'Scrivi un nuovo numero in una cella della colonna B, per esempio B3: il grafico si aggiorna da solo.', 'Seleziona di nuovo A1:B5 e premi Inserisci › Torta.'],
};
const labEx = (id) => { const e = XL.find((x) => x.id === id); return { id, lesson: e.lesson, app: 'xlsx', node: 'f-lab', sheet: id, title: e.title, intro: e.intro, success: e.success, tasks: e.tasks.map((t, i) => ({ title: t.title, help: XH[id][i], done: (c) => { const s = c.sheet(id); return Boolean(s) && t.done(s); } })) }; };
export const LAB = [
  { id: 'desktop', lesson: 1, app: 'desktop', title: 'File, cartelle e Cestino', intro: 'Impara a muoverti sul desktop: crea una cartella, salva un file, spostalo e recuperalo dal Cestino.', success: 'Ora sai dove finiscono i file e come recuperarli.', tasks: [
    { title: 'Crea una cartella «Corso»', help: 'Fai clic con il tasto destro su un punto vuoto del desktop: Nuovo › Cartella. Scrivi Corso e premi Invio. Sul telefono tieni premuto il dito.', done: (c) => Boolean(byName(c.st, 'folder', /^corso$/i)) },
    { title: 'Salva un nuovo file Excel con il nome «Registro»', help: 'Apri Excel con un doppio clic, scrivi qualcosa in una cella e premi Ctrl+S. Nella finestra Salva con nome scrivi Registro e premi Salva.', done: (c) => Boolean(byName(c.st, 'xlsx', /^registro\.xlsx$/i)) },
    { title: 'Sposta Registro.xlsx nella cartella Corso', help: 'Chiudi o riduci Excel. Trascina il file sopra la cartella. Oppure: tasto destro sul file › Taglia, apri la cartella, tasto destro › Incolla.', done: (c) => { const f = byName(c.st, 'folder', /^corso$/i); return Boolean(f) && Object.values(c.st.nodes).some((n) => n.parent === f.id && /^registro\.xlsx$/i.test(n.name)); } },
    { title: 'Butta nel Cestino «Bozza_vecchia.xlsx»', help: 'Seleziona il file e premi Canc. Oppure tasto destro › Elimina.', done: (c) => c.st.nodes['f-old']?.parent === 'bin' || c.st.flags.oldBin === true },
    { title: 'Recuperala dal Cestino', help: 'Apri il Cestino con un doppio clic, seleziona il file e premi Ripristina gli elementi selezionati.', done: (c) => c.st.flags.oldBack === true },
  ] },
  labEx('forniture'), labEx('iva'), labEx('ordina'), labEx('se'), labEx('somma-se'), labEx('grafico'),
  { id: 'pivot', lesson: 4, app: 'xlsx', node: 'f-report', sheet: 'spese', title: 'La tabella pivot delle spese', intro: 'Da un elenco di nove spese al totale per fornitore e per mese, senza scrivere formule.', success: 'Totale complessivo 10.100 €: è uguale alla somma dell’elenco, quindi il riepilogo è giusto.', tasks: [
    { title: 'Crea la tabella pivot', help: 'Nel foglio Spese clicca una cella dell’elenco e premi Inserisci › Tabella pivot. Lascia «Nuovo foglio di lavoro» e premi OK.', done: (c) => Boolean(c.pivot()) },
    { title: 'Mostra il totale per fornitore', help: 'Nel riquadro Campi tabella pivot trascina Fornitore in Righe e Importo in Valori. Puoi anche mettere la spunta accanto al nome.', done: (c) => { const p = c.pivot(); return Boolean(p) && p.rows.includes('Fornitore') && p.vals.some((v) => v.f === 'Importo' && v.agg === 'sum'); } },
    { title: 'Aggiungi i mesi in Colonne', help: 'Trascina Mese in Colonne: ogni fornitore ha una colonna per mese.', done: (c) => Boolean(c.pivot()?.cols.includes('Mese')) },
  ] },
  { id: 'ufficio', lesson: 5, app: 'pptx', node: 'f-ufficio', title: 'Presento il mio ufficio', intro: 'Prepara quattro diapositive chiare per i nuovi colleghi: nome dell’ufficio, attività, contatti e saluto.', success: 'Quattro diapositive, stesso tema, un’idea per volta: la tua prima presentazione è pronta.', tasks: [
    { title: 'Scrivi il nome dell’ufficio e una frase', help: 'Clicca «Fare clic per inserire il titolo» e scrivi il nome del tuo ufficio. Poi scrivi una frase nel sottotitolo.', done: (c) => { const s = c.doc()?.slides[0]; return Boolean(s) && Boolean(P.titleOf(s)) && s.els.some((e) => e.ph === 'sub' && P.plain(e).trim()); } },
    { title: 'Scegli un tema', help: 'Apri la scheda Progettazione e clicca uno dei temi: cambiano tutte le diapositive.', done: (c) => c.doc() && c.doc().theme !== 'office' },
    { title: 'Aggiungi una diapositiva con tre attività', help: 'Premi Ctrl+M (oppure Home › Nuova diapositiva). Scrivi il titolo e tre punti brevi, uno per riga.', done: (c) => c.doc()?.slides.some((s) => P.titleOf(s) && bullets(s) >= 3) },
    { title: 'Aggiungi una tabella con i contatti', help: 'Crea un’altra diapositiva e premi Inserisci › Tabella: scegli 3 colonne × 4 righe. Scrivi il titolo e riempi almeno due righe con dati inventati.', done: (c) => c.doc()?.slides.some((s) => P.titleOf(s) && s.els.some((e) => e.t === 'table' && e.rows.filter((r) => r.some((x) => x.t.trim())).length >= 2)) },
    { title: 'Inserisci il logo, senza deformarlo', help: 'Premi Inserisci › Immagini › Questo dispositivo e scegli Logo_ufficio.png. Per ridimensionarlo trascina sempre un angolo.', done: (c) => Boolean(slideWith(c.doc(), (e) => e.t === 'img' && P.distortion(e) < 1.08)) },
    { title: 'Chiudi con una diapositiva di saluto', help: 'Aggiungi la quarta diapositiva e scrivi un saluto nel titolo, per esempio «Grazie. Ci vediamo in ufficio».', done: (c) => filled(c.doc()).length >= 4 && Boolean(P.titleOf(c.doc().slides.at(-1))) },
    { title: 'Provala a schermo intero', help: 'Premi F5 (oppure Presentazione › Dall’inizio). Vai avanti con le frecce o con un clic, esci con Esc.', done: (c) => c.st.flags.show?.['f-ufficio'] === true },
    { title: 'Salva il file', help: 'Premi Ctrl+S: il file resta sul desktop.', done: (c) => c.saved() && filled(c.doc()).length >= 4 },
  ] },
  { id: 'ordine', lesson: 5, app: 'pptx', node: 'f-ordine', title: 'Mettere in ordine le diapositive', intro: 'La presentazione c’è già, ma è in disordine: sposta, elimina e duplica.', success: 'Spostare e duplicare è molto più veloce che ricominciare.', tasks: [
    { title: 'Elimina la diapositiva vuota', help: 'A sinistra clicca la miniatura della diapositiva vuota e premi Canc.', done: (c) => c.doc() && c.doc().slides.length >= 3 && filled(c.doc()).length === c.doc().slides.length },
    { title: 'Sposta «Di che cosa ci occupiamo» al secondo posto', help: 'Trascina la miniatura verso l’alto, prima di «A chi rivolgersi». Sul telefono usa Ctrl+↑ o tieni premuto e scegli Sposta su.', done: (c) => { const t = (c.doc()?.slides ?? []).map(P.titleOf); const i = t.indexOf('Di che cosa ci occupiamo'), j = t.indexOf('A chi rivolgersi'); return i === 1 && j > i; } },
    { title: 'Duplica «A chi rivolgersi» e cambia il titolo in «Orari»', help: 'Clicca la miniatura e premi Ctrl+D. Nella copia scrivi il titolo Orari.', done: (c) => c.doc()?.slides.some((s) => /^orari/i.test(P.titleOf(s))) && c.doc().slides.some((s) => P.titleOf(s) === 'A chi rivolgersi') },
    { title: 'Guardale tutte insieme', help: 'Apri la scheda Visualizza e premi Sequenza diapositive.', done: (c) => c.st.flags.sorter === true },
  ] },
  { id: 'presentare', lesson: 6, app: 'pptx', node: 'f-pres', title: 'Dal report Excel alla presentazione', intro: 'Porta il grafico e il riepilogo di Report_mensile.xlsx dentro Report_trimestre.pptx.', success: 'Report completo: un messaggio per diapositiva e numeri uguali a quelli di Excel.', tasks: [
    { title: 'Copia il grafico da Excel e incollalo', help: 'Apri Report_mensile.xlsx, foglio Riepilogo. Clicca il bordo del grafico e premi Ctrl+C. In PowerPoint vai alla diapositiva 3, premi Ctrl+V e da Opzioni Incolla scegli «Collega dati» oppure «Immagine».', done: (c) => Boolean(slideWith(c.doc(), isChart)) },
    { title: 'Scrivi un titolo che dice il risultato', help: 'Nella diapositiva del grafico scrivi, per esempio, «A marzo la spesa è salita».', done: (c) => { const s = slideWith(c.doc(), (e) => e.t === 'chart'); const t = s ? P.titleOf(s) : ''; return words(t) >= 3 && !/^(il )?grafico/i.test(t); } },
    { title: 'Incolla la tabella di riepilogo', help: 'In Excel seleziona A3:B6 nel foglio Riepilogo e premi Ctrl+C. In PowerPoint vai a «Tecnoufficio pesa per metà», premi Ctrl+V e porta il testo ad almeno 18 punti da Home › Dimensione carattere.', done: (c) => Boolean(slideWith(c.doc(), (e) => e.t === 'table' && e.rows.length <= 5 && e.sz >= 18 && e.rows.filter((r) => r[0].t.trim()).length >= 3)) },
    { title: 'Una transizione discreta per tutte', help: 'Dalla scheda Transizioni scegli Dissolvenza e poi Applica a tutte.', done: (c) => c.doc()?.slides.length >= 3 && c.doc().slides.every((s) => s.trans === 'fade') },
    { title: 'Scrivi le note per parlare', help: 'Premi Note in basso (o Visualizza › Note) e scrivi due frasi sotto la diapositiva del grafico.', done: (c) => { const s = slideWith(c.doc(), (e) => e.t === 'chart'); return Boolean(s) && words(s.notes) >= 6; } },
    { title: 'Prova la presentazione', help: 'Premi F5. Per vedere note e tempo usa Alt+F5 (visualizzazione relatore).', done: (c) => c.st.flags.show?.['f-pres'] === true },
    { title: 'Crea il PDF da inviare', help: 'Scegli File › Esporta › Crea documento PDF e premi Pubblica: il PDF compare sul desktop.', done: (c) => Object.values(c.st.nodes).some((n) => n.k === 'pdf' && n.data?.src === 'f-pres') },
  ] },
];
export const exById = (id) => LAB.find((e) => e.id === id) ?? LAB[0];
export const contentOf = (n) => n?.draft ?? n?.data;
function context(st, ex) {
  const node = () => { const n = st.nodes[ex.node]; return n ? n : null; }, doc = () => contentOf(node());
  return { st, doc, sheet: (id) => { const b = doc(); if (!b?.sheets) return null; linkBook(b); return b.sheets.find((s) => s.id === id) ?? null; }, pivot: () => doc()?.sheets?.find((s) => s.pivot)?.pivot ?? null, saved: () => { const n = node(); return Boolean(n) && !n.draft; } };
}
/** Pasos de un ejercicio; lo ya cumplido queda cumplido (st.done). El primer paso es «apri il file». */
export function steps(st, ex) {
  const memo = (st.done[ex.id] ??= []), c = context(st, ex), out = [];
  if (ex.node) out.push({ title: `Apri il file «${st.nodes[ex.node]?.name ?? SEED[ex.node]().name}»`, help: `Sul desktop fai doppio clic sul file (sul telefono toccalo due volte).${ex.node === 'f-lab' ? ` Poi scegli in basso il foglio «${SHEET_NAMES[ex.sheet]}».` : ''}`, done: st.opened.includes(ex.id) });
  ex.tasks.forEach((t, i) => { let ok = memo[i] === true; if (!ok) { try { ok = Boolean(t.done(c)); } catch { ok = false; } if (ok) memo[i] = true; } out.push({ title: t.title, help: t.help, done: ok }); });
  if (ex.node && out.slice(1).some((s) => s.done)) out[0].done = true;
  return out;
}
export const exDone = (st, ex) => steps(st, ex).every((s) => s.done);
/** Resumen para el aula: quien había terminado el laboratorio anterior (solo Excel) lo conserva como completado. */
export function labProgress(value) {
  const st = restoreState(value), done = LAB.filter((e) => exDone(st, e)).length;
  return { done, total: LAB.length, complete: st.legacy || done === LAB.length };
}

// ---------- estado ----------
const seedNode = (id) => ({ id, parent: null, at: Date.now(), ...SEED[id]() });
export function newState() {
  const st = { version: 2, nodes: {}, ex: LAB[0].id, done: {}, opened: [], flags: {}, wins: [], legacy: false, guide: true };
  for (const id of Object.keys(SEED)) st.nodes[id] = seedNode(id);
  return st;
}
export function resetExercise(st, ex) {
  delete st.done[ex.id]; st.opened = st.opened.filter((x) => x !== ex.id);
  if (ex.id === 'desktop') { delete st.flags.oldBin; delete st.flags.oldBack; st.nodes['f-old'] = seedNode('f-old'); for (const n of Object.values(st.nodes)) if (live(n) && ((n.k === 'folder' && /^corso$/i.test(n.name)) || /^registro\.xlsx$/i.test(n.name))) trash(st, [n.id]); return; }
  if (ex.node === 'f-lab') {
    const n = (st.nodes['f-lab'] ??= seedNode('f-lab')); if (n.parent === 'bin') n.parent = null;
    for (const b of [n.data, n.draft]) if (b) { const s = labSheet(XL.find((x) => x.id === ex.sheet)), i = b.sheets.findIndex((x) => x.id === ex.sheet); if (i >= 0) b.sheets[i] = s; else b.sheets.push(s); }
    return;
  }
  st.nodes[ex.node] = seedNode(ex.node);
  if (st.flags.show) delete st.flags.show[ex.node];
  if (ex.id === 'ordine') delete st.flags.sorter;
  if (ex.id === 'presentare') for (const n of Object.values(st.nodes)) if (n.k === 'pdf' && n.data?.src === 'f-pres') delete st.nodes[n.id];
}

// ---------- operaciones con archivos ----------
export const children = (st, parent) => Object.values(st.nodes).filter((n) => n.parent === parent);
const BAD = /[\\/:*?"<>|]/;
export function checkName(name) {
  const t = name.trim();
  if (!t) return 'Scrivi un nome per il file.';
  if (BAD.test(t)) return 'Il nome del file non può contenere i caratteri seguenti:\n\\ / : * ? " < > |';
  if (t.length > 80) return 'Il nome è troppo lungo.';
  if (/^(con|prn|aux|nul|com\d|lpt\d)(\..*)?$/i.test(t) || /\.$/.test(t)) return 'Il nome specificato non è valido.';
  return '';
}
export const sameName = (st, parent, name, except) => children(st, parent).find((n) => n.id !== except && n.name.toLowerCase() === name.trim().toLowerCase()) ?? null;
export function freeName(st, parent, name, except) {
  if (!sameName(st, parent, name, except)) return name;
  const e = extOf(name), base = e ? name.slice(0, -e.length - 1) : name;
  for (let i = 2; ; i++) { const t = `${base} (${i})${e ? '.' + e : ''}`; if (!sameName(st, parent, t, except)) return t; }
}
export function copyName(st, parent, name) {
  if (!sameName(st, parent, name)) return name;
  const e = extOf(name), base = e ? name.slice(0, -e.length - 1) : name;
  for (let i = 1; ; i++) { const t = `${base} - Copia${i > 1 ? ` (${i})` : ''}${e ? '.' + e : ''}`; if (!sameName(st, parent, t)) return t; }
}
export function addNode(st, o) { const id = P.uid('n'); st.nodes[id] = { id, parent: null, at: Date.now(), ...o }; return st.nodes[id]; }
export const isInside = (st, id, folder) => { for (let p = folder; p && st.nodes[p]; p = st.nodes[p].parent) if (p === id) return true; return false; };
export function moveNodes(st, ids, parent) {
  for (const id of ids) {
    const n = st.nodes[id]; if (!n || n.parent === parent) continue;
    if (n.k === 'folder' && isInside(st, id, parent)) throw new Error('La cartella di destinazione è una sottocartella della cartella di origine.');
    if (n.parent === 'bin' && id === 'f-old') st.flags.oldBack = true;
    n.name = freeName(st, parent, n.name, id); n.parent = parent; delete n.from; delete n.pos;
  }
}
export function trash(st, ids) { for (const id of ids) { const n = st.nodes[id]; if (!n || n.parent === 'bin') continue; n.from = n.parent; n.parent = 'bin'; n.del = Date.now(); delete n.pos; if (id === 'f-old') st.flags.oldBin = true; } }
export function restoreNodes(st, ids) {
  for (const id of ids) { const n = st.nodes[id]; if (!n || n.parent !== 'bin') continue; const to = n.from && st.nodes[n.from] && st.nodes[n.from].parent !== 'bin' ? n.from : null; n.name = freeName(st, to, n.name, id); n.parent = to; delete n.from; delete n.del; if (id === 'f-old') st.flags.oldBack = true; }
}
export function destroy(st, ids) { for (const id of ids) { for (const c of children(st, id)) destroy(st, [c.id]); delete st.nodes[id]; } }
export function copyNode(st, id, parent) {
  const n = st.nodes[id]; if (!n) return null;
  if (n.k === 'folder' && isInside(st, id, parent)) throw new Error('La cartella di destinazione è una sottocartella della cartella di origine.');
  const kids = children(st, id), c = addNode(st, { k: n.k, name: copyName(st, parent, n.name), parent, data: clone(n.data) }); for (const k of kids) copyNode(st, k.id, c.id); return c;
}

// ---------- lectura de lo guardado ----------
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
const RNG = /^[A-Z]\d{1,3}(:[A-Z]\d{1,3})?$/, hex = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const intKeys = (o, hi, lo2, hi2) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k, v]) => /^\d{1,3}$/.test(k) && +k >= 1 && +k <= hi && Number.isFinite(v)).map(([k, v]) => [k, Math.min(hi2, Math.max(lo2, v))]));
const box = (g) => (g && ['c1', 'c2', 'r1', 'r2'].every((k) => Number.isInteger(g[k])) && g.c1 >= 1 && g.r1 >= 1 && g.c2 <= S.COLS && g.r2 <= S.ROWS && g.c1 <= g.c2 && g.r1 <= g.r2 ? { c1: g.c1, c2: g.c2, r1: g.r1, r2: g.r2 } : null);
function cleanStyle(v) {
  const o = {}; if (!v || typeof v !== 'object') return o;
  for (const k of ['b', 'i', 'u', 'wrap']) if (v[k] === true) o[k] = true;
  if (['l', 'c', 'r'].includes(v.al)) o.al = v.al; if (['t', 'm', 'b'].includes(v.va)) o.va = v.va;
  if (['eur', 'pct', 'gen', 'num', 'date', 'datel', 'cont', 'sci', 'txt'].includes(v.fmt)) o.fmt = v.fmt;
  if (Number.isInteger(v.dec) && v.dec >= 0 && v.dec <= 8) o.dec = v.dec; if (Number.isInteger(v.ind) && v.ind > 0 && v.ind < 9) o.ind = v.ind;
  if (Number.isFinite(v.sz) && v.sz >= 6 && v.sz <= 72) o.sz = v.sz; if (typeof v.ff === 'string' && /^[A-Za-z ]{2,30}$/.test(v.ff)) o.ff = v.ff;
  if (hex(v.fg)) o.fg = v.fg; if (hex(v.bg)) o.bg = v.bg;
  if (v.bd && typeof v.bd === 'object') { const bd = {}; for (const k of ['t', 'b', 'l', 'r']) if (v.bd[k] === true || v.bd[k] === 'thick' || v.bd[k] === 'double') bd[k] = v.bd[k]; if (Object.keys(bd).length) o.bd = bd; }
  return o;
}
function cleanSheet(v, i) {
  const s = S.newSheet(str(v?.name, 31) || `Foglio${i + 1}`); if (typeof v?.id === 'string') s.id = v.id.slice(0, 24);
  const key = (k) => /^[A-Z]\d{1,3}$/.test(k) && +k.slice(1) >= 1 && +k.slice(1) <= S.ROWS;
  for (const [k, x] of Object.entries(v?.cells ?? {})) if (key(k) && typeof x === 'string' && x.length <= 1000) s.cells[k] = x;
  for (const [k, x] of Object.entries(v?.styles ?? {})) if (key(k)) { const o = cleanStyle(x); if (Object.keys(o).length) s.styles[k] = o; }
  for (const c of (Array.isArray(v?.charts) ? v.charts : []).slice(0, 12)) if (['col', 'bar', 'line', 'pie'].includes(c?.type) && RNG.test(c.range ?? '')) s.charts.push({ id: str(c.id, 24) || P.uid('g'), type: c.type, range: c.range, x: Math.max(0, +c.x || 0), y: Math.max(0, +c.y || 0), w: Math.min(1200, Math.max(160, +c.w || 460)), h: Math.min(900, Math.max(110, +c.h || 276)), ...(typeof c.title === 'string' ? { title: c.title.slice(0, 120) } : {}) });
  s.merges = (Array.isArray(v?.merges) ? v.merges : []).map(box).filter(Boolean);
  s.cols = intKeys(v?.cols, S.COLS, 8, 800); s.rows = intKeys(v?.rows, S.ROWS, 8, 400);
  if (v?.hiddenRows && typeof v.hiddenRows === 'object') s.hiddenRows = Object.fromEntries(Object.keys(v.hiddenRows).filter((k) => /^\d{1,3}$/.test(k)).map((k) => [k, true]));
  s.cf = (Array.isArray(v?.cf) ? v.cf : []).filter((k) => RNG.test(k?.range ?? '') && S.CF_OPS[k.op]).slice(0, 30).map((k) => ({ range: k.range, op: k.op, v: str(String(k.v ?? ''), 80), ...(k.v2 !== undefined ? { v2: str(String(k.v2), 80) } : {}), st: S.CF_STYLES[k.st] ? k.st : 0 }));
  s.dv = (Array.isArray(v?.dv) ? v.dv : []).filter((k) => RNG.test(k?.range ?? '') && Array.isArray(k.list)).slice(0, 30).map((k) => ({ range: k.range, list: k.list.slice(0, 40).map((x) => str(String(x), 60)).filter(Boolean) }));
  s.page = { ...(v?.page?.land === true ? { land: true } : {}), ...(v?.page?.fit === true ? { fit: true } : {}) }; if (v?.grid === false) s.grid = false;
  if (v?.freeze) s.freeze = { r: Math.min(20, Math.max(0, v.freeze.r | 0)), c: Math.min(8, Math.max(0, v.freeze.c | 0)) };
  const f = v?.flags ?? {}; s.flags = { ...(f.filtered === true ? { filtered: true } : {}), ...(f.sorted && Number.isInteger(f.sorted.col) ? { sorted: { col: f.sorted.col, desc: f.sorted.desc === true } } : {}) };
  const fr = box(v?.filterRange); if (fr && f.filterOn === true) { s.flags.filterOn = true; s.filterRange = fr; for (const [c, vals] of Object.entries(v.filters ?? {})) if (Array.isArray(vals) && +c >= fr.c1 && +c <= fr.c2) S.setFilter(s, +c, vals.map(String)); }
  if (v?.table && RNG.test(v.table.range ?? '')) s.table = { range: v.table.range, style: S.TABLE_STYLES[v.table.style] ? v.table.style : 'blu' };
  const p = v?.pivot;
  if (p?.data && Array.isArray(p.data.fields) && Array.isArray(p.data.rows)) {
    const fields = p.data.fields.slice(0, S.COLS).map((x) => str(String(x), 80)), ok = (x) => fields.includes(x), cell = (x) => ({ v: ['string', 'number', 'boolean'].includes(typeof x?.v) ? x.v : '', t: str(String(x?.t ?? ''), 200) });
    s.pivot = { src: { sheet: str(p.src?.sheet, 24), range: RNG.test(p.src?.range ?? '') ? p.src.range : 'A1' }, data: { fields, rows: p.data.rows.slice(0, S.ROWS).map((r) => fields.map((_, j) => cell(r?.[j]))) }, rows: (p.rows ?? []).filter(ok), cols: (p.cols ?? []).filter(ok).slice(0, 1), vals: (p.vals ?? []).filter((x) => ok(x?.f) && S.AGG[x.agg]).map((x) => ({ f: x.f, agg: x.agg })), fmt: Object.fromEntries(Object.entries(p.fmt ?? {}).filter(([k, x]) => ok(k) && ['eur', 'pct', 'num', 'date'].includes(x))) };
  }
  return s;
}
export function cleanBook(b) {
  const sheets = (Array.isArray(b?.sheets) ? b.sheets : []).slice(0, 40).map(cleanSheet); if (!sheets.length) return emptyBook();
  return linkBook({ sheets, active: Number.isInteger(b.active) && b.active >= 0 && b.active < sheets.length ? b.active : 0 });
}
function cleanData(k, d) {
  if (k === 'xlsx') return cleanBook(d);
  if (k === 'pptx') return P.cleanDeck(d);
  if (k === 'png') return { key: d?.key === 'foto' ? 'foto' : 'logo' };
  if (k === 'pdf') return d && Array.isArray(d.pages) ? { src: str(d.src, 24), pages: d.pages.slice(0, 60).filter((p) => Array.isArray(p?.ops)).map((p) => ({ w: +p.w || 595, h: +p.h || 842, ops: p.ops })) } : { pages: [] };
  return undefined;
}
export function restoreState(value) {
  if (value?.version === 1) return migrate(value);
  const st = newState();
  if (!value || value.version !== 2 || typeof value.nodes !== 'object' || !value.nodes) return st;
  st.nodes = {};
  for (const [id, n] of Object.entries(value.nodes)) {
    if (!n || !/^[\w-]{1,24}$/.test(id) || !(n.k === 'folder' || EXT[n.k])) continue;
    st.nodes[id] = { id, k: n.k, name: str(n.name, 90) || 'File', parent: typeof n.parent === 'string' ? n.parent : null, at: +n.at || Date.now(), ...(n.from ? { from: str(n.from, 24) } : {}), ...(n.del ? { del: +n.del } : {}), ...(Array.isArray(n.pos) && n.pos.every((x) => Number.isInteger(x) && x >= 0 && x < 40) ? { pos: n.pos.slice(0, 2) } : {}), ...(n.k === 'folder' ? {} : { data: cleanData(n.k, n.data) }), ...(n.draft && (n.k === 'xlsx' || n.k === 'pptx') ? { draft: cleanData(n.k, n.draft) } : {}) };
  }
  for (const n of Object.values(st.nodes)) if (n.parent && !['bin', 'tmp'].includes(n.parent) && st.nodes[n.parent]?.k !== 'folder') n.parent = null;
  for (const id of ['f-lab', 'f-report', 'f-ufficio', 'f-ordine', 'f-pres']) st.nodes[id] ?? (LAB.some((e) => e.node === id) && (st.missing = [...(st.missing ?? []), id]));
  if (LAB.some((e) => e.id === value.ex)) st.ex = value.ex;
  for (const e of LAB) if (Array.isArray(value.done?.[e.id])) st.done[e.id] = e.tasks.map((_, i) => value.done[e.id][i] === true);
  st.opened = (Array.isArray(value.opened) ? value.opened : []).filter((x) => LAB.some((e) => e.id === x));
  const f = value.flags ?? {}; for (const k of ['oldBin', 'oldBack', 'sorter']) if (f[k] === true) st.flags[k] = true;
  if (f.show && typeof f.show === 'object') st.flags.show = Object.fromEntries(Object.keys(f.show).slice(0, 50).map((k) => [k, true]));
  st.wins = (Array.isArray(value.wins) ? value.wins : []).filter((x) => st.nodes[x]).slice(0, 8);
  st.legacy = value.legacy === true; st.guide = value.guide !== false; if (value.pos && typeof value.pos === 'object') st.pos = clone(value.pos);
  return st;
}
function migrate(v1) {
  const old = restoreV1(v1), st = newState(), book = st.nodes['f-lab'].data;
  st.legacy = XL.every((e) => stickyV1(old, e).every((t) => t.done));
  for (const e of XL) {
    st.done[e.id] = old.done[e.id] ?? stickyV1(old, e).map((t) => t.done);
    const o = v1.sheets?.[e.id] && old.sheets[e.id]; if (!o) continue;
    const s = book.sheets.find((x) => x.id === e.id); s.cells = { ...o.cells }; for (const [k, x] of Object.entries(o.styles ?? {})) s.styles[k] = { ...s.styles[k], ...x };
    s.charts = (o.charts ?? []).map((c) => ({ ...c, x: Math.round(c.x * 0.82), w: 420, h: 252 })); if (o.flags?.sorted) s.flags.sorted = o.flags.sorted; if (o.flags?.filtered) s.flags.filtered = true;
  }
  st.opened = [...old.opened]; st.ex = XL[old.ex]?.id ?? st.ex;
  const free = v1.sheets?.libero && old.sheets.libero;
  if (free && Object.keys(free.cells).length) { const b = emptyBook(); Object.assign(b.sheets[0], { cells: free.cells, styles: free.styles ?? {}, charts: free.charts ?? [] }); addNode(st, { k: 'xlsx', name: 'Cartel1.xlsx', data: cleanBook(b) }); }
  return st;
}
