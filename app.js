/* ============ Varal · Daily ============
 * Kanban de projetos em varais + daily rápida de 15 min.
 * Tudo fica salvo no navegador (localStorage). Use Exportar/Importar pra backup.
 */
'use strict';
(() => {
  const KEY = 'varal.v1';
  const DAILY_SECS = 15 * 60;
  const COLUMNS = [
    { id: 'fila', name: 'Na fila', hint: 'ainda não começou' },
    { id: 'andamento', name: 'Em andamento', hint: 'mão na massa' },
    { id: 'travado', name: 'Travado', hint: 'esperando alguém ou algo' },
    { id: 'entregue', name: 'Entregue', hint: 'pronto, já era 🎉' },
  ];
  const PAPERS = ['#fff2a8', '#ffd6cc', '#d4ecff', '#d9f2d0', '#e7dbff', '#ffe2b0', '#f5f1e8'];
  const MCOLORS = ['#0a84ff', '#ff375f', '#30b158', '#ff9f0a', '#bf5af2', '#40c8e0', '#ac8e68'];

  /* ---------- utilidades ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  const now = () => Date.now();
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dayStart = (ts) => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const dayKey = (ts) => new Date(dayStart(ts)).toISOString().slice(0, 10) + dayStart(ts);
  const daysAgo = (ts) => Math.round((dayStart(now()) - dayStart(ts)) / 864e5);
  const fmtDay = (ts) => new Date(ts).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  const fmtTime = (ts) => new Date(ts).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const relDay = (ts) => { const d = daysAgo(ts); return d === 0 ? 'Hoje' : d === 1 ? 'Ontem' : fmtDay(ts); };
  const relAge = (ts) => { const d = daysAgo(ts); return d <= 0 ? 'hoje' : d === 1 ? 'ontem' : `há ${d} dias`; };
  const plural = (n, s, p) => `${n} ${n === 1 ? s : p}`;
  const trunc = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);
  const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
  const tiltOf = (id) => (((hash(id) % 9) - 4) * 0.55).toFixed(2);
  const isTyping = () => { const a = document.activeElement; return a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable); };

  /* ---------- estado ---------- */
  function emptyState() {
    return {
      members: [
        { id: uid(), name: 'Eu', color: MCOLORS[0] },
        { id: uid(), name: 'Pessoa 2', color: MCOLORS[1] },
        { id: uid(), name: 'Pessoa 3', color: MCOLORS[2] },
      ],
      projects: [], notes: [], tasks: [], dailies: [],
      activeDaily: null,
      ui: { speaker: null, owner: null, showDone: false },
    };
  }
  function seed() {
    const s = emptyState();
    const [a, b, c] = s.members;
    const t0 = now();
    const mk = (title, column, color, order, desc = '') => {
      const p = { id: uid(), title, desc, column, color, order, createdAt: t0 - 3 * 864e5 };
      s.projects.push(p); return p;
    };
    const p1 = mk('Site novo', 'andamento', PAPERS[0], 0, 'Landing + blog');
    const p2 = mk('Relatório mensal', 'andamento', PAPERS[2], 1);
    const p3 = mk('Integração com a API', 'travado', PAPERS[1], 0, 'Esperando credenciais do cliente');
    mk('App de estoque', 'fila', PAPERS[3], 0);
    mk('Treinamento da equipe', 'entregue', PAPERS[4], 0);
    s.tasks.push(
      { id: uid(), projectId: p1.id, text: 'Revisar textos da home', ownerId: b.id, createdAt: t0 - 864e5, doneAt: null },
      { id: uid(), projectId: p1.id, text: 'Subir pra produção', ownerId: a.id, createdAt: t0 - 864e5, doneAt: null },
      { id: uid(), projectId: p3.id, text: 'Cobrar o cliente das chaves de acesso', ownerId: c.id, createdAt: t0 - 2 * 864e5, doneAt: null },
      { id: uid(), projectId: p2.id, text: 'Puxar números de vendas', ownerId: a.id, createdAt: t0 - 2 * 864e5, doneAt: t0 - 864e5 },
    );
    s.notes.push(
      { id: uid(), projectId: p1.id, kind: 'note', authorId: b.id, text: 'Layout aprovado. Falta só ajustar os textos.', ts: t0 - 864e5 },
      { id: uid(), projectId: p3.id, kind: 'note', authorId: c.id, text: 'Mandei e-mail, sem resposta ainda.', ts: t0 - 864e5 },
    );
    s.ui.speaker = a.id;
    s.seeded = true;
    return s;
  }
  function normalize(s) {
    const e = emptyState();
    for (const k of ['members', 'projects', 'notes', 'tasks', 'dailies']) if (!Array.isArray(s[k])) s[k] = e[k];
    if (!s.members.length) s.members = e.members;
    s.ui = Object.assign({ speaker: null, owner: null, showDone: false }, s.ui || {});
    if (!s.members.some((m) => m.id === s.ui.speaker)) s.ui.speaker = s.members[0].id;
    if (s.ui.owner && !s.members.some((m) => m.id === s.ui.owner)) s.ui.owner = null;
    if (s.activeDaily === undefined) s.activeDaily = null;
    return s;
  }
  function load() {
    try { const raw = localStorage.getItem(KEY); if (raw) return normalize(JSON.parse(raw)); } catch (e) { /* ignora */ }
    return normalize(seed());
  }
  let saveWarned = false;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); }
    catch (e) { if (!saveWarned) { saveWarned = true; toast('Não deu pra salvar no navegador 😕 Exporte um backup.'); } }
  }

  let S = load();
  let view = 'board';
  let openId = null;
  let drag = null;
  let summaryId = null;
  let lastStageKey = '';
  let stageDir = 'r';
  const drafts = {};

  const proj = (id) => S.projects.find((p) => p.id === id);
  const member = (id) => S.members.find((m) => m.id === id);
  const colName = (id) => (COLUMNS.find((c) => c.id === id) || {}).name || id;
  const projectsIn = (col) => S.projects.filter((p) => p.column === col).sort((a, b) => a.order - b.order);
  const openTasks = (pid) => S.tasks.filter((t) => t.projectId === pid && !t.doneAt).sort((a, b) => a.createdAt - b.createdAt);
  const initials = (n) => { const p = String(n).trim().split(/\s+/); return ((p[0] || '?')[0] + (p[1] ? p[1][0] : (p[0] || '')[1] || '')).toUpperCase(); };
  const avatar = (m, cls = '') => (m ? `<span class="av ${cls}" style="--c:${m.color}" title="${esc(m.name)}">${esc(initials(m.name))}</span>` : '');
  function logEvent(pid, text) { S.notes.push({ id: uid(), projectId: pid, kind: 'event', authorId: null, text, ts: now() }); }

  /* ---------- toast / confete ---------- */
  let toastT;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2400);
  }
  function confetti(x, y, n = 36) {
    const colors = ['#ff375f', '#0a84ff', '#30d158', '#ffd60a', '#bf5af2', '#ff9f0a'];
    for (let i = 0; i < n; i++) {
      const c = document.createElement('div');
      c.className = 'confetti';
      c.style.left = x + 'px'; c.style.top = y + 'px';
      c.style.background = colors[i % colors.length];
      const dx = (Math.random() - 0.5) * 360;
      c.style.setProperty('--dx', dx + 'px');
      c.style.setProperty('--up', -(80 + Math.random() * 120) + 'px');
      c.style.setProperty('--fall', 120 + Math.random() * 220 + 'px');
      c.style.setProperty('--r', (Math.random() - 0.5) * 900 + 'deg');
      c.style.animationDelay = Math.random() * 80 + 'ms';
      document.body.appendChild(c);
      setTimeout(() => c.remove(), 1600);
    }
  }

  /* ---------- quadro (varais) ---------- */
  function cardHTML(p, i) {
    const open = openTasks(p.id);
    const notes = S.notes.filter((n) => n.projectId === p.id && n.kind === 'note').sort((a, b) => b.ts - a.ts);
    const last = notes[0];
    const owners = [...new Set(open.map((t) => t.ownerId).filter(Boolean))].map(member).filter(Boolean);
    const chip = p.column === 'entregue' && !open.length
      ? '<span class="chip ok">✓ entregue</span>'
      : open.length ? `<span class="chip warn">${plural(open.length, 'pendência', 'pendências')}</span>` : '<span class="chip ok">sem pendências</span>';
    return `<article class="card" data-id="${p.id}" style="--paper:${p.color};--tilt:${tiltOf(p.id)}deg;--n:${i}" tabindex="0" aria-label="${esc(p.title)}">
      <div class="pin"></div>
      <div class="card-body">
        <h3>${esc(p.title || 'Sem nome')}</h3>
        ${p.desc ? `<p class="desc">${esc(trunc(p.desc, 70))}</p>` : ''}
        ${last ? `<p class="last"><b>${esc(member(last.authorId)?.name || 'Alguém')}:</b> ${esc(last.text)}</p>` : ''}
        <footer>${chip}<span class="avs">${owners.map((m) => avatar(m, 'sm')).join('')}</span><span class="when">${last ? relAge(last.ts) : ''}</span></footer>
      </div>
    </article>`;
  }

  function renderBoard() {
    const el = $('#board');
    const scrolls = $$('.line-scroll', el).map((s) => s.scrollLeft);
    let n = 0;
    el.innerHTML = COLUMNS.map((c) => {
      const ps = projectsIn(c.id);
      return `<section class="line" data-col="${c.id}">
        <header class="line-head"><h2>${c.name}</h2><span class="count">${ps.length}</span><span class="hint">${c.hint}</span></header>
        <div class="line-scroll"><div class="line-track">
          <svg class="rope" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
            <path class="rope-base" d="M0,8 Q50,56 100,8"/><path class="rope-twist" d="M0,8 Q50,56 100,8"/>
          </svg>
          ${ps.map((p) => cardHTML(p, n++)).join('')}
          ${ps.length ? '' : '<div class="empty">pendura um card aqui</div>'}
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
    // o papel fica pra trás quando você puxa: balança no sentido oposto ao movimento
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
  function onPointerUp(e) {
    if (!drag) return;
    const d = drag;
    if (!d.started) {
      drag = null;
      if (e.type === 'pointerup' && e.target.closest('#board .card') === d.card) openProject(d.id);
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
    const order = [...ph.parentNode.children]
      .filter((x) => x.matches('.card, .placeholder'))
      .map((x) => (x === ph ? d.id : x.dataset.id));
    const p = proj(d.id);
    const moved = p.column !== col;
    order.forEach((id, i) => { const q = proj(id); if (q) q.order = i; });
    p.column = col;
    if (moved) logEvent(p.id, `Movido para “${colName(col)}”`);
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

  /* ---------- área de trabalho: pendências + conversas ---------- */
  function memberPicker(kind, selected, withNone) {
    const lbl = kind === 'owner' ? 'quem fica com essa?' : 'quem tá falando?';
    return `<div class="picker" role="group" aria-label="${lbl}"><span class="lbl">${lbl}</span>
      ${S.members.map((m) => `<button type="button" class="pick ${selected === m.id ? 'on' : ''}" data-act="${kind}" data-mid="${m.id}">${avatar(m, 'sm')}${esc(m.name)}</button>`).join('')}
      ${withNone ? `<button type="button" class="pick none ${!selected ? 'on' : ''}" data-act="${kind}" data-mid="">ninguém</button>` : ''}
    </div>`;
  }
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
    if (!list.length) return '<p class="none">Ainda nada anotado. O que rolou hoje?</p>';
    const groups = [];
    let cur = null;
    for (const n of list) {
      const k = dayKey(n.ts);
      if (!cur || cur.k !== k) { cur = { k, ts: n.ts, items: [] }; groups.push(cur); }
      cur.items.push(n);
    }
    return groups.map((g) => `<div class="tl-day"><div class="tl-date">${relDay(g.ts)}</div>
      ${g.items.map((n) => (n.kind === 'event'
        ? `<div class="tl-event"><span>${esc(n.text)}</span><time>${fmtTime(n.ts)}</time></div>`
        : `<div class="tl-note">${avatar(member(n.authorId)) || '<span class="av" style="--c:#999">?</span>'}
            <div class="bubble"><div class="meta"><b>${esc(member(n.authorId)?.name || 'Alguém')}</b><time>${fmtTime(n.ts)}</time>
            <button class="x" data-act="del-note" data-id="${n.id}" title="Apagar anotação" aria-label="Apagar">✕</button></div>
            <p>${esc(n.text).replace(/\n/g, '<br>')}</p></div></div>`)).join('')}
    </div>`).join('');
  }
  function workHTML(p) {
    const open = openTasks(p.id);
    const done = S.tasks.filter((t) => t.projectId === p.id && t.doneAt).sort((a, b) => b.doneAt - a.doneAt);
    const notes = S.notes.filter((n) => n.projectId === p.id).sort((a, b) => b.ts - a.ts);
    const dv = (k) => esc(drafts[p.id + ':' + k] || '');
    return `<div class="work" data-pid="${p.id}">
      <section class="block">
        <div class="block-head"><h4>Pendências</h4><span>${open.length ? plural(open.length, 'aberta', 'abertas') : ''}</span></div>
        <div class="composer">
          <input data-in="task" placeholder="Nova pendência… (Enter)" value="${dv('task')}" autocomplete="off">
          <button class="add-btn" data-act="add-task">Adicionar</button>
          ${memberPicker('owner', S.ui.owner, true)}
        </div>
        <ul class="tasks">${open.map(taskLi).join('') || '<li class="none">Nada pendente. Lindo! ✨</li>'}</ul>
        ${done.length ? `<details class="done-list" ${S.ui.showDone ? 'open' : ''}><summary>Feitas (${done.length})</summary><ul class="tasks">${done.map(taskLi).join('')}</ul></details>` : ''}
      </section>
      <section class="block">
        <div class="block-head"><h4>O que a gente falou</h4></div>
        <div class="composer">
          ${memberPicker('speaker', S.ui.speaker, false)}
          <textarea data-in="note" rows="2" placeholder="Anota o que foi dito… (Enter salva · Shift+Enter pula linha)">${dv('note')}</textarea>
        </div>
        <div class="timeline">${timelineHTML(notes)}</div>
      </section>
    </div>`;
  }
  function statusSeg(p) {
    return `<div class="seg" role="group" aria-label="Status">${COLUMNS.map((c) => `<button class="${p.column === c.id ? 'on' : ''}" data-act="set-col" data-pid="${p.id}" data-col="${c.id}">${c.name}</button>`).join('')}</div>`;
  }

  /* ---------- sheet do projeto ---------- */
  function openProject(id) {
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
    const p = proj(openId);
    if (!p) { closeSheet(); return; }
    const st = sh.scrollTop;
    const f = captureFocus(sh);
    sh.style.setProperty('--paper', p.color);
    sh.innerHTML = `
      <div class="sheet-top">
        <div class="sheet-paper"><div class="pin"></div>
          <input class="title-in" data-field="title" data-pid="${p.id}" value="${esc(p.title)}" placeholder="Nome do projeto" autocomplete="off">
          <textarea class="desc-in" data-field="desc" data-pid="${p.id}" rows="1" placeholder="Do que se trata (opcional)">${esc(p.desc || '')}</textarea>
        </div>
        <button class="icon-btn" data-act="close-sheet" aria-label="Fechar" title="Fechar (Esc)">✕</button>
      </div>
      <div class="sheet-controls">
        ${statusSeg(p)}
        <div class="swatches">${PAPERS.map((c) => `<button class="sw ${c === p.color ? 'on' : ''}" style="--c:${c}" data-act="set-color" data-pid="${p.id}" data-color="${c}" aria-label="Cor do papel"></button>`).join('')}</div>
      </div>
      ${workHTML(p)}
      <div class="sheet-foot"><span class="muted">Criado ${relAge(p.createdAt)}</span>
        <button class="btn danger-ghost" data-act="del-project" data-pid="${p.id}">Apagar projeto</button></div>`;
    sh.scrollTop = st;
    restoreFocus(sh, f);
  }

  /* ---------- daily ---------- */
  function startDaily() {
    if (S.activeDaily) { renderDaily(); return; }
    const order = [...projectsIn('andamento'), ...projectsIn('travado'), ...projectsIn('fila')].map((p) => p.id);
    if (!order.length) { toast('Pendura um projeto no varal primeiro 🙂'); return; }
    closeSheet();
    summaryId = null;
    S.activeDaily = { startedAt: now(), idx: 0, order };
    lastStageKey = ''; stageDir = 'r';
    refresh();
  }
  function timerHTML() {
    const d = S.activeDaily;
    const el = (now() - d.startedAt) / 1000;
    const rem = DAILY_SECS - el;
    const over = rem < 0;
    const C = 2 * Math.PI * 20;
    const frac = Math.min(1, el / DAILY_SECS);
    const s = Math.abs(Math.floor(rem));
    const txt = `${over ? '+' : ''}${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    return `<svg viewBox="0 0 48 48" class="ring ${over ? 'over' : rem < 120 ? 'warn' : ''}"><circle cx="24" cy="24" r="20" class="trk"/><circle cx="24" cy="24" r="20" class="prog" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="${(C * (1 - frac)).toFixed(2)}"/></svg>
      <div class="t-txt"><b>${txt}</b><span>${over ? 'passou dos 15 min' : 'restantes'}</span></div>`;
  }
  function renderDaily() {
    const el = $('#daily');
    const d = S.activeDaily;
    if (!d) {
      if (summaryId) { renderSummaryScreen(); return; }
      el.classList.add('hidden'); el.innerHTML = ''; return;
    }
    d.order = d.order.filter((id) => proj(id));
    if (!d.order.length) { S.activeDaily = null; save(); renderDaily(); return; }
    d.idx = Math.max(0, Math.min(d.idx, d.order.length - 1));
    const p = proj(d.order[d.idx]);
    const last = d.idx === d.order.length - 1;
    const f = captureFocus(el);
    const stageScroll = $('.stage', el)?.scrollTop || 0;
    const key = p.id;
    const anim = key !== lastStageKey ? `enter-${stageDir}` : '';
    const sameStage = key === lastStageKey;
    lastStageKey = key;
    el.classList.remove('hidden');
    el.innerHTML = `
      <div class="daily-top">
        <div class="timer" id="timer">${timerHTML()}</div>
        <div class="daily-title"><div class="eyebrow">Daily · ${fmtDay(d.startedAt)}</div><h2>${d.idx + 1} de ${d.order.length}</h2></div>
        <div class="dots">${d.order.map((id, i) => `<button class="dot ${i === d.idx ? 'on' : i < d.idx ? 'past' : ''}" data-act="daily-go" data-i="${i}" title="${esc(proj(id).title)}"></button>`).join('')}</div>
        <div class="spacer"></div>
        <button class="btn ghost" data-act="daily-cancel">Descartar</button>
        <button class="btn primary" data-act="daily-end">Encerrar daily</button>
      </div>
      <div class="daily-body">
        <nav class="queue" aria-label="Projetos da daily">${d.order.map((id, i) => { const q = proj(id); const n = openTasks(id).length;
          return `<button class="q-item ${i === d.idx ? 'on' : i < d.idx ? 'past' : ''}" style="--paper:${q.color}" data-act="daily-go" data-i="${i}"><b>${esc(q.title)}</b><small>${colName(q.column)}${n ? ' · ' + plural(n, 'pendência', 'pendências') : ''}</small></button>`; }).join('')}</nav>
        <section class="stage">
          <div class="stage-card ${anim}" style="--paper:${p.color}">
            <div class="pin"></div>
            <div class="stage-head"><h1>${esc(p.title)}</h1>${statusSeg(p)}${p.desc ? `<p class="desc">${esc(p.desc)}</p>` : ''}</div>
            ${workHTML(p)}
          </div>
          <div class="stage-nav">
            <button class="btn" data-act="daily-prev" ${d.idx === 0 ? 'disabled' : ''}>← Anterior</button>
            <span class="kbd-hint"><kbd>←</kbd> <kbd>→</kbd> pra navegar</span>
            <button class="btn primary" data-act="${last ? 'daily-end' : 'daily-next'}">${last ? 'Finalizar e ver resumo ✓' : 'Próximo →'}</button>
          </div>
        </section>
      </div>`;
    if (sameStage) $('.stage', el).scrollTop = stageScroll;
    if (f) restoreFocus(el, f);
    else if (anim && !('ontouchstart' in window)) setTimeout(() => $('[data-in="note"]', el)?.focus({ preventScroll: true }), 50);
  }
  function dailyGo(i) {
    const d = S.activeDaily;
    if (!d || i === d.idx || i < 0 || i >= d.order.length) return;
    stageDir = i > d.idx ? 'r' : 'l';
    d.idx = i;
    refresh();
  }
  function endDaily() {
    const d = S.activeDaily;
    if (!d) return;
    const end = now();
    const rec = { id: uid(), startedAt: d.startedAt, endedAt: end, summary: buildSummary(d.startedAt, end, d.order) };
    S.dailies.unshift(rec);
    S.activeDaily = null;
    summaryId = rec.id;
    lastStageKey = '';
    refresh();
    confetti(innerWidth / 2, 110, 60);
  }

  function buildSummary(from, to, order) {
    const inWin = (ts) => ts && ts >= from && ts <= to;
    const ids = [...order];
    const touch = (pid) => { if (!ids.includes(pid)) ids.push(pid); };
    S.notes.forEach((n) => inWin(n.ts) && touch(n.projectId));
    S.tasks.forEach((t) => (inWin(t.createdAt) || inWin(t.doneAt)) && touch(t.projectId));
    const who = (id) => member(id)?.name || 'Alguém';
    const projects = ids.map(proj).filter(Boolean).map((p) => ({
      id: p.id, title: p.title, color: p.color, column: p.column,
      notes: S.notes.filter((n) => n.projectId === p.id && n.kind === 'note' && inWin(n.ts)).sort((a, b) => a.ts - b.ts).map((n) => ({ who: who(n.authorId), text: n.text })),
      moves: S.notes.filter((n) => n.projectId === p.id && n.kind === 'event' && n.text.startsWith('Movido') && inWin(n.ts)).map((n) => n.text),
      done: S.tasks.filter((t) => t.projectId === p.id && inWin(t.doneAt)).map((t) => ({ text: t.text, who: t.ownerId ? who(t.ownerId) : '' })),
      created: S.tasks.filter((t) => t.projectId === p.id && inWin(t.createdAt) && !t.doneAt).map((t) => ({ text: t.text, who: t.ownerId ? who(t.ownerId) : '' })),
    }));
    const byOwner = {};
    S.tasks.filter((t) => !t.doneAt && proj(t.projectId)).forEach((t) => {
      const m = member(t.ownerId);
      const k = m ? m.id : '_';
      if (!byOwner[k]) byOwner[k] = { who: m ? m.name : 'Sem dono', color: m ? m.color : '#8e8e93', items: [] };
      byOwner[k].items.push({ text: t.text, project: proj(t.projectId).title });
    });
    const owners = Object.entries(byOwner).sort(([a], [b]) => (a === '_') - (b === '_')).map(([, v]) => v);
    return {
      projects, owners,
      totals: {
        projects: order.filter((id) => proj(id)).length,
        done: projects.reduce((s, p) => s + p.done.length, 0),
        created: projects.reduce((s, p) => s + p.created.length, 0),
        notes: projects.reduce((s, p) => s + p.notes.length, 0),
      },
    };
  }
  const stat = (n, l) => `<div class="stat"><b>${n}</b><span>${l}</span></div>`;
  function summaryHTML(rec) {
    const s = rec.summary;
    return `
      <div class="stats">${stat(s.totals.projects, 'projetos na pauta')}${stat(s.totals.done, 'pendências resolvidas')}${stat(s.totals.created, 'novas pendências')}${stat(s.totals.notes, 'anotações')}</div>
      <div class="sum-projects">${s.projects.map((p) => {
        const quiet = !p.notes.length && !p.done.length && !p.created.length && !p.moves.length;
        return `<div class="sum-proj" style="--paper:${p.color};--tilt:${(tiltOf(p.id) * 0.6).toFixed(2)}deg">
          <div class="sum-proj-head"><h4>${esc(p.title)}</h4><span class="tag">${colName(p.column)}</span></div>
          ${p.moves.length ? `<p class="sum-move">${p.moves.map(esc).join(' · ')}</p>` : ''}
          ${p.notes.length ? `<ul>${p.notes.map((n) => `<li><b>${esc(n.who)}:</b> ${esc(n.text)}</li>`).join('')}</ul>` : ''}
          ${p.done.length ? `<ul class="sum-done">${p.done.map((t) => `<li>✓ ${esc(t.text)}</li>`).join('')}</ul>` : ''}
          ${p.created.length ? `<ul class="sum-new">${p.created.map((t) => `<li>＋ ${esc(t.text)}${t.who ? ` <small>(${esc(t.who)})</small>` : ''}</li>`).join('')}</ul>` : ''}
          ${quiet ? '<p class="quiet">Sem novidades.</p>' : ''}
        </div>`; }).join('')}</div>
      ${s.owners.length ? `<div class="owners"><h3>Quem ficou com o quê</h3><div class="owner-grid">${s.owners.map((o) => `
        <div class="owner"><div class="owner-head"><span class="av sm" style="--c:${o.color}">${esc(initials(o.who))}</span>${esc(o.who)} <span class="muted">· ${o.items.length}</span></div>
        <ul>${o.items.map((i) => `<li>${esc(i.text)} <small>— ${esc(i.project)}</small></li>`).join('')}</ul></div>`).join('')}</div></div>` : ''}`;
  }
  function summaryText(rec) {
    const s = rec.summary;
    const mins = Math.max(1, Math.round((rec.endedAt - rec.startedAt) / 60000));
    const L = [`*Daily — ${fmtDay(rec.startedAt)}* (${mins} min)`,
      `✅ ${s.totals.done} resolvidas · 🆕 ${s.totals.created} novas · 📝 ${s.totals.notes} anotações`, ''];
    for (const p of s.projects) {
      L.push(`*${p.title}* — ${colName(p.column)}`);
      p.moves.forEach((m) => L.push(`  ↪ ${m}`));
      p.notes.forEach((n) => L.push(`  • ${n.who}: ${n.text.replace(/\n/g, ' ')}`));
      p.done.forEach((t) => L.push(`  ✅ ${t.text}`));
      p.created.forEach((t) => L.push(`  🆕 ${t.text}${t.who ? ` (${t.who})` : ''}`));
      if (!p.moves.length && !p.notes.length && !p.done.length && !p.created.length) L.push('  — sem novidades');
      L.push('');
    }
    if (s.owners.length) {
      L.push('*Pendências por pessoa*');
      s.owners.forEach((o) => L.push(`  ${o.who}: ${o.items.map((i) => `${i.text} (${i.project})`).join('; ')}`));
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
  function renderSummaryScreen() {
    const el = $('#daily');
    const rec = S.dailies.find((d) => d.id === summaryId);
    if (!rec) { summaryId = null; renderDaily(); return; }
    const mins = Math.max(1, Math.round((rec.endedAt - rec.startedAt) / 60000));
    el.classList.remove('hidden');
    el.innerHTML = `
      <div class="daily-top"><div class="daily-title"><div class="eyebrow">Daily encerrada · ${mins} min ${mins <= 15 ? '⚡️ no tempo!' : ''}</div></div>
        <div class="spacer"></div><button class="btn" data-act="copy-daily" data-did="${rec.id}">📋 Copiar resumo</button>
        <button class="btn primary" data-act="summary-close">Fechar</button></div>
      <div class="summary-wrap"><div class="summary-inner">
        <h1>Resumo de ${relDay(rec.startedAt).toLowerCase() === 'hoje' ? 'hoje' : fmtDay(rec.startedAt)}</h1>
        <p class="muted">Tudo que rolou nessa daily. Fica salvo no Histórico.</p>
        ${summaryHTML(rec)}
      </div></div>`;
  }

  /* ---------- histórico ---------- */
  function renderHistory() {
    const el = $('#history');
    const done = S.tasks.filter((t) => t.doneAt && proj(t.projectId)).sort((a, b) => b.doneAt - a.doneAt);
    let lastDay = '';
    const logHTML = done.map((t) => {
      const k = dayKey(t.doneAt);
      const head = k !== lastDay ? `<div class="log-day">${relDay(t.doneAt)}</div>` : '';
      lastDay = k;
      const p = proj(t.projectId);
      return head + `<div class="log-item"><span>${esc(t.text)}</span><span class="ptag" style="--paper:${p.color}">${esc(p.title)}</span></div>`;
    }).join('');
    el.innerHTML = `<div class="hist-wrap">
      <div class="hist-head"><h1>Histórico</h1><p class="muted">${plural(S.dailies.length, 'daily registrada', 'dailies registradas')}</p></div>
      <div class="hist-grid">
        <section><h3 class="sec-title">Dailies</h3>
          ${S.dailies.length ? S.dailies.map((d, i) => {
            const mins = Math.max(1, Math.round((d.endedAt - d.startedAt) / 60000));
            const t = d.summary.totals;
            return `<details class="hist-item glass" ${i === 0 ? 'open' : ''}>
              <summary><span class="h-date">${relDay(d.startedAt)}${daysAgo(d.startedAt) < 2 ? ' · ' + fmtDay(d.startedAt) : ''}</span>
              <span class="h-meta">${fmtTime(d.startedAt)} · ${mins} min · ✅ ${t.done} · 🆕 ${t.created} · 📝 ${t.notes}</span></summary>
              <div class="hist-body">${summaryHTML(d)}
                <div class="summary-actions"><button class="btn danger-ghost" data-act="del-daily" data-did="${d.id}">Apagar registro</button>
                <button class="btn" data-act="copy-daily" data-did="${d.id}">📋 Copiar resumo</button></div></div>
            </details>`; }).join('')
          : '<div class="empty-state glass"><span class="big">☕️</span>Nenhuma daily ainda.<br>Clica em <b>Começar daily</b> lá em cima.</div>'}
        </section>
        <section><h3 class="sec-title">Tudo que foi resolvido</h3>
          ${done.length ? `<div class="log glass">${logHTML}</div>` : '<div class="empty-state glass"><span class="big">🧺</span>Quando marcar pendências como feitas, elas aparecem aqui.</div>'}
        </section>
      </div></div>`;
  }

  /* ---------- equipe ---------- */
  function openTeam() {
    const m = $('#modal');
    m.innerHTML = `<div class="modal-card" role="dialog" aria-label="Equipe">
      <h3>Equipe</h3><p>Quem participa da daily. Clica na bolinha pra trocar a cor.</p>
      <div id="memberList">${S.members.map((mm) => `<div class="member-row" data-mid="${mm.id}">
        <button class="av" style="--c:${mm.color}" data-act="member-color" data-mid="${mm.id}" aria-label="Trocar cor">${esc(initials(mm.name))}</button>
        <input value="${esc(mm.name)}" data-member="${mm.id}" placeholder="Nome">
        <button class="x" style="opacity:.7" data-act="member-del" data-mid="${mm.id}" aria-label="Remover">✕</button></div>`).join('')}</div>
      <div class="modal-actions"><button class="btn" data-act="member-add">＋ Pessoa</button><button class="btn primary" data-act="modal-close">Pronto</button></div>
    </div>`;
    m.classList.add('open');
  }
  function closeModal() { $('#modal').classList.remove('open'); refresh(); }

  /* ---------- refresh geral ---------- */
  let boardT;
  function refresh() {
    save();
    if (!drag || !drag.started) renderBoard();
    if (openId) renderSheet();
    renderDaily();
    if (view === 'history') renderHistory();
  }
  function setView(v) {
    view = v;
    $$('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.view === v));
    $('#board').classList.toggle('hidden', v !== 'board');
    $('#history').classList.toggle('hidden', v !== 'history');
    if (v === 'history') renderHistory(); else { renderBoard(); }
  }
  function newProject() {
    const color = PAPERS[S.projects.length % PAPERS.length];
    const p = { id: uid(), title: '', desc: '', column: 'andamento', color, order: projectsIn('andamento').length, createdAt: now() };
    S.projects.push(p);
    logEvent(p.id, 'Projeto criado');
    if (view !== 'board') setView('board');
    refresh();
    const c = $(`#board .card[data-id="${p.id}"]`);
    if (c) c.closest('.line-scroll').scrollLeft = 99999;
    openProject(p.id);
    setTimeout(() => $('#sheet .title-in')?.focus(), 380);
  }

  /* ---------- ações ---------- */
  function addTask(pid, root) {
    const inp = $('[data-in="task"]', root);
    const text = inp.value.trim();
    if (!text) { inp.focus(); return; }
    S.tasks.push({ id: uid(), projectId: pid, text, ownerId: S.ui.owner || null, createdAt: now(), doneAt: null });
    delete drafts[pid + ':task'];
    inp.value = '';
    inp.focus();
    refresh();
  }
  function addNote(pid, root) {
    const inp = $('[data-in="note"]', root);
    const text = inp.value.trim();
    if (!text) return;
    S.notes.push({ id: uid(), projectId: pid, kind: 'note', authorId: S.ui.speaker, text, ts: now() });
    delete drafts[pid + ':note'];
    inp.value = '';
    inp.focus();
    refresh();
  }
  function setColumn(pid, col, fromEl) {
    const p = proj(pid);
    if (!p || p.column === col) return;
    p.column = col;
    p.order = projectsIn(col).filter((q) => q.id !== pid).length;
    logEvent(pid, `Movido para “${colName(col)}”`);
    refresh();
    if (col === 'entregue' && fromEl) { const r = fromEl.getBoundingClientRect(); confetti(r.left + r.width / 2, r.top); }
  }

  document.addEventListener('click', (e) => {
    const menu = $('#menu');
    if (menu.classList.contains('open') && !e.target.closest('.menu-wrap')) menu.classList.remove('open');
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    const root = b.closest('.work');
    const pid = b.dataset.pid || root?.dataset.pid;
    const id = b.dataset.id;
    switch (act) {
      case 'close-sheet': closeSheet(); break;
      case 'set-col': setColumn(pid, b.dataset.col, b); break;
      case 'set-color': { const p = proj(pid); p.color = b.dataset.color; refresh(); break; }
      case 'del-project': {
        const p = proj(pid);
        if (!confirm(`Apagar o projeto “${p.title || 'Sem nome'}” e todo o histórico dele?`)) break;
        S.projects = S.projects.filter((q) => q.id !== pid);
        S.tasks = S.tasks.filter((t) => t.projectId !== pid);
        S.notes = S.notes.filter((n) => n.projectId !== pid);
        closeSheet(); refresh(); toast('Projeto apagado');
        break;
      }
      case 'add-task': addTask(pid, root); break;
      case 'toggle-task': {
        const t = S.tasks.find((x) => x.id === id);
        if (!t) break;
        if (t.doneAt) { t.doneAt = null; logEvent(t.projectId, `Reaberta: “${t.text}”`); refresh(); break; }
        const li = b.closest('.task');
        li.classList.add('completing');
        const r = b.getBoundingClientRect();
        confetti(r.left + 10, r.top + 10, 14);
        setTimeout(() => {
          t.doneAt = now();
          const who = member(t.ownerId);
          logEvent(t.projectId, `✓ ${who ? who.name + ' resolveu' : 'Resolvida'}: “${t.text}”`);
          refresh();
        }, 560);
        break;
      }
      case 'del-task': S.tasks = S.tasks.filter((t) => t.id !== id); refresh(); break;
      case 'add-note': addNote(pid, root); break;
      case 'del-note': S.notes = S.notes.filter((n) => n.id !== id); refresh(); break;
      case 'owner': S.ui.owner = b.dataset.mid || null; refresh(); break;
      case 'speaker': S.ui.speaker = b.dataset.mid; refresh(); break;
      case 'daily-go': dailyGo(+b.dataset.i); break;
      case 'daily-prev': dailyGo(S.activeDaily.idx - 1); break;
      case 'daily-next': dailyGo(S.activeDaily.idx + 1); break;
      case 'daily-end': endDaily(); break;
      case 'daily-cancel':
        if (confirm('Descartar essa daily? (as anotações e pendências continuam salvas nos projetos)')) { S.activeDaily = null; lastStageKey = ''; refresh(); }
        break;
      case 'summary-close': summaryId = null; refresh(); break;
      case 'copy-daily': { const rec = S.dailies.find((d) => d.id === b.dataset.did); if (rec) copyText(summaryText(rec)); break; }
      case 'del-daily':
        if (confirm('Apagar esse registro de daily?')) { S.dailies = S.dailies.filter((d) => d.id !== b.dataset.did); refresh(); }
        break;
      case 'team': menu.classList.remove('open'); openTeam(); break;
      case 'export': {
        menu.classList.remove('open');
        const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `varal-backup-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        toast('Backup baixado 💾');
        break;
      }
      case 'import': menu.classList.remove('open'); $('#importFile').click(); break;
      case 'reset':
        menu.classList.remove('open');
        if (confirm('Apagar TUDO (projetos, pendências, histórico)? Não dá pra desfazer.')) {
          const members = S.members; S = emptyState(); S.members = members; S.ui.speaker = members[0].id;
          closeSheet(); summaryId = null; refresh(); toast('Tudo limpo. Bora começar 🧺');
        }
        break;
      case 'member-add': {
        S.members.push({ id: uid(), name: '', color: MCOLORS[S.members.length % MCOLORS.length] });
        save(); openTeam(); setTimeout(() => $$('#memberList input').pop()?.focus(), 30);
        break;
      }
      case 'member-del': {
        if (S.members.length <= 1) { toast('Precisa ter pelo menos uma pessoa'); break; }
        S.members = S.members.filter((m) => m.id !== b.dataset.mid);
        S = normalize(S); save(); openTeam();
        break;
      }
      case 'member-color': {
        const m = member(b.dataset.mid);
        m.color = MCOLORS[(MCOLORS.indexOf(m.color) + 1) % MCOLORS.length];
        save(); openTeam();
        break;
      }
      case 'modal-close': closeModal(); break;
    }
  });

  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset.in) { const pid = t.closest('.work')?.dataset.pid; if (pid) drafts[pid + ':' + t.dataset.in] = t.value; return; }
    if (t.dataset.field) {
      const p = proj(t.dataset.pid);
      if (!p) return;
      p[t.dataset.field] = t.value;
      save();
      clearTimeout(boardT); boardT = setTimeout(renderBoard, 250);
      return;
    }
    if (t.dataset.member) {
      const m = member(t.dataset.member);
      if (m) { m.name = t.value; save(); const av = t.parentNode.querySelector('.av'); av.textContent = initials(t.value || '?'); }
    }
  });
  document.addEventListener('focusout', (e) => {
    const t = e.target;
    if (t.dataset.member) { const m = member(t.dataset.member); if (m && !m.name.trim()) { m.name = 'Sem nome'; t.value = m.name; save(); } }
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
  }, true);

  document.addEventListener('keydown', (e) => {
    const t = e.target;
    if (e.isComposing) return;
    if (t.classList?.contains('t-text') && t.isContentEditable) {
      if (e.key === 'Enter') { e.preventDefault(); t.blur(); }
      if (e.key === 'Escape') { const task = S.tasks.find((x) => x.id === t.dataset.id); t.textContent = task?.text || ''; t.blur(); }
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey && t.dataset?.in) {
      e.preventDefault();
      const root = t.closest('.work');
      if (t.dataset.in === 'task') addTask(root.dataset.pid, root); else addNote(root.dataset.pid, root);
      return;
    }
    if (e.key === 'Enter' && t.dataset?.field === 'title') { e.preventDefault(); $('[data-in="task"]', $('#sheet'))?.focus(); return; }
    if (e.key === 'Escape') {
      if ($('#modal').classList.contains('open')) { closeModal(); return; }
      if (isTyping()) { document.activeElement.blur(); return; }
      if (openId) { closeSheet(); return; }
      if (summaryId && !S.activeDaily) { summaryId = null; refresh(); return; }
      return;
    }
    if (isTyping() || $('#modal').classList.contains('open')) return;
    if (S.activeDaily) {
      if (e.key === 'ArrowRight') { e.preventDefault(); dailyGo(S.activeDaily.idx + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); dailyGo(S.activeDaily.idx - 1); }
      return;
    }
    if ((e.key === 'n' || e.key === 'N') && !e.metaKey && !e.ctrlKey && !openId) { e.preventDefault(); newProject(); }
    if (e.key === 'Enter' && t.classList?.contains('card')) openProject(t.dataset.id);
  });

  $('#board').addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove, { passive: false });
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  window.addEventListener('resize', () => $$('#board .line-track').forEach(layoutSag));
  $('#board').addEventListener('scroll', () => {}, { passive: true });

  $('#scrim').addEventListener('click', closeSheet);
  $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });
  $('#btnMenu').addEventListener('click', () => $('#menu').classList.toggle('open'));
  $('#btnNew').addEventListener('click', newProject);
  $('#btnDaily').addEventListener('click', startDaily);
  $('#tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-view]'); if (b) setView(b.dataset.view); });
  $('#importFile').addEventListener('change', (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const data = JSON.parse(r.result);
        if (!Array.isArray(data.projects)) throw new Error('formato');
        if (!confirm('Substituir tudo pelos dados desse backup?')) return;
        S = normalize(data); closeSheet(); summaryId = null; refresh(); toast('Backup importado ✓');
      } catch (err) { toast('Esse arquivo não parece um backup do Varal'); }
    };
    r.readAsText(f);
  });

  // relógio da daily
  setInterval(() => { if (S.activeDaily) { const t = $('#timer'); if (t) { t.innerHTML = timerHTML(); t.classList.toggle('over', now() - S.activeDaily.startedAt > DAILY_SECS * 1000); } } }, 1000);

  $('#today').textContent = fmtDay(now());
  renderBoard();
  renderDaily();
  setTimeout(() => $('#board').classList.remove('intro'), 1600);
  if (S.seeded) { delete S.seeded; save(); setTimeout(() => toast('Uns projetos de exemplo pra você brincar. Renomeia a equipe em ⋯'), 900); }
})();
