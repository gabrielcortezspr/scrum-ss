/* ============ Pulse · Acompanhamento semanal ============
 * Kanban de cards por semana ISO (Week 49…), com projeto e responsáveis cadastrados,
 * reunião rápida cronometrada, linha do tempo por projeto e histórico semanal.
 * Pessoas e projetos pré-cadastrados vêm do config.js.
 * Com o server.py os dados ficam em dados/varal.json; abrindo o HTML direto, no navegador.
 */
'use strict';
(() => {
  const KEY = 'varal.v2';
  const UIKEY = 'varal.ui';
  const CFG = window.VARAL_CONFIG || {};
  const MEET_SECS = Math.max(1, +CFG.minutosReuniao || 15) * 60;
  const COLUMNS = [
    { id: 'fila', name: 'A fazer', color: '#8a8a96' },
    { id: 'andamento', name: 'Em andamento', color: '#2563eb' },
    { id: 'travado', name: 'Bloqueado', color: '#d97706' },
    { id: 'entregue', name: 'Concluído', color: '#16a34a' },
  ];
  const COL_RANK = { andamento: 0, travado: 1, fila: 2, entregue: 3 };
  const PROJECT_NAMES = {
    azul: '#2563eb', roxo: '#7c3aed', lilas: '#7c3aed', verde: '#059669', amarelo: '#ca8a04', laranja: '#ea580c',
    rosa: '#db2777', ciano: '#0891b2', cinza: '#64748b', bege: '#78716c', vermelho: '#dc2626', indigo: '#4f46e5',
  };
  const PCOLORS = ['#2563eb', '#7c3aed', '#059669', '#ca8a04', '#ea580c', '#db2777', '#0891b2', '#64748b', '#dc2626', '#4f46e5'];
  // cores antigas (papel pastel) → cores atuais
  const LEGACY = { '#fff2a8': '#ca8a04', '#ffd6cc': '#db2777', '#d4ecff': '#2563eb', '#d9f2d0': '#059669', '#e7dbff': '#7c3aed', '#ffe2b0': '#ea580c', '#f5f1e8': '#78716c' };
  const PERSON_NAMES = { azul: '#2563eb', rosa: '#db2777', verde: '#059669', laranja: '#d97706', roxo: '#7c3aed', ciano: '#0891b2', marrom: '#78716c', cinza: '#64748b' };
  const MCOLORS = ['#2563eb', '#db2777', '#059669', '#d97706', '#7c3aed', '#0891b2', '#78716c', '#64748b'];

  const ic = (p) => `<svg class="ic" viewBox="0 0 16 16" aria-hidden="true">${p}</svg>`;
  const I = {
    board: ic('<rect x="2" y="2.5" width="3.4" height="11" rx="1"/><rect x="6.3" y="2.5" width="3.4" height="7" rx="1"/><rect x="10.6" y="2.5" width="3.4" height="9" rx="1"/>'),
    projects: ic('<path d="M8 2 2 5l6 3 6-3-6-3Z"/><path d="m2 8 6 3 6-3"/><path d="m2 11 6 3 6-3"/>'),
    history: ic('<circle cx="8" cy="8" r="6"/><path d="M8 4.6V8l2.4 1.5"/>'),
    plus: ic('<path d="M8 3.5v9M3.5 8h9"/>'),
    play: ic('<path d="M5 3.3v9.4l7.3-4.7z" fill="currentColor" stroke="none"/>'),
    left: ic('<path d="m9.8 3.5-4.5 4.5 4.5 4.5"/>'),
    right: ic('<path d="m6.2 3.5 4.5 4.5-4.5 4.5"/>'),
    close: ic('<path d="m4.2 4.2 7.6 7.6M11.8 4.2l-7.6 7.6"/>'),
    more: ic('<circle cx="3.5" cy="8" r="1.2" fill="currentColor" stroke="none"/><circle cx="8" cy="8" r="1.2" fill="currentColor" stroke="none"/><circle cx="12.5" cy="8" r="1.2" fill="currentColor" stroke="none"/>'),
    check: ic('<path d="m3.2 8.4 3 3 6.6-6.8"/>'),
    checks: ic('<rect x="2.5" y="2.5" width="11" height="11" rx="2.5"/><path d="m5.3 8.2 1.9 1.9 3.6-3.8"/>'),
    note: ic('<path d="M3 2.8h10v7.4L10.2 13H3z"/><path d="M10 13v-3h3M5.5 6h5M5.5 8.5h3"/>'),
    calendar: ic('<rect x="2" y="3" width="12" height="11" rx="2"/><path d="M2 6.5h12M5.5 1.6v3M10.5 1.6v3"/>'),
    timeline: ic('<path d="M4 2v12"/><circle cx="4" cy="5" r="1.6" fill="currentColor"/><circle cx="4" cy="11" r="1.6" fill="currentColor"/><path d="M7.5 5H14M7.5 11H13"/>'),
    trash: ic('<path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5"/>'),
    copy: ic('<rect x="5.2" y="5.2" width="8.8" height="8.8" rx="1.6"/><path d="M10.8 5.2V3.6A1.6 1.6 0 0 0 9.2 2H3.6A1.6 1.6 0 0 0 2 3.6v5.6a1.6 1.6 0 0 0 1.6 1.6h1.6"/>'),
    settings: ic('<path d="M2 4.5h7M12.5 4.5H14M2 11.5h1.5M7 11.5h7"/><circle cx="10.7" cy="4.5" r="1.7"/><circle cx="5.3" cy="11.5" r="1.7"/>'),
    download: ic('<path d="M8 2.2v8.2M4.6 7.1 8 10.4l3.4-3.3M2.5 13.6h11"/>'),
    upload: ic('<path d="M8 10.4V2.2M4.6 5.5 8 2.2l3.4 3.3M2.5 13.6h11"/>'),
    carry: ic('<path d="M13 3.5v3.7a2 2 0 0 1-2 2H3.2"/><path d="m6 6.4-2.8 2.8L6 12"/>'),
    timer: ic('<circle cx="8" cy="9" r="5.2"/><path d="M8 6.2V9l1.8 1.2M6.3 1.8h3.4"/>'),
  };

  /* ---------- utilidades ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  const now = () => Date.now();
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const slug = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const dayStart = (ts) => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const daysAgo = (ts) => Math.round((dayStart(now()) - dayStart(ts)) / 864e5);
  const fmtDay = (ts) => new Date(ts).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const fmtShort = (ts) => new Date(ts).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '');
  const fmtTime = (ts) => new Date(ts).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const fmtWdTime = (ts) => new Date(ts).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '') + ', ' + fmtTime(ts);
  const relAge = (ts) => { const d = daysAgo(ts); return d <= 0 ? 'hoje' : d === 1 ? 'ontem' : `há ${d} dias`; };
  const plural = (n, s, p) => `${n} ${n === 1 ? s : p}`;
  const trunc = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);
  const isTyping = () => { const a = document.activeElement; return a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || a.isContentEditable); };

  /* ---------- semanas ISO ---------- */
  function isoWeek(ts) {
    const d = new Date(ts); d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
    const y = d.getFullYear();
    const w1 = new Date(y, 0, 4);
    return { y, w: 1 + Math.round(((d - w1) / 864e5 - 3 + ((w1.getDay() + 6) % 7)) / 7) };
  }
  const wkKey = (y, w) => `${y}-W${String(w).padStart(2, '0')}`;
  const weekOf = (ts) => { const { y, w } = isoWeek(ts); return wkKey(y, w); };
  const wkYear = (k) => +k.slice(0, 4);
  const wkNum = (k) => +k.slice(6);
  function weekStart(k) {
    const jan4 = new Date(wkYear(k), 0, 4);
    const mon = new Date(jan4);
    mon.setDate(jan4.getDate() - ((jan4.getDay() + 6) % 7) + (wkNum(k) - 1) * 7);
    mon.setHours(0, 0, 0, 0);
    return mon.getTime();
  }
  function weekEnd(k) { const d = new Date(weekStart(k)); d.setDate(d.getDate() + 7); return d.getTime() - 1; }
  function shiftWeek(k, n) { const d = new Date(weekStart(k)); d.setDate(d.getDate() + 7 * n + 3); return weekOf(d.getTime()); }
  const thisWeek = () => weekOf(now());
  const weekLabel = (k) => `Week ${wkNum(k)}` + (wkYear(k) !== isoWeek(now()).y ? ` · ${wkYear(k)}` : '');
  const weekShort = (k) => `W${wkNum(k)}`;
  // seg – sex (semana útil)
  const weekRange = (k) => { const s = weekStart(k); const f = new Date(s); f.setDate(f.getDate() + 4); return `${fmtShort(s)} – ${fmtShort(f.getTime())}`; };
  const inWeek = (ts, k) => ts && ts >= weekStart(k) && ts <= weekEnd(k);

  /* ---------- estado ---------- */
  function emptyState() {
    return {
      members: [], projects: [], stickers: [], notes: [], tasks: [], meetings: [], removed: [],
      activeMeeting: null,
      ui: { speaker: null, owner: null, showDone: false, week: thisWeek(), fProject: '', fPerson: '', folder: null },
    };
  }
  const colorFrom = (v, names, fallback) => (v && (names[slug(v)] || (/^#[0-9a-f]{3,8}$/i.test(v) ? v : null))) || fallback;
  function applyConfig(s) {
    (CFG.pessoas || []).forEach((p) => {
      const nome = (typeof p === 'string' ? p : (p && p.nome) || '').trim();
      if (!nome) return;
      const id = 'cfg-p-' + slug(nome);
      if (s.removed.includes(id) || s.members.some((m) => m.id === id)) return;
      s.members.push({ id, name: nome, color: colorFrom(p.cor, PERSON_NAMES, MCOLORS[s.members.length % MCOLORS.length]) });
    });
    (CFG.projetos || []).forEach((p) => {
      const nome = (typeof p === 'string' ? p : (p && p.nome) || '').trim();
      if (!nome) return;
      const id = 'cfg-pr-' + slug(nome);
      if (s.removed.includes(id) || s.projects.some((x) => x.id === id)) return;
      s.projects.push({ id, name: nome, color: colorFrom(p.cor, PROJECT_NAMES, PCOLORS[s.projects.length % PCOLORS.length]) });
    });
    if (!s.members.length) s.members.push({ id: uid(), name: 'Eu', color: MCOLORS[0] });
    if (!s.projects.length) s.projects.push({ id: uid(), name: 'Geral', color: PCOLORS[0] });
  }
  function seedExamples(s) {
    const wk = thisWeek(), prev = shiftWeek(wk, -1), t0 = now();
    const P = s.projects, M = s.members;
    const pr = (i) => P[i % P.length].id;
    const mb = (...is) => [...new Set(is.map((i) => M[i % M.length].id))];
    const mk = (title, pi, owners, column, week, order) => {
      const st = { id: uid(), title, desc: '', projectId: pr(pi), owners, column, week, order, createdAt: t0 - 2 * 864e5, doneAt: column === 'entregue' ? t0 - 864e5 : null };
      s.stickers.push(st); return st;
    };
    const a = mk('Tela de login', 0, mb(0), 'andamento', wk, 0);
    mk('Relatório de vendas', 1, mb(1, 2), 'andamento', wk, 1);
    const c = mk('Integração com fornecedor', 2, mb(2), 'travado', prev, 0);
    mk('Ajustes de layout', 0, mb(1), 'fila', wk, 0);
    mk('Treinamento da equipe', 3, mb(0, 1), 'entregue', wk, 0);
    s.tasks.push(
      { id: uid(), stickerId: a.id, text: 'Revisar validação de senha', ownerId: M[0].id, createdAt: t0 - 864e5, doneAt: null },
      { id: uid(), stickerId: a.id, text: 'Aprovar layout', ownerId: M[0].id, createdAt: t0 - 2 * 864e5, doneAt: t0 - 864e5 },
      { id: uid(), stickerId: c.id, text: 'Solicitar credenciais de acesso', ownerId: M[M.length - 1].id, createdAt: t0 - 3 * 864e5, doneAt: null },
    );
    s.notes.push({ id: uid(), stickerId: a.id, kind: 'note', authorId: M[0].id, text: 'Layout aprovado. Falta concluir a validação.', ts: t0 - 864e5 });
  }
  function normalizeUi(s) {
    if (!s.members.some((m) => m.id === s.ui.speaker)) s.ui.speaker = s.members[0].id;
    if (s.ui.owner && !s.members.some((m) => m.id === s.ui.owner)) s.ui.owner = null;
    if (s.ui.fPerson && !s.members.some((m) => m.id === s.ui.fPerson)) s.ui.fPerson = '';
    if (s.ui.fProject && !s.projects.some((p) => p.id === s.ui.fProject)) s.ui.fProject = '';
  }
  function normalize(s) {
    const e = emptyState();
    for (const k of ['members', 'projects', 'stickers', 'notes', 'tasks', 'meetings', 'removed']) if (!Array.isArray(s[k])) s[k] = e[k];
    s.ui = Object.assign(e.ui, s.ui || {});
    if (s.activeMeeting === undefined) s.activeMeeting = null;
    s.projects.forEach((p) => { if (LEGACY[p.color]) p.color = LEGACY[p.color]; });
    applyConfig(s);
    s.stickers.forEach((st) => { if (!Array.isArray(st.owners)) st.owners = []; if (!st.week) st.week = weekOf(st.createdAt || now()); });
    normalizeUi(s);
    return s;
  }
  function applyLocalUi(s) {
    try { const u = JSON.parse(localStorage.getItem(UIKEY) || 'null'); if (u) Object.assign(s.ui, u); } catch (e) { /* ignora */ }
    s.ui.week = thisWeek();
    normalizeUi(s);
  }
  function load() {
    let s = null;
    try { const raw = localStorage.getItem(KEY); if (raw) s = JSON.parse(raw); } catch (e) { /* ignora */ }
    if (s) s = normalize(s);
    else { s = normalize(emptyState()); seedExamples(s); s.firstRun = true; }
    applyLocalUi(s);
    return s;
  }

  /* ---------- persistência: servidor (dados/varal.json) ou navegador ---------- */
  const SERVER = location.protocol === 'http:' || location.protocol === 'https:';
  let saveWarned = false;
  let rev = 0, pushT = null, pushing = false, dirty = false, offline = false;
  const shared = () => { const { ui, firstRun, ...rest } = S; return rest; };
  function save() {
    try {
      localStorage.setItem(UIKEY, JSON.stringify(S.ui));
      localStorage.setItem(KEY, JSON.stringify(S));
    } catch (e) { if (!SERVER && !saveWarned) { saveWarned = true; toast('Não foi possível salvar no navegador. Exporte um backup.'); } }
    if (SERVER) { dirty = true; clearTimeout(pushT); pushT = setTimeout(push, 350); }
  }
  function setOffline(v) {
    if (v === offline) return;
    offline = v;
    document.body.classList.toggle('offline', v);
    toast(v ? 'Sem conexão com o servidor. Tentando novamente…' : 'Conexão restabelecida');
  }
  async function push() {
    if (pushing) { clearTimeout(pushT); pushT = setTimeout(push, 250); return; }
    pushing = true; dirty = false;
    try {
      const r = await fetch('/api/state', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rev, data: shared() }) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      rev = (await r.json()).rev;
      setOffline(false);
    } catch (e) {
      dirty = true; setOffline(true);
      clearTimeout(pushT); pushT = setTimeout(push, 3000);
    } finally { pushing = false; }
  }
  function adopt(data) { const ui = S.ui; S = normalize({ ...data, ui }); normalizeUi(S); }
  async function poll() {
    if (dirty || pushing || (drag && drag.started)) return;
    try {
      const r = await fetch('/api/rev', { cache: 'no-store' });
      const srv = (await r.json()).rev;
      setOffline(false);
      if (srv <= rev) return;
      const st = await (await fetch('/api/state', { cache: 'no-store' })).json();
      if (dirty || pushing || (drag && drag.started) || !st.data) return;
      rev = st.rev;
      adopt(st.data);
      refresh(true);
    } catch (e) { setOffline(true); }
  }

  let S = load();
  let view = 'board';
  let openId = null;
  let drag = null;
  let summaryId = null;
  let lastStageKey = '';
  let stageDir = 'r';
  let newDraft = null;
  let folderAnim = false;
  const drafts = {};

  const stk = (id) => S.stickers.find((s) => s.id === id);
  const member = (id) => S.members.find((m) => m.id === id);
  const project = (id) => S.projects.find((p) => p.id === id);
  const projName = (id) => project(id)?.name || 'Sem projeto';
  const projColor = (id) => project(id)?.color || '#94a3b8';
  const col = (id) => COLUMNS.find((c) => c.id === id) || COLUMNS[0];
  const colName = (id) => col(id).name;
  const openTasks = (sid) => S.tasks.filter((t) => t.stickerId === sid && !t.doneAt).sort((a, b) => a.createdAt - b.createdAt);
  const allTasks = (sid) => S.tasks.filter((t) => t.stickerId === sid);
  const initials = (n) => { const p = String(n).trim().split(/\s+/); return ((p[0] || '?')[0] + (p[1] ? p[1][0] : (p[0] || '')[1] || '')).toUpperCase(); };
  const avatar = (m, cls = '') => (m ? `<span class="av ${cls}" style="--c:${m.color}" title="${esc(m.name)}">${esc(initials(m.name))}</span>` : '');
  const avatars = (ms, cls = 'sm') => `<span class="avs">${ms.map((m) => avatar(m, cls)).join('')}</span>`;
  const ownersOf = (st) => st.owners.map(member).filter(Boolean);
  const ownerNames = (st) => ownersOf(st).map((m) => m.name);
  const pill = (c) => `<span class="pill" style="--st:${col(c).color}"><i></i>${colName(c)}</span>`;
  const projChip = (pid) => `<span class="pchip" style="--pc:${projColor(pid)}"><i></i>${esc(projName(pid))}</span>`;
  function logEvent(sid, text) { S.notes.push({ id: uid(), stickerId: sid, kind: 'event', authorId: null, text, ts: now() }); }

  // No quadro: cards da semana + os de semanas anteriores ainda não concluídos.
  function visible(st) {
    if (S.ui.fProject && st.projectId !== S.ui.fProject) return false;
    if (S.ui.fPerson && !st.owners.includes(S.ui.fPerson)) return false;
    const wk = S.ui.week;
    if (wk === 'all') return true;
    if (st.column === 'entregue') return st.week === wk || inWeek(st.doneAt, wk);
    return st.week <= wk;
  }
  const stickersIn = (c) => S.stickers.filter((s) => s.column === c && visible(s)).sort((a, b) => a.order - b.order);

  /* ---------- toast ---------- */
  let toastT;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600);
  }

  /* ---------- sidebar e topo ---------- */
  function renderSidebar() {
    $('#tabs').innerHTML = [['board', 'Quadro', I.board], ['projects', 'Projetos', I.projects], ['history', 'Histórico', I.history]]
      .map(([v, n, icon]) => `<button class="nav-item ${view === v ? 'on' : ''}" data-view="${v}">${icon}<span>${n}</span></button>`).join('');
    const active = (pred) => S.stickers.filter((s) => s.column !== 'entregue' && pred(s)).length;
    $('#sideFilters').innerHTML = `
      <div class="side-label">Projetos</div>
      ${S.projects.map((p) => `<button class="side-item ${S.ui.fProject === p.id ? 'on' : ''}" data-act="filter-project" data-prid="${p.id}" title="${esc(p.name)}">
        <i class="pdot" style="--pc:${p.color}"></i><span>${esc(p.name)}</span><em>${active((s) => s.projectId === p.id) || ''}</em></button>`).join('')}
      <div class="side-label">Pessoas</div>
      ${S.members.map((m) => `<button class="side-item ${S.ui.fPerson === m.id ? 'on' : ''}" data-act="filter-person" data-mid="${m.id}" title="${esc(m.name)}">
        ${avatar(m, 'xs')}<span>${esc(m.name)}</span><em>${active((s) => s.owners.includes(m.id)) || ''}</em></button>`).join('')}`;
    $('#btnRegistry').innerHTML = `${I.settings}<span>Pessoas e projetos</span>`;
    $('#btnMenu').innerHTML = `${I.more}<span>Dados e backup</span>`;
    $('#mExport').innerHTML = `${I.download} Exportar backup`;
    $('#mImport').innerHTML = `${I.upload} Importar backup`;
  }
  function weekNav() {
    const wk = S.ui.week, all = wk === 'all', cur = thisWeek();
    return `<div class="weeknav">
      <button class="icon-btn" data-act="week-shift" data-n="-1" aria-label="Semana anterior" ${all ? 'disabled' : ''}>${I.left}</button>
      <div class="wk-label">${I.calendar}<b>${all ? 'Todas as semanas' : weekLabel(wk)}</b><span>${all ? '' : weekRange(wk)}</span></div>
      <button class="icon-btn" data-act="week-shift" data-n="1" aria-label="Próxima semana" ${all ? 'disabled' : ''}>${I.right}</button>
    </div>
    <div class="seg sm">
      <button class="${!all && wk === cur ? 'on' : ''}" data-act="week-now">Semana atual</button>
      <button class="${all ? 'on' : ''}" data-act="week-all">Todas</button>
    </div>`;
  }
  function filterChips() {
    const chips = [];
    if (S.ui.fProject) chips.push(`<button class="fchip" data-act="filter-project" data-prid="${S.ui.fProject}" title="Remover filtro">${projChip(S.ui.fProject)}${I.close}</button>`);
    if (S.ui.fPerson) { const m = member(S.ui.fPerson); chips.push(`<button class="fchip" data-act="filter-person" data-mid="${m.id}" title="Remover filtro">${avatar(m, 'xs')}${esc(m.name)}${I.close}</button>`); }
    return chips.join('');
  }
  function mobileFilters() {
    return `<div class="mobile-only mfilters">
      <select data-filter="fProject" aria-label="Projeto"><option value="">Todos os projetos</option>${S.projects.map((p) => `<option value="${p.id}" ${S.ui.fProject === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>
      <select data-filter="fPerson" aria-label="Pessoa"><option value="">Todas as pessoas</option>${S.members.map((m) => `<option value="${m.id}" ${S.ui.fPerson === m.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select>
    </div>`;
  }
  function renderTopbar() {
    let left = '';
    if (view === 'board') {
      const n = S.stickers.filter(visible).length;
      left = `<div class="tb-title"><h1>Quadro</h1><span class="muted">${plural(n, 'card', 'cards')}</span>${filterChips()}</div><div class="tb-week">${weekNav()}</div>${mobileFilters()}`;
    } else if (view === 'projects') {
      const f = S.ui.folder && folderList().find((x) => x.id === S.ui.folder);
      left = f
        ? `<div class="tb-title"><button class="btn ghost back" data-act="close-folder">${I.left}Projetos</button><span class="crumb-sep">/</span><h1 class="with-dot"><i class="pdot" style="--pc:${f.color}"></i>${esc(f.name)}</h1></div>`
        : `<div class="tb-title"><h1>Projetos</h1><span class="muted">Evolução de cada projeto, semana a semana</span></div>`;
    } else {
      left = `<div class="tb-title"><h1>Histórico</h1><span class="muted">Consolidado por semana</span></div>`;
    }
    $('#topbar').innerHTML = `${left}<div class="tb-actions">
      <button class="btn" data-act="new">${I.plus}<span>Novo card</span></button>
      <button class="btn primary" data-act="meet-start">${I.play}<span>Iniciar reunião</span></button></div>`;
  }

  /* ---------- quadro ---------- */
  function cardHTML(st, i) {
    const tasks = allTasks(st.id);
    const done = tasks.filter((t) => t.doneAt).length;
    const notes = S.notes.filter((n) => n.stickerId === st.id && n.kind === 'note');
    const last = notes.sort((a, b) => b.ts - a.ts)[0];
    const owners = ownersOf(st);
    const carried = S.ui.week !== 'all' && st.week < S.ui.week && st.column !== 'entregue';
    return `<article class="card" data-id="${st.id}" style="--pc:${projColor(st.projectId)};--n:${i}" tabindex="0" aria-label="${esc(st.title)}">
      <div class="card-top">${projChip(st.projectId)}<span class="wk ${carried ? 'carry' : ''}" title="${carried ? 'Pendente desde a ' : ''}${weekLabel(st.week)}">${carried ? I.carry : ''}${weekShort(st.week)}</span></div>
      <h3>${esc(st.title || 'Sem título')}</h3>
      ${last ? `<p class="card-note"><b>${esc(member(last.authorId)?.name || '—')}:</b> ${esc(trunc(last.text, 110))}</p>` : ''}
      <div class="card-foot">
        <div class="owners">${owners.length ? avatars(owners) + (owners.length === 1 ? `<span>${esc(owners[0].name)}</span>` : `<span>${owners.length} responsáveis</span>`) : '<span class="no-owner">Sem responsável</span>'}</div>
        <div class="meta">
          ${tasks.length ? `<span class="m ${done === tasks.length ? 'ok' : ''}" title="Pendências concluídas">${I.checks}${done}/${tasks.length}</span>` : ''}
          ${notes.length ? `<span class="m" title="Registros">${I.note}${notes.length}</span>` : ''}
        </div>
      </div>
    </article>`;
  }
  function renderBoard() {
    const el = $('#board');
    const wrapScroll = $('.columns', el)?.scrollLeft || 0;
    let n = 0;
    el.innerHTML = `<div class="columns">${COLUMNS.map((c) => {
      const ss = stickersIn(c.id);
      return `<section class="col" data-col="${c.id}" style="--st:${c.color}">
        <header class="col-head"><i class="st-dot"></i><h2>${c.name}</h2><span class="count">${ss.length}</span>
          <button class="icon-btn sm" data-act="new-in-col" data-col="${c.id}" title="Novo card em ${c.name}">${I.plus}</button></header>
        <div class="col-list">${ss.map((st) => cardHTML(st, n++)).join('')}${ss.length ? '' : '<div class="col-empty">Nenhum card</div>'}</div>
      </section>`;
    }).join('')}</div>`;
    $('.columns', el).scrollLeft = wrapScroll;
  }

  /* ---------- arrastar ---------- */
  function onPointerDown(e) {
    if (e.button !== 0 || drag) return;
    const card = e.target.closest('#board .card');
    if (!card) return;
    drag = { card, id: card.dataset.id, sx: e.clientX, sy: e.clientY, px: e.clientX, py: e.clientY, started: false };
  }
  function onPointerMove(e) {
    if (!drag) return;
    drag.px = e.clientX; drag.py = e.clientY;
    if (!drag.started) {
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6) return;
      startDrag();
    }
    e.preventDefault();
  }
  function startDrag() {
    const d = drag, card = d.card;
    $('#board').classList.remove('intro');
    const r = card.getBoundingClientRect();
    d.started = true;
    d.w = r.width; d.h = r.height;
    d.ox = d.sx - r.left; d.oy = d.sy - r.top;
    const ph = document.createElement('div');
    ph.className = 'placeholder';
    ph.style.height = d.h + 'px';
    card.parentNode.insertBefore(ph, card);
    d.ph = ph;
    document.body.appendChild(card);
    card.classList.add('dragging');
    card.style.width = d.w + 'px';
    card.style.left = r.left + 'px';
    card.style.top = r.top + 'px';
    card.style.transformOrigin = `${d.ox}px ${d.oy}px`;
    d.ang = 0; d.av = 0; d.vx = 0; d.lastX = d.px;
    document.body.classList.add('is-dragging');
    d.raf = requestAnimationFrame(tick);
  }
  function tick() {
    const d = drag;
    if (!d || !d.started) return;
    const dx = d.px - d.lastX; d.lastX = d.px;
    d.vx = d.vx * 0.7 + dx * 0.3;
    const target = Math.max(-7, Math.min(7, d.vx * 0.55));
    d.av += (target - d.ang) * 0.2;
    d.av *= 0.72;
    d.ang += d.av;
    d.card.style.left = (d.px - d.ox) + 'px';
    d.card.style.top = (d.py - d.oy) + 'px';
    d.card.style.transform = `rotate(${d.ang.toFixed(2)}deg) scale(1.03)`;
    updateDropTarget();
    autoScroll();
    d.raf = requestAnimationFrame(tick);
  }
  function updateDropTarget() {
    const d = drag;
    const cols = $$('#board .col');
    let best = null, bd = Infinity;
    for (const c of cols) {
      const r = c.getBoundingClientRect();
      const dist = d.px < r.left ? r.left - d.px : d.px > r.right ? d.px - r.right : 0;
      if (dist < bd) { bd = dist; best = c; }
    }
    if (!best) return;
    cols.forEach((c) => c.classList.toggle('hover', c === best));
    const list = $('.col-list', best);
    let before = null;
    for (const c of list.querySelectorAll(':scope > .card')) {
      const r = c.getBoundingClientRect();
      if (d.py < r.top + r.height / 2) { before = c; break; }
    }
    const ph = d.ph;
    const next = ph.nextElementSibling;
    const same = ph.parentNode === list && (before ? next === before : !next || !next.matches('.card'));
    if (!same) list.insertBefore(ph, before || $('.col-empty', list) || null);
  }
  function autoScroll() {
    const d = drag;
    if (d.py < 70) window.scrollBy(0, -12);
    else if (d.py > innerHeight - 70) window.scrollBy(0, 12);
    const wrap = $('#board .columns');
    if (wrap && wrap.scrollWidth > wrap.clientWidth) {
      const r = wrap.getBoundingClientRect();
      if (d.px < r.left + 50) wrap.scrollLeft -= 12;
      else if (d.px > r.right - 50) wrap.scrollLeft += 12;
    }
  }
  function moveTo(st, c) {
    if (st.column === c) return false;
    st.column = c;
    st.doneAt = c === 'entregue' ? now() : null;
    logEvent(st.id, `Movido para “${colName(c)}”`);
    return true;
  }
  function onPointerUp(e) {
    if (!drag) return;
    const d = drag;
    if (!d.started) {
      drag = null;
      if (e.type === 'pointerup' && e.target.closest('#board .card') === d.card) openSticker(d.id);
      return;
    }
    cancelAnimationFrame(d.raf);
    drag = null;
    const ph = d.ph;
    const pr = ph.getBoundingClientRect();
    const card = d.card;
    card.style.transition = 'left .28s cubic-bezier(.2,.9,.3,1.1), top .28s cubic-bezier(.2,.9,.3,1.1), transform .28s ease, box-shadow .28s';
    card.style.left = pr.left + 'px';
    card.style.top = pr.top + 'px';
    card.style.transform = 'none';
    card.classList.add('dropping');

    const target = ph.closest('.col').dataset.col;
    const order = [...ph.parentNode.children].filter((x) => x.matches('.card, .placeholder')).map((x) => (x === ph ? d.id : x.dataset.id));
    const st = stk(d.id);
    order.forEach((id, i) => { const q = stk(id); if (q) q.order = i; });
    const moved = moveTo(st, target);
    save();

    setTimeout(() => {
      document.body.classList.remove('is-dragging');
      card.remove();
      renderBoard(); renderSidebar(); renderTopbar();
      const c = $(`#board .card[data-id="${d.id}"]`);
      if (c) {
        c.classList.add(moved && target === 'entregue' ? 'just-done' : 'landed');
        c.addEventListener('animationend', () => c.classList.remove('landed', 'just-done'), { once: true });
      }
      const colEl = $(`#board .col[data-col="${target}"]`);
      if (colEl && moved) { colEl.classList.add('pulse'); setTimeout(() => colEl.classList.remove('pulse'), 700); }
      if (openId) renderSheet();
    }, 290);
  }

  /* ---------- seletores ---------- */
  function memberPicker(kind, selected, label) {
    const multi = Array.isArray(selected);
    const isOn = (id) => (multi ? selected.includes(id) : selected === id);
    return `<div class="picker" role="group" aria-label="${esc(label || 'Pessoas')}">
      ${S.members.map((m) => `<button type="button" class="pick ${isOn(m.id) ? 'on' : ''}" data-act="${kind}" data-mid="${m.id}" aria-pressed="${isOn(m.id)}">${avatar(m, 'xs')}${esc(m.name)}</button>`).join('')}
    </div>`;
  }
  function projectPicker(kind, selected) {
    return `<div class="picker" role="group" aria-label="Projeto">
      ${S.projects.map((p) => `<button type="button" class="pick ${selected === p.id ? 'on' : ''}" style="--pc:${p.color}" data-act="${kind}" data-prid="${p.id}" aria-pressed="${selected === p.id}"><i class="pdot"></i>${esc(p.name)}</button>`).join('')}
    </div>`;
  }
  function weekStepper(kind, wk) {
    return `<div class="stepper">
      <button type="button" class="icon-btn" data-act="${kind}" data-n="-1" aria-label="Semana anterior">${I.left}</button>
      <div class="wk-label"><b>${weekLabel(wk)}</b><span>${weekRange(wk)}</span></div>
      <button type="button" class="icon-btn" data-act="${kind}" data-n="1" aria-label="Próxima semana">${I.right}</button>
      ${wk !== thisWeek() ? `<button type="button" class="btn sm ghost" data-act="${kind}" data-n="now">Semana atual</button>` : ''}
    </div>`;
  }
  function statusSeg(st, act = 'set-col') {
    return `<div class="seg status" role="group" aria-label="Status">${COLUMNS.map((c) => `<button type="button" class="${st.column === c.id ? 'on' : ''}" style="--st:${c.color}" data-act="${act}" ${st.id ? `data-sid="${st.id}"` : ''} data-col="${c.id}"><i></i>${c.name}</button>`).join('')}</div>`;
  }

  /* ---------- pendências e registros ---------- */
  function taskLi(t) {
    const m = member(t.ownerId);
    return `<li class="task ${t.doneAt ? 'done' : ''}" data-id="${t.id}">
      <button class="check" data-act="toggle-task" data-id="${t.id}" aria-label="${t.doneAt ? 'Reabrir' : 'Concluir'}">${I.check}</button>
      <span class="t-text" data-id="${t.id}" title="Duplo clique para editar">${esc(t.text)}</span>
      ${m ? `<span class="t-owner">${avatar(m, 'xs')}${esc(m.name)}</span>` : ''}
      <span class="t-age">${t.doneAt ? 'concluída ' + relAge(t.doneAt) : relAge(t.createdAt)}</span>
      <button class="x" data-act="del-task" data-id="${t.id}" title="Excluir" aria-label="Excluir">${I.trash}</button>
    </li>`;
  }
  function timelineHTML(list) {
    if (!list.length) return '<p class="empty-line">Nenhum registro ainda.</p>';
    const groups = [];
    let cur = null;
    for (const n of list) {
      const k = weekOf(n.ts);
      if (!cur || cur.k !== k) { cur = { k, items: [] }; groups.push(cur); }
      cur.items.push(n);
    }
    return groups.map((g) => `<div class="log-week"><div class="log-wk"><b>${weekLabel(g.k)}</b><span>${weekRange(g.k)}</span></div>
      ${g.items.map((n) => (n.kind === 'event'
        ? `<div class="log-event"><i></i><span>${esc(n.text)}</span><time>${fmtWdTime(n.ts)}</time></div>`
        : `<div class="log-note">${avatar(member(n.authorId), 'sm') || '<span class="av sm" style="--c:#94a3b8">?</span>'}
            <div class="log-body"><div class="log-meta"><b>${esc(member(n.authorId)?.name || '—')}</b><time>${fmtWdTime(n.ts)}</time>
            <button class="x" data-act="del-note" data-id="${n.id}" title="Excluir registro" aria-label="Excluir">${I.trash}</button></div>
            <p>${esc(n.text).replace(/\n/g, '<br>')}</p></div></div>`)).join('')}
    </div>`).join('');
  }
  function workHTML(st) {
    const open = openTasks(st.id);
    const done = S.tasks.filter((t) => t.stickerId === st.id && t.doneAt).sort((a, b) => b.doneAt - a.doneAt);
    const total = open.length + done.length;
    const notes = S.notes.filter((n) => n.stickerId === st.id).sort((a, b) => b.ts - a.ts);
    const dv = (k) => esc(drafts[st.id + ':' + k] || '');
    return `<div class="work" data-sid="${st.id}">
      <section class="block">
        <div class="block-head"><h4>Pendências</h4>${total ? `<span>${done.length} de ${total} concluídas</span><div class="mini-prog"><i style="width:${Math.round((done.length / total) * 100)}%"></i></div>` : ''}</div>
        <div class="composer">
          <input data-in="task" placeholder="Adicionar pendência" value="${dv('task')}" autocomplete="off">
          <select data-ui="owner" aria-label="Responsável pela pendência">
            <option value="">Sem responsável</option>
            ${S.members.map((m) => `<option value="${m.id}" ${S.ui.owner === m.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}
          </select>
          <button class="btn primary" data-act="add-task">Adicionar</button>
        </div>
        <ul class="tasks">${open.map(taskLi).join('') || '<li class="empty-line">Nenhuma pendência em aberto.</li>'}</ul>
        ${done.length ? `<details class="done-list" ${S.ui.showDone ? 'open' : ''}><summary>Concluídas (${done.length})</summary><ul class="tasks">${done.map(taskLi).join('')}</ul></details>` : ''}
      </section>
      <section class="block">
        <div class="block-head"><h4>Registro</h4></div>
        <div class="composer note">
          <div class="speaker"><span class="lbl">Registrado por</span>${memberPicker('speaker', S.ui.speaker, 'Registrado por')}</div>
          <textarea data-in="note" rows="2" placeholder="Registrar atualização. Enter para salvar, Shift+Enter para nova linha.">${dv('note')}</textarea>
        </div>
        <div class="log">${timelineHTML(notes)}</div>
      </section>
    </div>`;
  }

  /* ---------- painel lateral do card ---------- */
  function openSticker(id) {
    openId = id;
    renderSheet();
    $('#sheet').classList.add('open');
    $('#scrim').classList.add('on');
    $('#sheet').scrollTop = 0;
  }
  function closeSheet() {
    openId = null;
    $('#sheet').classList.remove('open');
    $('#scrim').classList.remove('on');
  }
  function captureFocus(root) {
    const a = document.activeElement;
    if (a && root.contains(a) && a.dataset.in) return a.dataset.in;
    if (a && root.contains(a) && a.dataset.field) return 'field:' + a.dataset.field;
    return null;
  }
  function restoreFocus(root, f) {
    if (!f) return;
    const el = f.startsWith('field:') ? $(`[data-field="${f.slice(6)}"]`, root) : $(`[data-in="${f}"]`, root);
    if (el) { el.focus(); const v = el.value; if (typeof v === 'string') el.setSelectionRange(v.length, v.length); }
  }
  function renderSheet() {
    const sh = $('#sheet');
    const st = stk(openId);
    if (!st) { closeSheet(); return; }
    const scroll = sh.scrollTop;
    const f = captureFocus(sh);
    sh.style.setProperty('--pc', projColor(st.projectId));
    sh.innerHTML = `
      <div class="sheet-head">
        <div class="crumbs">${projChip(st.projectId)}<span class="crumb-sep">/</span><span class="wk">${weekShort(st.week)}</span></div>
        <div class="sheet-actions">
          <button class="icon-btn" data-act="goto-folder" data-prid="${st.projectId}" title="Linha do tempo do projeto">${I.timeline}</button>
          <button class="icon-btn" data-act="close-sheet" aria-label="Fechar" title="Fechar (Esc)">${I.close}</button>
        </div>
      </div>
      <input class="title-in" data-field="title" data-sid="${st.id}" value="${esc(st.title)}" placeholder="Título do card" autocomplete="off">
      <textarea class="desc-in" data-field="desc" data-sid="${st.id}" rows="2" placeholder="Adicionar descrição">${esc(st.desc || '')}</textarea>
      <div class="props">
        <div class="prop"><span class="p-lbl">Status</span>${statusSeg(st)}</div>
        <div class="prop"><span class="p-lbl">Projeto</span>${projectPicker('set-project', st.projectId)}</div>
        <div class="prop"><span class="p-lbl">Responsáveis</span>${memberPicker('toggle-resp', st.owners, 'Responsáveis')}</div>
        <div class="prop"><span class="p-lbl">Semana</span>${weekStepper('sticker-week', st.week)}</div>
      </div>
      ${workHTML(st)}
      <div class="sheet-foot"><span class="muted">Criado em ${fmtShort(st.createdAt)}${st.doneAt ? ` · Concluído em ${fmtShort(st.doneAt)}` : ''}</span>
        <button class="btn ghost danger" data-act="del-sticker" data-sid="${st.id}">${I.trash}Excluir card</button></div>`;
    sh.scrollTop = scroll;
    restoreFocus(sh, f);
  }

  /* ---------- novo card ---------- */
  function newSticker(presetProject, presetCol) {
    const wk = S.ui.week === 'all' ? thisWeek() : S.ui.week;
    newDraft = {
      title: '',
      projectId: presetProject || S.ui.fProject || S.ui.lastProject || S.projects[0]?.id || '',
      owners: S.ui.fPerson ? [S.ui.fPerson] : [],
      week: wk,
      column: presetCol || 'andamento',
    };
    if (!project(newDraft.projectId)) newDraft.projectId = S.projects[0]?.id || '';
    renderNewModal(true);
  }
  function renderNewModal(focus) {
    const d = newDraft;
    const m = $('#modal');
    m.innerHTML = `<div class="modal-card wide" role="dialog" aria-label="Novo card" style="--pc:${projColor(d.projectId)}">
      <div class="modal-head"><h3>Novo card</h3><button class="icon-btn" data-act="modal-close" aria-label="Fechar">${I.close}</button></div>
      <input class="title-in boxed" id="newTitle" value="${esc(d.title)}" placeholder="O que precisa ser feito?" autocomplete="off">
      <div class="props">
        <div class="prop"><span class="p-lbl">Projeto</span>${projectPicker('new-project', d.projectId)}</div>
        <div class="prop"><span class="p-lbl">Responsáveis</span>${memberPicker('new-resp', d.owners, 'Responsáveis')}</div>
        <div class="prop"><span class="p-lbl">Semana</span>${weekStepper('new-week', d.week)}</div>
        <div class="prop"><span class="p-lbl">Status</span>${statusSeg({ column: d.column }, 'new-col')}</div>
      </div>
      <div class="modal-actions"><span class="kbd-hint"><kbd>Enter</kbd> para criar</span><span><button class="btn ghost" data-act="modal-close">Cancelar</button><button class="btn primary" data-act="new-create">Criar card</button></span></div>
    </div>`;
    m.classList.add('open');
    const inp = $('#newTitle');
    if (focus) setTimeout(() => inp.focus(), 60);
    else { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  }
  function createFromDraft() {
    const d = newDraft;
    d.title = $('#newTitle').value.trim();
    if (!d.title) { toast('Informe o título do card'); $('#newTitle').focus(); return; }
    if (!d.projectId) { toast('Selecione um projeto'); return; }
    const st = {
      id: uid(), title: d.title, desc: '', projectId: d.projectId, owners: d.owners, week: d.week, column: d.column,
      order: S.stickers.filter((x) => x.column === d.column).length, createdAt: now(), doneAt: d.column === 'entregue' ? now() : null,
    };
    S.stickers.push(st);
    S.ui.lastProject = d.projectId;
    logEvent(st.id, 'Card criado');
    newDraft = null;
    $('#modal').classList.remove('open');
    if (view === 'history') setView('board');
    if (S.ui.week !== 'all' && st.week > S.ui.week) S.ui.week = st.week;
    refresh();
    const c = $(`#board .card[data-id="${st.id}"]`);
    if (c && view === 'board') {
      c.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      c.classList.add('landed');
      c.addEventListener('animationend', () => c.classList.remove('landed'), { once: true });
    }
    toast(st.owners.length ? 'Card criado' : 'Card criado sem responsável');
  }

  /* ---------- reunião ---------- */
  function startMeeting() {
    if (S.activeMeeting) { renderDaily(); return; }
    const order = S.stickers.filter((s) => visible(s) && s.column !== 'entregue')
      .sort((a, b) => projName(a.projectId).localeCompare(projName(b.projectId)) || COL_RANK[a.column] - COL_RANK[b.column] || a.order - b.order)
      .map((s) => s.id);
    if (!order.length) { toast('Nenhum card em aberto para os filtros atuais'); return; }
    closeSheet();
    summaryId = null;
    S.activeMeeting = { startedAt: now(), idx: 0, order };
    lastStageKey = ''; stageDir = 'r';
    refresh();
  }
  function timerHTML() {
    const d = S.activeMeeting;
    const el = (now() - d.startedAt) / 1000;
    const rem = MEET_SECS - el;
    const over = rem < 0;
    const C = 2 * Math.PI * 15;
    const frac = Math.min(1, el / MEET_SECS);
    const s = Math.abs(Math.floor(rem));
    const txt = `${over ? '+' : ''}${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    return `<svg viewBox="0 0 36 36" class="ring ${over ? 'over' : rem < 120 ? 'warn' : ''}"><circle cx="18" cy="18" r="15" class="trk"/><circle cx="18" cy="18" r="15" class="prog" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="${(C * (1 - frac)).toFixed(2)}"/></svg>
      <div class="t-txt"><b>${txt}</b><span>${over ? 'tempo excedido' : 'restantes'}</span></div>`;
  }
  function renderDaily() {
    const el = $('#daily');
    const d = S.activeMeeting;
    if (!d) {
      if (summaryId) { renderSummaryScreen(); return; }
      el.classList.add('hidden'); el.innerHTML = ''; return;
    }
    d.order = d.order.filter((id) => stk(id));
    if (!d.order.length) { S.activeMeeting = null; save(); renderDaily(); return; }
    d.idx = Math.max(0, Math.min(d.idx, d.order.length - 1));
    const st = stk(d.order[d.idx]);
    const last = d.idx === d.order.length - 1;
    const f = captureFocus(el);
    const stageScroll = $('.stage', el)?.scrollTop || 0;
    const anim = st.id !== lastStageKey ? `enter-${stageDir}` : '';
    const sameStage = st.id === lastStageKey;
    lastStageKey = st.id;
    let lastProj = null;
    const pct = Math.round(((d.idx + 1) / d.order.length) * 100);
    el.classList.remove('hidden');
    el.innerHTML = `
      <header class="m-top">
        <div class="m-title"><span class="eyebrow">Reunião semanal · ${weekLabel(weekOf(d.startedAt))}</span><h2>${cap(fmtDay(d.startedAt))}</h2></div>
        <div class="m-progress"><span>${d.idx + 1} de ${d.order.length}</span><div class="mini-prog"><i style="width:${pct}%"></i></div></div>
        <div class="timer" id="timer">${timerHTML()}</div>
        <div class="m-actions">
          <button class="btn ghost" data-act="meet-cancel">Descartar</button>
          <button class="btn primary" data-act="meet-end">Encerrar reunião</button>
        </div>
      </header>
      <div class="m-body">
        <nav class="queue" aria-label="Pauta">${d.order.map((id, i) => {
          const q = stk(id);
          const head = q.projectId !== lastProj ? `<div class="q-proj">${projChip(q.projectId)}</div>` : '';
          lastProj = q.projectId;
          return `${head}<button class="q-item ${i === d.idx ? 'on' : i < d.idx ? 'past' : ''}" data-act="meet-go" data-i="${i}">
            <span class="q-st" style="--st:${col(q.column).color}"></span>
            <span class="q-txt"><b>${esc(q.title)}</b><small>${esc(ownerNames(q).join(', ') || 'Sem responsável')}</small></span>
            ${i < d.idx ? `<span class="q-ok">${I.check}</span>` : ''}</button>`;
        }).join('')}</nav>
        <section class="stage">
          <div class="stage-card ${anim}" data-sid="${st.id}" style="--pc:${projColor(st.projectId)}">
            <div class="stage-head">
              <div class="crumbs">${projChip(st.projectId)}<span class="crumb-sep">/</span><span class="wk">${weekLabel(st.week)}</span></div>
              <h1>${esc(st.title)}</h1>
              ${st.desc ? `<p class="desc">${esc(st.desc)}</p>` : ''}
            </div>
            <div class="props">
              <div class="prop"><span class="p-lbl">Status</span>${statusSeg(st)}</div>
              <div class="prop"><span class="p-lbl">Responsáveis</span>${memberPicker('toggle-resp', st.owners, 'Responsáveis')}</div>
            </div>
            ${workHTML(st)}
          </div>
          <div class="stage-nav">
            <button class="btn" data-act="meet-prev" ${d.idx === 0 ? 'disabled' : ''}>${I.left}Anterior</button>
            <span class="kbd-hint"><kbd>←</kbd><kbd>→</kbd> navegar</span>
            <button class="btn primary" data-act="${last ? 'meet-end' : 'meet-next'}">${last ? 'Finalizar e ver resumo' : 'Próximo' + I.right}</button>
          </div>
        </section>
      </div>`;
    if (sameStage) $('.stage', el).scrollTop = stageScroll;
    if (f) restoreFocus(el, f);
    else if (anim && !('ontouchstart' in window)) setTimeout(() => $('[data-in="note"]', el)?.focus({ preventScroll: true }), 50);
  }
  function meetGo(i) {
    const d = S.activeMeeting;
    if (!d || i === d.idx || i < 0 || i >= d.order.length) return;
    stageDir = i > d.idx ? 'r' : 'l';
    d.idx = i;
    refresh();
  }
  function endMeeting() {
    const d = S.activeMeeting;
    if (!d) return;
    const end = now();
    const rec = { id: uid(), startedAt: d.startedAt, endedAt: end, week: weekOf(d.startedAt), summary: buildSummary(d.startedAt, end, d.order) };
    S.meetings.unshift(rec);
    S.activeMeeting = null;
    summaryId = rec.id;
    lastStageKey = '';
    refresh();
  }

  /* ---------- resumos ---------- */
  function buildSummary(from, to, baseIds) {
    const inWin = (ts) => ts && ts >= from && ts <= to;
    const ids = [...baseIds];
    const touch = (sid) => { if (!ids.includes(sid)) ids.push(sid); };
    S.notes.forEach((n) => inWin(n.ts) && !/criado$/i.test(n.text) && touch(n.stickerId));
    S.tasks.forEach((t) => (inWin(t.createdAt) || inWin(t.doneAt)) && touch(t.stickerId));
    S.stickers.forEach((s) => inWin(s.doneAt) && touch(s.id));
    const who = (id) => member(id)?.name || '—';
    const items = ids.map(stk).filter(Boolean).map((s) => ({
      id: s.id, title: s.title, projectId: s.projectId, project: projName(s.projectId), color: projColor(s.projectId), column: s.column, week: s.week,
      owners: ownerNames(s), ownerIds: [...s.owners],
      delivered: !!inWin(s.doneAt),
      notes: S.notes.filter((n) => n.stickerId === s.id && n.kind === 'note' && inWin(n.ts)).sort((a, b) => a.ts - b.ts).map((n) => ({ who: who(n.authorId), text: n.text })),
      moves: S.notes.filter((n) => n.stickerId === s.id && n.kind === 'event' && n.text.startsWith('Movido') && inWin(n.ts)).map((n) => n.text),
      done: S.tasks.filter((t) => t.stickerId === s.id && inWin(t.doneAt)).map((t) => ({ text: t.text, who: t.ownerId ? who(t.ownerId) : '' })),
      created: S.tasks.filter((t) => t.stickerId === s.id && inWin(t.createdAt) && !t.doneAt).map((t) => ({ text: t.text, who: t.ownerId ? who(t.ownerId) : '' })),
    }));
    const groups = [];
    items.sort((a, b) => a.project.localeCompare(b.project) || COL_RANK[a.column] - COL_RANK[b.column]).forEach((it) => {
      let g = groups.find((x) => x.projectId === it.projectId);
      if (!g) { g = { projectId: it.projectId, name: it.project, color: it.color, items: [] }; groups.push(g); }
      g.items.push(it);
    });
    const owners = [];
    S.members.forEach((m) => {
      const mine = items.filter((it) => it.ownerIds.includes(m.id));
      if (mine.length) owners.push({ who: m.name, color: m.color, items: mine.map((it) => ({ title: it.title, project: it.project, column: it.column })) });
    });
    const orphan = items.filter((it) => !it.ownerIds.length);
    if (orphan.length) owners.push({ who: 'Sem responsável', color: '#94a3b8', items: orphan.map((it) => ({ title: it.title, project: it.project, column: it.column })) });
    items.forEach((it) => { delete it.ownerIds; });
    return {
      groups, owners,
      totals: {
        stickers: items.length,
        delivered: items.filter((i) => i.delivered).length,
        done: items.reduce((s, i) => s + i.done.length, 0),
        created: items.reduce((s, i) => s + i.created.length, 0),
        notes: items.reduce((s, i) => s + i.notes.length, 0),
      },
    };
  }
  const kpi = (n, l) => `<div class="kpi"><b>${n}</b><span>${l}</span></div>`;
  function summaryHTML(s) {
    const t = s.totals;
    return `
      <div class="kpis">${kpi(t.stickers, 'cards')}${kpi(t.delivered, 'concluídos')}${kpi(t.done, 'pendências resolvidas')}${kpi(t.created, 'novas pendências')}${kpi(t.notes, 'registros')}</div>
      ${s.groups.length ? '' : '<p class="empty-line">Sem movimentações neste período.</p>'}
      ${s.groups.map((g) => `<section class="sum-proj" style="--pc:${g.color}">
        <header><i class="pdot"></i><b>${esc(g.name)}</b><span class="muted">${plural(g.items.length, 'card', 'cards')}</span></header>
        ${g.items.map((it) => {
          const details = [
            ...it.moves.map((m) => `<li class="d-move">${esc(m)}</li>`),
            ...it.notes.map((n) => `<li class="d-note"><b>${esc(n.who)}:</b> ${esc(n.text)}</li>`),
            ...it.done.map((x) => `<li class="d-done">${esc(x.text)}${x.who ? ` <small>${esc(x.who)}</small>` : ''}</li>`),
            ...it.created.map((x) => `<li class="d-new">${esc(x.text)}${x.who ? ` <small>${esc(x.who)}</small>` : ''}</li>`),
          ];
          return `<div class="sum-row">
            <div class="sum-main"><span class="wk">${weekShort(it.week)}</span><b>${esc(it.title)}</b>${pill(it.column)}<span class="sum-owners">${esc(it.owners.join(', ') || 'Sem responsável')}</span></div>
            ${details.length ? `<ul class="sum-details">${details.join('')}</ul>` : '<p class="sum-quiet">Sem atualizações.</p>'}
          </div>`;
        }).join('')}
      </section>`).join('')}
      ${s.owners.length ? `<section class="resp"><h3>Responsáveis</h3><div class="resp-grid">${s.owners.map((o) => `
        <div class="resp-card"><header><span class="av sm" style="--c:${o.color}">${esc(initials(o.who))}</span><b>${esc(o.who)}</b><span class="muted">${o.items.length}</span></header>
        <ul>${o.items.map((i) => `<li><span>${esc(i.title)}<small>${esc(i.project)}</small></span>${pill(i.column)}</li>`).join('')}</ul></div>`).join('')}</div></section>` : ''}`;
  }
  function summaryText(title, s) {
    const t = s.totals;
    const L = [title, `${t.stickers} cards · ${t.delivered} concluídos · ${t.done} pendências resolvidas · ${t.created} novas · ${t.notes} registros`, ''];
    for (const g of s.groups) {
      L.push(g.name.toUpperCase());
      for (const it of g.items) {
        L.push(`- ${it.title} | ${colName(it.column)} | ${it.owners.join(', ') || 'Sem responsável'} | ${weekShort(it.week)}`);
        it.moves.forEach((m) => L.push(`    ${m}`));
        it.notes.forEach((n) => L.push(`    ${n.who}: ${n.text.replace(/\n/g, ' ')}`));
        it.done.forEach((x) => L.push(`    [x] ${x.text}`));
        it.created.forEach((x) => L.push(`    [ ] ${x.text}${x.who ? ` (${x.who})` : ''}`));
      }
      L.push('');
    }
    if (s.owners.length) {
      L.push('RESPONSÁVEIS');
      s.owners.forEach((o) => L.push(`- ${o.who}: ${o.items.map((i) => `${i.title} (${colName(i.column)})`).join('; ')}`));
    }
    return L.join('\n').trim();
  }
  async function copyText(txt) {
    try { await navigator.clipboard.writeText(txt); toast('Resumo copiado para a área de transferência'); }
    catch (e) {
      const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast('Resumo copiado para a área de transferência'); } catch (e2) { toast('Não foi possível copiar'); }
      ta.remove();
    }
  }
  function meetingTitle(rec) {
    const mins = Math.max(1, Math.round((rec.endedAt - rec.startedAt) / 60000));
    return `Reunião semanal — ${weekLabel(rec.week)} · ${fmtDay(rec.startedAt)} (${mins} min)`;
  }
  function renderSummaryScreen() {
    const el = $('#daily');
    const rec = S.meetings.find((d) => d.id === summaryId);
    if (!rec) { summaryId = null; renderDaily(); return; }
    const mins = Math.max(1, Math.round((rec.endedAt - rec.startedAt) / 60000));
    el.classList.remove('hidden');
    el.innerHTML = `
      <header class="m-top">
        <div class="m-title"><span class="eyebrow">Reunião encerrada · ${weekLabel(rec.week)}</span><h2>Resumo da reunião</h2></div>
        <div class="m-stat">${I.timer}<span>${mins} min${mins <= MEET_SECS / 60 ? ' · dentro do tempo' : ''}</span></div>
        <div class="m-actions"><button class="btn" data-act="copy-meeting" data-did="${rec.id}">${I.copy}Copiar resumo</button>
        <button class="btn primary" data-act="summary-close">Fechar</button></div>
      </header>
      <div class="summary-wrap"><div class="summary-inner">
        <p class="muted">${cap(fmtDay(rec.startedAt))}, ${fmtTime(rec.startedAt)}. Este resumo fica disponível no Histórico.</p>
        ${summaryHTML(rec.summary)}
      </div></div>`;
  }

  /* ---------- histórico ---------- */
  function weeksWithActivity() {
    const set = new Set([thisWeek()]);
    S.stickers.forEach((s) => { set.add(s.week); if (s.doneAt) set.add(weekOf(s.doneAt)); });
    S.notes.forEach((n) => set.add(weekOf(n.ts)));
    S.tasks.forEach((t) => { set.add(weekOf(t.createdAt)); if (t.doneAt) set.add(weekOf(t.doneAt)); });
    S.meetings.forEach((m) => set.add(m.week));
    return [...set].filter((k) => k <= thisWeek()).sort().reverse();
  }
  const weekSummary = (k) => buildSummary(weekStart(k), weekEnd(k), S.stickers.filter((s) => s.week === k).map((s) => s.id));
  function renderHistory() {
    const el = $('#history');
    if (!S.ui.histOpen) S.ui.histOpen = thisWeek();
    el.innerHTML = `<div class="page">${weeksWithActivity().map((k) => {
      const s = weekSummary(k);
      const meets = S.meetings.filter((m) => m.week === k);
      const t = s.totals;
      return `<details class="hweek" data-week="${k}" ${S.ui.histOpen === k ? 'open' : ''}>
        <summary>
          <span class="chev">${I.right}</span>
          <span class="h-badge">${weekShort(k)}</span>
          <span class="h-title"><b>${weekLabel(k)}</b><small>${weekRange(k)}${k === thisWeek() ? ' · semana atual' : ''}</small></span>
          <span class="h-kpis"><span><b>${t.stickers}</b> cards</span><span><b>${t.delivered}</b> concluídos</span><span><b>${t.done}</b> pendências</span><span><b>${meets.length}</b> ${meets.length === 1 ? 'reunião' : 'reuniões'}</span></span>
        </summary>
        <div class="h-body">
          ${summaryHTML(s)}
          ${meets.length ? `<section class="resp"><h3>Reuniões</h3><div class="meet-list">${meets.map((m) => {
            const mins = Math.max(1, Math.round((m.endedAt - m.startedAt) / 60000));
            return `<div class="meet-row"><span><b>${cap(fmtDay(m.startedAt))}</b><small>${fmtTime(m.startedAt)} · ${mins} min · ${plural(m.summary.totals.stickers, 'card', 'cards')}</small></span>
              <span class="row-actions"><button class="btn sm" data-act="view-meeting" data-did="${m.id}">Ver resumo</button>
              <button class="icon-btn" data-act="copy-meeting" data-did="${m.id}" title="Copiar resumo">${I.copy}</button>
              <button class="icon-btn danger" data-act="del-meeting" data-did="${m.id}" title="Excluir registro">${I.trash}</button></span></div>`;
          }).join('')}</div></section>` : ''}
          <div class="h-actions"><button class="btn" data-act="copy-week" data-week="${k}">${I.copy}Copiar resumo da semana</button></div>
        </div>
      </details>`;
    }).join('')}</div>`;
  }

  /* ---------- projetos: linha do tempo ---------- */
  const stickersOf = (pid) => S.stickers
    .filter((s) => (pid === '_none' ? !project(s.projectId) : s.projectId === pid))
    .sort((a, b) => a.week.localeCompare(b.week) || a.createdAt - b.createdAt);
  function folderList() {
    const list = S.projects.map((p) => ({ id: p.id, name: p.name, color: p.color }));
    if (S.stickers.some((s) => !project(s.projectId))) list.push({ id: '_none', name: 'Sem projeto', color: '#94a3b8' });
    return list;
  }
  const lastActivity = (ss) => Math.max(0, ...ss.map((s) => s.createdAt), ...S.notes.filter((n) => ss.some((s) => s.id === n.stickerId)).map((n) => n.ts));
  function stackBar(ss) {
    const total = ss.length || 1;
    return `<div class="stackbar">${['entregue', 'andamento', 'travado', 'fila'].map((c) => {
      const n = ss.filter((s) => s.column === c).length;
      return n ? `<i style="--st:${col(c).color};width:${(n / total) * 100}%" title="${colName(c)}: ${n}"></i>` : '';
    }).join('')}</div>`;
  }
  function renderFolders() {
    const el = $('#projects');
    if (S.ui.folder && folderList().some((f) => f.id === S.ui.folder)) { renderFolder(S.ui.folder); return; }
    S.ui.folder = null;
    const anim = folderAnim; folderAnim = false;
    el.innerHTML = `<div class="page"><div class="ptiles ${anim ? 'anim' : ''}">${folderList().map((p, i) => {
      const ss = stickersOf(p.id);
      const cnt = (c) => ss.filter((s) => s.column === c).length;
      const people = [...new Set(ss.flatMap((s) => s.owners))].map(member).filter(Boolean);
      const range = ss.length ? (ss[0].week === ss[ss.length - 1].week ? weekShort(ss[0].week) : `${weekShort(ss[0].week)} – ${weekShort(ss[ss.length - 1].week)}`) : '—';
      const la = lastActivity(ss);
      return `<button class="ptile" data-act="open-folder" data-prid="${p.id}" style="--pc:${p.color};--n:${i}">
        <header><i class="pdot"></i><b>${esc(p.name)}</b><span class="wk">${range}</span></header>
        <div class="pt-kpis"><div><b>${ss.length}</b><span>cards</span></div><div><b>${cnt('entregue')}</b><span>concluídos</span></div><div><b>${cnt('andamento')}</b><span>em andamento</span></div><div><b class="${cnt('travado') ? 'warn' : ''}">${cnt('travado')}</b><span>bloqueados</span></div></div>
        ${stackBar(ss)}
        <footer>${avatars(people, 'xs')}<span class="muted">${la ? 'Atualizado ' + relAge(la) : 'Sem atividade'}</span><span class="go">${I.right}</span></footer>
      </button>`;
    }).join('')}</div></div>`;
  }
  function renderFolder(pid) {
    const el = $('#projects');
    const f = folderList().find((x) => x.id === pid);
    const ss = stickersOf(pid);
    const anim = folderAnim; folderAnim = false;
    const cnt = (c) => ss.filter((s) => s.column === c).length;
    const people = [...new Set(ss.flatMap((s) => s.owners))].map(member).filter(Boolean);
    const pct = ss.length ? Math.round((cnt('entregue') / ss.length) * 100) : 0;
    const weeks = [];
    ss.forEach((s) => { let g = weeks.find((w) => w.k === s.week); if (!g) { g = { k: s.week, items: [] }; weeks.push(g); } g.items.push(s); });
    let idx = 0;
    el.innerHTML = `<div class="page project-page" style="--pc:${f.color}">
      <section class="p-hero">
        <div class="p-hero-main">
          <div class="p-name"><i class="pdot lg"></i><h2>${esc(f.name)}</h2>${ss.length ? `<span class="wk">${weekShort(ss[0].week)} – ${weekShort(ss[ss.length - 1].week)}</span>` : ''}</div>
          <div class="p-progress"><div class="p-pct"><b>${pct}%</b><span>concluído</span></div>${stackBar(ss)}</div>
        </div>
        <div class="kpis compact">${kpi(ss.length, 'cards')}${kpi(cnt('entregue'), 'concluídos')}${kpi(cnt('andamento'), 'em andamento')}${kpi(cnt('travado'), 'bloqueados')}${kpi(cnt('fila'), 'a fazer')}</div>
        ${people.length ? `<div class="p-people"><span class="p-lbl">Equipe</span>${people.map((m) => `<span class="person">${avatar(m, 'xs')}${esc(m.name)}</span>`).join('')}</div>` : ''}
      </section>
      ${ss.length ? '' : '<div class="empty-block">Nenhum card neste projeto ainda.</div>'}
      <div class="vtl ${anim ? 'anim' : ''}">
        ${weeks.map((w) => `<div class="vtl-week" style="--n:${idx}">
            <div class="vtl-wk"><span class="vtl-node"></span><b>${weekLabel(w.k)}</b><span>${weekRange(w.k)}</span><em>${plural(w.items.length, 'card', 'cards')}</em></div>
            ${w.items.map((s) => {
              const i = idx++;
              const tasks = allTasks(s.id);
              const done = tasks.filter((t) => t.doneAt).length;
              const notes = S.notes.filter((n) => n.stickerId === s.id && n.kind === 'note').sort((a, b) => b.ts - a.ts);
              const owners = ownersOf(s);
              return `<article class="vtl-item" data-act="open-sticker" data-id="${s.id}" style="--st:${col(s.column).color};--n:${i}" tabindex="0">
                <span class="vtl-dot"></span>
                <div class="vtl-card">
                  <div class="vtl-top"><span class="step">#${i + 1}</span><b>${esc(s.title || 'Sem título')}</b>${pill(s.column)}</div>
                  <div class="vtl-meta">
                    <span class="vtl-owners">${owners.length ? avatars(owners, 'xs') + esc(owners.map((m) => m.name).join(', ')) : '<span class="no-owner">Sem responsável</span>'}</span>
                    <span>Criado ${fmtShort(s.createdAt)}${s.doneAt ? ` · Concluído ${fmtShort(s.doneAt)}` : ''}</span>
                    ${tasks.length ? `<span class="m">${I.checks}${done}/${tasks.length}</span>` : ''}
                    ${notes.length ? `<span class="m">${I.note}${notes.length}</span>` : ''}
                  </div>
                  ${notes[0] ? `<p class="vtl-note"><b>${esc(member(notes[0].authorId)?.name || '—')}:</b> ${esc(trunc(notes[0].text, 180))}</p>` : ''}
                </div>
              </article>`;
            }).join('')}
          </div>`).join('')}
        <button class="vtl-add" data-act="new-in-folder" style="--n:${idx}"><span class="vtl-node add">${I.plus}</span>Novo card neste projeto</button>
      </div>
    </div>`;
  }

  /* ---------- cadastros ---------- */
  function openRegistry() {
    const m = $('#modal');
    const used = (pid) => S.stickers.filter((s) => s.projectId === pid).length;
    m.innerHTML = `<div class="modal-card wide" role="dialog" aria-label="Pessoas e projetos">
      <div class="modal-head"><h3>Pessoas e projetos</h3><button class="icon-btn" data-act="modal-close" aria-label="Fechar">${I.close}</button></div>
      <p class="muted">Os cadastros padrão vêm do arquivo <code>config.js</code>. Clique na cor para alterá-la.</p>
      <div class="reg-grid">
        <section><h4 class="sec-title">Pessoas</h4>
          ${S.members.map((mm) => `<div class="reg-row">
            <button class="av md" style="--c:${mm.color}" data-act="member-color" data-mid="${mm.id}" aria-label="Alterar cor">${esc(initials(mm.name))}</button>
            <input value="${esc(mm.name)}" data-member="${mm.id}" placeholder="Nome">
            <button class="icon-btn" data-act="member-del" data-mid="${mm.id}" aria-label="Remover">${I.trash}</button></div>`).join('')}
          <button class="btn sm ghost" data-act="member-add">${I.plus}Adicionar pessoa</button>
        </section>
        <section><h4 class="sec-title">Projetos</h4>
          ${S.projects.map((p) => `<div class="reg-row">
            <button class="swatch" style="--pc:${p.color}" data-act="project-color" data-prid="${p.id}" aria-label="Alterar cor"></button>
            <input value="${esc(p.name)}" data-projname="${p.id}" placeholder="Nome do projeto">
            <span class="muted small-n" title="cards">${used(p.id) || ''}</span>
            <button class="icon-btn" data-act="project-del" data-prid="${p.id}" aria-label="Remover">${I.trash}</button></div>`).join('')}
          <button class="btn sm ghost" data-act="project-add">${I.plus}Adicionar projeto</button>
        </section>
      </div>
      <div class="modal-actions"><span></span><button class="btn primary" data-act="modal-close">Concluir</button></div>
    </div>`;
    m.classList.add('open');
  }
  function closeModal() { newDraft = null; $('#modal').classList.remove('open'); refresh(); }

  /* ---------- render geral ---------- */
  let boardT;
  function refresh(fromServer) {
    if (!fromServer) save();
    renderSidebar();
    renderTopbar();
    if (!drag || !drag.started) renderBoard();
    if (openId) renderSheet();
    renderDaily();
    if (view === 'history') renderHistory();
    if (view === 'projects') renderFolders();
  }
  function setView(v) {
    view = v;
    $('#board').classList.toggle('hidden', v !== 'board');
    $('#history').classList.toggle('hidden', v !== 'history');
    $('#projects').classList.toggle('hidden', v !== 'projects');
    if (v === 'projects') folderAnim = true;
    if (v === 'board') $('#board').classList.add('intro');
    refresh();
    window.scrollTo({ top: 0 });
    setTimeout(() => $('#board').classList.remove('intro'), 900);
  }
  function animateBoard() { $('#board').classList.add('intro'); refresh(); setTimeout(() => $('#board').classList.remove('intro'), 900); }

  /* ---------- ações ---------- */
  function addTask(sid, root) {
    const inp = $('[data-in="task"]', root);
    const text = inp.value.trim();
    if (!text) { inp.focus(); return; }
    S.tasks.push({ id: uid(), stickerId: sid, text, ownerId: S.ui.owner || null, createdAt: now(), doneAt: null });
    delete drafts[sid + ':task'];
    inp.value = '';
    inp.focus();
    refresh();
  }
  function addNote(sid, root) {
    const inp = $('[data-in="note"]', root);
    const text = inp.value.trim();
    if (!text) return;
    S.notes.push({ id: uid(), stickerId: sid, kind: 'note', authorId: S.ui.speaker, text, ts: now() });
    delete drafts[sid + ':note'];
    inp.value = '';
    inp.focus();
    refresh();
  }
  const toggleIn = (arr, id) => (arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);
  const stepWeek = (wk, n) => (n === 'now' ? thisWeek() : shiftWeek(wk, +n));
  const keepTitle = () => { if (newDraft && $('#newTitle')) newDraft.title = $('#newTitle').value; };

  document.addEventListener('click', (e) => {
    const menu = $('#menu');
    if (menu.classList.contains('open') && !e.target.closest('.menu-wrap')) menu.classList.remove('open');
    const navB = e.target.closest('#tabs [data-view]');
    if (navB) { setView(navB.dataset.view); return; }
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    const root = b.closest('.work');
    const sid = b.dataset.sid || root?.dataset.sid || b.closest('[data-sid]')?.dataset.sid || openId;
    const id = b.dataset.id;
    const st = stk(sid);
    switch (act) {
      case 'new': newSticker(view === 'projects' && S.ui.folder && S.ui.folder !== '_none' ? S.ui.folder : undefined); break;
      case 'new-in-col': newSticker(undefined, b.dataset.col); break;
      case 'meet-start': startMeeting(); break;
      case 'menu-toggle': menu.classList.toggle('open'); break;
      case 'filter-project':
        if (view === 'projects') { S.ui.folder = b.dataset.prid; folderAnim = true; refresh(); break; }
        S.ui.fProject = S.ui.fProject === b.dataset.prid ? '' : b.dataset.prid;
        if (view !== 'board') setView('board'); else animateBoard();
        break;
      case 'filter-person':
        S.ui.fPerson = S.ui.fPerson === b.dataset.mid ? '' : b.dataset.mid;
        if (view !== 'board') setView('board'); else animateBoard();
        break;
      case 'close-sheet': closeSheet(); break;
      case 'set-col':
        if (st && moveTo(st, b.dataset.col)) { st.order = S.stickers.filter((x) => x.column === st.column).length; refresh(); }
        break;
      case 'set-project': if (st) { st.projectId = b.dataset.prid; S.ui.lastProject = st.projectId; refresh(); } break;
      case 'toggle-resp': if (st) { st.owners = toggleIn(st.owners, b.dataset.mid); refresh(); } break;
      case 'sticker-week': if (st) { st.week = stepWeek(st.week, b.dataset.n); refresh(); } break;
      case 'del-sticker': {
        if (!st || !confirm(`Excluir o card “${st.title || 'Sem título'}” e todo o seu histórico?`)) break;
        S.stickers = S.stickers.filter((q) => q.id !== st.id);
        S.tasks = S.tasks.filter((t) => t.stickerId !== st.id);
        S.notes = S.notes.filter((n) => n.stickerId !== st.id);
        closeSheet(); refresh(); toast('Card excluído');
        break;
      }
      case 'week-shift': S.ui.week = shiftWeek(S.ui.week, +b.dataset.n); animateBoard(); break;
      case 'week-now': S.ui.week = thisWeek(); animateBoard(); break;
      case 'week-all': S.ui.week = S.ui.week === 'all' ? thisWeek() : 'all'; animateBoard(); break;
      case 'add-task': addTask(sid, root); break;
      case 'toggle-task': {
        const t = S.tasks.find((x) => x.id === id);
        if (!t) break;
        if (t.doneAt) { t.doneAt = null; logEvent(t.stickerId, `Pendência reaberta: “${t.text}”`); refresh(); break; }
        b.closest('.task').classList.add('completing');
        setTimeout(() => {
          t.doneAt = now();
          const who = member(t.ownerId);
          logEvent(t.stickerId, `Pendência concluída${who ? ' por ' + who.name : ''}: “${t.text}”`);
          refresh();
        }, 420);
        break;
      }
      case 'del-task': S.tasks = S.tasks.filter((t) => t.id !== id); refresh(); break;
      case 'add-note': addNote(sid, root); break;
      case 'del-note': S.notes = S.notes.filter((n) => n.id !== id); refresh(); break;
      case 'speaker': S.ui.speaker = b.dataset.mid; refresh(); break;

      case 'new-project': keepTitle(); newDraft.projectId = b.dataset.prid; renderNewModal(); break;
      case 'new-resp': keepTitle(); newDraft.owners = toggleIn(newDraft.owners, b.dataset.mid); renderNewModal(); break;
      case 'new-week': keepTitle(); newDraft.week = stepWeek(newDraft.week, b.dataset.n); renderNewModal(); break;
      case 'new-col': keepTitle(); newDraft.column = b.dataset.col; renderNewModal(); break;
      case 'new-create': createFromDraft(); break;

      case 'meet-go': meetGo(+b.dataset.i); break;
      case 'meet-prev': meetGo(S.activeMeeting.idx - 1); break;
      case 'meet-next': meetGo(S.activeMeeting.idx + 1); break;
      case 'meet-end': endMeeting(); break;
      case 'meet-cancel':
        if (confirm('Descartar esta reunião? Pendências e registros já feitos continuam salvos nos cards.')) { S.activeMeeting = null; lastStageKey = ''; refresh(); }
        break;
      case 'summary-close': summaryId = null; refresh(); break;
      case 'view-meeting': summaryId = b.dataset.did; renderDaily(); break;
      case 'copy-meeting': { const rec = S.meetings.find((d) => d.id === b.dataset.did); if (rec) copyText(summaryText(meetingTitle(rec), rec.summary)); break; }
      case 'del-meeting':
        if (confirm('Excluir o registro desta reunião?')) { S.meetings = S.meetings.filter((d) => d.id !== b.dataset.did); refresh(); }
        break;
      case 'copy-week': { const k = b.dataset.week; copyText(summaryText(`Resumo semanal — ${weekLabel(k)} (${weekRange(k)})`, weekSummary(k))); break; }

      case 'open-folder': S.ui.folder = b.dataset.prid; folderAnim = true; refresh(); window.scrollTo({ top: 0 }); break;
      case 'close-folder': S.ui.folder = null; folderAnim = true; refresh(); break;
      case 'goto-folder': closeSheet(); S.ui.folder = b.dataset.prid; setView('projects'); break;
      case 'open-sticker': openSticker(b.dataset.id); break;
      case 'new-in-folder': newSticker(S.ui.folder !== '_none' ? S.ui.folder : undefined); break;

      case 'registry': openRegistry(); break;
      case 'export': {
        menu.classList.remove('open');
        const blob = new Blob([JSON.stringify(shared(), null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `pulse-backup-${thisWeek()}.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        toast('Backup exportado');
        break;
      }
      case 'import': menu.classList.remove('open'); $('#importFile').click(); break;
      case 'reset':
        menu.classList.remove('open');
        if (confirm('Excluir todos os cards, pendências, registros e o histórico? Pessoas e projetos serão mantidos. Esta ação não pode ser desfeita.')) {
          S.stickers = []; S.tasks = []; S.notes = []; S.meetings = []; S.activeMeeting = null;
          closeSheet(); summaryId = null; refresh(); toast('Dados excluídos');
        }
        break;
      case 'member-add':
        S.members.push({ id: uid(), name: '', color: MCOLORS[S.members.length % MCOLORS.length] });
        save(); openRegistry(); setTimeout(() => $$('[data-member]').pop()?.focus(), 30);
        break;
      case 'member-del': {
        if (S.members.length <= 1) { toast('É necessário manter pelo menos uma pessoa'); break; }
        const mid = b.dataset.mid;
        S.members = S.members.filter((m) => m.id !== mid);
        if (mid.startsWith('cfg-')) S.removed.push(mid);
        S.stickers.forEach((s) => { s.owners = s.owners.filter((o) => o !== mid); });
        S = normalize(S); save(); openRegistry();
        break;
      }
      case 'member-color': {
        const m = member(b.dataset.mid);
        m.color = MCOLORS[(MCOLORS.indexOf(m.color) + 1) % MCOLORS.length];
        save(); openRegistry();
        break;
      }
      case 'project-add':
        S.projects.push({ id: uid(), name: '', color: PCOLORS[S.projects.length % PCOLORS.length] });
        save(); openRegistry(); setTimeout(() => $$('[data-projname]').pop()?.focus(), 30);
        break;
      case 'project-del': {
        const pid = b.dataset.prid;
        const n = S.stickers.filter((s) => s.projectId === pid).length;
        if (S.projects.length <= 1) { toast('É necessário manter pelo menos um projeto'); break; }
        if (n && !confirm(`Este projeto possui ${plural(n, 'card', 'cards')}. Remover mesmo assim? Os cards ficarão como “Sem projeto”.`)) break;
        S.projects = S.projects.filter((p) => p.id !== pid);
        if (pid.startsWith('cfg-')) S.removed.push(pid);
        S = normalize(S); save(); openRegistry();
        break;
      }
      case 'project-color': {
        const p = project(b.dataset.prid);
        p.color = PCOLORS[(PCOLORS.indexOf(p.color) + 1) % PCOLORS.length];
        save(); openRegistry();
        break;
      }
      case 'modal-close': closeModal(); break;
    }
  });

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.filter) { S.ui[t.dataset.filter] = t.value; refresh(); }
    if (t.dataset.ui === 'owner') { S.ui.owner = t.value || null; save(); }
  });
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset.in) { const sid = t.closest('.work')?.dataset.sid; if (sid) drafts[sid + ':' + t.dataset.in] = t.value; return; }
    if (t.dataset.field) {
      const st = stk(t.dataset.sid);
      if (!st) return;
      st[t.dataset.field] = t.value;
      save();
      clearTimeout(boardT); boardT = setTimeout(() => { renderBoard(); if (view === 'projects') renderFolders(); }, 250);
      return;
    }
    if (t.dataset.member) {
      const m = member(t.dataset.member);
      if (m) { m.name = t.value; save(); t.parentNode.querySelector('.av').textContent = initials(t.value || '?'); }
    }
    if (t.dataset.projname) { const p = project(t.dataset.projname); if (p) { p.name = t.value; save(); } }
  });
  document.addEventListener('focusout', (e) => {
    const t = e.target;
    if (t.dataset.member) { const m = member(t.dataset.member); if (m && !m.name.trim()) { m.name = 'Sem nome'; t.value = m.name; save(); } }
    if (t.dataset.projname) { const p = project(t.dataset.projname); if (p && !p.name.trim()) { p.name = 'Sem nome'; t.value = p.name; save(); } }
    if (t.classList.contains('t-text') && t.isContentEditable) {
      t.contentEditable = 'false';
      const task = S.tasks.find((x) => x.id === t.dataset.id);
      const v = t.textContent.trim();
      if (task && v && v !== task.text) { task.text = v; refresh(); } else t.textContent = task ? task.text : '';
    }
  });
  document.addEventListener('dblclick', (e) => {
    const t = e.target.closest('.t-text');
    if (!t) return;
    t.contentEditable = 'true'; t.focus();
    const r = document.createRange(); r.selectNodeContents(t); r.collapse(false);
    const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
  });
  document.addEventListener('toggle', (e) => {
    if (e.target.classList?.contains('done-list')) S.ui.showDone = e.target.open;
    if (e.target.classList?.contains('hweek') && e.target.open) S.ui.histOpen = e.target.dataset.week;
  }, true);

  document.addEventListener('keydown', (e) => {
    const t = e.target;
    if (e.isComposing) return;
    if (t.classList?.contains('t-text') && t.isContentEditable) {
      if (e.key === 'Enter') { e.preventDefault(); t.blur(); }
      if (e.key === 'Escape') { const task = S.tasks.find((x) => x.id === t.dataset.id); t.textContent = task?.text || ''; t.blur(); }
      return;
    }
    if (e.key === 'Enter' && t.id === 'newTitle') { e.preventDefault(); createFromDraft(); return; }
    if (e.key === 'Enter' && !e.shiftKey && t.dataset?.in) {
      e.preventDefault();
      const root = t.closest('.work');
      if (t.dataset.in === 'task') addTask(root.dataset.sid, root); else addNote(root.dataset.sid, root);
      return;
    }
    if (e.key === 'Enter' && t.dataset?.field === 'title') { e.preventDefault(); $('[data-in="task"]', $('#sheet'))?.focus(); return; }
    if (e.key === 'Escape') {
      if ($('#modal').classList.contains('open')) { closeModal(); return; }
      if (isTyping()) { document.activeElement.blur(); return; }
      if (openId) { closeSheet(); return; }
      if (summaryId && !S.activeMeeting) { summaryId = null; refresh(); return; }
      if (view === 'projects' && S.ui.folder) { S.ui.folder = null; folderAnim = true; refresh(); return; }
      return;
    }
    if (isTyping() || $('#modal').classList.contains('open')) return;
    if (S.activeMeeting) {
      if (e.key === 'ArrowRight') { e.preventDefault(); meetGo(S.activeMeeting.idx + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); meetGo(S.activeMeeting.idx - 1); }
      return;
    }
    if ((e.key === 'n' || e.key === 'N') && !e.metaKey && !e.ctrlKey && !openId) { e.preventDefault(); newSticker(); }
    if (e.key === 'Enter' && (t.classList?.contains('card') || t.classList?.contains('vtl-item'))) openSticker(t.dataset.id);
  });

  $('#board').addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove, { passive: false });
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  $('#scrim').addEventListener('click', closeSheet);
  $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });
  $('#importFile').addEventListener('change', (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const data = JSON.parse(r.result);
        if (!Array.isArray(data.stickers)) throw new Error('formato');
        if (!confirm('Substituir todos os dados atuais pelos dados deste backup?')) return;
        adopt(data); closeSheet(); summaryId = null; refresh(); toast('Backup importado');
      } catch (err) { toast('Arquivo de backup inválido'); }
    };
    r.readAsText(f);
  });

  setInterval(() => {
    if (!S.activeMeeting) return;
    const t = $('#timer');
    if (t) { t.innerHTML = timerHTML(); t.classList.toggle('over', now() - S.activeMeeting.startedAt > MEET_SECS * 1000); }
  }, 1000);

  async function boot() {
    if (SERVER) {
      try {
        const st = await (await fetch('/api/state', { cache: 'no-store' })).json();
        rev = st.rev;
        if (st.data) adopt(st.data);
        else save();
      } catch (e) { setOffline(true); }
      setInterval(poll, 3000);
    }
    renderSidebar();
    renderTopbar();
    renderBoard();
    renderDaily();
    setTimeout(() => $('#board').classList.remove('intro'), 900);
    if (S.firstRun) {
      delete S.firstRun; save();
      setTimeout(() => toast('Cards de exemplo carregados. Para limpar: Dados e backup › Excluir cards e histórico.'), 700);
    }
  }
  boot();
})();
