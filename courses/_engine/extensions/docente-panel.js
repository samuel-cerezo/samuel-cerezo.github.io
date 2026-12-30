// Panel docente (extensión «classic»): panoramica, iscritti, attestati, lezioni y materiali en un solo lugar.
// Los datos personales de los alumnos solo llegan con la sesión TOTP del docente y se muestran en pantalla:
// ni se guardan en el navegador (solo en memoria de esta página) ni van al repo.
// Todo texto que viene del servidor se escapa con esc().

const TABS = [
  { id: 'panoramica', label: 'Panoramica', icon: 'home' },
  { id: 'iscritti', label: 'Iscritti', icon: 'book' },
  { id: 'avanzamento', label: 'Avanzamento', icon: 'spark' },
  { id: 'attestati', label: 'Attestati', icon: 'check' },
  { id: 'lezioni', label: 'Lezioni e Zoom', icon: 'video' },
  { id: 'materiali', label: 'Materiali', icon: 'computer' },
];
export const TAB_IDS = TABS.map((t) => t.id);

// Enlace público de inscripción y texto de invitación (el mismo de /mnt/project-files/excel/iscrizione-uil/Testo_invito_WhatsApp_Excel_PowerPoint.txt).
// Solo los cursos con entrada aquí muestran el cuadro. Nada de esto es un dato personal.
const ENROLLMENT = {
  'primi-passi-con-excel': {
    url: 'https://corsiuilfplucca.altervista.org',
    invite: `💻 CORSO DI FORMAZIONE UIL FP Lucca
"PRIMI PASSI CON EXCEL E POWERPOINT"

🎯 A chi è rivolto
Il corso è pensato per chi vuole imparare a usare tabelle, calcoli e presentazioni per lavorare con meno fatica ogni giorno. Si parte dalle basi, con esempi reali.

📅 Quando
Online su Zoom, 6 incontri da 2 ore: ogni mercoledì dalle 18 alle 20, a partire dal 10 marzo 2027.
(10, 17, 24, 31 marzo · 7, 14 aprile)
4 incontri di Excel e 2 di PowerPoint.

💰 Quote di Partecipazione
 * 💚 Iscritti UIL FP: GRATUITO
 * 👥 Non Iscritti: € 120,00

📝 Come Iscriversi
Per completare l'iscrizione è necessario compilare il modulo indicato di seguito. Una volta inviato, ti contatteremo nel più breve tempo possibile!
 * 📌 Compila il Modulo di Iscrizione

https://corsiuilfplucca.altervista.org

ℹ️ Informazioni e Contatti
Per ulteriori informazioni rivolgiti ai tuoi delegati UIL FP Lucca.
O invia mail a:
uilfpluccaformazione@gmail.com`,
  },
};

// Estado en memoria (se pierde al recargar la página; no se escribe en localStorage).
const S = { slug: null, enroll: null, certs: null, progress: {}, loading: false, error: null, q: '', filter: 'all', loadedAt: 0 };

const fmtDate = (iso, withTime = false) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('it-IT', { timeZone: 'Europe/Rome', day: '2-digit', month: '2-digit', year: 'numeric', ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}) });
};
const initials = (name) => String(name).split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toLocaleUpperCase('it')).join('');
const csvName = () => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return `iscritti-corso_${p.day}${p.month}${p.year}_${p.hour}${p.minute}${p.second}.csv`;
};

/** Solo para pruebas: carga datos de ejemplo sin pasar por la red. */
export function _setDataForTest({ enroll = null, certs = null, progress = {} } = {}) { Object.assign(S, { enroll, certs, progress, slug: 'corso', loadedAt: Date.now() }); }

export function parseTab(hash) {
  const m = /^docente(?:\/([a-z]+))?$/.exec(hash);
  if (!m) return null;
  return TAB_IDS.includes(m[1]) ? m[1] : 'panoramica';
}

// ---------- datos ----------
async function loadData(ctx) {
  const { A } = ctx;
  if (S.slug !== A.slug) Object.assign(S, { slug: A.slug, enroll: null, certs: null, error: null, loadedAt: 0 });
  S.loading = true;
  try {
    const base = `/api/courses/${encodeURIComponent(A.slug)}`;
    const [e, c, pr] = await Promise.all([A.api(`${base}/enrollments`), A.api(`${base}/certificates`), A.api(`${base}/progress`)]);
    if (e.status === 401 || c.status === 401) throw new Error('Sessione scaduta: esci e accedi di nuovo con il codice.');
    if (!e.ok || !c.ok) throw new Error('Non riesco a leggere i dati. Riprova tra poco.');
    S.enroll = e.json;
    S.certs = c.json.items;
    S.progress = pr.ok ? pr.json.items ?? {} : {};
    S.error = null;
  } catch (err) {
    S.error = err?.message || 'Non riesco a leggere i dati.';
  } finally {
    S.loading = false;
    S.loadedAt = Date.now(); // también tras un error: no se reintenta solo en bucle (el botón «Aggiorna» sí)
  }
}

// ---------- vistas ----------
const stat = (ctx, cls, iconName, value, label, extra = '') => `<div class="dp-kpi dp-${cls}"><span class="dp-kpi-icon">${ctx.icon(iconName)}</span><div><strong>${value}</strong><span>${label}</span>${extra}</div></div>`;

function enrollBox(ctx) {
  const cfg = ENROLLMENT[ctx.A.slug];
  if (!cfg) return '';
  const { esc, icon } = ctx;
  const open = S.enroll?.open;
  const state = S.enroll ? `<span class="dp-pill-state ${open ? 'is-open' : ''}"><i></i>Iscrizioni ${open ? 'aperte' : 'chiuse'}</span>` : '<span class="dp-pill-state">…</span>';
  const wa = `https://wa.me/?text=${encodeURIComponent(cfg.invite)}`;
  return `<section class="dp-card dp-enroll"><div class="dp-card-head"><h2>Link di iscrizione</h2>${state}</div>
    <p class="dp-sub">${open === false ? 'Il modulo è chiuso: chi apre il link vede che le iscrizioni non sono aperte. ' : ''}Questo è l’indirizzo da dare ai partecipanti.</p>
    <div class="dp-linkrow"><input class="form-field" readonly value="${esc(cfg.url)}" aria-label="Link di iscrizione" onclick="this.select()"></div>
    <div class="dp-linkbtns"><a class="btn btn-primary" href="${esc(cfg.url)}" target="_blank" rel="noopener">${icon('globe')} Apri il modulo</a><button type="button" class="btn btn-secondary" data-dp-copy="${esc(cfg.url)}" data-dp-copy-msg="Link di iscrizione copiato.">Copia il link</button><button type="button" class="btn btn-secondary" data-dp-copy="${esc(cfg.invite)}" data-dp-copy-msg="Testo di invito copiato.">Copia il testo di invito</button><a class="btn btn-soft" href="${esc(wa)}" target="_blank" rel="noopener">Condividi su WhatsApp</a></div></section>`;
}

// Estado del pago: Gratuito (iscritti UIL), In attesa o Ricevuto. Lo marca el docente a mano.
const payOf = (i) => i.payment ?? (i.uilMember ? 'Gratuito' : i.paidAt ? 'Ricevuto' : 'In attesa');
const payPill = (i) => { const p = payOf(i); return `<span class="dp-pill dp-pay ${p === 'Ricevuto' ? 'is-yes' : p === 'In attesa' ? 'is-wait' : ''}">${p}</span>`; };
const waiting = () => (S.enroll?.items ?? []).filter((i) => payOf(i) === 'In attesa').length;

function kpis(ctx) {
  const { content, esc } = ctx;
  const items = S.enroll?.items ?? [];
  const uil = items.filter((i) => i.uilMember).length;
  const open = (content.state?.released ?? []).length;
  const pending = (S.certs ?? []).filter((c) => c.status === 'pending').length;
  const loading = !S.enroll;
  const dash = loading ? '…' : null;
  return `<div class="dp-kpis">
    ${stat(ctx, 'green', 'book', dash ?? items.length, 'Iscritti', dash ? '' : `<small>${uil} UIL · ${items.length - uil} non iscritti${waiting() ? ` · ${waiting()} pagamenti in attesa` : ''}</small>`)}
    ${stat(ctx, 'sand', 'calendar', `${open}<em>/${content.total}</em>`, 'Lezioni aperte', `<small>${content.total - open ? `${content.total - open} ancora chiuse` : 'Tutte aperte'}</small>`)}
    ${content.certificates ? stat(ctx, pending ? 'rose' : 'sage', 'check', S.certs ? pending : '…', pending === 1 ? 'Attestato da firmare' : 'Attestati da firmare', S.certs ? `<small>${S.certs.filter((c) => c.status === 'approved').length} già firmati</small>` : '') : stat(ctx, 'off', 'check', 'Non attivo', 'Attestati', '<small>Funzione sospesa</small>')}
    ${stat(ctx, S.enroll?.open ? 'green' : 'sand', 'mail', S.enroll ? (S.enroll.open ? 'Aperte' : 'Chiuse') : '…', 'Iscrizioni', S.enroll ? `<small>${esc(S.enroll.open ? 'Il modulo accetta iscrizioni' : 'Il modulo è chiuso')}</small>` : '')}
  </div>`;
}

function tabBar(ctx, tab) {
  const pending = ctx.content.certificates ? (S.certs ?? []).filter((c) => c.status === 'pending').length : 0;
  return `<nav class="dp-tabs" aria-label="Sezioni dell’area docente">${TABS.map((t) => `<a class="dp-tab ${t.id === tab ? 'is-active' : ''}" href="#docente/${t.id}" ${t.id === tab ? 'aria-current="page"' : ''}>${ctx.icon(t.icon)}<span>${t.label}</span>${t.id === 'iscritti' && S.enroll ? `<b>${S.enroll.items.length}</b>` : ''}${t.id === 'attestati' && pending ? `<b class="dp-alert">${pending}</b>` : ''}</a>`).join('')}</nav>`;
}

function barChart(items) {
  // Iscrizioni degli ultimi 14 giorni (giorno di Roma).
  const day = (d) => new Date(d).toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
  const counts = new Map();
  for (const i of items) counts.set(day(i.createdAt), (counts.get(day(i.createdAt)) ?? 0) + 1);
  const days = Array.from({ length: 14 }, (_, k) => day(Date.now() - (13 - k) * 86400000));
  const vals = days.map((d) => counts.get(d) ?? 0);
  const max = Math.max(1, ...vals);
  return `<div class="dp-bars" role="img" aria-label="Iscrizioni negli ultimi 14 giorni: ${vals.reduce((a, b) => a + b, 0)}">${vals.map((v, k) => `<div class="dp-bar" title="${days[k].split('-').reverse().join('/')}: ${v}"><span style="height:${Math.round((v / max) * 100)}%"></span></div>`).join('')}</div><div class="dp-bars-axis"><span>${days[0].split('-').reverse().slice(0, 2).join('/')}</span><span>oggi</span></div>`;
}

function overview(ctx) {
  const { content, esc, icon } = ctx;
  const items = S.enroll?.items ?? [];
  const uil = items.filter((i) => i.uilMember).length;
  const pct = items.length ? Math.round((uil / items.length) * 100) : 0;
  const todo = [];
  const pending = content.certificates ? (S.certs ?? []).filter((c) => c.status === 'pending') : [];
  if (pending.length) todo.push(`<a class="dp-todo dp-todo-hot" href="#docente/attestati">${icon('check')}<span><strong>${pending.length} ${pending.length === 1 ? 'attestato aspetta' : 'attestati aspettano'} la tua firma</strong><small>${pending.slice(0, 3).map((c) => esc(c.name)).join(', ')}${pending.length > 3 ? '…' : ''}</small></span>${icon('arrow')}</a>`);
  if (!content.state?.meetingUrl) todo.push(`<a class="dp-todo" href="#docente/lezioni">${icon('video')}<span><strong>Manca il collegamento Zoom</strong><small>Inseriscilo: compare nella pagina iniziale e nell’aiuto.</small></span>${icon('arrow')}</a>`);
  if (waiting()) todo.push(`<a class="dp-todo dp-todo-hot" href="#docente/iscritti">${icon('mail')}<span><strong>${waiting()} ${waiting() === 1 ? 'pagamento in attesa' : 'pagamenti in attesa'}</strong><small>Segna «ricevuto» nella lista degli iscritti quando arriva il bonifico.</small></span>${icon('arrow')}</a>`);
  if (S.enroll && !S.enroll.open) todo.push(`<a class="dp-todo" href="#docente/iscritti">${icon('mail')}<span><strong>Le iscrizioni sono chiuse</strong><small>Aprile quando vuoi accettare nuovi iscritti.</small></span>${icon('arrow')}</a>`);
  const closed = content.lessons.length < content.total || (content.state?.released ?? []).length < content.total;
  if (closed && (content.state?.released ?? []).length === 0) todo.push(`<a class="dp-todo" href="#docente/lezioni">${icon('calendar')}<span><strong>Nessuna lezione aperta</strong><small>Apri le lezioni man mano che le affrontate.</small></span>${icon('arrow')}</a>`);
  const roadmap = `<div class="dp-roadmap">${Array.from({ length: content.total }, (_, k) => k + 1).map((n) => { const isOpen = (content.state?.released ?? []).includes(n); return `<a href="#docente/lezioni" class="dp-step ${isOpen ? 'is-open' : ''}" title="Lezione ${n}: ${isOpen ? 'aperta' : 'chiusa'}"><b>${n}</b><span>${isOpen ? 'Aperta' : 'Chiusa'}</span></a>`; }).join('')}</div>`;
  const recent = [...items].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 5);
  return `<div class="dp-grid">
    <div class="dp-wide">${enrollBox(ctx)}</div>
    <section class="dp-card dp-wide"><h2>Da fare</h2>${todo.length ? `<div class="dp-todos">${todo.join('')}</div>` : `<p class="dp-empty">${icon('check')} Tutto a posto: niente da fare adesso.</p>`}</section>
    <section class="dp-card"><h2>Iscritti per tipo</h2>${S.enroll ? `<div class="dp-donut-wrap"><div class="dp-donut" style="--p:${pct}" role="img" aria-label="${uil} iscritti UIL su ${items.length}"><span>${items.length}</span></div><ul class="dp-legend"><li><i class="dp-dot dp-dot-green"></i>Iscritti UIL <b>${uil}</b></li><li><i class="dp-dot dp-dot-sand"></i>Non iscritti <b>${items.length - uil}</b></li></ul></div>` : '<p class="dp-empty">Caricamento…</p>'}</section>
    <section class="dp-card"><h2>Iscrizioni, ultimi 14 giorni</h2>${S.enroll ? barChart(items) : '<p class="dp-empty">Caricamento…</p>'}</section>
    <section class="dp-card dp-wide"><h2>Percorso del corso</h2><p class="dp-sub">Le lezioni aperte sono visibili ai partecipanti.</p>${roadmap}</section>
    <section class="dp-card dp-wide"><div class="dp-card-head"><h2>Ultime iscrizioni</h2><a href="#docente/iscritti">Vedi tutti ${icon('arrow')}</a></div>${recent.length ? `<ul class="dp-people">${recent.map((i) => `<li><span class="dp-avatar ${i.uilMember ? 'is-uil' : ''}">${esc(initials(i.name))}</span><div><strong>${esc(i.name)}</strong><small>${esc(i.administration)} · ${esc(i.site)}</small></div><time>${fmtDate(i.createdAt)}</time></li>`).join('')}</ul>` : `<p class="dp-empty">${S.enroll ? 'Nessuna iscrizione per ora.' : 'Caricamento…'}</p>`}</section>
    <section class="dp-card dp-wide ${S.enroll?.tracking ? '' : 'dp-soon'}"><div class="dp-card-head"><h2>Avanzamento dei partecipanti</h2>${S.enroll?.tracking ? `<a href="#docente/avanzamento">${icon('arrow')} Apri</a>` : ''}</div>${S.enroll?.tracking ? `<p class="dp-sub">${Object.keys(S.progress).length} su ${items.length} partecipanti hanno aperto il loro link personale.</p>` : '<p><strong>Non attivo.</strong> Nessun dato di avanzamento viene raccolto.</p>'}</section>
  </div>`;
}

function rowsHtml(ctx) {
  const { esc, icon } = ctx;
  const q = S.q.trim().toLocaleLowerCase('it');
  const list = [...(S.enroll?.items ?? [])].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).filter((i) => (S.filter === 'all' || (S.filter === 'uil' ? i.uilMember : S.filter === 'non' ? !i.uilMember : payOf(i) === (S.filter === 'wait' ? 'In attesa' : 'Ricevuto'))) && (!q || [i.name, i.administration, i.site, i.email, i.phone].join(' ').toLocaleLowerCase('it').includes(q)));
  if (!list.length) return `<p class="dp-empty">${S.enroll?.items.length ? 'Nessun risultato con questi filtri.' : 'Nessuna iscrizione per ora.'}</p>`;
  return `<p class="dp-count">${list.length} ${list.length === 1 ? 'persona' : 'persone'}</p><div class="dp-table-wrap"><table class="dp-table"><thead><tr><th>Cognome e nome</th><th>Amministrazione</th><th>Sede</th><th>Cellulare</th><th>Mail</th><th>UIL</th><th>Pagamento</th><th>Iscritto il</th><th><span class="dp-sr">Azioni</span></th></tr></thead><tbody>${list.map((i) => `<tr><td data-label="Nome"><span class="dp-avatar ${i.uilMember ? 'is-uil' : ''}">${esc(initials(i.name))}</span><strong>${esc(i.name)}</strong></td><td data-label="Amministrazione">${esc(i.administration)}</td><td data-label="Sede">${esc(i.site)}</td><td data-label="Cellulare"><a href="tel:${esc(i.phone.replace(/[^+0-9]/g, ''))}">${esc(i.phone)}</a></td><td data-label="Mail"><a href="mailto:${esc(i.email)}">${esc(i.email)}</a></td><td data-label="UIL"><span class="dp-pill ${i.uilMember ? 'is-yes' : ''}">${i.uilMember ? 'Sì' : 'No'}</span></td><td data-label="Pagamento">${payPill(i)}${i.uilMember ? '' : payOf(i) === 'Ricevuto' ? `<button type="button" class="dp-link" data-dp-paid="${esc(i.id)}" data-dp-paid-to="false" data-name="${esc(i.name)}">Annulla</button>` : `<button type="button" class="dp-link" data-dp-paid="${esc(i.id)}" data-dp-paid-to="true" data-name="${esc(i.name)}">Segna ricevuto</button>`}</td><td data-label="Iscritto il">${fmtDate(i.createdAt)}</td><td class="dp-actions"><button type="button" class="dp-icon-btn" data-dp-delete="${esc(i.id)}" data-name="${esc(i.name)}" aria-label="Elimina l’iscrizione di ${esc(i.name)}">${icon('file')}<span>Elimina</span></button></td></tr>`).join('')}</tbody></table></div>`;
}

function enrolled(ctx) {
  const { esc, icon } = ctx;
  if (!S.enroll) return `<section class="dp-card"><p class="dp-empty">Caricamento degli iscritti…</p></section>`;
  const e = S.enroll;
  const mail = e.mail ?? {};
  const mailLine = mail.last ? `Ultimo invio (${esc(mail.last.kind)}): ${mail.last.ok ? '<b class="dp-ok">riuscito</b>' : `<b class="dp-ko">non riuscito</b> · ${esc(mail.last.reason ?? '')}`}` : 'Nessun invio registrato.';
  return `${enrollBox(ctx)}<section class="dp-card">
    <div class="dp-card-head"><h2>Iscritti al corso</h2><div class="dp-toolbar">
      <button type="button" class="btn btn-primary" data-dp-csv>${icon('download')} Scarica per Excel</button>
      <button type="button" class="btn ${e.open ? 'btn-secondary' : 'btn-soft'}" data-dp-open="${e.open ? 'false' : 'true'}">${e.open ? 'Chiudi le iscrizioni' : 'Apri le iscrizioni'}</button>
    </div></div>
    <p class="dp-state ${e.open ? 'is-open' : ''}"><i></i>Iscrizioni <strong>${e.open ? 'aperte' : 'chiuse'}</strong> · ${e.count} ${e.count === 1 ? 'iscritto' : 'iscritti'}</p>
    <div class="dp-filters"><label class="dp-search">${icon('search')}<input type="search" class="form-field" id="dp-search" placeholder="Cerca per nome, sede, mail…" value="${esc(S.q)}" autocomplete="off"></label>
      <div class="dp-chips" role="group" aria-label="Filtra">${[['all', 'Tutti'], ['uil', 'Iscritti UIL'], ['non', 'Non iscritti'], ['wait', 'Pagamento in attesa'], ['paid', 'Pagamento ricevuto']].map(([k, l]) => `<button type="button" class="dp-chip ${S.filter === k ? 'is-on' : ''}" data-dp-filter="${k}" aria-pressed="${S.filter === k}">${l}</button>`).join('')}</div></div>
    <div id="dp-rows">${rowsHtml(ctx)}</div>
    <div class="dp-note"><p>${icon('shield')} <span><strong>Dati personali.</strong> L’iscrizione a un sindacato è un dato particolare: scarica la lista solo quando serve. Ogni iscrizione si cancella da sola dopo 180 giorni; qui puoi eliminarla prima.</span></p>
    <p>${icon('mail')} <span>Mail di conferma agli iscritti: ${mail.via && mail.via !== 'nessuno' ? `via ${esc(mail.via)}` : '<b class="dp-ko">nessun invio configurato</b>'}. ${mailLine} <button type="button" class="dp-link" data-dp-testmail>Invia una mail di prova a me</button></span></p></div>
  </section>`;
}

// ---------- avanzamento por alumno ----------
const personalLink = (code) => `${location.origin}${location.pathname}#iscritto/${code}`;
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

function studentStats(ctx, item) {
  const p = S.progress[item.id];
  const quizLessons = ctx.content.lessons.filter((l) => (l.quiz || []).length);
  if (!p) return { p: null };
  const done = Object.keys(p.done || {}).length;
  const quizzes = Object.entries(p.quiz || {});
  const score = quizzes.reduce((n, [, q]) => n + q.score, 0), tot = quizzes.reduce((n, [, q]) => n + q.total, 0);
  return { p, done, quizDone: quizzes.length, quizTotal: quizLessons.length, quizPct: tot ? pct(score, tot) : null, lab: p.lab };
}

function difficulties(ctx) {
  const out = [];
  const people = Object.values(S.progress);
  for (const l of ctx.content.lessons) {
    (l.quiz || []).forEach((q, i) => {
      const answered = people.filter((p) => p.quiz?.[l.key]);
      if (!answered.length) return;
      const wrong = answered.filter((p) => (p.quiz[l.key].wrong || []).includes(i)).length;
      out.push({ lesson: l, n: i + 1, prompt: q.prompt, wrong, answered: answered.length, rate: wrong / answered.length });
    });
  }
  return out.sort((a, b) => b.rate - a.rate || b.answered - a.answered);
}

function progressTab(ctx) {
  const { esc, icon, content } = ctx;
  if (!S.enroll) return '<section class="dp-card"><p class="dp-empty">Caricamento…</p></section>';
  const on = S.enroll.tracking === true;
  const items = S.enroll.items;
  if (!on) {
    const saved = Object.keys(S.progress).length;
    return `<section class="dp-card dp-off"><h2>Seguimento individuale</h2><p class="dp-sub"><strong>Non attivo.</strong> Non viene raccolto nessun dato di avanzamento, i link personali non sono in uso e le mail di conferma non li contengono.${saved ? ` Sono già salvati i dati di ${saved} ${saved === 1 ? 'persona' : 'persone'}: restano com’erano e non vengono cancellati.` : ''}</p></section>`;
  }
  const withData = items.filter((i) => S.progress[i.id]).length;
  const head = `<section class="dp-card dp-track ${on ? 'is-on' : ''}"><div class="dp-card-head"><div><h2>Seguimento individuale</h2><p class="dp-sub">${on ? `<strong>Attivo.</strong> I partecipanti che aprono il loro link personale inviano a che punto sono e i risultati dei quiz. ${withData} su ${items.length} hanno già aperto il link.` : '<strong>Non attivo.</strong> Nessun dato di avanzamento viene raccolto. Attivalo solo dopo aver aggiornato e pubblicato l’informativa sulla privacy.'}</p></div><button type="button" class="btn btn-secondary" data-dp-tracking="false">Disattiva il seguimento</button></div>
    <p class="dp-note-inline">${icon('shield')} Chi entra nell’aula senza il link personale resta anonimo e non compare qui. Il link è personale: chi lo inoltra permette ad altri di entrare al posto del partecipante.</p></section>`;
  const rows = items.map((i) => {
    const st = studentStats(ctx, i);
    const link = i.accessCode ? personalLink(i.accessCode) : '';
    const text = `Ciao ${i.name.split(' ').slice(-1)[0] || ''}, ecco il tuo link personale per l’aula virtuale del corso «${content.raw.course.title}». Aprilo dal dispositivo che userai per seguire il corso e non condividerlo: ${link}`;
    const wa = `https://wa.me/${String(i.phone).replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
    const mail = `mailto:${i.email}?subject=${encodeURIComponent('Il tuo link personale per il corso')}&body=${encodeURIComponent(text)}`;
    const bar = (a, b, label) => `<div class="dp-meter" title="${esc(label)}"><span style="width:${pct(a, b)}%"></span></div>`;
    const state = st.p ? `<div class="dp-prog-cell"><b>${st.done}/${content.total}</b> lezioni ${bar(st.done, content.total, 'Lezioni completate')}</div><div class="dp-prog-cell"><b>${st.quizDone}/${st.quizTotal}</b> quiz${st.quizPct === null ? '' : ` · media <b>${st.quizPct}%</b>`} ${bar(st.quizDone, st.quizTotal, 'Quiz fatti')}</div><div class="dp-prog-cell">Laboratorio: <b>${st.lab ? (st.lab.complete ? 'completato' : `${st.lab.done}/${st.lab.total}`) : '—'}</b></div><small>Ultima attività: ${fmtDate(st.p.updatedAt, true)}</small>` : `<span class="dp-muted-line">${on ? 'Non ha ancora aperto il link personale.' : 'Seguimento non attivo.'}</span>`;
    return `<li class="dp-student"><div class="dp-student-who"><span class="dp-avatar ${i.uilMember ? 'is-uil' : ''}">${esc(initials(i.name))}</span><div><strong>${esc(i.name)}</strong><small>${esc(i.administration)}</small></div></div><div class="dp-student-prog">${state}</div><div class="dp-student-link"><button type="button" class="btn btn-secondary" data-dp-copy="${esc(link)}">Copia il link</button><a class="dp-chip-link" href="${esc(wa)}" target="_blank" rel="noopener">WhatsApp</a><a class="dp-chip-link" href="${esc(mail)}">Mail</a></div></li>`;
  }).join('');
  const diff = difficulties(ctx).filter((d) => d.wrong > 0).slice(0, 6);
  const lessonAvg = content.lessons.filter((l) => (l.quiz || []).length).map((l) => {
    const qs = Object.values(S.progress).map((p) => p.quiz?.[l.key]).filter(Boolean);
    return { l, n: qs.length, avg: qs.length ? pct(qs.reduce((a, q) => a + q.score, 0), qs.reduce((a, q) => a + q.total, 0)) : null };
  });
  const analysis = withData ? `<section class="dp-card"><h2>Dove si fa più fatica</h2><p class="dp-sub">Domande dei quiz sbagliate più spesso, sui partecipanti che hanno risposto.</p>${diff.length ? `<ol class="dp-hard">${diff.map((d) => `<li><div class="dp-hard-top"><strong>Lezione ${d.lesson.id} · domanda ${d.n}</strong><span>${d.wrong} su ${d.answered} hanno sbagliato</span></div><p>${esc(d.prompt)}</p><div class="dp-meter dp-meter-rose"><span style="width:${Math.round(d.rate * 100)}%"></span></div></li>`).join('')}</ol>` : `<p class="dp-empty">${icon('check')} Nessun errore registrato finora.</p>`}
    <h3 class="dp-h3">Risultato medio per lezione</h3><div class="dp-avgs">${lessonAvg.map((a) => `<div class="dp-avg"><span>L${a.l.id}</span><div class="dp-meter"><span style="width:${a.avg ?? 0}%"></span></div><b>${a.avg === null ? '—' : `${a.avg}%`}</b><small>${a.n} ${a.n === 1 ? 'quiz' : 'quiz'}</small></div>`).join('')}</div></section>` : '';
  return `${head}${analysis}<section class="dp-card"><h2>Partecipanti</h2><p class="dp-sub">Ogni partecipante ha un link personale. Mandaglielo tu (WhatsApp o mail): non parte nulla in automatico.</p>${items.length ? `<ul class="dp-students">${rows}</ul>` : '<p class="dp-empty">Nessuna iscrizione per ora.</p>'}</section>`;
}

const STATUS = { pending: ['In attesa', 'is-pending'], approved: ['Firmato', 'is-approved'], rejected: ['Rifiutato', 'is-rejected'] };
function certificates(ctx) {
  const { esc, icon, A } = ctx;
  if (!ctx.content.certificates) return `<section class="dp-card dp-off"><h2>Attestati di partecipazione</h2><p class="dp-sub"><strong>Non attivo.</strong> Gli attestati sono sospesi: i partecipanti non vedono nessuna voce né possono chiederli.${S.certs?.length ? ` Le ${S.certs.length} richieste già registrate restano salvate e non vengono toccate.` : ''}</p></section>`;
  if (!S.certs) return `<section class="dp-card"><p class="dp-empty">Caricamento degli attestati…</p></section>`;
  const order = { pending: 0, approved: 1, rejected: 2 };
  const list = [...S.certs].sort((a, b) => order[a.status] - order[b.status] || String(b.createdAt).localeCompare(String(a.createdAt)));
  const row = (c) => {
    const [label, cls] = STATUS[c.status] ?? [c.status, ''];
    const when = c.decidedAt ? `${c.status === 'approved' ? 'Firmato' : 'Gestito'} il ${fmtDate(c.decidedAt, true)}` : `Richiesto il ${fmtDate(c.createdAt, true)}`;
    const actions = c.status === 'approved'
      ? `<a class="btn btn-secondary" href="${esc(A.apiBase)}/api/certificates/${esc(c.id)}/pdf" target="_blank" rel="noopener">${icon('download')} Scarica il PDF</a>`
      : `<button type="button" class="btn btn-primary" data-dp-cert="${esc(c.id)}" data-decision="approve" data-name="${esc(c.name)}">${icon('check')} ${c.status === 'rejected' ? 'Firma comunque' : 'Firma'}</button>${c.status === 'pending' ? `<button type="button" class="btn btn-quiet" data-dp-cert="${esc(c.id)}" data-decision="reject" data-name="${esc(c.name)}">Rifiuta</button>` : ''}`;
    return `<li class="dp-cert ${cls}"><span class="dp-avatar">${esc(initials(c.name))}</span><div class="dp-cert-main"><strong>${esc(c.name)}</strong><small>${when}</small></div><span class="dp-status ${cls}">${label}</span><div class="dp-cert-actions">${actions}</div></li>`;
  };
  return `<section class="dp-card"><div class="dp-card-head"><h2>Attestati di partecipazione</h2></div>
    <p class="dp-sub">Quando un partecipante chiede l’attestato, qui compare la richiesta. Premendo «Firma» il PDF con il tuo nome diventa scaricabile da lui, senza passare dalla mail. Le richieste non gestite scadono dopo 14 giorni.</p>
    ${list.length ? `<ul class="dp-certs">${list.map(row).join('')}</ul>` : `<p class="dp-empty">${icon('check')} Nessuna richiesta di attestato per ora.</p>`}
    <div class="dp-note"><p>${icon('help')} <span>Il partecipante dichiara di aver completato quiz e laboratorio: il controllo lo fa il suo browser, il server non può verificarlo. Per questo la firma resta una tua decisione.</span></p></div></section>`;
}

export function renderPanel(ctx, tab) {
  const { content, esc, icon } = ctx;
  S.slug ??= ctx.A.slug;
  const body = tab === 'iscritti' ? enrolled(ctx)
    : tab === 'avanzamento' ? progressTab(ctx)
    : tab === 'attestati' ? certificates(ctx)
    : tab === 'lezioni' ? `<div class="dp-embed">${ctx.sections.lessons}${ctx.sections.zoom}</div>`
    : tab === 'materiali' ? `<div class="dp-embed">${ctx.sections.materials}</div>`
    : overview(ctx);
  return `<div id="dp-root" class="dp" data-dp-tab="${tab}">
    <header class="dp-hero"><div><p class="dp-eyebrow">AREA DOCENTE</p><h1>${esc(content.raw.course.title)}</h1><p>${esc(content.raw.course.organization || '')}</p></div>
      <div class="dp-hero-side"><span class="dp-session">${icon('check')} Accesso docente attivo</span><div><button type="button" class="dp-hero-btn" data-dp-refresh>${S.loading ? 'Aggiorno…' : 'Aggiorna i dati'}</button><a class="dp-hero-btn" href="#home">Vedi come partecipante</a><a class="dp-hero-btn" href="#docente" data-action="logout">Esci</a></div></div></header>
    ${kpis(ctx)}${tabBar(ctx, tab)}
    ${S.error ? `<p class="form-message error" role="alert">${esc(S.error)}</p>` : ''}
    <div class="dp-body">${body}</div></div>`;
}

// ---------- comportamiento ----------
export function hydrate(ctx, tab) {
  const root = document.getElementById('dp-root');
  if (!root) return;
  const { A, notify, rerender } = ctx;
  const base = `/api/courses/${encodeURIComponent(A.slug)}`;
  const stale = !S.loadedAt || Date.now() - S.loadedAt > 30000;
  const reload = async () => { S.loading = true; await loadData(ctx); if (document.getElementById('dp-root')) rerender(); };
  if (stale && !S.loading) reload();

  const refreshRows = () => { const el = document.getElementById('dp-rows'); if (el) el.innerHTML = rowsHtml(ctx); };
  root.querySelector('#dp-search')?.addEventListener('input', (e) => { S.q = e.target.value; refreshRows(); });
  root.addEventListener('click', async (e) => {
    const t = e.target;
    const filter = t.closest('[data-dp-filter]');
    if (filter) { S.filter = filter.dataset.dpFilter; root.querySelectorAll('[data-dp-filter]').forEach((b) => { const on = b === filter; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on)); }); refreshRows(); return; }
    if (t.closest('[data-dp-refresh]')) { await reload(); notify('Dati aggiornati.'); return; }
    const guard = (btn, fn) => { btn.disabled = true; return Promise.resolve(fn()).finally(() => { btn.disabled = false; }); };
    const csv = t.closest('[data-dp-csv]');
    if (csv) {
      guard(csv, async () => {
        const res = await A.fetchAuth(`${base}/enrollments?format=csv`).catch(() => null);
        if (!res?.ok) { notify('Non riesco a scaricare la lista: accedi di nuovo e riprova.'); return; }
        const url = URL.createObjectURL(await res.blob());
        const a = Object.assign(document.createElement('a'), { href: url, download: csvName() });
        document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
      });
      return;
    }
    const open = t.closest('[data-dp-open]');
    if (open) {
      guard(open, async () => {
        const res = await A.api(`${base}/enrollments`, { method: 'PATCH', body: { open: open.dataset.dpOpen === 'true' } }).catch(() => ({ ok: false }));
        if (!res.ok) { notify('Non sono riuscito a cambiare lo stato delle iscrizioni.'); return; }
        await loadData(ctx); rerender(); notify(open.dataset.dpOpen === 'true' ? 'Iscrizioni aperte.' : 'Iscrizioni chiuse.');
      });
      return;
    }
    const paid = t.closest('[data-dp-paid]');
    if (paid) {
      const to = paid.dataset.dpPaidTo === 'true';
      guard(paid, async () => {
        const res = await A.api(`${base}/enrollments/${encodeURIComponent(paid.dataset.dpPaid)}`, { method: 'PATCH', body: { paid: to } }).catch(() => ({ ok: false }));
        if (!res.ok) { notify('Non sono riuscito a salvare il pagamento.'); return; }
        await loadData(ctx); rerender(); notify(to ? `Pagamento di ${paid.dataset.name} segnato come ricevuto.` : 'Segno annullato: di nuovo in attesa.');
      });
      return;
    }
    const del = t.closest('[data-dp-delete]');
    if (del) {
      if (!confirm(`Eliminare l’iscrizione di ${del.dataset.name}? L’operazione non si può annullare.`)) return;
      guard(del, async () => {
        const res = await A.api(`${base}/enrollments/${encodeURIComponent(del.dataset.dpDelete)}`, { method: 'DELETE' }).catch(() => ({ ok: false }));
        if (!res.ok) { notify('Non sono riuscito a eliminare l’iscrizione.'); return; }
        await loadData(ctx); rerender(); notify('Iscrizione eliminata.');
      });
      return;
    }
    const cert = t.closest('[data-dp-cert]');
    if (cert) {
      const approve = cert.dataset.decision === 'approve';
      if (!approve && !confirm(`Rifiutare la richiesta di ${cert.dataset.name}?`)) return;
      guard(cert, async () => {
        const res = await A.api(`${base}/certificates/${encodeURIComponent(cert.dataset.dpCert)}`, { method: 'PATCH', body: { decision: cert.dataset.decision } }).catch(() => ({ ok: false }));
        if (!res.ok) { notify('Non sono riuscito a registrare la decisione. Riprova.'); return; }
        await loadData(ctx); rerender(); notify(approve ? `Attestato firmato: ${cert.dataset.name} può scaricarlo.` : 'Richiesta rifiutata.');
      });
      return;
    }
    const trk = t.closest('[data-dp-tracking]');
    if (trk) {
      const turnOn = false; // desde el panel solo se puede APAGAR; encenderlo es una decisión explícita (no por un clic)
      guard(trk, async () => {
        const res = await A.api(`${base}/enrollments`, { method: 'PATCH', body: { tracking: turnOn } }).catch(() => ({ ok: false }));
        if (!res.ok) { notify('Non sono riuscito a cambiare il seguimento.'); return; }
        await loadData(ctx); rerender(); notify(turnOn ? 'Seguimento attivato.' : 'Seguimento disattivato: i dati già raccolti restano fino alla scadenza.');
      });
      return;
    }
    const copy = t.closest('[data-dp-copy]');
    if (copy) {
      const link = copy.dataset.dpCopy;
      let ok = false;
      try { await navigator.clipboard.writeText(link); ok = true; } catch {
        const ta = Object.assign(document.createElement('textarea'), { value: link }); document.body.append(ta); ta.select();
        try { ok = document.execCommand('copy'); } catch { /* sin portapapeles */ } ta.remove();
      }
      notify(ok ? (copy.dataset.dpCopyMsg || 'Link personale copiato.') : 'Non riesco a copiare: seleziona il testo e copialo a mano.');
      return;
    }
    const test = t.closest('[data-dp-testmail]');
    if (test) {
      guard(test, async () => {
        const res = await A.api(`${base}/enrollments/test-mail`, { method: 'POST' }).catch(() => ({ ok: false }));
        notify(res.ok && res.json?.ok ? 'Mail di prova inviata.' : `Mail di prova non inviata. ${res.json?.reason ?? ''}`.trim());
        await loadData(ctx); rerender();
      });
    }
  });
}
