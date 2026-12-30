// Extensión «pc-lab»: laboratorio «PC virtuale». Escritorio simulado al estilo de Windows 11 con Excel y PowerPoint.
// Todo ocurre en el navegador (sin Worker y sin tocar el ordenador real); solo «Scarica» guarda un archivo real.
// Iconos, fondo y temas son dibujos propios. Simulación didáctica no afiliada a Microsoft.
// Módulos: pc-state (archivos y ejercicios), pc-ui (cinta, menús, diálogos), pc-excel, pc-powerpoint, pc-export (xlsx/pptx/pdf).
const V = new URL(import.meta.url).search;
const { esc, opsSvg, makePdf, imagePng, imageSvg, chartData } = await import(`./pc-ops.js${V}`);
const ST = await import(`./pc-state.js${V}`);
const { ICONS, IC, APP, winLogo, wallpaper, createLayers } = await import(`./pc-ui.js${V}`);
const { linkBook } = await import(`./sheet-lab.js${V}`);
const { createExcel } = await import(`./pc-excel.js${V}`);
const { createPowerPoint } = await import(`./pc-powerpoint.js${V}`);
const { makeXlsx, makePptx } = await import(`./pc-export.js${V}`);
export const labProgress = ST.labProgress;

const CW = 92, CH = 104, BAR = 48;
const MIME = { xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', pdf: 'application/pdf', png: 'image/png' };

export function mountPcLab(root, { storage, key, standalone = false, onClose = null }) {
  const st = ST.restoreState(storage.get(key, null)), narrow = () => desk.clientWidth < 700;
  root.innerHTML = `<div class="pcw${standalone ? ' full' : ''}"><section class="desk" aria-label="PC virtuale: desktop simulato" tabindex="-1">${wallpaper()}<div class="icons" role="group" aria-label="Icone del desktop"></div><div class="wins"></div><p class="wm" aria-hidden="true">PC virtuale del corso · simulazione didattica non affiliata a Microsoft</p><div class="taskbar"></div><div class="layers"></div><div class="stage"></div><div class="pctoast" role="status" aria-live="polite"></div></section><aside class="guide" aria-label="Esercizio guidato"></aside></div>`;
  const pcw = root.firstElementChild, desk = pcw.querySelector('.desk'), iconsEl = desk.querySelector('.icons'), winsEl = desk.querySelector('.wins'), barEl = desk.querySelector('.taskbar'), stage = desk.querySelector('.stage'), guideEl = pcw.querySelector('.guide'), toastEl = desk.querySelector('.pctoast');
  const ui = createLayers(desk), wins = []; let active = null, z = 10, sel = { area: 'desk', ids: new Set() }, fsUndo = [], anyAll = null;

  // ---------- persistencia ----------
  let timer = 0, warned = false;
  const write = () => { clearTimeout(timer); timer = 0; storage.set(key, st); if (!warned) { try { localStorage.setItem(`${key}:t`, '1'); localStorage.removeItem(`${key}:t`); } catch { warned = true; toast('Lo spazio del browser è pieno: elimina qualche file dal desktop e svuota il Cestino.'); } } };
  const persist = (now) => { if (now) write(); else if (!timer) timer = setTimeout(write, 300); queueGuide(); };
  const flush = () => { for (const w of wins) w.app?.flush?.(); if (timer) write(); };
  let toastT = 0; const toast = (t) => { toastEl.textContent = t; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 3200); };

  // ---------- anfitrión que usan los programas ----------
  const linkData = (ref) => { const n = st.nodes[ref?.node], b = ST.contentOf(n); if (!b?.sheets || n.parent === 'bin') return null; linkBook(b); const s = b.sheets.find((x) => x.id === ref.sheet), c = s?.charts.find((x) => x.id === ref.chart); return c ? { chart: { type: c.type, title: c.title }, d: chartData(s, c.range) } : null; };
  const host = {
    st, ui, desk, stage, persist, toast, linkData, clip: null, clipText: '', narrow,
    activate, closeWin, open, download, newDoc, refreshIcons: () => { renderIcons(); renderBar(); }, isOpen: (id) => wins.some((w) => w.node === id), syncWins, forceClose,
    setClip(c, text) { host.clip = c; host.clipText = text ?? ''; if (text !== undefined) { host.clipOk = false; try { navigator.clipboard?.writeText(text).then(() => { host.clipOk = true; }).catch(() => {}); } catch { /* sin permiso: queda el portapapeles interno */ } } for (const w of wins) w.app?.clipChanged?.(); },
    pagesHtml: (pages) => pages.map((p, i) => `<div class="pg"><svg viewBox="0 0 ${p.w} ${p.h}" role="img" aria-label="Pagina ${i + 1}"><rect width="${p.w}" height="${p.h}" fill="#fff"/>${opsSvg(p.ops)}</svg></div>`).join(''),
    images: () => Object.values(st.nodes).filter((n) => n.k === 'png' && !['tmp', 'bin'].includes(n.parent)),
    flag(k, v = true) { if (k === 'show') (st.flags.show ??= {})[v] = true; else st.flags[k] = v; persist(true); },
    broadcast(from) { for (const w of wins) if (w !== from) w.app?.externalChange?.(); },
  };
  function syncWins() { st.wins = wins.filter((w) => w.node && ['xlsx', 'pptx'].includes(w.kind)).map((w) => w.node); renderBar(); }

  // ---------- ventanas ----------
  const iconFor = (w) => (w.kind === 'xlsx' ? ICONS.appXlsx : w.kind === 'pptx' ? ICONS.appPptx : ICONS[w.kind] ?? ICONS.folder);
  function makeWin(o) {
    const n = wins.length % 5, W = desk.clientWidth, H = desk.clientHeight - BAR, big = o.kind === 'xlsx' || o.kind === 'pptx';
    const w = { id: `w${++z}`, ...o, max: big || narrow(), min: false, w: Math.min(W - 20, big ? 1000 : o.w ?? 560), h: Math.min(H - 20, big ? 620 : o.h ?? 380) };
    w.x = Math.max(8, Math.min(W - w.w - 8, (big ? 90 : W / 2 - w.w / 2) + n * 26)); w.y = Math.max(6, Math.min(H - w.h - 6, 30 + n * 24));
    w.el = document.createElement('section'); w.el.className = `win k-${o.kind}`; w.el.dataset.w = w.id; w.el.setAttribute('role', 'dialog');
    w.el.innerHTML = `<header class="tb"><div class="tb-l"></div><div class="tb-n"></div>${big ? '<button type="button" class="tb-s" data-rb="find" title="Cerca (Ctrl+F)" aria-label="Cerca nel documento" tabindex="-1"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></svg><span>Cerca</span></button>' : ''}<div class="tb-c"><button type="button" data-wc="min" aria-label="Riduci a icona" tabindex="-1"><svg viewBox="0 0 12 12"><path d="M1 6h10"/></svg></button><button type="button" data-wc="max" aria-label="Ingrandisci o ripristina" tabindex="-1"><svg viewBox="0 0 12 12"><path d="M1.500 1.500h9v9h-9z"/></svg></button><button type="button" data-wc="close" class="x" aria-label="Chiudi" tabindex="-1"><svg viewBox="0 0 12 12"><path d="m1.500 1.500 9 9m0-9-9 9"/></svg></button></div></header><div class="wb" tabindex="-1"></div>${['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].map((d) => `<i class="rz ${d}" data-rz="${d}"></i>`).join('')}`;
    w.body = w.el.querySelector('.wb'); w.setTitle = (left, name, shown = name) => { w.el.querySelector('.tb-l').innerHTML = left; w.el.querySelector('.tb-n').textContent = shown; w.el.setAttribute('aria-label', name); w.title = name; const b = barEl.querySelector(`[data-tw="${w.id}"]`); if (b) b.title = name; };
    winsEl.append(w.el); wins.push(w); placeWin(w); return w;
  }
  function placeWin(w) { w.el.classList.toggle('max', w.max); w.el.classList.toggle('min', w.min); Object.assign(w.el.style, w.max ? { left: '', top: '', width: '', height: '' } : { left: `${w.x}px`, top: `${w.y}px`, width: `${w.w}px`, height: `${w.h}px` }); }
  function activate(w) { if (!w) { active = null; for (const x of wins) x.el.classList.remove('act'); renderBar(); return; } if (w.min) { w.min = false; placeWin(w); } if (active !== w) { w.el.style.zIndex = ++z; active = w; for (const x of wins) x.el.classList.toggle('act', x === w); renderBar(); } }
  function focusTop() { const t = wins.filter((w) => !w.min).sort((a, b) => b.el.style.zIndex - a.el.style.zIndex)[0]; active = null; activate(t ?? null); if (t) t.app?.focus?.(); else desk.focus({ preventScroll: true }); }
  function dropWin(w) { w.app?.destroy?.(); w.el.remove(); wins.splice(wins.indexOf(w), 1); syncWins(); renderIcons(); focusTop(); }
  async function closeWin(w) { if (w.closing) return; w.closing = true; try { if (w.app?.canClose && !(await w.app.canClose())) return; dropWin(w); persist(true); } finally { w.closing = false; } }
  function forceClose(id) { const w = wins.find((x) => x.node === id); if (w) dropWin(w); }

  function newDoc(kind) {
    const word = kind === 'xlsx' ? 'Cartel' : 'Presentazione', used = Object.values(st.nodes).filter((n) => n.parent === 'tmp').map((n) => n.name); let i = 1; while (used.includes(word + i)) i++;
    const n = ST.addNode(st, { k: kind, name: `${word}${i}`, parent: 'tmp', data: kind === 'xlsx' ? ST.emptyBook() : { theme: 'office', slides: [] } });
    if (kind === 'pptx') n.data = ST.newDeck(); open(n.id);
  }
  function open(id) {
    if (id === 'app-xlsx' || id === 'app-pptx') { newDoc(id.slice(4)); return; }
    if (id === 'bin') { openFolder('bin'); return; }
    const n = st.nodes[id]; if (!n) return;
    if (n.parent === 'bin') { ui.msg('Cestino', `«${n.name}» è nel Cestino. Per aprirlo, prima ripristinalo.`, undefined, 'i'); return; }
    if (n.k === 'folder') { openFolder(id); return; }
    const old = wins.find((w) => w.node === id); if (old) { activate(old); old.app?.focus?.(); return; }
    if (n.parent !== 'tmp' && ST.extOf(n.name) !== n.k) {
      const e = ST.extOf(n.name); ui.msg(n.name, e === 'xlsx' || e === 'pptx' ? `Impossibile aprire il file «${n.name}» perché il formato o l’estensione non è valida.\nRinominalo con l’estensione giusta: .${n.k}` : `Nessuna app è associata a questo tipo di file${e ? ` (.${e})` : ''}.\nRinominalo con l’estensione giusta: .${n.k}`, undefined, 'x'); return;
    }
    if (n.k === 'pdf' || n.k === 'png') { openViewer(n); return; }
    const w = makeWin({ kind: n.k, node: id }); w.app = (n.k === 'xlsx' ? createExcel : createPowerPoint)(w, host);
    for (const e of ST.LAB) if (e.node === id && !st.opened.includes(e.id)) st.opened.push(e.id);
    activate(w); syncWins(); persist(); w.app.focus();
  }
  function openViewer(n) {
    const w = makeWin({ kind: n.k, node: n.id, w: n.k === 'pdf' ? 760 : 560, h: n.k === 'pdf' ? 600 : 460 }); w.setTitle(`<span class="tb-i">${ICONS[n.k]}</span>`, n.name);
    w.body.innerHTML = n.k === 'pdf' ? `<div class="vw-bar"><span>${n.data.pages.length} ${n.data.pages.length === 1 ? 'pagina' : 'pagine'}</span><button type="button" data-dl>${IC.dl} Scarica sul tuo computer</button></div><div class="vw-pdf" tabindex="0">${host.pagesHtml(n.data.pages)}</div>` : `<div class="vw-img" tabindex="0">${imageSvg(n.data.key).replace(' preserveAspectRatio="none"', '')}</div>`;
    w.body.addEventListener('click', (e) => { if (e.target.closest('[data-dl]')) download(n.id); }); w.app = { focus: () => w.body.querySelector('[tabindex="0"]').focus({ preventScroll: true }), key: (e) => { if (e.key === 'Escape') { closeWin(w); return true; } return false; } }; activate(w); w.app.focus();
  }

  // ---------- carpetas y papelera ----------
  function openFolder(id) {
    const old = wins.find((w) => w.folder === id); if (old) { activate(old); old.app.focus(); return; }
    const w = makeWin({ kind: id === 'bin' ? 'bin' : 'folder', folder: id, w: 600, h: 380 });
    w.app = { render() {
      if (id !== 'bin' && !st.nodes[id]) { dropWin(w); return; }
      const list = sorted(ST.children(st, id)), full = list.length > 0; w.setTitle(`<span class="tb-i">${id === 'bin' ? ICONS.bin : ICONS.folder}</span>`, id === 'bin' ? 'Cestino' : st.nodes[id].name);
      const some = sel.area === w.id && sel.ids.size;
      w.body.innerHTML = `<div class="fd-bar">${id === 'bin' ? `<button type="button" data-fd="empty" ${full ? '' : 'disabled'}>${IC.del} Svuota cestino</button><button type="button" data-fd="${some ? 'back' : 'backall'}" ${full ? '' : 'disabled'}>${IC.undo} ${some ? 'Ripristina gli elementi selezionati' : 'Ripristina tutti gli elementi'}</button>` : `<button type="button" data-fd="new">${IC.newf} Nuova cartella</button><button type="button" data-fd="paste" ${host.clip?.kind === 'files' ? '' : 'disabled'}>${IC.paste} Incolla</button>`}</div><div class="fd" data-drop="${esc(id)}" tabindex="-1">${list.map((n) => iconHtml(n.id, w.id)).join('') || `<p class="fd-empty">${id === 'bin' ? 'Il Cestino è vuoto.' : 'La cartella è vuota.'}</p>`}</div><div class="fd-st">${list.length} ${list.length === 1 ? 'elemento' : 'elementi'}${some ? ` · ${sel.ids.size} ${sel.ids.size === 1 ? 'selezionato' : 'selezionati'}` : ''}</div>`;
    }, focus: () => (w.body.querySelector('.ico.sel') ?? w.body.querySelector('.fd')).focus({ preventScroll: true }) };
    w.body.addEventListener('click', (e) => { const a = e.target.closest('[data-fd]')?.dataset.fd; if (!a) return; if (a === 'empty') emptyBin(); if (a === 'back') act('restore'); if (a === 'backall') fs(() => ST.restoreNodes(st, ST.children(st, 'bin').map((n) => n.id))); if (a === 'new') newFolder(id); if (a === 'paste') pasteFiles(id); });
    w.app.render(); activate(w); w.app.focus();
  }
  const ORD = { folder: 0, xlsx: 1, pptx: 1, pdf: 2, png: 3 };
  const sorted = (l) => l.sort((a, b) => ORD[a.k] - ORD[b.k] || a.name.localeCompare(b.name, 'it'));

  // ---------- iconos ----------
  const special = { bin: { id: 'bin', name: 'Cestino' }, 'app-xlsx': { id: 'app-xlsx', name: 'Excel' }, 'app-pptx': { id: 'app-pptx', name: 'PowerPoint' } };
  function iconHtml(id, area) {
    const s = special[id], n = st.nodes[id], e = n && ST.extOf(n.name);
    const pic = s ? (id === 'bin' ? ICONS[ST.children(st, 'bin').length ? 'binFull' : 'bin'] : id === 'app-xlsx' ? ICONS.appXlsx : ICONS.appPptx) : n.k === 'folder' ? ICONS.folder : ICONS[e] ?? ICONS.none;
    const name = s?.name ?? n.name, on = sel.area === area && sel.ids.has(id), cut = host.clip?.kind === 'files' && host.clip.cut && host.clip.ids.includes(id), ren = renaming?.id === id && renaming.area === area;
    const tgt = ST.exById(st.ex).node === id && !st.opened.includes(st.ex);
    return `<div class="ico${on ? ' sel' : ''}${cut ? ' cut' : ''}${tgt ? ' tgt' : ''}" role="button" tabindex="0" data-ico="${esc(id)}" data-area="${esc(area)}" aria-label="${esc(s ? name : `${name}, ${n.k === 'folder' ? 'cartella' : 'file'}`)}" aria-pressed="${on}" title="${esc(s ? name : `${name}\nTipo: ${ST.KIND_NAME[n.k === 'folder' ? 'folder' : ICONS[e] ? e : 'none']}`)}"><span class="pic">${pic}${s && id !== 'bin' ? '<i class="lnk" aria-hidden="true"><svg viewBox="0 0 12 12"><path d="M3 9c0-4 2-5 5-5M6 2l2.500 2L6 6.500"/></svg></i>' : ''}</span>${ren ? `<textarea class="ren" maxlength="80" rows="2" aria-label="Nuovo nome">${esc(name)}</textarea>` : `<span class="nm">${esc(name).replace(/([_.])/g, '$1<wbr>')}</span>`}</div>`;
  }
  let renaming = null;
  function layout() {
    const rows = Math.max(3, Math.floor((desk.clientHeight - BAR - 12) / CH)), cols = Math.max(2, Math.floor((desk.clientWidth - 8) / CW)), used = new Set(), out = [];
    const list = [special.bin, special['app-xlsx'], special['app-pptx'], ...ST.children(st, null).sort((a, b) => a.at - b.at || ORD[a.k] - ORD[b.k])], posOf = (o) => (special[o.id] ? st.pos?.[o.id] : o.pos), free = [];
    for (const o of list) { const p = posOf(o); if (p && p[0] < cols && p[1] < rows && !used.has(p.join())) { used.add(p.join()); out.push([o.id, p]); } else free.push(o); }
    for (const o of free) { let c = 0, r = 0; while (used.has(`${c},${r}`)) { r++; if (r >= rows) { r = 0; c++; } } used.add(`${c},${r}`); out.push([o.id, [c, r]]); }
    return out;
  }
  function renderIcons() {
    const mob = narrow(); iconsEl.classList.toggle('flow', mob); iconsEl.innerHTML = layout().map(([id, [c, r]]) => iconHtml(id, 'desk').replace('<div class="ico', `<div style="left:${6 + c * CW}px;top:${6 + r * CH}px" class="ico`)).join('');
    for (const w of wins) if (w.folder) w.app.render();
    const ta = desk.querySelector('.ren'); if (ta) { ta.focus(); const e = ST.extOf(ta.value), n = st.nodes[renaming.id]; ta.setSelectionRange(0, e && n.k !== 'folder' ? ta.value.length - e.length - 1 : ta.value.length); }
  }
  const areaEl = (a) => (a === 'desk' ? iconsEl : wins.find((w) => w.id === a)?.body);
  const paintSel = () => { desk.querySelectorAll('.ico').forEach((e) => { const on = e.dataset.area === sel.area && sel.ids.has(e.dataset.ico); e.classList.toggle('sel', on); e.setAttribute('aria-pressed', on); }); };
  const select = (area, ids) => { const was = sel.area; sel = { area, ids: new Set(ids) }; for (const w of wins) if (w.kind === 'bin' && (w.id === area || w.id === was)) w.app.render(); paintSel(); };
  const focusIcon = (id) => areaEl(sel.area)?.querySelector(`[data-ico="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });

  // ---------- operaciones de archivos ----------
  const files = () => [...sel.ids].filter((id) => st.nodes[id]);
  const curFolder = () => (sel.area === 'desk' ? null : wins.find((w) => w.id === sel.area)?.folder ?? null);
  const meta = () => JSON.stringify({ n: Object.values(st.nodes).map((n) => [n.id, n.name, n.parent, n.from ?? null, n.pos ?? null]), o: st.flags.oldBin });
  function fs(fn, undoable = true) {
    const before = undoable ? meta() : null;
    try { fn(); if (before) { fsUndo.push(before); if (fsUndo.length > 30) fsUndo.shift(); } } catch (e) { ui.msg('Azione interrotta', e.message, undefined, 'x'); }
    for (const w of [...wins]) if (w.folder && w.folder !== 'bin' && (!st.nodes[w.folder] || st.nodes[w.folder].parent === 'bin')) dropWin(w);
    sel.ids = new Set([...sel.ids].filter((id) => special[id] || st.nodes[id])); persist(true); renderIcons();
  }
  function undoFs() { const b = fsUndo.pop(); if (!b) return; for (const [id, name, parent, from, pos] of JSON.parse(b).n) { const n = st.nodes[id]; if (!n) continue; n.name = name; n.parent = parent; if (from) n.from = from; else delete n.from; if (pos) n.pos = pos; else delete n.pos; } persist(true); renderIcons(); }
  const locked = (ids) => { const deep = (id) => [id, ...ST.children(st, id).flatMap((c) => deep(c.id))]; const id = ids.flatMap(deep).find((x) => wins.some((w) => w.node === x)); if (!id) return false; const n = st.nodes[id], a = APP[n.k]?.name ?? 'un altro programma'; ui.msg(n.k === 'folder' ? 'Cartella in uso' : 'File in uso', `L’azione non può essere completata perché il file «${n.name}» è aperto in ${a}.\nChiudi il file e riprova.`, undefined, 'x'); return true; };
  function newFolder(parent) { let id; fs(() => { id = ST.addNode(st, { k: 'folder', name: ST.freeName(st, parent, 'Nuova cartella'), parent }).id; }, false); startRename(id, parent === null ? 'desk' : wins.find((w) => w.folder === parent)?.id ?? 'desk'); }
  function newFile(kind, parent) { let id; fs(() => { id = ST.addNode(st, { k: kind, name: ST.freeName(st, parent, kind === 'xlsx' ? 'Nuovo Foglio di lavoro di Microsoft Excel.xlsx' : 'Nuova Presentazione di Microsoft PowerPoint.pptx'), parent, data: kind === 'xlsx' ? ST.emptyBook() : ST.newDeck() }).id; }, false); startRename(id, parent === null ? 'desk' : wins.find((w) => w.folder === parent)?.id ?? 'desk'); }
  function startRename(id, area = sel.area) { if (special[id] || !st.nodes[id] || st.nodes[id].parent === 'bin' || locked([id])) return; sel = { area, ids: new Set([id]) }; renaming = { id, area }; renderIcons(); }
  async function endRename(ok) {
    const r = renaming, ta = desk.querySelector('.ren'); if (!r || !ta) return; renaming = null; const t = ta.value.replace(/\n/g, ' ').trim(), n = st.nodes[r.id];
    if (ok && t && t !== n.name) {
      const er = ST.checkName(t), clash = ST.sameName(st, n.parent, t, n.id);
      if (er) await ui.msg('Rinomina', er, undefined, 'x');
      else if (clash) await ui.msg('Rinomina', `Nella posizione è già presente un elemento con il nome «${t}». Scegli un nome diverso.`, undefined, 'x');
      else if (n.k !== 'folder' && ST.extOf(t) !== ST.extOf(n.name)) { if ((await ui.msg('Rinomina', 'Se si modifica l’estensione di un file, il file potrebbe non essere più utilizzabile.\nModificarla?', [['yes', 'Sì'], ['cancel', 'No', 'primary']])) === 'yes') fs(() => { n.name = t; }); }
      else fs(() => { n.name = t; });
    }
    renderIcons(); focusIcon(r.id);
  }
  async function act(what) {
    const ids = files(), folder = curFolder(), inBin = folder === 'bin', one = ids.length === 1 ? st.nodes[ids[0]] : null;
    if (what === 'open') { for (const id of [...sel.ids].slice(0, 6)) open(id); return; }
    if (what === 'cut' || what === 'copy') { if (!ids.length || inBin && what === 'copy' || (what === 'cut' && locked(ids))) return; host.setClip({ kind: 'files', ids, cut: what === 'cut' }, ids.map((i) => st.nodes[i].name).join('\n')); renderIcons(); return; }
    if (what === 'rename' && one) startRename(one.id);
    if (what === 'restore') fs(() => ST.restoreNodes(st, ids));
    if (what === 'delete' && ids.length && !locked(ids)) { if (inBin) return act('destroy'); fs(() => ST.trash(st, ids)); toast(ids.length === 1 ? 'Elemento spostato nel Cestino. Ctrl+Z per annullare.' : `${ids.length} elementi spostati nel Cestino.`); }
    if (what === 'destroy' && ids.length && !locked(ids)) { const y = await ui.msg(one ? 'Elimina file' : 'Elimina più elementi', one ? `Eliminare definitivamente «${one.name}»?\nNon sarà più possibile recuperarlo.` : `Eliminare definitivamente questi ${ids.length} elementi?`, [['yes', 'Sì', 'primary'], ['cancel', 'No']], '!'); if (y === 'yes') { fsUndo = []; fs(() => ST.destroy(st, ids), false); } }
    if (what === 'download' && one) download(one.id);
    if (what === 'props' && one) { const size = one.k === 'folder' ? `${ST.children(st, one.id).length} elementi` : `${Math.max(9, Math.round(JSON.stringify(one.data).length / 380))} KB`, p = one.parent === 'bin' ? 'Cestino' : one.parent ? `Desktop › ${st.nodes[one.parent].name}` : 'Desktop'; ui.dialog({ title: `Proprietà – ${one.name}`, buttons: [['ok', 'OK', 'primary']], body: `<dl class="props"><dt>Nome</dt><dd>${esc(one.name)}</dd><dt>Tipo di file</dt><dd>${esc(ST.KIND_NAME[one.k])}${one.k === 'folder' ? '' : ` (.${esc(ST.extOf(one.name))})`}</dd><dt>Percorso</dt><dd>${esc(p)}</dd><dt>${one.k === 'folder' ? 'Contenuto' : 'Dimensioni'}</dt><dd>${size}</dd><dt>Ultima modifica</dt><dd>${new Date(one.at).toLocaleString('it-IT', { dateStyle: 'long', timeStyle: 'short' })}</dd></dl>`, cancel: 'ok' }); }
  }
  async function emptyBin() { const l = ST.children(st, 'bin'); if (!l.length) return; if ((await ui.msg('Elimina più elementi', l.length === 1 ? `Eliminare definitivamente «${l[0].name}»?` : `Eliminare definitivamente questi ${l.length} elementi?`, [['yes', 'Sì', 'primary'], ['cancel', 'No']], '!')) === 'yes') { fsUndo = []; fs(() => ST.destroy(st, l.map((n) => n.id)), false); } }
  function pasteFiles(parent) {
    const c = host.clip; if (c?.kind !== 'files' || parent === 'bin') return; const ids = c.ids.filter((id) => st.nodes[id]); if (c.cut && locked(ids)) return; const made = [];
    fs(() => { if (c.cut) { ST.moveNodes(st, ids, parent); made.push(...ids); host.clip = null; } else for (const id of ids) made.push(ST.copyNode(st, id, parent).id); }, c.cut); sel.ids = new Set(made); paintSel();
  }
  async function download(id) {
    const n = st.nodes[id]; if (!n || n.k === 'folder') return; for (const w of wins) if (w.node === id) w.app?.flush?.();
    try {
      const d = ST.contentOf(n), title = n.name.replace(/\.\w+$/, ''), bytes = n.k === 'xlsx' ? makeXlsx(linkBook(d), title) : n.k === 'pptx' ? await makePptx(d, title, { link: linkData }) : n.k === 'pdf' ? makePdf(d.pages, title) : await imagePng(d.key);
      const name = ST.extOf(n.name) === n.k ? n.name : `${n.name}.${n.k}`, url = URL.createObjectURL(new Blob([bytes], { type: MIME[n.k] })), a = Object.assign(document.createElement('a'), { href: url, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); toast(`«${name}» è nella cartella Download del tuo computer vero.`);
    } catch (e) { console.error(e); ui.msg('Scarica', 'Non è stato possibile preparare il file. Riprova.', undefined, 'x'); }
  }

  // ---------- menús contextuales ----------
  function iconMenu(at, id) {
    const n = st.nodes[id], many = sel.ids.size > 1;
    if (special[id]) { ui.menu(at, id === 'bin' ? [{ label: 'Apri', act: () => open('bin') }, { label: 'Svuota cestino', ic: IC.del, dis: !ST.children(st, 'bin').length, act: emptyBin }] : [{ label: 'Apri', act: () => open(id) }]); return; }
    if (n.parent === 'bin') { ui.menu(at, [{ label: 'Ripristina', ic: IC.undo, act: () => act('restore') }, '-', { label: 'Taglia', ic: IC.cut, key: 'Ctrl+X', act: () => act('cut') }, { label: 'Elimina', ic: IC.del, key: 'Canc', act: () => act('destroy') }, '-', { label: 'Proprietà', ic: IC.info, act: () => act('props') }]); return; }
    ui.menu(at, [{ label: 'Apri', key: 'Invio', act: () => act('open') }, ...(n.k === 'folder' || many ? [] : [{ label: 'Scarica sul tuo computer vero', ic: IC.dl, act: () => act('download') }]), '-', { label: 'Taglia', ic: IC.cut, key: 'Ctrl+X', act: () => act('cut') }, { label: 'Copia', ic: IC.copy, key: 'Ctrl+C', act: () => act('copy') }, ...(n.k === 'folder' ? [{ label: 'Incolla', ic: IC.paste, dis: host.clip?.kind !== 'files', act: () => pasteFiles(id) }] : []), '-', { label: 'Elimina', ic: IC.del, key: 'Canc', act: () => act('delete') }, { label: 'Rinomina', ic: IC.abc, key: 'F2', dis: many, act: () => act('rename') }, '-', { label: 'Proprietà', ic: IC.info, dis: many, act: () => act('props') }]);
  }
  function areaMenu(at, folder) {
    if (folder === 'bin') { ui.menu(at, [{ label: 'Svuota cestino', ic: IC.del, dis: !ST.children(st, 'bin').length, act: emptyBin }]); return; }
    ui.menu(at, [...(folder === null ? [{ label: 'Ordina per nome', act: () => { delete st.pos; let t = 0; for (const n of sorted(ST.children(st, null))) { delete n.pos; n.at = 1e12 + t++; } persist(true); renderIcons(); } }] : []), { label: 'Aggiorna', ic: IC.refresh, act: renderIcons }, '-', { label: 'Incolla', ic: IC.paste, key: 'Ctrl+V', dis: host.clip?.kind !== 'files', act: () => pasteFiles(folder) }, { label: 'Annulla', ic: IC.undo, key: 'Ctrl+Z', dis: !fsUndo.length, act: undoFs }, '-', { label: 'Nuovo', ic: IC.newf, sub: [{ label: 'Cartella', ic: ICONS.folder, act: () => newFolder(folder) }, { label: 'Foglio di lavoro di Microsoft Excel', ic: ICONS.xlsx, act: () => newFile('xlsx', folder) }, { label: 'Presentazione di Microsoft PowerPoint', ic: ICONS.pptx, act: () => newFile('pptx', folder) }] }]);
  }

  // ---------- ratón y táctil en el escritorio ----------
  let press = null, lastTap = { id: '', t: 0 };
  const isArea = (t) => t.closest('.fd') ?? (t === iconsEl || t === desk || t.closest('.wall') || t.classList?.contains('wm') ? iconsEl : null);
  const areaId = (el) => (el === iconsEl ? 'desk' : el.closest('.win').dataset.w);
  desk.addEventListener('pointerdown', (e) => {
    const winEl = e.target.closest('.win'); if (winEl) { const w = wins.find((x) => x.el === winEl); if (active !== w) activate(w); }
    if (renaming && !e.target.closest('.ren')) endRename(true);
    if (e.target.closest('.layers,.taskbar,.stage,.ren') || e.button === 1) return;
    const ico = e.target.closest('.ico'), area = isArea(e.target); if (!ico && !area) return;
    if (!winEl) activate(null);
    const d = desk.getBoundingClientRect(); press = { x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse', id: ico?.dataset.ico, area: ico ? ico.dataset.area : areaId(area), btn: e.button, d, moved: false, pid: e.pointerId };
    if (ico) { const id = ico.dataset.ico, a = ico.dataset.area; if (e.ctrlKey || e.metaKey) { const s = new Set(sel.area === a ? sel.ids : []); if (s.has(id)) s.delete(id); else s.add(id); select(a, s); press.multi = true; } else if (!(sel.area === a && sel.ids.has(id))) select(a, [id]); else press.solo = true; }
    else { if (!e.ctrlKey) select(press.area, []); else if (sel.area !== press.area) select(press.area, []); press.base = new Set(sel.ids); }
    if (press.touch) press.long = setTimeout(() => { if (press && !press.moved) { const p = press; press = null; lastTap = { id: '', t: 0 }; if (p.id) iconMenu({ x: p.x, y: p.y }, p.id); else areaMenu({ x: p.x, y: p.y }, curFolder()); } }, 550);
  });
  const dropAt = (x, y) => { const t = document.elementFromPoint(x, y); const i = t?.closest?.('.ico'); if (i && !sel.ids.has(i.dataset.ico)) { const id = i.dataset.ico; if (id === 'bin' || st.nodes[id]?.k === 'folder') return { el: i, to: id }; } const f = t?.closest?.('.fd'); if (f) return { el: f, to: f.dataset.drop }; if (t && isArea(t) === iconsEl) return { el: null, to: null }; if (i && i.dataset.area === 'desk') return { el: null, to: null }; return null; };
  const onMove = (e) => {
    if (!root.isConnected) return cleanup(); if (winDrag) return moveWin(e); if (!press) return;
    const dx = e.clientX - press.x, dy = e.clientY - press.y; if (!press.moved && Math.hypot(dx, dy) < (press.touch ? 10 : 5)) return; if (!press.moved) { press.moved = true; clearTimeout(press.long); if (press.touch) { press = null; return; } }
    if (press.id) {
      if (press.btn) return; if (!press.ghost) { const g = document.createElement('div'); g.className = 'ghost'; g.innerHTML = [...sel.ids].slice(0, 3).map((id) => desk.querySelector(`[data-ico="${CSS.escape(id)}"] .pic`)?.outerHTML ?? '').join('') + (sel.ids.size > 1 ? `<b>${sel.ids.size}</b>` : ''); desk.append(g); press.ghost = g; }
      press.ghost.style.transform = `translate(${e.clientX - press.d.left - 30}px, ${e.clientY - press.d.top - 26}px)`; desk.querySelectorAll('.dropon').forEach((x) => x.classList.remove('dropon')); const t = dropAt(e.clientX, e.clientY); t?.el?.classList.add('dropon');
    } else {
      press.rb ??= Object.assign(document.createElement('div'), { className: 'rband' }); if (!press.rb.isConnected) desk.append(press.rb); const x = Math.min(e.clientX, press.x), y = Math.min(e.clientY, press.y), x2 = Math.max(e.clientX, press.x), y2 = Math.max(e.clientY, press.y); Object.assign(press.rb.style, { left: `${x - press.d.left}px`, top: `${y - press.d.top}px`, width: `${x2 - x}px`, height: `${y2 - y}px` });
      const s = new Set(press.base); areaEl(press.area).querySelectorAll('.ico').forEach((i) => { const r = i.getBoundingClientRect(); if (r.left < x2 && r.right > x && r.top < y2 && r.bottom > y) s.add(i.dataset.ico); }); sel.ids = s; paintSel();
    }
  };
  const onUp = (e) => {
    if (winDrag) { endWinDrag(e); return; } const p = press; press = null; if (!p) return; clearTimeout(p.long); p.rb?.remove(); p.ghost?.remove(); desk.querySelectorAll('.dropon').forEach((x) => x.classList.remove('dropon'));
    if (e.type === 'pointercancel') return;
    if (p.moved) {
      if (!p.id) { if (sel.area !== 'desk') wins.find((w) => w.id === sel.area)?.kind === 'bin' && wins.find((w) => w.id === sel.area).app.render(); return; } const t = dropAt(e.clientX, e.clientY); if (!t) return; const ids = files();
      if (t.to === null && p.area === 'desk') { const c = Math.max(0, Math.floor((e.clientX - p.d.left - 6) / CW)), r = Math.max(0, Math.floor((e.clientY - p.d.top - 6) / CH)); if (narrow()) return; const lay = Object.fromEntries(layout()); if (Object.entries(lay).some(([id, q]) => id !== p.id && q[0] === c && q[1] === r)) return; for (const [id, q] of Object.entries(lay)) if (special[id]) (st.pos ??= {})[id] = q; else st.nodes[id].pos = q; if (special[p.id]) st.pos[p.id] = [c, r]; else st.nodes[p.id].pos = [c, r]; persist(true); renderIcons(); return; }
      if (!ids.length || t.to === curFolder() || locked(ids)) return; if (t.to === 'bin') { fs(() => ST.trash(st, ids)); toast('Spostato nel Cestino. Ctrl+Z per annullare.'); } else { fs(() => ST.moveNodes(st, ids, t.to)); if (t.to) toast(`Spostato in «${st.nodes[t.to].name}».`); } return;
    }
    if (!p.id || p.btn) return; if (p.solo && sel.ids.size > 1) select(p.area, [p.id]);
    const now = Date.now(); if (!p.multi && lastTap.id === p.id + p.area && now - lastTap.t < 550) { lastTap = { id: '', t: 0 }; open(p.id); return; } lastTap = { id: p.id + p.area, t: now }; focusIcon(p.id);
  };
  desk.addEventListener('contextmenu', (e) => {
    if (e.target.closest('input,textarea,[contenteditable="true"]') && !e.target.closest('.win.k-pptx,.win.k-xlsx')) return; e.preventDefault(); if (e.target.closest('.layers,.stage,.taskbar') || (e.pointerType && e.pointerType !== 'mouse')) return;
    const ico = e.target.closest('.ico'); if (ico) { iconMenu({ x: e.clientX, y: e.clientY }, ico.dataset.ico); return; } const a = isArea(e.target); if (a) areaMenu({ x: e.clientX, y: e.clientY }, curFolder());
  });

  // ---------- mover y cambiar tamaño de ventanas ----------
  let winDrag = null;
  winsEl.addEventListener('pointerdown', (e) => {
    const w = wins.find((x) => x.el === e.target.closest('.win')); if (!w || e.button) return; const rz = e.target.closest('[data-rz]')?.dataset.rz, tb = e.target.closest('.tb') && !e.target.closest('button,input');
    if (!rz && !tb) return; if (rz && w.max) return; winDrag = { w, rz, x: e.clientX, y: e.clientY, o: { x: w.x, y: w.y, w: w.w, h: w.h }, moved: false }; if (tb) e.preventDefault();
  });
  function moveWin(e) {
    const g = winDrag, w = g.w; let dx = e.clientX - g.x, dy = e.clientY - g.y; if (!g.moved && Math.hypot(dx, dy) < 5) return; g.moved = true; const D = desk.getBoundingClientRect(), H = D.height - BAR;
    if (!g.rz) { if (narrow()) return; if (w.max) { w.max = false; w.x = e.clientX - D.left - w.w / 2; w.y = 0; g.o = { x: w.x, y: 0, w: w.w, h: w.h }; g.x = e.clientX; g.y = e.clientY; dx = dy = 0; } w.x = g.o.x + dx; w.y = Math.max(0, Math.min(H - 34, g.o.y + dy)); g.snap = e.clientY - D.top < 6 ? 'max' : e.clientX - D.left < 6 ? 'l' : D.right - e.clientX < 6 ? 'r' : ''; }
    else { const o = g.o, mw = 320, mh = 220; if (g.rz.includes('e')) w.w = Math.max(mw, o.w + dx); if (g.rz.includes('s')) w.h = Math.max(mh, Math.min(H - o.y, o.h + dy)); if (g.rz.includes('w')) { w.w = Math.max(mw, o.w - dx); w.x = o.x + o.w - w.w; } if (g.rz.includes('n')) { w.h = Math.max(mh, Math.min(o.y + o.h, o.h - dy)); w.y = o.y + o.h - w.h; } }
    placeWin(w); w.app?.resize?.();
  }
  function endWinDrag() { const g = winDrag; winDrag = null; if (g.snap) { const w = g.w, W = desk.clientWidth, H = desk.clientHeight - BAR; if (g.snap === 'max') { w.max = true; w.y = 30; } else { w.w = W / 2; w.h = H; w.x = g.snap === 'l' ? 0 : W / 2; w.y = 0; } placeWin(w); } g.w.app?.resize?.(); }
  winsEl.addEventListener('dblclick', (e) => { if (e.target.closest('.tb') && !e.target.closest('button,input')) toggleMax(wins.find((x) => x.el === e.target.closest('.win'))); });
  const toggleMax = (w) => { w.max = !w.max; placeWin(w); w.app?.resize?.(); };
  winsEl.addEventListener('click', (e) => { const b = e.target.closest('[data-wc]'); if (!b) return; const w = wins.find((x) => x.el === b.closest('.win')); if (b.dataset.wc === 'min') { w.min = true; placeWin(w); focusTop(); } else if (b.dataset.wc === 'max') toggleMax(w); else closeWin(w); });

  // ---------- barra de tareas ----------
  const clock = () => { const d = new Date(); return `${d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}<br>${d.toLocaleDateString('it-IT')}`; };
  function renderBar() {
    const app = (k) => { const l = wins.filter((w) => w.kind === k); return `<button type="button" class="ta${l.length ? ' run' : ''}${active?.kind === k ? ' act' : ''}" data-ta="${k}" title="${APP[k].name}" aria-label="${APP[k].name}">${k === 'xlsx' ? ICONS.appXlsx : ICONS.appPptx}</button>`; };
    const other = wins.filter((w) => !APP[w.kind]).map((w) => `<button type="button" class="ta run${active === w ? ' act' : ''}" data-tw="${w.id}" title="${esc(w.title)}" aria-label="${esc(w.title)}">${iconFor(w)}</button>`).join('');
    barEl.innerHTML = `<div class="tk"><button type="button" class="ta start" data-start title="Start" aria-label="Start">${winLogo}</button>${app('xlsx')}${app('pptx')}${other}</div><div class="tray" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M2 9a15 15 0 0 1 20 0M5.500 13a10 10 0 0 1 13 0M9 16.500a5 5 0 0 1 6 0M12 20h.1"/></svg><svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6m2.500-8.500a8 8 0 0 1 0 11"/></svg><svg viewBox="0 0 24 24"><rect x="2" y="8" width="17" height="9" rx="2"/><path d="M21 11v3M5 11v3m3-3v3m3-3v3m3-3v3"/></svg><span class="ck">${clock()}</span></div><button type="button" class="showdesk" data-desk title="Mostra desktop" aria-label="Mostra desktop"></button>`;
  }
  barEl.addEventListener('click', (e) => {
    const ta = e.target.closest('[data-ta]'), tw = e.target.closest('[data-tw]');
    if (e.target.closest('[data-start]')) return startMenu(e.target.closest('[data-start]'));
    if (e.target.closest('[data-desk]')) { const vis = wins.filter((w) => !w.min); if (vis.length) { anyAll = vis; vis.forEach((w) => { w.min = true; placeWin(w); }); } else if (anyAll) { anyAll.filter((w) => wins.includes(w)).forEach((w) => { w.min = false; placeWin(w); }); anyAll = null; } focusTop(); return; }
    const toggle = (w) => { if (active === w && !w.min) { w.min = true; placeWin(w); focusTop(); } else { activate(w); w.app?.focus?.(); } };
    if (tw) return toggle(wins.find((w) => w.id === tw.dataset.tw));
    if (ta) { const l = wins.filter((w) => w.kind === ta.dataset.ta); if (!l.length) return newDoc(ta.dataset.ta); if (l.length === 1) return toggle(l[0]); ui.menu(ta, l.map((w) => ({ label: w.title, ic: iconFor(w), on: w === active, act: () => { activate(w); w.app.focus(); } }))); }
  });
  function startMenu(b) {
    const rec = Object.values(st.nodes).filter((n) => ['xlsx', 'pptx'].includes(n.k) && !['bin', 'tmp'].includes(n.parent)).sort((x, y) => y.at - x.at).slice(0, 6);
    const el = ui.popup(b, `<h3>Aggiunte</h3><div class="sm-p"><button type="button" data-o="app-xlsx">${ICONS.appXlsx}<span>Excel</span></button><button type="button" data-o="app-pptx">${ICONS.appPptx}<span>PowerPoint</span></button><button type="button" data-o="bin">${ICONS.bin}<span>Cestino</span></button></div><h3>Consigliati</h3><div class="sm-r">${rec.map((n) => `<button type="button" data-o="${esc(n.id)}">${ICONS[n.k]}<span>${esc(n.name)}</span></button>`).join('')}</div><div class="sm-f"><span>${IC.info} Studente</span>${standalone ? `<button type="button" data-o="off">Chiudi il laboratorio</button>` : ''}</div>`, (x) => { if (x.dataset.o === 'off') leave(); else open(x.dataset.o); }, { cls: 'startm' }); if (el) { el.style.left = ''; el.style.top = ''; }
  }

  // ---------- guía del ejercicio ----------
  let gq = 0; const queueGuide = () => { if (!gq) gq = setTimeout(() => { gq = 0; renderGuide(); }, 60); };
  let lastDone = null, gOpen = false;
  function renderGuide() {
    const ex = ST.exById(st.ex), s = ST.steps(st, ex), next = s.findIndex((x) => !x.done), all = next < 0, i = ST.LAB.indexOf(ex), prog = ST.LAB.map((e) => ST.exDone(st, e)), n = prog.filter(Boolean).length, more = prog.findIndex((d, j) => !d && j !== i), top = guideEl.querySelector('.g-b')?.scrollTop ?? 0;
    pcw.classList.toggle('noguide', !st.guide); const complete = st.legacy || n === ST.LAB.length;
    if (lastDone && lastDone.id === ex.id && !lastDone.all && all && (!st.guide || narrow())) toast(`Esercizio completato! ${ex.success}`); lastDone = { id: ex.id, all };
    guideEl.innerHTML = `<div class="g-h"><button type="button" class="g-peek" data-g="peek" aria-expanded="${gOpen}"><b>${all ? '✓ Esercizio completato' : `Passo ${next + 1} di ${s.length}`}</b><span>${esc(all ? ex.title : s[next].title)}</span></button><div class="g-tools"><button type="button" data-g="full" title="Schermo intero" aria-label="Schermo intero">${IC.fulls}</button><button type="button" data-g="hide" title="Nascondi la guida" aria-label="Nascondi la guida">✕</button></div></div><div class="g-b"><label class="g-sel"><span>Esercizio</span><select aria-label="Scegli l’esercizio">${[...new Set(ST.LAB.map((e) => e.lesson))].map((l) => `<optgroup label="Incontro ${l}">${ST.LAB.filter((e) => e.lesson === l).map((e) => `<option value="${e.id}"${e === ex ? ' selected' : ''}>${prog[ST.LAB.indexOf(e)] ? '✓ ' : ''}${esc(e.title)}</option>`).join('')}</optgroup>`).join('')}</select></label><p class="g-intro">${esc(ex.intro)}</p><ol>${s.map((t, k) => `<li class="${t.done ? 'done' : k === next ? 'cur' : ''}"><i>${t.done ? '✓' : k + 1}</i><div><strong>${esc(t.title)}</strong>${k === next ? `<p>${esc(t.help)}</p>` : ''}</div></li>`).join('')}</ol>${ex.node && !st.nodes[ex.node] ? '<p class="g-warn">Il file dell’esercizio è stato eliminato: premi «Ricomincia l’esercizio» per riaverlo.</p>' : ''}${all ? `<div class="g-ok" role="status"><strong>Esercizio completato!</strong> ${esc(ex.success)}</div>${more >= 0 ? `<button type="button" class="g-pri" data-g="next" data-i="${more > i ? more : (prog.findIndex((d, j) => !d && j > i) + 1 || more + 1) - 1}">Vai all’esercizio successivo</button>` : ''}` : ''}<button type="button" class="g-sec" data-g="reset">Ricomincia l’esercizio</button><p class="g-tot"><b>${n} di ${ST.LAB.length}</b> esercizi completati${complete ? ' · laboratorio completato ✓' : ''}</p>${standalone ? '<button type="button" class="g-sec" data-g="exit">Chiudi e torna all’aula</button>' : ''}</div>`;
    guideEl.classList.toggle('open', gOpen); const b = guideEl.querySelector('.g-b'); if (b) b.scrollTop = top;
    let tab = pcw.querySelector('.g-tab'); if (!st.guide && !tab) { tab = Object.assign(document.createElement('button'), { type: 'button', className: 'g-tab', textContent: 'Esercizio' }); tab.addEventListener('click', () => { st.guide = true; tab.remove(); persist(); renderGuide(); relayout(); }); pcw.append(tab); } else if (st.guide) tab?.remove();
  }
  guideEl.addEventListener('change', (e) => { if (e.target.matches('select')) { st.ex = e.target.value; persist(true); renderGuide(); renderIcons(); } });
  guideEl.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-g]'); if (!b) return; const g = b.dataset.g;
    if (g === 'peek') { gOpen = !gOpen; renderGuide(); } if (g === 'hide') { st.guide = false; gOpen = false; persist(); renderGuide(); relayout(); } if (g === 'full') fullscreen(); if (g === 'exit') leave();
    if (g === 'next') { st.ex = ST.LAB[Number(b.dataset.i)].id; persist(true); renderGuide(); renderIcons(); }
    if (g === 'reset') { const ex = ST.exById(st.ex); if ((await ui.msg('Ricomincia l’esercizio', `L’esercizio «${ex.title}» torna all’inizio${ex.node ? ` e il contenuto di partenza di «${st.nodes[ex.node]?.name ?? 'il file'}» viene ripristinato` : ''}.\nContinuare?`, [['yes', 'Sì, ricomincia', 'primary'], ['cancel', 'Annulla']], '?')) !== 'yes') return; if (ex.node) forceClose(ex.node); ST.resetExercise(st, ex); lastDone = null; persist(true); renderIcons(); renderGuide(); }
  });
  /** Pantalla completa; en Chrome y Edge también deja usar Ctrl+N, Ctrl+T y Ctrl+W dentro del PC virtual. */
  async function fullscreen() { try { if (document.fullscreenElement) await document.exitFullscreen(); else { await (pcw.requestFullscreen?.() ?? pcw.webkitRequestFullscreen?.()); await navigator.keyboard?.lock?.(); } } catch { toast('Lo schermo intero non è disponibile in questo browser.'); } }
  const leave = () => { flush(); write(); if (document.fullscreenElement) document.exitFullscreen(); onClose?.(); };

  // ---------- teclado ----------
  function deskKey(e) {
    const c = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    if (c && !e.altKey) {
      if (e.shiftKey && k === 'n') { if (curFolder() !== 'bin') newFolder(curFolder()); return true; }
      if (k === 'a' || k === '5') { select(sel.area, [...areaEl(sel.area).querySelectorAll('.ico')].map((i) => i.dataset.ico)); return true; }
      if (k === 'c') { act('copy'); return true; } if (k === 'x') { act('cut'); return true; } if (k === 'v') { pasteFiles(curFolder()); return true; } if (k === 'z') { undoFs(); return true; } if (k === 'd') { act('delete'); return true; }
    }
    if (e.key === 'Delete') { act(e.shiftKey ? 'destroy' : 'delete'); return true; } if (e.key === 'F2') { act('rename'); return true; } if (e.key === 'Enter') { if (e.altKey) act('props'); else act('open'); return true; } if (e.key === 'F5') { renderIcons(); return true; } if (e.key === 'Escape') { if (host.clip?.kind === 'files' && host.clip.cut) { host.clip = null; renderIcons(); } else select(sel.area, []); return true; }
    if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) { const i = document.activeElement?.closest?.('.ico'); if (i) { const r = i.getBoundingClientRect(); iconMenu({ x: r.left + 40, y: r.top + 40 }, i.dataset.ico); } else { const r = desk.getBoundingClientRect(); areaMenu({ x: r.left + 200, y: r.top + 150 }, curFolder()); } return true; }
    if (e.key.startsWith('Arrow')) {
      const all = [...areaEl(sel.area).querySelectorAll('.ico')], cur = all.find((i) => sel.ids.has(i.dataset.ico)); if (!all.length) return true; if (!cur) { select(sel.area, [all[0].dataset.ico]); focusIcon(all[0].dataset.ico); return true; }
      const r = cur.getBoundingClientRect(), v = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; let best = null, bd = 1e9; for (const i of all) { if (i === cur) continue; const q = i.getBoundingClientRect(), dx = q.left - r.left, dy = q.top - r.top, a = dx * v[0] + dy * v[1], o = Math.abs(dx * v[1]) + Math.abs(dy * v[0]); if (a > 10 && a + o * 3 < bd) { bd = a + o * 3; best = i; } } if (best) { select(sel.area, [best.dataset.ico]); focusIcon(best.dataset.ico); } return true;
    }
    if (e.key.length === 1 && !c && !e.altKey && /\S/.test(e.key)) { const i = [...areaEl(sel.area).querySelectorAll('.ico')].find((x) => x.querySelector('.nm')?.textContent.toLowerCase().startsWith(k)); if (i) { select(sel.area, [i.dataset.ico]); focusIcon(i.dataset.ico); } return true; }
    return false;
  }
  const onKey = (e) => {
    if (!root.isConnected) return cleanup(); if (e.defaultPrevented) return;
    const t = e.target, out = t !== document.body && !desk.contains(t);
    if (out) { if (e.key === 's' && (e.ctrlKey || e.metaKey) && active?.app?.key) { e.preventDefault(); active.app.key(e); } else if (e.key === 'F5' && active?.kind === 'pptx') { e.preventDefault(); active.app.key(e); } return; }
    if (ui.isOpen()) { if (!t.closest('.modal')) { e.preventDefault(); if (e.key === 'Escape') ui.top().finish(ui.top().cancel); } return; }
    if (t.classList?.contains('ren')) { if (e.key === 'Enter') { e.preventDefault(); endRename(true); } else if (e.key === 'Escape') { e.preventDefault(); endRename(false); } return; }
    if (ui.hasPop() && e.key === 'Escape') { e.preventDefault(); ui.closePop(); return; }
    if (stage.firstElementChild && stage.onkey) { if (stage.onkey(e)) e.preventDefault(); return; }
    if (t.closest?.('.popup')) return;
    if (e.altKey && e.key === 'F4') { e.preventDefault(); if (active) closeWin(active); return; }
    if ((e.ctrlKey || e.metaKey) && (e.key === 'w' || e.key === 'F4')) { e.preventDefault(); if (active) closeWin(active); return; }
    if ((e.key === 'Enter' || e.key === ' ') && t.closest?.('button')) return;
    const done = active?.app?.key && (active.kind === 'xlsx' || active.kind === 'pptx' || active.kind === 'pdf' || active.kind === 'png') ? active.app.key(e) : deskKey(e); if (done) e.preventDefault();
  };
  const onClip = (e) => { if (!root.isConnected) return cleanup(); if (!desk.contains(e.target) && e.target !== document.body) return; if (ui.isOpen() || stage.firstElementChild || e.target.closest?.('.ren')) return; if (active?.app?.[e.type] && active.app[e.type](e)) e.preventDefault(); };
  const relayout = () => { for (const w of wins) { if (narrow()) w.max = true; else { w.x = Math.min(w.x, Math.max(0, desk.clientWidth - 160)); w.y = Math.min(w.y, Math.max(0, desk.clientHeight - BAR - 60)); } placeWin(w); w.app?.resize?.(); } renderIcons(); };
  desk.addEventListener('focusout', (e) => { if (e.target.classList?.contains('ren') && renaming) setTimeout(() => { if (renaming && document.activeElement?.classList?.contains('ren') !== true) endRename(true); }, 0); });
  const onHide = () => { flush(); };
  const ro = new ResizeObserver(() => relayout()); ro.observe(desk);
  document.addEventListener('keydown', onKey); document.addEventListener('paste', onClip); document.addEventListener('copy', onClip); document.addEventListener('cut', onClip); document.addEventListener('pointermove', onMove); document.addEventListener('pointerup', onUp); document.addEventListener('pointercancel', onUp); window.addEventListener('pagehide', onHide); document.addEventListener('visibilitychange', onHide);
  const tick = setInterval(() => { if (!root.isConnected) return cleanup(); const c = barEl.querySelector('.ck'); if (c) c.innerHTML = clock(); }, 10000);
  function cleanup() { clearInterval(tick); ro.disconnect(); if (timer) { clearTimeout(timer); storage.set(key, st); timer = 0; } document.removeEventListener('keydown', onKey); for (const x of ['paste', 'copy', 'cut']) document.removeEventListener(x, onClip); document.removeEventListener('pointermove', onMove); document.removeEventListener('pointerup', onUp); document.removeEventListener('pointercancel', onUp); window.removeEventListener('pagehide', onHide); document.removeEventListener('visibilitychange', onHide); }

  // Archivos nuevos sin ventana (el navegador se cerró): solo se conservan si tenían cambios.
  for (const n of Object.values(st.nodes)) if (n.parent === 'tmp' && !n.draft) delete st.nodes[n.id];
  const reopen = [...new Set([...st.wins, ...Object.values(st.nodes).filter((n) => n.parent === 'tmp').map((n) => n.id)])].filter((id) => st.nodes[id]);
  renderBar(); renderIcons(); renderGuide(); for (const id of reopen) open(id);
  return { state: () => st, host, wins, open, ui };
}
