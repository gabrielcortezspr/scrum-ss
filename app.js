/* ============ Varal · Semana ============
 * Stickers de trabalho pendurados em varais, organizados por semana do ano (Week 49, Week 50…).
 * Cada sticker: projeto (cadastrado), responsáveis (cadastrados) e semana.
 * Pessoas e projetos pré-prontos vêm do config.js. Dados ficam no navegador (localStorage).
 */
'use strict';
(() => {
  const KEY = 'varal.v2';
  const UIKEY = 'varal.ui';
  const CFG = window.VARAL_CONFIG || {};
  const MEET_SECS = Math.max(1, +CFG.minutosReuniao || 15) * 60;
  const COLUMNS = [
    { id: 'fila', name: 'Na fila', hint: 'ainda não começou' },
    { id: 'andamento', name: 'Em andamento', hint: 'mão na massa' },
    { id: 'travado', name: 'Travado', hint: 'esperando alguém ou algo' },
    { id: 'entregue', name: 'Entregue', hint: 'pronto, já era 🎉' },
  ];
  const COL_RANK = { andamento: 0, travado: 1, fila: 2, entregue: 3 };
  const PAPER_NAMES = { amarelo: '#fff2a8', rosa: '#ffd6cc', azul: '#d4ecff', verde: '#d9f2d0', lilas: '#e7dbff', lilás: '#e7dbff', laranja: '#ffe2b0', bege: '#f5f1e8' };
  const PAPERS = Object.values(PAPER_NAMES).filter((v, i, a) => a.indexOf(v) === i);
  const PERSON_NAMES = { azul: '#0a84ff', rosa: '#ff375f', verde: '#30b158', laranja: '#ff9f0a', roxo: '#bf5af2', ciano: '#40c8e0', marrom: '#ac8e68' };
  const MCOLORS = Object.values(PERSON_NAMES);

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
  const fmtShort = (ts) => new Date(ts).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '');
  const fmtTime = (ts) => new Date(ts).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const fmtWdTime = (ts) => new Date(ts).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '') + ' ' + fmtTime(ts);
  const relAge = (ts) => { const d = daysAgo(ts); return d <= 0 ? 'hoje' : d === 1 ? 'ontem' : `há ${d} dias`; };
  const plural = (n, s, p) => `${n} ${n === 1 ? s : p}`;
  const trunc = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);
  const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
  const tiltOf = (id) => (((hash(id) % 9) - 4) * 0.55).toFixed(2);
  const isTyping = () => { const a = document.activeElement; return a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || a.isContentEditable); };

  /* ---------- semanas ISO (Week 49 etc.) ---------- */
  function isoWeek(ts) {
    const d = new Date(ts); d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
    const y = d.getFullYear();
    const w1 = new Date(y, 0, 4);
    const w = 1 + Math.round(((d - w1) / 864e5 - 3 + ((w1.getDay() + 6) % 7)) / 7);
    return { y, w };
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
  const weekRange = (k) => `${fmtShort(weekStart(k))} – ${fmtShort(weekEnd(k))}`;
  const inWeek = (ts, k) => ts && ts >= weekStart(k) && ts <= weekEnd(k);

  /* ---------- estado ---------- */
  function emptyState() {
    return {
      members: [], projects: [], stickers: [], notes: [], tasks: [], meetings: [], removed: [],
      activeMeeting: null,
      ui: { speaker: null, owner: null, showDone: false, week: thisWeek(), fProject: '', fPerson: '' },
    };
  }
  const colorFrom = (v, names, fallback) => (v && (names[slug(v)] || names[v] || (/^#[0-9a-f]{3,8}$/i.test(v) ? v : null))) || fallback;
  function applyConfig(s) {
    (CFG.pessoas || []).forEach((p) => {
      const nome = (typeof p === 'string' ? p : p && p.nome || '').trim();
      if (!nome) return;
      const id = 'cfg-p-' + slug(nome);
      if (s.removed.includes(id) || s.members.some((m) => m.id === id)) return;
      s.members.push({ id, name: nome, color: colorFrom(p.cor, PERSON_NAMES, MCOLORS[s.members.length % MCOLORS.length]) });
    });
    (CFG.projetos || []).forEach((p) => {
      const nome = (typeof p === 'string' ? p : p && p.nome || '').trim();
      if (!nome) return;
      const id = 'cfg-pr-' + slug(nome);
      if (s.removed.includes(id) || s.projects.some((x) => x.id === id)) return;
      s.projects.push({ id, name: nome, color: colorFrom(p.cor, PAPER_NAMES, PAPERS[s.projects.length % PAPERS.length]) });
    });
    if (!s.members.length) s.members.push({ id: uid(), name: 'Eu', color: MCOLORS[0] });
    if (!s.projects.length) s.projects.push({ id: uid(), name: 'Geral', color: PAPERS[0] });
  }
  function seedExamples(s) {
    const wk = thisWeek(), prev = shiftWeek(wk, -1), t0 = now();
    const P = s.projects, M = s.members;
    const pr = (i) => P[i % P.length].id;
    const mb = (...is) => [...new Set(is.map((i) => M[i % M.length].id))];
    const mk = (title, pi, owners, column, week, order) => {
      const st = { id: uid(), title, desc: '', projectId: pr(pi), owners, column, week, order, createdAt: t0 - 2 * 864e5, doneAt: column === 'entregue' ? t0 - 864e5 : null, example: true };
      s.stickers.push(st); return st;
    };
    const a = mk('Exemplo: tela de login', 0, mb(0), 'andamento', wk, 0);
    mk('Exemplo: relatório de vendas', 1, mb(1, 2), 'andamento', wk, 1);
    const c = mk('Exemplo: integração com fornecedor', 2, mb(2), 'travado', prev, 0);
    mk('Exemplo: ajustar layout', 0, mb(1), 'fila', wk, 0);
    mk('Exemplo: treinamento', 3, mb(0, 1), 'entregue', wk, 0);
    s.tasks.push(
      { id: uid(), stickerId: a.id, text: 'Revisar validação de senha', ownerId: M[0].id, createdAt: t0 - 864e5, doneAt: null },
      { id: uid(), stickerId: c.id, text: 'Cobrar as credenciais', ownerId: M[M.length - 1].id, createdAt: t0 - 3 * 864e5, doneAt: null },
    );
    s.notes.push({ id: uid(), stickerId: a.id, kind: 'note', authorId: M[0].id, text: 'Layout aprovado, falta só a validação.', ts: t0 - 864e5 });
  }
  function normalize(s) {
    const e = emptyState();
    for (const k of ['members', 'projects', 'stickers', 'notes', 'tasks', 'meetings', 'removed']) if (!Array.isArray(s[k])) s[k] = e[k];
    s.ui = Object.assign(e.ui, s.ui || {});
    if (s.activeMeeting === undefined) s.activeMeeting = null;
    applyConfig(s);
    s.stickers.forEach((st) => { if (!Array.isArray(st.owners)) st.owners = []; if (!st.week) st.week = weekOf(st.createdAt || now()); });
    if (!s.members.some((m) => m.id === s.ui.speaker)) s.ui.speaker = s.members[0].id;
    if (s.ui.owner && !s.members.some((m) => m.id === s.ui.owner)) s.ui.owner = null;
    if (s.ui.fPerson && !s.members.some((m) => m.id === s.ui.fPerson)) s.ui.fPerson = '';
    if (s.ui.fProject && !s.projects.some((p) => p.id === s.ui.fProject)) s.ui.fProject = '';
    return s;
  }
  function load() {
    let s = null;
    try { const raw = localStorage.getItem(KEY); if (raw) s = JSON.parse(raw); } catch (e) { /* ignora */ }
    if (s) s = normalize(s);
    else { s = normalize(emptyState()); seedExamples(s); s.firstRun = true; }
    applyLocalUi(s);
    return s;
  }
  // Preferências de tela (semana escolhida, filtros, quem tá falando…) ficam em cada navegador.
  function applyLocalUi(s) {
    try { const u = JSON.parse(localStorage.getItem(UIKEY) || 'null'); if (u) Object.assign(s.ui, u); } catch (e) { /* ignora */ }
    s.ui.week = thisWeek();
    normalizeUi(s);
  }
  function normalizeUi(s) {
    if (!s.members.some((m) => m.id === s.ui.speaker)) s.ui.speaker = s.members[0].id;
    if (s.ui.owner && !s.members.some((m) => m.id === s.ui.owner)) s.ui.owner = null;
    if (s.ui.fPerson && !s.members.some((m) => m.id === s.ui.fPerson)) s.ui.fPerson = '';
    if (s.ui.fProject && !s.projects.some((p) => p.id === s.ui.fProject)) s.ui.fProject = '';
  }

  /* ---------- salvar: servidor Python (dados/varal.json) ou só o navegador ---------- */
  const SERVER = location.protocol === 'http:' || location.protocol === 'https:';
  let saveWarned = false;
  let rev = 0, pushT = null, pushing = false, dirty = false, offline = false;
  const shared = () => { const { ui, firstRun, ...rest } = S; return rest; };
  function save() {
    try {
      localStorage.setItem(UIKEY, JSON.stringify(S.ui));
      localStorage.setItem(KEY, JSON.stringify(S));
    } catch (e) { if (!SERVER && !saveWarned) { saveWarned = true; toast('Não deu pra salvar no navegador 😕 Exporte um backup.'); } }
    if (SERVER) { dirty = true; clearTimeout(pushT); pushT = setTimeout(push, 350); }
  }
  function setOffline(v) {
    if (v === offline) return;
    offline = v;
    document.body.classList.toggle('offline', v);
    toast(v ? 'Sem conexão com o servidor. Tentando de novo…' : 'Conectado de novo ✓');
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
  // Puxa o que outra pessoa mudou (se ninguém estiver no meio de uma edição aqui)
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
  const drafts = {};

  const stk = (id) => S.stickers.find((s) => s.id === id);
  const member = (id) => S.members.find((m) => m.id === id);
  const project = (id) => S.projects.find((p) => p.id === id);
  const projName = (id) => project(id)?.name || 'Sem projeto';
  const paperOf = (st) => project(st.projectId)?.color || '#eeeeee';
  const colName = (id) => (COLUMNS.find((c) => c.id === id) || {}).name || id;
  const openTasks = (sid) => S.tasks.filter((t) => t.stickerId === sid && !t.doneAt).sort((a, b) => a.createdAt - b.createdAt);
  const initials = (n) => { const p = String(n).trim().split(/\s+/); return ((p[0] || '?')[0] + (p[1] ? p[1][0] : (p[0] || '')[1] || '')).toUpperCase(); };
  const avatar = (m, cls = '') => (m ? `<span class="av ${cls}" style="--c:${m.color}" title="${esc(m.name)}">${esc(initials(m.name))}</span>` : '');
  const ownerNames = (st) => st.owners.map(member).filter(Boolean).map((m) => m.name);
  function logEvent(sid, text) { S.notes.push({ id: uid(), stickerId: sid, kind: 'event', authorId: null, text, ts: now() }); }

  // O que aparece no quadro na semana escolhida:
  // stickers da semana + os de semanas anteriores que ainda não foram entregues (vêm "arrastados").
  function visible(st) {
    if (S.ui.fProject && st.projectId !== S.ui.fProject) return false;
    if (S.ui.fPerson && !st.owners.includes(S.ui.fPerson)) return false;
    const wk = S.ui.week;
    if (wk === 'all') return true;
    if (st.column === 'entregue') return st.week === wk || inWeek(st.doneAt, wk);
    return st.week <= wk;
  }
  const stickersIn = (col) => S.stickers.filter((s) => s.column === col && visible(s)).sort((a, b) => a.order - b.order);

  /* ---------- toast / confete ---------- */
  let toastT;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600);
  }
  function confetti(x, y, n = 36) {
    const colors = ['#ff375f', '#0a84ff', '#30d158', '#ffd60a', '#bf5af2', '#ff9f0a'];
    for (let i = 0; i < n; i++) {
      const c = document.createElement('div');
      c.className = 'confetti';
      c.style.left = x + 'px'; c.style.top = y + 'px';
      c.style.background = colors[i % colors.length];
      c.style.setProperty('--dx', (Math.random() - 0.5) * 360 + 'px');
      c.style.setProperty('--up', -(80 + Math.random() * 120) + 'px');
      c.style.setProperty('--fall', 120 + Math.random() * 220 + 'px');
      c.style.setProperty('--r', (Math.random() - 0.5) * 900 + 'deg');
      c.style.animationDelay = Math.random() * 80 + 'ms';
      document.body.appendChild(c);
      setTimeout(() => c.remove(), 1600);
    }
  }

  /* ---------- barra de semana e filtros ---------- */
  function renderFilterbar() {
    const el = $('#filterbar');
    const wk = S.ui.week;
    const all = wk === 'all';
    const cur = thisWeek();
    el.classList.toggle('hidden', view !== 'board');
    el.innerHTML = `
      <div class="weeknav glass">
        <button class="icon-btn" data-act="week-shift" data-n="-1" aria-label="Semana anterior" ${all ? 'disabled' : ''}>‹</button>
        <div class="wk-label"><b>${all ? 'Todas as semanas' : weekLabel(wk)}</b><span>${all ? 'tudo que existe' : weekRange(wk) + (wk === cur ? ' · semana atual' : '')}</span></div>
        <button class="icon-btn" data-act="week-shift" data-n="1" aria-label="Próxima semana" ${all ? 'disabled' : ''}>›</button>
        ${wk !== cur ? '<button class="btn small" data-act="week-now">Semana atual</button>' : ''}
        <button class="btn small ${all ? 'on' : ''}" data-act="week-all">Todas</button>
      </div>
      <div class="filters glass">
        <label>Projeto <select data-filter="fProject"><option value="">Todos</option>${S.projects.map((p) => `<option value="${p.id}" ${S.ui.fProject === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
        <label>Pessoa <select data-filter="fPerson"><option value="">Todas</option>${S.members.map((m) => `<option value="${m.id}" ${S.ui.fPerson === m.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select></label>
      </div>`;
  }

  /* ---------- quadro (varais) ---------- */
  function cardHTML(st, i) {
    const open = openTasks(st.id);
    const last = S.notes.filter((n) => n.stickerId === st.id && n.kind === 'note').sort((a, b) => b.ts - a.ts)[0];
    const owners = st.owners.map(member).filter(Boolean);
    const carried = S.ui.week !== 'all' && st.week < S.ui.week && st.column !== 'entregue';
    const chip = open.length ? `<span class="chip warn">${plural(open.length, 'pendência', 'pendências')}</span>` : '';
    return `<article class="card" data-id="${st.id}" style="--paper:${paperOf(st)};--tilt:${tiltOf(st.id)}deg;--n:${i}" tabindex="0" aria-label="${esc(st.title)}">
      <div class="pin"></div>
      <div class="stamp ${carried ? 'old' : ''}" title="${weekLabel(st.week)}">${weekShort(st.week)}</div>
      <div class="card-body">
        <div class="proj-label">${esc(projName(st.projectId))}</div>
        <h3>${esc(st.title || 'Sem título')}</h3>
        <div class="owners-line">${owners.length ? owners.map((m) => `<span class="owner-tag">${avatar(m, 'sm')}${esc(m.name)}</span>`).join('') : '<span class="no-owner">sem responsável</span>'}</div>
        ${last ? `<p class="last"><b>${esc(member(last.authorId)?.name || 'Alguém')}:</b> ${esc(trunc(last.text, 120))}</p>` : ''}
        ${chip || carried ? `<footer>${chip}${carried ? `<span class="carry">↪ vem da ${weekShort(st.week)}</span>` : ''}</footer>` : ''}
      </div>
    </article>`;
  }

  function renderBoard() {
    renderFilterbar();
    const el = $('#board');
    const scrolls = $$('.line-scroll', el).map((s) => s.scrollLeft);
    let n = 0;
    el.innerHTML = COLUMNS.map((c) => {
      const ss = stickersIn(c.id);
      return `<section class="line" data-col="${c.id}">
        <header class="line-head"><h2>${c.name}</h2><span class="count">${ss.length}</span><span class="hint">${c.hint}</span></header>
        <div class="line-scroll"><div class="line-track">
          <svg class="rope" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
            <path class="rope-base" d="M0,8 Q50,56 100,8"/><path class="rope-twist" d="M0,8 Q50,56 100,8"/>
          </svg>
          ${ss.map((st) => cardHTML(st, n++)).join('')}
          ${ss.length ? '' : '<div class="empty">pendura um sticker aqui</div>'}
        </div></div>
      </section>`;
    }).join('');
    $$('.line-scroll', el).forEach((s, i) => { s.scrollLeft = scrolls[i] || 0; });
    $$('.line-track', el).forEach(layoutSag);
  }

  // Os cards acompanham a curva da corda (barriga do varal)
  function layoutSag(track) {
    const W = track.offsetWidth;
    if (!W) return;
    track.querySelectorAll(':scope > .card, :scope > .placeholder').forEach((el) => {
      const t = Math.min(1, Math.max(0, (el.offsetLeft + el.offsetWidth / 2) / W));
      el.style.marginTop = (8 + 96 * t * (1 - t) + 14).toFixed(1) + 'px';
    });
  }

  /* ---------- arrastar com física de pêndulo ---------- */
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
    d.w = card.offsetWidth; d.h = card.offsetHeight;
    d.ox = Math.min(d.w, Math.max(0, d.sx - r.left));
    d.oy = Math.min(d.h, Math.max(0, d.sy - r.top));
    const ph = document.createElement('div');
    ph.className = 'placeholder';
    ph.style.width = d.w + 'px'; ph.style.height = d.h + 'px';
    card.parentNode.insertBefore(ph, card);
    d.ph = ph;
    document.body.appendChild(card);
    card.classList.remove('landed');
    card.classList.add('dragging');
    card.style.width = d.w + 'px';
    card.style.left = (d.px - d.ox) + 'px';
    card.style.top = (d.py - d.oy) + 'px';
    card.style.transformOrigin = `${d.ox}px ${d.oy}px`;
    d.ang = parseFloat(tiltOf(d.id)); d.av = 0; d.vx = 0; d.lastX = d.px;
    document.body.classList.add('is-dragging');
    d.raf = requestAnimationFrame(tick);
  }
  function tick() {
    const d = drag;
    if (!d || !d.started) return;
    const dx = d.px - d.lastX; d.lastX = d.px;
    d.vx = d.vx * 0.72 + dx * 0.28;
    const target = Math.max(-30, Math.min(30, d.vx * 1.5));
    d.av += (target - d.ang) * 0.16;
    d.av *= 0.8;
    d.ang += d.av;
    d.card.style.left = (d.px - d.ox) + 'px';
    d.card.style.top = (d.py - d.oy) + 'px';
    d.card.style.transform = `rotate(${d.ang.toFixed(2)}deg) scale(1.05)`;
    updateDropTarget();
    autoScroll();
    d.raf = requestAnimationFrame(tick);
  }
  function updateDropTarget() {
    const d = drag;
    const lines = $$('#board .line');
    let best = null, bd = Infinity;
    for (const l of lines) {
      const r = l.getBoundingClientRect();
      const dist = d.py < r.top ? r.top - d.py : d.py > r.bottom ? d.py - r.bottom : 0;
      if (dist < bd) { bd = dist; best = l; }
    }
    if (!best) return;
    lines.forEach((l) => l.classList.toggle('hover', l === best));
    d.line = best;
    const track = $('.line-track', best);
    let before = null;
    for (const c of track.querySelectorAll(':scope > .card')) {
      const r = c.getBoundingClientRect();
      if (d.px < r.left + r.width / 2) { before = c; break; }
    }
    const ph = d.ph;
    const same = ph.parentNode === track && (before ? ph.nextElementSibling === before : track.lastElementChild === ph);
    if (!same) {
      const old = ph.parentNode;
      track.insertBefore(ph, before);
      if (old && old !== track) layoutSag(old);
      layoutSag(track);
    }
  }
  function autoScroll() {
    const d = drag;
    if (!d.line) return;
    const sc = $('.line-scroll', d.line);
    const r = sc.getBoundingClientRect();
    if (d.px < r.left + 70) sc.scrollLeft -= 14;
    else if (d.px > r.right - 70) sc.scrollLeft += 14;
  }
  function moveTo(st, col) {
    if (st.column === col) return false;
    st.column = col;
    st.doneAt = col === 'entregue' ? now() : null;
    logEvent(st.id, `Movido para “${colName(col)}”`);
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
    card.style.transition = 'left .34s cubic-bezier(.2,.9,.3,1.15), top .34s cubic-bezier(.2,.9,.3,1.15), transform .34s';
    card.style.left = pr.left + 'px';
    card.style.top = pr.top + 'px';
    card.style.transform = `rotate(${tiltOf(d.id)}deg) scale(1)`;

    const col = ph.closest('.line').dataset.col;
    const order = [...ph.parentNode.children].filter((x) => x.matches('.card, .placeholder')).map((x) => (x === ph ? d.id : x.dataset.id));
    const st = stk(d.id);
    order.forEach((id, i) => { const q = stk(id); if (q) q.order = i; });
    const moved = moveTo(st, col);
    save();

    setTimeout(() => {
      document.body.classList.remove('is-dragging');
      card.remove();
      renderBoard();
      const c = $(`#board .card[data-id="${d.id}"]`);
      if (c) {
        c.classList.add('landed');
        c.addEventListener('animationend', () => c.classList.remove('landed'), { once: true });
      }
      const rope = $(`#board .line[data-col="${col}"] .rope`);
      if (rope) rope.classList.add('pluck');
      if (moved && col === 'entregue' && c) { const r = c.getBoundingClientRect(); confetti(r.left + r.width / 2, r.top + 30); }
      if (openId) renderSheet();
    }, 340);
  }

  /* ---------- seletores (pessoas / projetos / semana) ---------- */
  function memberPicker(kind, selected, opts = {}) {
    const lbl = opts.label ?? (kind === 'owner' ? 'quem fica com essa?' : 'quem tá falando?');
    const multi = Array.isArray(selected);
    const isOn = (id) => (multi ? selected.includes(id) : selected === id);
    return `<div class="picker" role="group" aria-label="${esc(lbl)}">${lbl ? `<span class="lbl">${esc(lbl)}</span>` : ''}
      ${S.members.map((m) => `<button type="button" class="pick ${isOn(m.id) ? 'on' : ''}" data-act="${kind}" data-mid="${m.id}" aria-pressed="${isOn(m.id)}">${avatar(m, 'sm')}${esc(m.name)}</button>`).join('')}
      ${opts.none ? `<button type="button" class="pick none ${!selected ? 'on' : ''}" data-act="${kind}" data-mid="">ninguém</button>` : ''}
    </div>`;
  }
  function projectPicker(kind, selected) {
    return `<div class="picker" role="group" aria-label="Projeto">
      ${S.projects.map((p) => `<button type="button" class="pick proj ${selected === p.id ? 'on' : ''}" style="--paper:${p.color}" data-act="${kind}" data-prid="${p.id}"><i></i>${esc(p.name)}</button>`).join('')}
    </div>`;
  }
  function weekStepper(kind, wk) {
    return `<div class="stepper">
      <button type="button" class="icon-btn" data-act="${kind}" data-n="-1" aria-label="Semana anterior">‹</button>
      <div class="wk-label"><b>${weekLabel(wk)}</b><span>${weekRange(wk)}</span></div>
      <button type="button" class="icon-btn" data-act="${kind}" data-n="1" aria-label="Próxima semana">›</button>
      ${wk !== thisWeek() ? `<button type="button" class="btn small" data-act="${kind}" data-n="now">Semana atual</button>` : ''}
    </div>`;
  }

  /* ---------- área de trabalho: pendências + conversas ---------- */
  function taskLi(t) {
    const m = member(t.ownerId);
    return `<li class="task ${t.doneAt ? 'done' : ''}" data-id="${t.id}">
      <button class="check" data-act="toggle-task" data-id="${t.id}" aria-label="${t.doneAt ? 'Reabrir' : 'Marcar como feita'}"></button>
      <span class="t-text" data-id="${t.id}" title="Duplo clique pra editar">${esc(t.text)}</span>
      ${avatar(m, 'sm')}
      <span class="t-age">${t.doneAt ? 'feita ' + relAge(t.doneAt) : relAge(t.createdAt)}</span>
      <button class="x" data-act="del-task" data-id="${t.id}" title="Apagar de vez" aria-label="Apagar">✕</button>
    </li>`;
  }
  function timelineHTML(list) {
    if (!list.length) return '<p class="none">Ainda nada anotado. O que rolou?</p>';
    const groups = [];
    let cur = null;
    for (const n of list) {
      const k = weekOf(n.ts);
      if (!cur || cur.k !== k) { cur = { k, items: [] }; groups.push(cur); }
      cur.items.push(n);
    }
    return groups.map((g) => `<div class="tl-day"><div class="tl-date">${weekLabel(g.k)} <small>${weekRange(g.k)}</small></div>
      ${g.items.map((n) => (n.kind === 'event'
        ? `<div class="tl-event"><span>${esc(n.text)}</span><time>${fmtWdTime(n.ts)}</time></div>`
        : `<div class="tl-note">${avatar(member(n.authorId)) || '<span class="av" style="--c:#999">?</span>'}
            <div class="bubble"><div class="meta"><b>${esc(member(n.authorId)?.name || 'Alguém')}</b><time>${fmtWdTime(n.ts)}</time>
            <button class="x" data-act="del-note" data-id="${n.id}" title="Apagar anotação" aria-label="Apagar">✕</button></div>
            <p>${esc(n.text).replace(/\n/g, '<br>')}</p></div></div>`)).join('')}
    </div>`).join('');
  }
  function workHTML(st) {
    const open = openTasks(st.id);
    const done = S.tasks.filter((t) => t.stickerId === st.id && t.doneAt).sort((a, b) => b.doneAt - a.doneAt);
    const notes = S.notes.filter((n) => n.stickerId === st.id).sort((a, b) => b.ts - a.ts);
    const dv = (k) => esc(drafts[st.id + ':' + k] || '');
    return `<div class="work" data-sid="${st.id}">
      <section class="block">
        <div class="block-head"><h4>Pendências</h4><span>${open.length ? plural(open.length, 'aberta', 'abertas') : ''}</span></div>
        <div class="composer">
          <input data-in="task" placeholder="Nova pendência… (Enter)" value="${dv('task')}" autocomplete="off">
          <button class="add-btn" data-act="add-task">Adicionar</button>
          ${memberPicker('owner', S.ui.owner, { none: true })}
        </div>
        <ul class="tasks">${open.map(taskLi).join('') || '<li class="none">Nada pendente. Lindo! ✨</li>'}</ul>
        ${done.length ? `<details class="done-list" ${S.ui.showDone ? 'open' : ''}><summary>Feitas (${done.length})</summary><ul class="tasks">${done.map(taskLi).join('')}</ul></details>` : ''}
      </section>
      <section class="block">
        <div class="block-head"><h4>O que a gente falou</h4></div>
        <div class="composer">
          ${memberPicker('speaker', S.ui.speaker)}
          <textarea data-in="note" rows="2" placeholder="Anota o que foi dito… (Enter salva · Shift+Enter pula linha)">${dv('note')}</textarea>
        </div>
        <div class="timeline">${timelineHTML(notes)}</div>
      </section>
    </div>`;
  }
  function statusSeg(st) {
    return `<div class="seg" role="group" aria-label="Status">${COLUMNS.map((c) => `<button class="${st.column === c.id ? 'on' : ''}" data-act="set-col" data-sid="${st.id}" data-col="${c.id}">${c.name}</button>`).join('')}</div>`;
  }

  /* ---------- sheet do sticker ---------- */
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
    sh.style.setProperty('--paper', paperOf(st));
    sh.innerHTML = `
      <div class="sheet-top">
        <div class="sheet-paper"><div class="pin"></div><div class="stamp">${weekShort(st.week)}</div>
          <div class="proj-label">${esc(projName(st.projectId))}</div>
          <input class="title-in" data-field="title" data-sid="${st.id}" value="${esc(st.title)}" placeholder="O que é esse sticker?" autocomplete="off">
          <textarea class="desc-in" data-field="desc" data-sid="${st.id}" rows="1" placeholder="Detalhes (opcional)">${esc(st.desc || '')}</textarea>
        </div>
        <button class="icon-btn" data-act="close-sheet" aria-label="Fechar" title="Fechar (Esc)">✕</button>
      </div>
      <div class="fields">
        <div class="field"><span class="f-lbl">Projeto</span>${projectPicker('set-project', st.projectId)}</div>
        <div class="field"><span class="f-lbl">Responsáveis</span>${memberPicker('toggle-resp', st.owners, { label: '' })}</div>
        <div class="field"><span class="f-lbl">Semana</span>${weekStepper('sticker-week', st.week)}</div>
        <div class="field"><span class="f-lbl">Status</span>${statusSeg(st)}</div>
      </div>
      ${workHTML(st)}
      <div class="sheet-foot"><span class="muted">Criado ${relAge(st.createdAt)}</span>
        <span><button class="btn ghost" data-act="goto-folder" data-prid="${st.projectId}">📁 Abrir pasta do projeto</button>
        <button class="btn danger-ghost" data-act="del-sticker" data-sid="${st.id}">Apagar sticker</button></span></div>`;
    sh.scrollTop = scroll;
    restoreFocus(sh, f);
  }

  /* ---------- novo sticker ---------- */
  function newSticker(presetProject) {
    const wk = S.ui.week === 'all' ? thisWeek() : S.ui.week;
    newDraft = {
      title: '',
      projectId: presetProject || S.ui.fProject || S.ui.lastProject || S.projects[0]?.id || '',
      owners: S.ui.fPerson ? [S.ui.fPerson] : [],
      week: wk,
      column: 'andamento',
    };
    if (!project(newDraft.projectId)) newDraft.projectId = S.projects[0]?.id || '';
    renderNewModal(true);
  }
  function renderNewModal(focus) {
    const d = newDraft;
    const m = $('#modal');
    m.innerHTML = `<div class="modal-card wide" role="dialog" aria-label="Novo sticker">
      <div class="new-paper" style="--paper:${project(d.projectId)?.color || '#eee'}"><div class="pin"></div><div class="stamp">${weekShort(d.week)}</div>
        <div class="proj-label">${esc(projName(d.projectId))}</div>
        <input class="title-in" id="newTitle" value="${esc(d.title)}" placeholder="O que vai ser feito?" autocomplete="off">
      </div>
      <div class="fields">
        <div class="field"><span class="f-lbl">Projeto</span>${projectPicker('new-project', d.projectId)}</div>
        <div class="field"><span class="f-lbl">Responsáveis</span>${memberPicker('new-resp', d.owners, { label: '' })}</div>
        <div class="field"><span class="f-lbl">Semana</span>${weekStepper('new-week', d.week)}</div>
        <div class="field"><span class="f-lbl">Varal</span><div class="seg">${COLUMNS.map((c) => `<button type="button" class="${d.column === c.id ? 'on' : ''}" data-act="new-col" data-col="${c.id}">${c.name}</button>`).join('')}</div></div>
      </div>
      <div class="modal-actions"><button class="btn" data-act="modal-close">Cancelar</button><button class="btn primary" data-act="new-create">Pendurar no varal</button></div>
    </div>`;
    m.classList.add('open');
    const inp = $('#newTitle');
    if (focus) setTimeout(() => inp.focus(), 60);
    else { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  }
  function createFromDraft() {
    const d = newDraft;
    d.title = $('#newTitle').value.trim();
    if (!d.title) { toast('Dá um nome pro sticker'); $('#newTitle').focus(); return; }
    if (!d.projectId) { toast('Escolhe um projeto'); return; }
    const st = {
      id: uid(), title: d.title, desc: '', projectId: d.projectId, owners: d.owners, week: d.week, column: d.column,
      order: S.stickers.filter((x) => x.column === d.column).length, createdAt: now(), doneAt: d.column === 'entregue' ? now() : null,
    };
    S.stickers.push(st);
    S.ui.lastProject = d.projectId;
    logEvent(st.id, 'Sticker criado');
    newDraft = null;
    $('#modal').classList.remove('open');
    if (view === 'history') setView('board');
    if (S.ui.week !== 'all' && st.week > S.ui.week) S.ui.week = st.week;
    refresh();
    const c = $(`#board .card[data-id="${st.id}"]`);
    if (c) {
      c.closest('.line-scroll').scrollLeft = c.offsetLeft - 60;
      c.classList.add('landed');
      c.addEventListener('animationend', () => c.classList.remove('landed'), { once: true });
    }
    if (!st.owners.length) toast('Pendurado! Ninguém ficou responsável ainda 👀');
    else toast('Pendurado no varal 🧺');
  }

  /* ---------- reunião rápida ---------- */
  function startMeeting() {
    if (S.activeMeeting) { renderDaily(); return; }
    const order = S.stickers.filter((s) => visible(s) && s.column !== 'entregue')
      .sort((a, b) => projName(a.projectId).localeCompare(projName(b.projectId)) || COL_RANK[a.column] - COL_RANK[b.column] || a.order - b.order)
      .map((s) => s.id);
    if (!order.length) { toast('Nenhum sticker em aberto nesse filtro 🙂'); return; }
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
    const C = 2 * Math.PI * 20;
    const frac = Math.min(1, el / MEET_SECS);
    const s = Math.abs(Math.floor(rem));
    const txt = `${over ? '+' : ''}${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    return `<svg viewBox="0 0 48 48" class="ring ${over ? 'over' : rem < 120 ? 'warn' : ''}"><circle cx="24" cy="24" r="20" class="trk"/><circle cx="24" cy="24" r="20" class="prog" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="${(C * (1 - frac)).toFixed(2)}"/></svg>
      <div class="t-txt"><b>${txt}</b><span>${over ? `passou dos ${MEET_SECS / 60} min` : 'restantes'}</span></div>`;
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
    el.classList.remove('hidden');
    el.innerHTML = `
      <div class="daily-top">
        <div class="timer" id="timer">${timerHTML()}</div>
        <div class="daily-title"><div class="eyebrow">Reunião · ${weekLabel(weekOf(d.startedAt))} · ${fmtDay(d.startedAt)}</div><h2>${d.idx + 1} de ${d.order.length}</h2></div>
        <div class="dots">${d.order.map((id, i) => `<button class="dot ${i === d.idx ? 'on' : i < d.idx ? 'past' : ''}" data-act="meet-go" data-i="${i}" title="${esc(stk(id).title)}"></button>`).join('')}</div>
        <div class="spacer"></div>
        <button class="btn ghost" data-act="meet-cancel">Descartar</button>
        <button class="btn primary" data-act="meet-end">Encerrar reunião</button>
      </div>
      <div class="daily-body">
        <nav class="queue" aria-label="Stickers da reunião">${d.order.map((id, i) => {
          const q = stk(id); const n = openTasks(id).length;
          const head = q.projectId !== lastProj ? `<div class="q-proj">${esc(projName(q.projectId))}</div>` : '';
          lastProj = q.projectId;
          return `${head}<button class="q-item ${i === d.idx ? 'on' : i < d.idx ? 'past' : ''}" style="--paper:${paperOf(q)}" data-act="meet-go" data-i="${i}"><b>${esc(q.title)}</b><small>${esc(ownerNames(q).join(', ') || 'sem responsável')}${n ? ' · ' + plural(n, 'pendência', 'pendências') : ''}</small></button>`;
        }).join('')}</nav>
        <section class="stage">
          <div class="stage-card ${anim}" style="--paper:${paperOf(st)}">
            <div class="pin"></div><div class="stamp">${weekShort(st.week)}</div>
            <div class="stage-head">
              <div><div class="proj-label">${esc(projName(st.projectId))}</div><h1>${esc(st.title)}</h1></div>
              ${statusSeg(st)}
              ${st.desc ? `<p class="desc">${esc(st.desc)}</p>` : ''}
            </div>
            <div class="field resp-field"><span class="f-lbl">Responsáveis</span>${memberPicker('toggle-resp', st.owners, { label: '' })}</div>
            ${workHTML(st)}
          </div>
          <div class="stage-nav">
            <button class="btn" data-act="meet-prev" ${d.idx === 0 ? 'disabled' : ''}>← Anterior</button>
            <span class="kbd-hint"><kbd>←</kbd> <kbd>→</kbd> pra navegar</span>
            <button class="btn primary" data-act="${last ? 'meet-end' : 'meet-next'}">${last ? 'Finalizar e ver resumo ✓' : 'Próximo →'}</button>
          </div>
        </section>
      </div>`;
    el.querySelector('.stage-card').dataset.sid = st.id;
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
    confetti(innerWidth / 2, 110, 60);
  }

  /* ---------- resumo (reunião ou semana) ---------- */
  function buildSummary(from, to, baseIds) {
    const inWin = (ts) => ts && ts >= from && ts <= to;
    const ids = [...baseIds];
    const touch = (sid) => { if (!ids.includes(sid)) ids.push(sid); };
    S.notes.forEach((n) => inWin(n.ts) && n.text !== 'Sticker criado' && touch(n.stickerId));
    S.tasks.forEach((t) => (inWin(t.createdAt) || inWin(t.doneAt)) && touch(t.stickerId));
    S.stickers.forEach((s) => inWin(s.doneAt) && touch(s.id));
    const who = (id) => member(id)?.name || 'Alguém';
    const items = ids.map(stk).filter(Boolean).map((s) => ({
      id: s.id, title: s.title, projectId: s.projectId, project: projName(s.projectId), color: paperOf(s), column: s.column, week: s.week,
      owners: ownerNames(s), ownerIds: [...s.owners],
      delivered: inWin(s.doneAt),
      notes: S.notes.filter((n) => n.stickerId === s.id && n.kind === 'note' && inWin(n.ts)).sort((a, b) => a.ts - b.ts).map((n) => ({ who: who(n.authorId), text: n.text })),
      moves: S.notes.filter((n) => n.stickerId === s.id && n.kind === 'event' && n.text.startsWith('Movido') && inWin(n.ts)).map((n) => n.text),
      done: S.tasks.filter((t) => t.stickerId === s.id && inWin(t.doneAt)).map((t) => ({ text: t.text, who: t.ownerId ? who(t.ownerId) : '' })),
      created: S.tasks.filter((t) => t.stickerId === s.id && inWin(t.createdAt) && !t.doneAt).map((t) => ({ text: t.text, who: t.ownerId ? who(t.ownerId) : '' })),
      open: openTasks(s.id).length,
    }));
    const groups = [];
    items.sort((a, b) => a.project.localeCompare(b.project) || COL_RANK[a.column] - COL_RANK[b.column]).forEach((it) => {
      let g = groups.find((x) => x.projectId === it.projectId);
      if (!g) { g = { projectId: it.projectId, name: it.project, color: it.color, items: [] }; groups.push(g); }
      g.items.push(it);
    });
    // Responsáveis: cada pessoa com os stickers que são dela
    const owners = [];
    S.members.forEach((m) => {
      const mine = items.filter((it) => it.ownerIds.includes(m.id));
      if (mine.length) owners.push({ who: m.name, color: m.color, items: mine.map((it) => ({ title: it.title, project: it.project, column: it.column })) });
    });
    const orphan = items.filter((it) => !it.ownerIds.length);
    if (orphan.length) owners.push({ who: 'Sem responsável', color: '#8e8e93', items: orphan.map((it) => ({ title: it.title, project: it.project, column: it.column })) });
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
  const stat = (n, l) => `<div class="stat"><b>${n}</b><span>${l}</span></div>`;
  const colTag = (c) => `<span class="tag col-${c}">${colName(c)}</span>`;
  function summaryHTML(s) {
    return `
      <div class="stats">${stat(s.totals.stickers, 'stickers')}${stat(s.totals.delivered, 'entregues')}${stat(s.totals.done, 'pendências resolvidas')}${stat(s.totals.notes, 'anotações')}</div>
      ${s.groups.length ? '' : '<p class="muted">Nada aconteceu aqui ainda.</p>'}
      ${s.groups.map((g) => `<div class="sum-group">
        <h3 class="sum-gtitle"><i style="--paper:${g.color}"></i>${esc(g.name)} <span class="muted">· ${plural(g.items.length, 'sticker', 'stickers')}</span></h3>
        <div class="sum-projects">${g.items.map((it) => {
          const quiet = !it.notes.length && !it.done.length && !it.created.length && !it.moves.length;
          return `<div class="sum-proj" style="--paper:${it.color};--tilt:${(tiltOf(it.id) * 0.6).toFixed(2)}deg">
            <div class="stamp">${weekShort(it.week)}</div>
            <div class="sum-proj-head"><h4>${esc(it.title)}</h4></div>
            <div class="sum-meta">${colTag(it.column)}<span class="sum-owners">👤 ${esc(it.owners.join(', ') || 'sem responsável')}</span></div>
            ${it.moves.length ? `<p class="sum-move">${it.moves.map(esc).join(' · ')}</p>` : ''}
            ${it.notes.length ? `<ul>${it.notes.map((n) => `<li><b>${esc(n.who)}:</b> ${esc(n.text)}</li>`).join('')}</ul>` : ''}
            ${it.done.length ? `<ul class="sum-done">${it.done.map((t) => `<li>✓ ${esc(t.text)}</li>`).join('')}</ul>` : ''}
            ${it.created.length ? `<ul class="sum-new">${it.created.map((t) => `<li>＋ ${esc(t.text)}${t.who ? ` <small>(${esc(t.who)})</small>` : ''}</li>`).join('')}</ul>` : ''}
            ${quiet ? '<p class="quiet">Sem novidades.</p>' : ''}
          </div>`; }).join('')}</div></div>`).join('')}
      ${s.owners.length ? `<div class="owners"><h3>Responsáveis</h3><div class="owner-grid">${s.owners.map((o) => `
        <div class="owner"><div class="owner-head"><span class="av sm" style="--c:${o.color}">${esc(initials(o.who))}</span>${esc(o.who)} <span class="muted">· ${o.items.length}</span></div>
        <ul>${o.items.map((i) => `<li>${esc(i.title)} <small>— ${esc(i.project)} · ${colName(i.column)}</small></li>`).join('')}</ul></div>`).join('')}</div></div>` : ''}`;
  }
  function summaryText(title, s) {
    const L = [title, `🧺 ${s.totals.stickers} stickers · ✅ ${s.totals.delivered} entregues · ✔️ ${s.totals.done} pendências resolvidas · 📝 ${s.totals.notes} anotações`, ''];
    for (const g of s.groups) {
      L.push(`*${g.name}*`);
      for (const it of g.items) {
        L.push(`  ▸ ${it.title} — ${colName(it.column)} — ${it.owners.join(', ') || 'sem responsável'} (${weekShort(it.week)})`);
        it.moves.forEach((m) => L.push(`      ↪ ${m}`));
        it.notes.forEach((n) => L.push(`      • ${n.who}: ${n.text.replace(/\n/g, ' ')}`));
        it.done.forEach((t) => L.push(`      ✅ ${t.text}`));
        it.created.forEach((t) => L.push(`      🆕 ${t.text}${t.who ? ` (${t.who})` : ''}`));
      }
      L.push('');
    }
    if (s.owners.length) {
      L.push('*Responsáveis*');
      s.owners.forEach((o) => L.push(`  ${o.who}: ${o.items.map((i) => `${i.title} (${colName(i.column)})`).join('; ')}`));
    }
    return L.join('\n').trim();
  }
  async function copyText(txt) {
    try { await navigator.clipboard.writeText(txt); toast('Resumo copiado! Cola no chat 📋'); }
    catch (e) {
      const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast('Resumo copiado! 📋'); } catch (e2) { toast('Não consegui copiar 😕'); }
      ta.remove();
    }
  }
  function meetingTitle(rec) {
    const mins = Math.max(1, Math.round((rec.endedAt - rec.startedAt) / 60000));
    return `*Reunião — ${weekLabel(rec.week)} · ${fmtDay(rec.startedAt)}* (${mins} min)`;
  }
  function renderSummaryScreen() {
    const el = $('#daily');
    const rec = S.meetings.find((d) => d.id === summaryId);
    if (!rec) { summaryId = null; renderDaily(); return; }
    const mins = Math.max(1, Math.round((rec.endedAt - rec.startedAt) / 60000));
    el.classList.remove('hidden');
    el.innerHTML = `
      <div class="daily-top"><div class="daily-title"><div class="eyebrow">Reunião encerrada · ${mins} min ${mins <= MEET_SECS / 60 ? '⚡️ no tempo!' : ''}</div></div>
        <div class="spacer"></div><button class="btn" data-act="copy-meeting" data-did="${rec.id}">📋 Copiar resumo</button>
        <button class="btn primary" data-act="summary-close">Fechar</button></div>
      <div class="summary-wrap"><div class="summary-inner">
        <h1>Resumo da reunião</h1>
        <p class="muted">${weekLabel(rec.week)} · ${fmtDay(rec.startedAt)}. Fica salvo no Histórico, dentro da semana.</p>
        ${summaryHTML(rec.summary)}
      </div></div>`;
  }

  /* ---------- histórico por semana ---------- */
  function weeksWithActivity() {
    const set = new Set([thisWeek()]);
    S.stickers.forEach((s) => { set.add(s.week); if (s.doneAt) set.add(weekOf(s.doneAt)); });
    S.notes.forEach((n) => set.add(weekOf(n.ts)));
    S.tasks.forEach((t) => { set.add(weekOf(t.createdAt)); if (t.doneAt) set.add(weekOf(t.doneAt)); });
    S.meetings.forEach((m) => set.add(m.week));
    return [...set].filter((k) => k <= thisWeek()).sort().reverse();
  }
  function weekSummary(k) {
    return buildSummary(weekStart(k), weekEnd(k), S.stickers.filter((s) => s.week === k).map((s) => s.id));
  }
  function renderHistory() {
    const el = $('#history');
    const weeks = weeksWithActivity();
    if (!S.ui.histOpen) S.ui.histOpen = thisWeek();
    el.innerHTML = `<div class="hist-wrap">
      <div class="hist-head"><h1>Histórico</h1><p class="muted">O que aconteceu em cada semana · ${plural(S.meetings.length, 'reunião registrada', 'reuniões registradas')}</p></div>
      ${weeks.map((k) => {
        const s = weekSummary(k);
        const meets = S.meetings.filter((m) => m.week === k);
        const t = s.totals;
        return `<details class="hist-item glass" data-week="${k}" ${S.ui.histOpen === k ? 'open' : ''}>
          <summary><span class="h-week">${weekShort(k)}</span><span class="h-date"><b>${weekLabel(k)}</b>${k === thisWeek() ? ' · semana atual' : ''}<small>${weekRange(k)}</small></span>
            <span class="h-meta">🧺 ${t.stickers} · ✅ ${t.delivered} entregues · ✔️ ${t.done} · 📝 ${t.notes} · 🗣 ${meets.length}</span></summary>
          <div class="hist-body">
            ${summaryHTML(s)}
            ${meets.length ? `<div class="owners"><h3>Reuniões da semana</h3><div class="meet-list">${meets.map((m) => {
              const mins = Math.max(1, Math.round((m.endedAt - m.startedAt) / 60000));
              return `<div class="meet-row"><span><b>${fmtDay(m.startedAt)}</b> · ${fmtTime(m.startedAt)} · ${mins} min · ${plural(m.summary.totals.stickers, 'sticker', 'stickers')}</span>
                <span><button class="btn small" data-act="view-meeting" data-did="${m.id}">Ver</button>
                <button class="btn small" data-act="copy-meeting" data-did="${m.id}">📋</button>
                <button class="btn small danger-ghost" data-act="del-meeting" data-did="${m.id}" aria-label="Apagar">✕</button></span></div>`;
            }).join('')}</div></div>` : ''}
            <div class="summary-actions"><button class="btn" data-act="copy-week" data-week="${k}">📋 Copiar resumo da semana</button></div>
          </div>
        </details>`;
      }).join('')}
    </div>`;
  }

  /* ---------- cadastros (pessoas e projetos) ---------- */
  function openRegistry() {
    const m = $('#modal');
    const used = (pid) => S.stickers.filter((s) => s.projectId === pid).length;
    m.innerHTML = `<div class="modal-card wide" role="dialog" aria-label="Pessoas e projetos">
      <h3>Pessoas e projetos</h3>
      <p>Os pré-prontos vêm do <code>config.js</code>. Aqui dá pra ajustar só neste navegador. Clica na bolinha pra trocar a cor.</p>
      <div class="reg-grid">
        <section><h4 class="sec-title">Pessoas</h4>
          ${S.members.map((mm) => `<div class="member-row">
            <button class="av" style="--c:${mm.color}" data-act="member-color" data-mid="${mm.id}" aria-label="Trocar cor">${esc(initials(mm.name))}</button>
            <input value="${esc(mm.name)}" data-member="${mm.id}" placeholder="Nome">
            <button class="x" style="opacity:.7" data-act="member-del" data-mid="${mm.id}" aria-label="Remover">✕</button></div>`).join('')}
          <button class="btn small" data-act="member-add">＋ Pessoa</button>
        </section>
        <section><h4 class="sec-title">Projetos</h4>
          ${S.projects.map((p) => `<div class="member-row">
            <button class="paper-dot" style="--paper:${p.color}" data-act="project-color" data-prid="${p.id}" aria-label="Trocar cor"></button>
            <input value="${esc(p.name)}" data-projname="${p.id}" placeholder="Nome do projeto">
            <span class="muted small-n" title="stickers">${used(p.id) || ''}</span>
            <button class="x" style="opacity:.7" data-act="project-del" data-prid="${p.id}" aria-label="Remover">✕</button></div>`).join('')}
          <button class="btn small" data-act="project-add">＋ Projeto</button>
        </section>
      </div>
      <div class="modal-actions"><span></span><button class="btn primary" data-act="modal-close">Pronto</button></div>
    </div>`;
    m.classList.add('open');
  }
  function closeModal() { newDraft = null; $('#modal').classList.remove('open'); refresh(); }

  /* ---------- pastas: sequência de papéis amarrados por barbante ---------- */
  let folderAnim = false;
  const stickersOf = (pid) => S.stickers
    .filter((s) => (pid === '_none' ? !project(s.projectId) : s.projectId === pid))
    .sort((a, b) => a.week.localeCompare(b.week) || a.createdAt - b.createdAt);
  function folderList() {
    const list = S.projects.map((p) => ({ id: p.id, name: p.name, color: p.color }));
    if (S.stickers.some((s) => !project(s.projectId))) list.push({ id: '_none', name: 'Sem projeto', color: '#ececec' });
    return list;
  }
  function renderFolders() {
    const el = $('#projects');
    if (S.ui.folder && folderList().some((f) => f.id === S.ui.folder)) { renderFolder(S.ui.folder); return; }
    S.ui.folder = null;
    const anim = folderAnim; folderAnim = false;
    el.innerHTML = `<div class="folders-wrap">
      <div class="hist-head"><h1>Pastas</h1><p class="muted">Abre a pasta de um projeto pra puxar todos os papéis dele, em sequência.</p></div>
      <div class="folders ${anim ? 'anim' : ''}">${folderList().map((p, i) => {
        const ss = stickersOf(p.id);
        const done = ss.filter((s) => s.column === 'entregue').length;
        const peek = ss.slice(-3);
        const weeks = ss.length ? (ss[0].week === ss[ss.length - 1].week ? weekShort(ss[0].week) : `${weekShort(ss[0].week)} → ${weekShort(ss[ss.length - 1].week)}`) : 'vazia';
        return `<button class="folder" data-act="open-folder" data-prid="${p.id}" style="--paper:${p.color};--n:${i}" aria-label="Abrir pasta ${esc(p.name)}">
          <div class="folder-back"></div>
          <div class="folder-papers">${peek.map((s, j) => `<div class="peek" style="--j:${j};--tilt:${tiltOf(s.id)}deg;--paper:${p.color}"><span>${esc(trunc(s.title, 30))}</span></div>`).join('')}</div>
          <div class="folder-front">
            <b>${esc(p.name)}</b>
            <span>${plural(ss.length, 'papel', 'papéis')} · ${done} ${done === 1 ? 'entregue' : 'entregues'}</span>
            <div class="prog"><i style="width:${ss.length ? Math.round((done / ss.length) * 100) : 0}%"></i></div>
            <small>${weeks}</small>
          </div>
        </button>`;
      }).join('')}</div></div>`;
  }
  function renderFolder(pid) {
    const el = $('#projects');
    const f = folderList().find((x) => x.id === pid);
    const ss = stickersOf(pid);
    const anim = folderAnim; folderAnim = false;
    const count = (c) => ss.filter((s) => s.column === c).length;
    const done = count('entregue');
    const people = [...new Set(ss.flatMap((s) => s.owners))].map(member).filter(Boolean);
    const pct = ss.length ? Math.round((done / ss.length) * 100) : 0;
    let lastWeek = null;
    let side = 0;
    const items = ss.map((s, i) => {
      let head = '';
      if (s.week !== lastWeek) {
        head = `<div class="t-week"><span class="t-knot" data-knot></span><b>${weekLabel(s.week)}</b><small>${weekRange(s.week)}</small></div>`;
        lastWeek = s.week;
      }
      const open = openTasks(s.id).length;
      const resolved = S.tasks.filter((t) => t.stickerId === s.id && t.doneAt).length;
      const notes = S.notes.filter((n) => n.stickerId === s.id && n.kind === 'note').sort((a, b) => b.ts - a.ts);
      const owners = s.owners.map(member).filter(Boolean);
      const r = side++ % 2 ? 'r' : 'l';
      return head + `<article class="t-paper side-${r}" data-act="open-sticker" data-id="${s.id}" style="--paper:${f.color};--tilt:${(tiltOf(s.id) * 1.4).toFixed(2)}deg;--n:${i}" tabindex="0">
        <span class="t-knot" data-knot></span>
        <div class="stamp">${weekShort(s.week)}</div>
        <div class="t-step">#${i + 1}</div>
        <h3>${esc(s.title || 'Sem título')}</h3>
        <div class="sum-meta">${colTag(s.column)}</div>
        <div class="owners-line">${owners.length ? owners.map((m) => `<span class="owner-tag">${avatar(m, 'sm')}${esc(m.name)}</span>`).join('') : '<span class="no-owner">sem responsável</span>'}</div>
        ${notes[0] ? `<p class="last"><b>${esc(member(notes[0].authorId)?.name || 'Alguém')}:</b> ${esc(trunc(notes[0].text, 140))}</p>` : ''}
        <div class="t-foot">
          <span>criado ${fmtShort(s.createdAt)}${s.doneAt ? ` · entregue ${fmtShort(s.doneAt)}` : ''}</span>
          <span>${resolved ? `✓ ${resolved}` : ''}${resolved && open ? ' · ' : ''}${open ? `${open} aberta${open > 1 ? 's' : ''}` : ''}${notes.length ? ` · 📝 ${notes.length}` : ''}</span>
        </div>
      </article>`;
    }).join('');
    el.innerHTML = `<div class="folder-open">
      <div class="fo-head">
        <button class="btn" data-act="close-folder">‹ Pastas</button>
        <div class="fo-title" style="--paper:${f.color}">
          <div class="fo-tab"></div>
          <div class="fo-body">
            <div class="fo-name"><h1>${esc(f.name)}</h1><span class="muted">${ss.length ? `${weekShort(ss[0].week)} → ${weekShort(ss[ss.length - 1].week)}` : ''}</span></div>
            <div class="fo-stats">
              <span><b>${ss.length}</b> papéis</span><span><b>${done}</b> entregues</span><span><b>${count('andamento')}</b> em andamento</span><span><b>${count('travado')}</b> travados</span><span><b>${count('fila')}</b> na fila</span>
              <span class="avs">${people.map((m) => avatar(m, 'sm')).join('')}</span>
            </div>
            <div class="prog big"><i style="width:${pct}%"></i></div>
          </div>
        </div>
      </div>
      ${ss.length ? '' : '<div class="empty-state glass"><span class="big">📂</span>Pasta vazia. Pendura o primeiro papel desse projeto.</div>'}
      <div class="thread ${anim ? 'anim' : ''}" id="thread">
        <svg class="twine-svg" aria-hidden="true"><path class="twine-shadow"/><path class="twine"/><path class="twine-twist"/></svg>
        ${items}
        <button class="t-end" data-act="new-in-folder"><span class="t-knot" data-knot></span>＋ Próximo papel</button>
      </div>
    </div>`;
    requestAnimationFrame(() => drawTwine(anim));
  }
  function drawTwine(anim) {
    const th = $('#thread');
    if (!th || !th.offsetParent) return;
    const pts = $$('[data-knot]', th).map((k) => {
      let x = k.offsetWidth / 2, y = k.offsetHeight / 2, n = k;
      while (n && n !== th) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
      return [x, y];
    });
    const svg = $('.twine-svg', th);
    svg.setAttribute('width', th.offsetWidth);
    svg.setAttribute('height', th.scrollHeight);
    if (pts.length < 2) { $$('path', svg).forEach((p) => p.setAttribute('d', '')); return; }
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      const dy = Math.max(30, y1 - y0);
      const sag = Math.min(60, Math.abs(x1 - x0) * 0.15);
      d += ` C${x0},${y0 + dy * 0.55 + sag} ${x1},${y1 - dy * 0.55 + sag} ${x1},${y1}`;
    }
    $$('path', svg).forEach((p) => p.setAttribute('d', d));
    const main = $('.twine', svg);
    if (anim) {
      const len = main.getTotalLength();
      $$('path', svg).forEach((p) => {
        if (p.classList.contains('twine-twist')) return;
        p.style.transition = 'none';
        p.style.strokeDasharray = len;
        p.style.strokeDashoffset = len;
        p.getBoundingClientRect();
        p.style.transition = `stroke-dashoffset ${Math.min(2.4, 0.8 + pts.length * 0.12)}s cubic-bezier(.45,.1,.3,1)`;
        p.style.strokeDashoffset = 0;
      });
    }
  }

  /* ---------- refresh geral ---------- */
  let boardT;
  function refresh(fromServer) {
    if (!fromServer) save();
    if (!drag || !drag.started) renderBoard();
    if (openId) renderSheet();
    renderDaily();
    if (view === 'history') renderHistory();
    if (view === 'projects') renderFolders();
  }
  function setView(v) {
    view = v;
    $$('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.view === v));
    $('#board').classList.toggle('hidden', v !== 'board');
    $('#history').classList.toggle('hidden', v !== 'history');
    $('#projects').classList.toggle('hidden', v !== 'projects');
    if (v === 'history') renderHistory();
    if (v === 'projects') { folderAnim = true; renderFolders(); }
    renderBoard();
    window.scrollTo({ top: 0 });
  }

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

  document.addEventListener('click', (e) => {
    const menu = $('#menu');
    if (menu.classList.contains('open') && !e.target.closest('.menu-wrap')) menu.classList.remove('open');
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    const root = b.closest('.work');
    const sid = b.dataset.sid || root?.dataset.sid || b.closest('[data-sid]')?.dataset.sid || openId;
    const id = b.dataset.id;
    const st = stk(sid);
    switch (act) {
      case 'close-sheet': closeSheet(); break;
      case 'set-col':
        if (st && moveTo(st, b.dataset.col)) {
          st.order = S.stickers.filter((x) => x.column === st.column).length;
          refresh();
          if (st.column === 'entregue') { const r = b.getBoundingClientRect(); confetti(r.left + r.width / 2, r.top); }
        }
        break;
      case 'set-project': if (st) { st.projectId = b.dataset.prid; S.ui.lastProject = st.projectId; refresh(); } break;
      case 'toggle-resp': {
        const target = b.closest('.stage-card') ? stk(b.closest('.stage-card').dataset.sid) : st;
        if (target) { target.owners = toggleIn(target.owners, b.dataset.mid); refresh(); }
        break;
      }
      case 'sticker-week': if (st) { st.week = stepWeek(st.week, b.dataset.n); refresh(); } break;
      case 'del-sticker': {
        if (!st || !confirm(`Apagar o sticker “${st.title || 'Sem título'}” e todo o histórico dele?`)) break;
        S.stickers = S.stickers.filter((q) => q.id !== st.id);
        S.tasks = S.tasks.filter((t) => t.stickerId !== st.id);
        S.notes = S.notes.filter((n) => n.stickerId !== st.id);
        closeSheet(); refresh(); toast('Sticker apagado');
        break;
      }
      case 'week-shift': S.ui.week = shiftWeek(S.ui.week, +b.dataset.n); $('#board').classList.add('intro'); refresh(); setTimeout(() => $('#board').classList.remove('intro'), 1200); break;
      case 'week-now': S.ui.week = thisWeek(); refresh(); break;
      case 'week-all': S.ui.week = S.ui.week === 'all' ? thisWeek() : 'all'; refresh(); break;
      case 'add-task': addTask(sid, root); break;
      case 'toggle-task': {
        const t = S.tasks.find((x) => x.id === id);
        if (!t) break;
        if (t.doneAt) { t.doneAt = null; logEvent(t.stickerId, `Reaberta: “${t.text}”`); refresh(); break; }
        b.closest('.task').classList.add('completing');
        const r = b.getBoundingClientRect();
        confetti(r.left + 10, r.top + 10, 14);
        setTimeout(() => {
          t.doneAt = now();
          const who = member(t.ownerId);
          logEvent(t.stickerId, `✓ ${who ? who.name + ' resolveu' : 'Resolvida'}: “${t.text}”`);
          refresh();
        }, 560);
        break;
      }
      case 'del-task': S.tasks = S.tasks.filter((t) => t.id !== id); refresh(); break;
      case 'add-note': addNote(sid, root); break;
      case 'del-note': S.notes = S.notes.filter((n) => n.id !== id); refresh(); break;
      case 'owner': S.ui.owner = b.dataset.mid || null; refresh(); break;
      case 'speaker': S.ui.speaker = b.dataset.mid; refresh(); break;

      case 'new-project': newDraft.title = $('#newTitle').value; newDraft.projectId = b.dataset.prid; renderNewModal(); break;
      case 'new-resp': newDraft.title = $('#newTitle').value; newDraft.owners = toggleIn(newDraft.owners, b.dataset.mid); renderNewModal(); break;
      case 'new-week': newDraft.title = $('#newTitle').value; newDraft.week = stepWeek(newDraft.week, b.dataset.n); renderNewModal(); break;
      case 'new-col': newDraft.title = $('#newTitle').value; newDraft.column = b.dataset.col; renderNewModal(); break;
      case 'new-create': createFromDraft(); break;

      case 'meet-go': meetGo(+b.dataset.i); break;
      case 'meet-prev': meetGo(S.activeMeeting.idx - 1); break;
      case 'meet-next': meetGo(S.activeMeeting.idx + 1); break;
      case 'meet-end': endMeeting(); break;
      case 'meet-cancel':
        if (confirm('Descartar essa reunião? (as anotações e pendências continuam salvas nos stickers)')) { S.activeMeeting = null; lastStageKey = ''; refresh(); }
        break;
      case 'summary-close': summaryId = null; refresh(); break;
      case 'open-folder': S.ui.folder = b.dataset.prid; folderAnim = true; save(); renderFolders(); window.scrollTo({ top: 0 }); break;
      case 'close-folder': S.ui.folder = null; folderAnim = true; save(); renderFolders(); break;
      case 'goto-folder': closeSheet(); S.ui.folder = b.dataset.prid; setView('projects'); break;
      case 'open-sticker': openSticker(b.dataset.id); break;
      case 'new-in-folder': newSticker(S.ui.folder !== '_none' ? S.ui.folder : undefined); break;
      case 'view-meeting': summaryId = b.dataset.did; renderDaily(); break;
      case 'copy-meeting': { const rec = S.meetings.find((d) => d.id === b.dataset.did); if (rec) copyText(summaryText(meetingTitle(rec), rec.summary)); break; }
      case 'del-meeting':
        if (confirm('Apagar o registro dessa reunião?')) { S.meetings = S.meetings.filter((d) => d.id !== b.dataset.did); refresh(); }
        break;
      case 'copy-week': { const k = b.dataset.week; copyText(summaryText(`*${weekLabel(k)}* (${weekRange(k)})`, weekSummary(k))); break; }

      case 'registry': menu.classList.remove('open'); openRegistry(); break;
      case 'export': {
        menu.classList.remove('open');
        const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `varal-backup-${thisWeek()}.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        toast('Backup baixado 💾');
        break;
      }
      case 'import': menu.classList.remove('open'); $('#importFile').click(); break;
      case 'reset':
        menu.classList.remove('open');
        if (confirm('Apagar todos os stickers, pendências, anotações e histórico? (pessoas e projetos ficam) Não dá pra desfazer.')) {
          S.stickers = []; S.tasks = []; S.notes = []; S.meetings = []; S.activeMeeting = null;
          closeSheet(); summaryId = null; refresh(); toast('Tudo limpo. Bora começar 🧺');
        }
        break;
      case 'member-add':
        S.members.push({ id: uid(), name: '', color: MCOLORS[S.members.length % MCOLORS.length] });
        save(); openRegistry(); setTimeout(() => $$('[data-member]').pop()?.focus(), 30);
        break;
      case 'member-del': {
        if (S.members.length <= 1) { toast('Precisa ter pelo menos uma pessoa'); break; }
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
        S.projects.push({ id: uid(), name: '', color: PAPERS[S.projects.length % PAPERS.length] });
        save(); openRegistry(); setTimeout(() => $$('[data-projname]').pop()?.focus(), 30);
        break;
      case 'project-del': {
        const pid = b.dataset.prid;
        const n = S.stickers.filter((s) => s.projectId === pid).length;
        if (S.projects.length <= 1) { toast('Precisa ter pelo menos um projeto'); break; }
        if (n && !confirm(`Esse projeto tem ${plural(n, 'sticker', 'stickers')}. Remover mesmo assim? (os stickers ficam “Sem projeto”)`)) break;
        S.projects = S.projects.filter((p) => p.id !== pid);
        if (pid.startsWith('cfg-')) S.removed.push(pid);
        S = normalize(S); save(); openRegistry();
        break;
      }
      case 'project-color': {
        const p = project(b.dataset.prid);
        p.color = PAPERS[(PAPERS.indexOf(p.color) + 1) % PAPERS.length];
        save(); openRegistry();
        break;
      }
      case 'modal-close': closeModal(); break;
    }
  });

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.filter) { S.ui[t.dataset.filter] = t.value; refresh(); }
  });
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset.in) { const sid = t.closest('.work')?.dataset.sid; if (sid) drafts[sid + ':' + t.dataset.in] = t.value; return; }
    if (t.dataset.field) {
      const st = stk(t.dataset.sid);
      if (!st) return;
      st[t.dataset.field] = t.value;
      save();
      clearTimeout(boardT); boardT = setTimeout(renderBoard, 250);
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
    if (e.target.classList?.contains('hist-item') && e.target.open) S.ui.histOpen = e.target.dataset.week;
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
      if (view === 'projects' && S.ui.folder) { S.ui.folder = null; folderAnim = true; save(); renderFolders(); return; }
      if (summaryId && !S.activeMeeting) { summaryId = null; refresh(); return; }
      return;
    }
    if (isTyping() || $('#modal').classList.contains('open')) return;
    if (S.activeMeeting) {
      if (e.key === 'ArrowRight') { e.preventDefault(); meetGo(S.activeMeeting.idx + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); meetGo(S.activeMeeting.idx - 1); }
      return;
    }
    if ((e.key === 'n' || e.key === 'N') && !e.metaKey && !e.ctrlKey && !openId) { e.preventDefault(); newSticker(); }
    if (e.key === 'Enter' && t.classList?.contains('card')) openSticker(t.dataset.id);
  });

  $('#board').addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove, { passive: false });
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  window.addEventListener('resize', () => { $$('#board .line-track').forEach(layoutSag); if (view === 'projects') drawTwine(false); });

  $('#scrim').addEventListener('click', closeSheet);
  $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });
  $('#btnMenu').addEventListener('click', () => $('#menu').classList.toggle('open'));
  $('#btnNew').addEventListener('click', newSticker);
  $('#btnMeet').addEventListener('click', startMeeting);
  $('#tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-view]'); if (b) setView(b.dataset.view); });
  $('#importFile').addEventListener('change', (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const data = JSON.parse(r.result);
        if (!Array.isArray(data.stickers)) throw new Error('formato');
        if (!confirm('Substituir tudo pelos dados desse backup?')) return;
        S = normalize(data); closeSheet(); summaryId = null; refresh(); toast('Backup importado ✓');
      } catch (err) { toast('Esse arquivo não parece um backup do Varal'); }
    };
    r.readAsText(f);
  });

  // relógio da reunião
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
        if (st.data) adopt(st.data);   // já tem dados no servidor
        else save();                   // primeira vez: sobe o que tem (exemplos ou dados antigos do navegador)
      } catch (e) {
        setOffline(true);
      }
      setInterval(poll, 3000);
    }
    $('#today').textContent = `${weekLabel(thisWeek())} · ${fmtDay(now())}`;
    renderBoard();
    renderDaily();
    setTimeout(() => $('#board').classList.remove('intro'), 1600);
    if (S.firstRun) {
      delete S.firstRun; save();
      setTimeout(() => toast('Uns stickers de exemplo pra brincar. Limpa em ⋯ quando quiser.'), 900);
    }
  }
  boot();
})();
