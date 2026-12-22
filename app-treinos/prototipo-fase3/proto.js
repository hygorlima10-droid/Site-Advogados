/* Protótipo da fase 3. Dados de exemplo em memória; nada é lido nem gravado. */
(function () {
  'use strict';
  const E = window.Engine, X = window.Exercises, Art = window.Art;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const nf = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
  // A data de exemplo é a sexta desta semana, para os treinos caberem antes dela.
  const today = E.addDays(E.weekKey(E.today()), 4);
  const when = (n, opts = { day: 'numeric', month: 'long' }) => new Intl.DateTimeFormat('pt-BR', opts).format(E.toDate(E.addDays(today, n)));

  const profile = { v: 1, screening: { status: 'ok', date: E.addDays(today, -40) }, goal1: 'massa', goal2: '', exp: 'm6', intensity: 'moderada', days: 3, minutes: 50, cardio: 15, equip: 'completa', split: 'auto', spare: [], priority: [], avoid: [], deficit: false, superset: true, methods: true, steps: { maq: 5, cabo: 2.5, halter: 2, barra: 2.5 } };
  const plan = E.buildPlan(profile, E.addDays(E.weekKey(today), -35));
  const ex = id => X.BY_ID[id];

  const S = {
    weeks: 4, done: 2, total: 16, unlocked: false, calm: false, tech: true,
    earned: { first: when(-39), week1: when(-28), evo: when(-30), t10: when(-16), streak4: when(-7) },
    latest: 'streak4', open: 0, series: 0, point: 5
  };
  const reduced = () => S.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.Motion = { reduced };

  const progress = id => ({ cycle: [S.unlocked ? 6 : 5, 6], t50: [S.total, 50], t100: [S.total, 100], back: [0, 1] })[id] || [1, 1];
  const nextId = () => S.unlocked ? 't50' : 'cycle';
  const requirement = { cycle: '6 semanas na mesma ficha', t50: '50 treinos', t100: '100 treinos', back: 'Voltar após 14 dias' };
  const tick = '<svg class="tick" viewBox="0 0 24 24" aria-hidden="true"><path data-draw d="M6.5 12.5l3.5 3.5 7.5-8"/></svg>';
  const chev = '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

  // ---------- telas ----------
  function hoje() {
    const w = plan.workouts[0];
    const left = 3 - S.done;
    return `<header data-rise><p class="date">${when(0, { weekday: 'long', day: 'numeric', month: 'long' })}</p><div class="top"><h1>Hoje</h1>
        <span class="pill"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2s1 4-2 7-5 4-5 8a6 6 0 0 0 12 0c0-3-1.5-5-3-6 0 2-1 3-2 3 1-3 1-8 0-12z"/></svg>${S.unlocked ? 5 : 4} semanas seguidas</span></div></header>
      <button type="button" class="stage" data-act="reload" aria-label="Carregar a barra de novo">
        ${Art.barbell(S.weeks, 'Barra com ' + S.weeks + ' anilhas, uma por semana cumprida')}
        <p><b><span data-count="${S.weeks}">${S.weeks}</span> semanas na barra.</b><br>${left ? 'Falta ' + left + ' treino para a próxima anilha.' : 'Semana cumprida. A próxima anilha vem na semana que vem.'}</p></button>
      <div data-rise><div class="week" role="img" aria-label="${S.done} de 3 treinos nesta semana">${[0, 1, 2].map(i => `<i>${i < S.done ? '<b data-grow></b>' : ''}</i>`).join('')}</div>
        <div class="week-label"><span><b>${S.done} de 3</b> treinos nesta semana</span><span>Semana 6 de 6</span></div></div>
      <section class="glass today" data-rise><h2>Treino A</h2><p class="muted">${w.name}</p>
        <div class="facts"><div><b data-count="${w.items.length}">${w.items.length}</b><span>exercícios</span></div><div><b data-count="${E.estimateMinutes(w)}">${E.estimateMinutes(w)}</b><span>minutos</span></div><div><b data-count="15">15</b><span>de cardio</span></div></div>
        <button type="button" class="btn primary wide tall shine" data-act="start">${W && !W.finished ? 'Continuar treino A' : 'Começar treino A'}</button>
        <div class="row other"><span class="muted">Fazer outro:</span><button type="button" class="btn small" data-act="soon">B</button><button type="button" class="btn small" data-act="soon">C</button></div></section>
      <section class="glass" data-rise id="level"><h3>Rumo ao nível 3</h3>
        <ul class="checks"><li><span class="count">${S.unlocked ? 1 : 0}/2</span>ciclos completos</li><li>${tick}89% dos treinos feitos</li><li>${tick}Sem dor nos últimos treinos</li></ul>
        <button type="button" class="btn wide" data-act="level">Ver o que muda no nível 3</button></section>
      <button type="button" class="glass teaser" data-rise data-act="go" data-i="3">
        <span class="stack-coins">${['evo', 't10', S.latest].map(id => `<span data-pop>${Art.coin(id)}</span>`).join('')}</span>
        <span class="grow"><b>${Object.keys(S.earned).length} de 9 medalhas</b><br><span class="muted">Próxima: ${Art.BY_ID[nextId()].name.toLowerCase()}</span></span>${chev.replace('class="chev"', 'class="chev" style="transform:rotate(-90deg)"')}</button>`;
  }

  function ficha() {
    const volume = E.weeklyVolume(plan);
    const groups = ['peito', 'costas', 'quadriceps', 'posterior', 'gluteo', 'ombro_lat', 'biceps', 'triceps'];
    return `<header data-rise><h1>Sua ficha</h1><p class="muted" style="margin-top:6px">Corpo inteiro, 3 dias, 50 minutos e 15 de cardio. Ganho de massa, nível 2.</p></header>
      ${plan.workouts.map((w, i) => `<section class="glass acc ${S.open === i ? 'open' : ''}" data-rise>
        <button type="button" data-act="acc" data-i="${i}" aria-expanded="${S.open === i}"><span class="letter">${w.id}</span><span class="grow"><b>${w.name}</b><br><span class="muted">${w.items.length} exercícios, ${E.estimateMinutes(w)} min</span></span>${chev}</button>
        <div class="acc-body"><ol>${w.items.map(it => `<li><span>${ex(it.ex).name}${it.ss ? '<em class="tag" style="font-style:normal">Bi set</em>' : ''}</span><b>${it.sets} × ${it.repMin}–${it.repMax}${ex(it.ex).timed ? ' s' : ''}</b></li>`).join('')}</ol></div></section>`).join('')}
      <section class="glass" data-rise><h3>Séries por músculo na semana</h3><p class="muted">A faixa verde é a meta do seu nível.</p>
        ${groups.map(m => { const v = volume[m] || 0; return `<div class="vol"><span>${X.MUSCLES[m]}</span><div class="track"><span class="band" style="left:${8 / 16 * 100}%;width:${4 / 16 * 100}%"></span><span class="fill" data-grow style="width:${Math.min(100, v / 16 * 100)}%"></span></div><b>${nf.format(v)}</b></div>`; }).join('')}</section>
      <button type="button" class="btn wide" data-rise data-act="soon">Gerar nova ficha</button>`;
  }

  const SERIES = () => [0, 3, 6].map((k, j) => {
    const it = plan.workouts[0].items[[0, 1, 2][j]], base = [18, 16, 35][j], step = [2, 2, 5][j];
    return { name: ex(it.ex).name, v: [0, 0, 1, 2, 2, 3].map((n, i) => base + n * step), d: [-37, -30, -23, -16, -9, -2] };
  });
  function chart() {
    const s = SERIES()[S.series], lo = Math.min(...s.v), hi = Math.max(...s.v), W = 340, H = 170;
    const x = i => 34 + i * ((W - 52) / 5), y = v => H - 30 - (v - lo) / (hi - lo || 1) * (H - 62);
    const pts = s.v.map((v, i) => `${x(i)},${y(v)}`).join(' L');
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Carga de ${s.name}: de ${lo} a ${hi} kg">
      <defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5B93FF" stop-opacity=".45"/><stop offset="1" stop-color="#5B93FF" stop-opacity="0"/></linearGradient></defs>
      ${[lo, (lo + hi) / 2, hi].map(v => `<line class="gl" x1="30" x2="${W - 8}" y1="${y(v)}" y2="${y(v)}"/><text class="ax" x="0" y="${y(v) + 4}">${nf.format(v)}</text>`).join('')}
      <path data-fade d="M${pts} L${x(5)},${H - 24} L${x(0)},${H - 24}Z" fill="url(#area)"/>
      <path class="ln" data-draw d="M${pts}"/>
      ${s.v.map((v, i) => `<circle data-dot class="dot ${i === S.point ? 'sel' : ''}" cx="${x(i)}" cy="${y(v)}" r="5"/><circle class="hit" data-act="point" data-i="${i}" cx="${x(i)}" cy="${y(v)}" r="20"/>`).join('')}
      <text class="ax" x="${x(0) - 6}" y="${H - 6}">${when(s.d[0], { day: '2-digit', month: '2-digit' })}</text><text class="ax" x="${x(5)}" y="${H - 6}" text-anchor="end">${when(s.d[5], { day: '2-digit', month: '2-digit' })}</text></svg>
      <p class="read" aria-live="polite"><b>${s.v[S.point]} kg</b> em ${when(s.d[S.point])}</p>`;
  }
  function evolucao() {
    const weeks = [2, 3, 3, 3, 3, S.done];
    const pattern = n => [0, 2, 4].slice(0, n);
    const todayCol = (E.toDate(today).getDay() + 6) % 7;
    return `<header data-rise><h1>Evolução</h1></header>
      <div class="big3" data-rise><div class="glass"><b data-count="${S.total}">${S.total}</b><span>treinos feitos</span></div><div class="glass"><b data-count="${S.weeks}">${S.weeks}</b><span>semanas cumpridas</span></div><div class="glass"><b data-count="${S.unlocked ? 5 : 4}">${S.unlocked ? 5 : 4}</b><span>semanas seguidas</span></div></div>
      <section class="glass" data-rise><h3>Carga por exercício</h3><div class="seg">${SERIES().map((s, i) => `<button type="button" data-act="series" data-i="${i}" aria-pressed="${i === S.series}">${s.name}</button>`).join('')}</div><div id="chart">${chart()}</div></section>
      <section class="glass" data-rise><h3>Seu ciclo</h3><p class="muted">Cada quadrado é um dia das últimas 6 semanas.</p>
        <div class="heat" role="img" aria-label="Treinos por semana: ${weeks.join(', ')}">${['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map(d => `<small>${d}</small>`).join('')}
        ${weeks.map((n, r) => Array.from({ length: 7 }, (_, c) => `<i data-cell class="${pattern(n).includes(c) ? 'on' : ''} ${r === 5 && c === todayCol ? 'now' : ''}"></i>`).join('')).join('')}</div></section>
      <section class="glass" data-rise><h3>Melhores marcas</h3><ul class="records">${SERIES().map(s => `<li><span>${s.name}</span><b>${s.v[5]} kg × 11</b></li>`).join('')}</ul></section>`;
  }

  function medalButton(id, small) {
    const m = Art.BY_ID[id], got = S.earned[id];
    return `<button type="button" class="medal" data-act="medal" data-id="${id}"><span data-pop ${small ? 'style="max-width:66px"' : ''}>${Art.coin(id, { locked: !got })}</span><b>${m.name}</b><small>${got || requirement[id]}</small></button>`;
  }
  function medalhas() {
    const got = Object.keys(S.earned), next = nextId(), [a, b] = progress(next);
    const latest = Art.BY_ID[S.latest], rest = Art.MEDALS.map(m => m.id).filter(id => !S.earned[id] && id !== next);
    const C = 2 * Math.PI * 45;
    return `<header data-rise class="top"><h1>Medalhas</h1><span class="pill">${got.length} de 9</span></header>
      <div class="count9" data-rise role="img" aria-label="${got.length} de 9 medalhas">${Array.from({ length: 9 }, (_, i) => `<i>${i < got.length ? '<b data-grow></b>' : ''}</i>`).join('')}</div>
      <section class="hero-medal"><button type="button" data-act="medal" data-id="${S.latest}" aria-label="Ver de perto: ${latest.name}" style="--size:208px">${Art.coin3d(S.latest, got.length ? S.earned[S.latest] : '')}</button>
        <h2 data-rise>${latest.name}</h2><p class="muted" data-rise>Sua medalha mais recente, de ${S.earned[S.latest]}.</p></section>
      <button type="button" class="glass next" data-rise data-act="medal" data-id="${next}">
        <span class="ring"><svg class="r" viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="45" stroke="rgba(255,255,255,.12)"/><circle data-ring cx="48" cy="48" r="45" stroke="#FFC53D" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - a / b)}"/></svg><span>${Art.coin(next, { locked: true })}</span></span>
        <span class="grow"><span class="muted">Próxima</span><br><h3>${Art.BY_ID[next].name}</h3><span class="muted">${a} de ${b} ${Art.BY_ID[next].unit}</span></span></button>
      <section data-rise><h3 style="margin-bottom:14px">Conquistadas</h3><div class="shelf">${got.map(id => medalButton(id)).join('')}</div></section>
      <section data-rise><h3 style="margin-bottom:14px">Ainda por vir</h3><div class="shelf">${rest.map(id => medalButton(id, true)).join('')}</div></section>`;
  }

  function voce() {
    const rows = [['Objetivo', 'Ganhar massa'], ['Experiência', '6 a 18 meses'], ['Dias por semana', '3'], ['Tempo de treino', '50 min'], ['Cardio', '15 min'], ['Academia', 'Completa']];
    return `<header data-rise><h1>Você</h1></header>
      <p class="proto">Protótipo com dados de exemplo. Nada é salvo.</p>
      <section class="glass profile" data-rise><span class="avatar" data-pop>${Art.coin('t10')}</span><div><h2>Nível 2</h2><p class="muted">${S.total} treinos desde ${when(-39)}.</p></div></section>
      <section class="glass rows" data-rise>${rows.map(([k, v]) => `<button type="button" data-act="soon"><span>${k}</span><span>${v}</span></button>`).join('')}</section>
      <section class="glass rows" data-rise>
        <button type="button" role="switch" aria-checked="${S.tech}" data-act="tech"><span>Técnicas avançadas</span><i class="switch"></i></button>
        <button type="button" role="switch" aria-checked="${S.calm}" data-act="calm"><span>Reduzir animações</span><i class="switch"></i></button></section>
      <section class="glass rows" data-rise><button type="button" data-act="soon"><span>Fazer backup</span><span>Arquivo</span></button><button type="button" data-act="soon"><span>Restaurar backup</span><span></span></button><button type="button" data-act="soon"><span style="color:var(--bad)">Apagar todos os meus dados</span><span></span></button></section>`;
  }

  const VIEWS = [hoje, ficha, evolucao, medalhas, voce];
  const TABS = [['Hoje', '<path d="M6 8v8M3 10v4M18 8v8M21 10v4M6 12h12"/>'], ['Ficha', '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v3H9zM9 11h6M9 15h4"/>'], ['Evolução', '<path d="M4 19h16M5 15l4-5 4 3 6-7"/>'], ['Medalhas', '<circle cx="12" cy="15" r="6"/><path d="M8.5 10L5 3h5l2 5 2-5h5l-3.5 7M12 13v4"/>'], ['Você', '<circle cx="12" cy="8" r="4"/><path d="M5 20c1-4 4-6 7-6s6 2 7 6"/>']];

  // ---------- animações de entrada ----------
  const anim = (el, frames, opts) => el.animate(frames, { easing: 'cubic-bezier(.23,1,.32,1)', fill: 'backwards', ...opts });
  function countUp(el) {
    const end = +el.dataset.count, t0 = performance.now();
    const step = t => { const k = Math.min(1, (t - t0) / 650); el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))).toLocaleString('pt-BR'); if (k < 1 && el.isConnected) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  function draw(el, delay = 120, duration = 750) {
    const len = el.getTotalLength();
    anim(el, [{ strokeDasharray: len, strokeDashoffset: len }, { strokeDasharray: len, strokeDashoffset: 0 }], { duration, delay, easing: 'cubic-bezier(.77,0,.175,1)' });
  }
  function enter(root) {
    if (reduced()) return;
    $$('[data-rise]', root).forEach((el, i) => anim(el, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: Math.min(i, 6) * 55 }));
    $$('[data-count]', root).forEach(countUp);
    $$('[data-grow]', root).forEach((el, i) => anim(el, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 600, delay: 150 + i * 60 }));
    $$('[data-draw]', root).forEach((el, i) => draw(el, 200 + i * 160, el.classList.contains('ln') ? 800 : 320));
    $$('[data-fade]', root).forEach(el => anim(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 600 }));
    $$('[data-dot]', root).forEach((el, i) => anim(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 250 + i * 120 }));
    $$('[data-cell]', root).forEach((el, i) => anim(el, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 300, delay: 250 + (i % 7 + Math.floor(i / 7)) * 45 }));
    $$('[data-pop]', root).forEach((el, i) => anim(el, [{ opacity: 0, transform: 'perspective(400px) rotateY(-70deg) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: 180 + i * 70 }));
    $$('[data-ring]', root).forEach(el => anim(el, [{ strokeDashoffset: el.getAttribute('stroke-dasharray') }, { strokeDashoffset: el.getAttribute('stroke-dashoffset') }], { duration: 900, delay: 250 }));
    Art.loadBar($('.bar-svg', root));
    const hero = $('.hero-medal .c3d', root);
    if (hero) introCoin(hero);
  }
  function introCoin(c) {
    const spin = $('.c-spin', c);
    anim(spin, [{ transform: 'rotateY(-200deg)' }, { transform: 'rotateY(0deg)' }], { duration: 1300, delay: 120, easing: 'cubic-bezier(.16,.8,.22,1)' });
    sweep(c, 700);
  }
  function sweep(c, delay) {
    $$('.sheen', c).forEach(r => { r.animate([{ transform: 'translateX(-160%) rotate(24deg)' }, { transform: 'translateX(380%) rotate(24deg)' }], { duration: 850, delay, easing: 'cubic-bezier(.45,.05,.3,1)' }); });
  }

  // ---------- abas ----------
  const pager = $('#pager'), pages = $$('.page'), tabs = $('#tabs');
  let current = 0, seen = new Set(), settle = 0, target = null;
  function drawTabs() {
    tabs.innerHTML = '<span class="ind" aria-hidden="true"></span>' + TABS.map(([name, icon], i) => `<button type="button" data-act="go" data-i="${i}" ${i === current ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg>${name}${i === 3 && S.fresh ? '<em class="dot-new"></em><span style="position:absolute;left:-999px">, nova medalha</span>' : ''}</button>`).join('');
    moveIndicator();
  }
  const moveIndicator = () => { const ind = $('.ind', tabs); if (ind) ind.style.transform = `translateX(${pager.scrollLeft / pager.clientWidth * 100}%)`; };
  function paint(i) { pages[i].innerHTML = VIEWS[i](); }
  function activate(i, force) {
    current = i;
    $$('button', tabs).forEach((b, k) => k === i ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    if (i === 3 && S.fresh) { S.fresh = false; drawTabs(); }
    if (!seen.has(i) || force) { seen.add(i); enter(pages[i]); }
  }
  pager.addEventListener('scroll', () => {
    moveIndicator();
    const at = pager.scrollLeft / pager.clientWidth, i = Math.round(at);
    // A entrada começa quando a aba aparece na borda, nunca com ela já na tela.
    if (target === null && Math.abs(at - current) > .02) {
      const coming = at > current ? Math.ceil(at) : Math.floor(at);
      if (pages[coming] && !seen.has(coming)) { seen.add(coming); enter(pages[coming]); }
    }
    // Numa troca por toque, as abas do caminho não contam como visitadas.
    if (target !== null) { if (Math.abs(pager.scrollLeft - target * pager.clientWidth) < 2) target = null; }
    else if (i !== current) activate(i);
    clearTimeout(settle);
    settle = setTimeout(() => pages.forEach((p, k) => { p.inert = k !== current; }), 140);
  }, { passive: true });
  function go(i) {
    if (i === current) { pages[i].scrollTo({ top: 0, behavior: 'smooth' }); activate(i, true); return; }
    pages.forEach(p => { p.inert = false; });
    target = i; activate(i);
    pager.scrollTo({ left: i * pager.clientWidth, behavior: reduced() ? 'auto' : 'smooth' });
  }
  ['pointerdown', 'touchstart', 'wheel'].forEach(t => pager.addEventListener(t, () => { target = null; }, { passive: true }));
  tabs.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    const i = Math.max(0, Math.min(4, current + d));
    go(i); $$('button', tabs)[i].focus();
  });
  addEventListener('resize', () => { pager.scrollLeft = current * pager.clientWidth; moveIndicator(); });

  // ---------- avisos, folha ----------
  const layer = $('#layer');
  let toastTimer = 0;
  function toast(text) {
    const t = $('#toast');
    t.textContent = text; t.classList.toggle('top-pos', !!layer.firstElementChild); t.classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 2600);
  }
  const hideToast = () => $('#toast').classList.remove('on');
  const appInert = () => { $('#app').inert = !!layer.firstElementChild; };
  function open(html) {
    const d = document.createElement('div'); d.innerHTML = html;
    const el = d.firstElementChild;
    layer.appendChild(el); appInert();
    const f = $('button', el); if (f) f.focus({ preventScroll: true });
    return el;
  }
  function close(el, frames = [{ opacity: 1 }, { opacity: 0 }], ms = 200) {
    if (!el || el.dataset.closing) return;
    el.dataset.closing = '1';
    const done = () => { el.remove(); appInert(); };
    if (reduced()) return done();
    el.animate(frames, { duration: ms, easing: 'cubic-bezier(.32,.72,0,1)', fill: 'forwards' }).onfinish = done;
  }
  function sheet(body) {
    hideToast();
    const el = open(`<div class="scrim" data-act="sheet-bg"><div class="sheet" role="dialog" aria-modal="true">${body}</div></div>`);
    if (!reduced()) { anim(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 }); anim($('.sheet', el), [{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 360, easing: 'cubic-bezier(.32,.72,0,1)' }); }
    return el;
  }
  const closeSheet = () => close($('.scrim', layer));

  // ---------- medalha de perto ----------
  function spinner(c) {
    let y = 0, x = 0, vy = 0, last = null, raf = 0, movedAt = 0;
    const spin = $('.c-spin', c), sheens = $$('.sheen', c);
    const apply = () => {
      spin.style.transform = `rotateX(${x}deg) rotateY(${y}deg)`;
      const s = (((y * 1.9) % 360) + 360) % 360 / 360 * 540 - 160;
      sheens.forEach(r => { r.style.transform = `translateX(${s}%) rotate(24deg)`; });
    };
    const rest = () => {
      const target = Math.round(y / 180) * 180;
      const step = () => {
        vy = (vy + (target - y) * .06) * .82; y += vy; x *= .85;
        apply();
        if (Math.abs(target - y) > .3 || Math.abs(vy) > .3) raf = requestAnimationFrame(step); else { y = target; x = 0; apply(); }
      };
      raf = requestAnimationFrame(step);
    };
    const glide = () => { vy *= .955; y += vy; apply(); if (Math.abs(vy) > 3) raf = requestAnimationFrame(glide); else rest(); };
    c.addEventListener('pointerdown', e => { if (last) return; cancelAnimationFrame(raf); spin.getAnimations().forEach(a => a.cancel()); last = e; vy = 0; c.setPointerCapture(e.pointerId); movedAt = 0; });
    c.addEventListener('pointermove', e => {
      if (!last || e.pointerId !== last.pointerId) return;
      vy = (e.clientX - last.clientX) * .8; y += vy; movedAt = e.timeStamp; x = Math.max(-28, Math.min(28, x - (e.clientY - last.clientY) * .3)); last = e; apply();
    });
    const up = e => { if (!last || e.pointerId !== last.pointerId) return; last = null; if (e.timeStamp - movedAt > 80) vy = 0; glide(); };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    return { flip() { cancelAnimationFrame(raf); spin.getAnimations().forEach(a => a.cancel()); y += 90; vy = 14; rest(); } };
  }
  let detailSpin = null;
  function detail(id) {
    const m = Art.BY_ID[id], got = S.earned[id], [a, b] = progress(id);
    const el = open(`<div class="detail" role="dialog" aria-modal="true" aria-label="${m.name}">
      <div class="drag" style="--size:min(270px,70vw)">${got ? Art.coin3d(id, got) : `<div style="width:var(--size);margin:0 auto">${Art.coin(id, { locked: true, detail: true })}</div>`}</div>
      <h2>${m.name}</h2><p>${m.text}</p>
      ${got ? `<p>Conquistada em ${got}. Arraste para girar.</p>` : `<p>${a} de ${b} ${m.unit}.</p><div class="track" style="width:220px;margin-top:12px"><span class="fill" data-grow style="width:${a / b * 100}%"></span></div>`}
      <div class="actions">${got ? `<button type="button" class="btn" data-act="flip">Virar a medalha</button><button type="button" class="btn primary" data-act="replay" data-id="${id}">Ver a comemoração</button>` : ''}
        <button type="button" class="btn quiet" data-act="detail-close">Fechar</button></div></div>`);
    detailSpin = got ? spinner($('.c3d', el)) : null;
    if (!reduced()) {
      anim(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
      anim($('.drag', el), [{ transform: 'scale(.86)' }, { transform: 'scale(1)' }], { duration: 420 });
      if (got) introCoin($('.c3d', el));
      $$('[data-grow]', el).forEach(e => anim(e, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 700, delay: 200 }));
    }
  }

  // ---------- comemoração ----------
  function chalk(canvas, x, y) {
    const dpr = Math.min(2, devicePixelRatio || 1), W = canvas.clientWidth, H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    const g = canvas.getContext('2d'); g.scale(dpr, dpr);
    const dust = Array.from({ length: 170 }, (_, i) => {
      const side = i % 2 ? 1 : -1, sp = 1.5 + Math.random() * 7;
      return { x: x + side * Math.random() * 95, y: y - 6 + Math.random() * 22, vx: side * sp * (.6 + Math.random() * 1.4), vy: -Math.random() * 6 + 1, r: .5 + Math.random() * Math.random() * 2.4, life: 450 + Math.random() * 800 };
    });
    const puffs = Array.from({ length: 10 }, (_, i) => ({ x: x + (i - 4.5) * 22, y: y + Math.random() * 14, r: 22 + Math.random() * 26, vx: (i - 4.5) * .7, life: 650 + Math.random() * 350 }));
    const t0 = performance.now();
    const frame = t => {
      const age = t - t0;
      g.clearRect(0, 0, W, H);
      puffs.forEach(p => {
        const k = age / p.life; if (k >= 1) return;
        const r = p.r * (1 + k * 2.2), px = p.x + p.vx * age / 16;
        const grad = g.createRadialGradient(px, p.y, 0, px, p.y, r);
        grad.addColorStop(0, `rgba(235,240,250,${.22 * (1 - k)})`); grad.addColorStop(1, 'rgba(235,240,250,0)');
        g.fillStyle = grad; g.beginPath(); g.arc(px, p.y, r, 0, 7); g.fill();
      });
      dust.forEach(p => {
        const k = age / p.life; if (k >= 1) return;
        p.vx *= .93; p.vy = p.vy * .95 + .12; p.x += p.vx; p.y += p.vy;
        g.fillStyle = `rgba(245,248,255,${.85 * (1 - k)})`; g.beginPath(); g.arc(p.x, p.y, p.r * (1 - k * .5), 0, 7); g.fill();
      });
      if (age < 1300 && canvas.isConnected) requestAnimationFrame(frame); else g.clearRect(0, 0, W, H);
    };
    requestAnimationFrame(frame);
  }
  function celebrate(id) {
    const m = Art.BY_ID[id];
    const el = open(`<div class="cele" role="dialog" aria-modal="true" aria-label="Medalha conquistada: ${m.name}">
      <div class="beam"></div>
      <p class="kicker">Medalha conquistada</p>
      <div style="--size:min(250px,66vw)">${Art.coin3d(id, S.earned[id])}</div>
      <h2>${m.name}</h2><p class="line">${m.text}</p>
      <div class="actions"><button type="button" class="btn primary tall" data-act="cele-close">Continuar</button></div>
      <canvas class="chalk" aria-hidden="true"></canvas></div>`);
    if (reduced()) return;
    const running = [];
    const run = (target, frames, opts) => running.push(anim(target, frames, { fill: 'both', ...opts }));
    const c = $('.c3d', el), fall = $('.c-fall', c), IMPACT = 640;
    run(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
    run(fall, [{ transform: 'translateY(-75vh)' }, { transform: 'translateY(0)' }], { duration: 480, delay: 160, easing: 'cubic-bezier(.5,0,.85,.5)' });
    running.push(fall.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-20px)' }, { transform: 'translateY(0)' }, { transform: 'translateY(-5px)' }, { transform: 'translateY(0)' }], { duration: 420, delay: IMPACT, easing: 'ease-in-out' }));
    run($('.c-spin', c), [{ transform: 'rotateY(-900deg)' }, { transform: 'rotateY(0deg)' }], { duration: 1500, delay: 160, easing: 'cubic-bezier(.12,.72,.18,1)' });
    run($('.c-floor', c), [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 480, delay: 160 });
    run($('.kicker', el), [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 760 });
    run($('h2', el), [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 440, delay: 900 });
    run($('.line', el), [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 400, delay: 1060 });
    run($('.actions', el), [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 360, delay: 1350 });
    running.push($('.beam', el).animate([{ transform: 'translateX(-160%) rotate(14deg)' }, { transform: 'translateX(340%) rotate(14deg)' }], { duration: 1100, delay: 900, easing: 'cubic-bezier(.45,.05,.3,1)' }));
    sweep(c, 1150);
    let hit = false;
    const impact = () => {
      if (hit || !el.isConnected) return;
      hit = true;
      const r = c.getBoundingClientRect();
      chalk($('.chalk', el), r.left + r.width / 2, r.bottom - 14);
      el.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(6px)' }, { transform: 'translateY(-3px)' }, { transform: 'translateY(0)' }], { duration: 240, composite: 'add' });
      if (navigator.vibrate) navigator.vibrate(30);
    };
    const timer = setTimeout(impact, IMPACT);
    // Um toque pula a animação.
    el.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; clearTimeout(timer); hit = true; running.forEach(a => { try { a.finish(); } catch (err) { /* já terminou */ } }); });
  }

  // ---------- treino ----------
  let W = null, tickTimer = 0;
  const EFFORT = [[0, '0', 'limite'], [1, '1', 'muito difícil'], [2, '2', 'difícil'], [3, '3', 'moderado'], [4, '4+', 'fácil']];
  const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  function newWorkout() {
    const w = plan.workouts[0];
    return { start: Date.now(), i: 0, effort: null, rest: 0, total: 90, finished: false, items: w.items.map((it, k) => ({ it, sets: [], w: ex(it.ex).eq === 'corpo' || ex(it.ex).timed ? 0 : [18, 16, 35, 30, 6, 0, 12, 20][k % 8], r: ex(it.ex).timed ? it.repMin + 10 : it.repMin + 2 })) };
  }
  const setsDone = () => W.items.reduce((a, x) => a + x.sets.length, 0), setsAll = () => W.items.reduce((a, x) => a + x.it.sets, 0);
  function exercise() {
    const x = W.items[W.i], it = x.it, e = ex(it.ex), n = x.sets.length;
    const full = n >= it.sets;
    return `<header data-head><h2>${e.name}</h2><p class="muted">${it.sets} séries de ${it.repMin}–${it.repMax} ${e.timed ? 's' : 'repetições'}. Exercício ${W.i + 1} de ${W.items.length}.</p></header>
      <ul class="sets">${Array.from({ length: it.sets }, (_, k) => { const s = x.sets[k]; return `<li class="${s ? 'done' : k === n ? 'now' : 'todo'}"><i>${s ? '✓' : k + 1}</i><span class="grow">${s ? (s.w ? nf.format(s.w) + ' kg × ' : '') + s.r + (e.timed ? ' s' : '') : k === n ? 'Série de agora' : 'A fazer'}</span>${s ? `<span class="muted">esforço ${s.e >= 4 ? '4+' : s.e}</span>` : ''}<span class="sweep"></span></li>`; }).join('')}</ul>
      ${full ? '' : `<div class="steppers">${e.timed || e.eq === 'corpo' ? '' : stepper('w', 'Carga, kg', x.w)}${stepper('r', e.timed ? 'Segundos' : 'Repetições', x.r)}</div>
      <div id="effort-box"><p class="muted" style="margin-bottom:6px">Quantas repetições ainda dava para fazer?</p><div class="effort" role="group" aria-label="Esforço">${EFFORT.map(([v, t, s]) => `<button type="button" data-act="effort" data-v="${v}" aria-pressed="${W.effort === v}">${t}<small>${s}</small></button>`).join('')}</div><p class="warn" role="alert" hidden>Toque em um número antes de concluir a série.</p></div>
      <div id="slot" aria-live="polite">${slot()}</div>`}`;
  }
  const stepper = (k, label, v) => `<div class="glass stepper"><span>${label}</span><output id="v-${k}"><b>${nf.format(v)}</b></output><div><button type="button" class="btn" data-act="step" data-k="${k}" data-d="-1" aria-label="Diminuir ${label}">−</button><button type="button" class="btn" data-act="step" data-k="${k}" data-d="1" aria-label="Aumentar ${label}">+</button></div></div>`;
  const segs = () => W.items.map((x, i) => `<i class="${i === W.i ? 'cur' : ''}"><b style="transform:scaleX(${x.sets.length / x.it.sets})"></b></i>`).join('');
  function startWorkout() {
    if (!W || W.finished) W = newWorkout();
    const el = open(`<div class="full" id="wk" role="dialog" aria-modal="true" aria-label="Treino A">
      <div class="wk-head"><button type="button" class="btn small" data-act="wk-leave">Voltar</button><div><span class="clock" id="clock">${clock((Date.now() - W.start) / 1000)}</span><small>Treino A</small></div><button type="button" class="btn small" data-act="wk-end">Encerrar</button></div>
      <div class="segs" id="segs">${segs()}</div>
      <div class="scroll"><div id="ex">${exercise()}</div></div></div>`);
    if (!reduced()) anim(el, [{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.32,.72,0,1)' });
    styleExercise();
    clearInterval(tickTimer);
    tickTimer = setInterval(tickClock, 250);
    tickClock();
    if (setsDone() === setsAll()) finishWorkout(true);
  }
  const styleExercise = () => $$('#ex > * + *').forEach(e => { e.style.marginTop = '14px'; });
  function redrawExercise(slide) {
    const box = $('#ex');
    if (!box) return;
    box.innerHTML = exercise(); styleExercise();
    $('#segs').innerHTML = segs();
    if (slide && !reduced()) anim(box, [{ opacity: 0, transform: 'translateX(60px)' }, { opacity: 1, transform: 'none' }], { duration: 320 });
  }
  function slot() {
    if (W.rest > Date.now()) return `<div class="rest" id="rest"><div class="dial"><svg viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="40" stroke="rgba(255,255,255,.12)"/><circle data-arc cx="48" cy="48" r="40" stroke="#FFC53D" stroke-dasharray="251.3" stroke-dashoffset="0"/></svg><b></b></div>
      <span class="grow">Descanso</span><button type="button" class="btn small" data-act="rest" data-d="-15" aria-label="Menos 15 segundos">−15</button><button type="button" class="btn small" data-act="rest" data-d="15" aria-label="Mais 15 segundos">+15</button><button type="button" class="btn small primary" data-act="rest-skip">Pular</button></div>`;
    return `<button type="button" class="btn primary wide tall" data-act="done">Concluir série ${W.items[W.i].sets.length + 1}</button>`;
  }
  function tickClock() {
    const c = $('#clock');
    if (!c || !W) return clearInterval(tickTimer);
    c.textContent = clock((Date.now() - W.start) / 1000);
    const r = $('#rest');
    if (!r) return;
    const left = Math.max(0, (W.rest - Date.now()) / 1000);
    $('b', r).textContent = clock(Math.ceil(left));
    $('[data-arc]', r).style.strokeDashoffset = 251.3 * (1 - left / W.total);
    if (left <= 0) { if (navigator.vibrate) navigator.vibrate([60, 60, 60]); endRest(); }
  }
  function endRest() {
    W.rest = 0;
    const box = $('#slot');
    if (!box) return;
    box.innerHTML = slot();
    if (!reduced()) anim(box.firstElementChild, [{ transform: 'scale(.94)', opacity: 0 }, { transform: 'scale(1.03)', opacity: 1 }, { transform: 'scale(1)' }], { duration: 300 });
  }
  function concludeSet(button) {
    const x = W.items[W.i];
    if (W.effort === null) {
      const g = $('#ex .effort');
      if (!reduced()) g.animate([0, -8, 8, -5, 5, 0].map(v => ({ transform: `translateX(${v}px)` })), { duration: 300 });
      $('#ex .warn').hidden = false;
      $('#effort-box').scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
      return;
    }
    x.sets.push({ w: x.w, r: x.r, e: W.effort });
    const n = x.sets.length, full = n >= x.it.sets, last = full && W.i === W.items.length - 1;
    W.effort = null;
    button.disabled = true; button.textContent = '✓ Série registrada';
    const li = $$('#ex .sets li')[n - 1];
    li.className = 'done'; $('i', li).textContent = '✓';
    if (!reduced()) {
      anim($('i', li), [{ transform: 'scale(.5)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 300 });
      $('.sweep', li).animate([{ transform: 'translateX(-100%)' }, { transform: 'translateX(100%)' }], { duration: 450, easing: 'ease-out' });
    }
    // O estado avança já; só o desenho espera a confirmação aparecer.
    if (!last) { W.total = 90; W.rest = Date.now() + 90000; if (full) W.i++; }
    $('#segs').innerHTML = segs();
    const mine = W;
    setTimeout(() => {
      if (W !== mine || W.finished || !$('#wk')) return;
      if (last) return finishWorkout(true);
      redrawExercise(full); tickClock();
      if (full) $('#wk .scroll').scrollTo({ top: 0 });
    }, reduced() ? 0 : 420);
  }
  function fillRest() {
    W.items.forEach(x => { while (x.sets.length < x.it.sets) x.sets.push({ w: x.w, r: x.r, e: 2 }); });
  }
  function finishWorkout(full) {
    if (!W || W.finished) return;
    W.finished = true;
    clearInterval(tickTimer);
    const minutes = Math.max(1, Math.round((Date.now() - W.start) / 60000));
    const sets = setsDone(), volume = W.items.reduce((a, x) => a + x.sets.reduce((b, s) => b + s.w * s.r, 0), 0);
    const first = full && !S.unlocked;
    if (first) { S.unlocked = true; S.done = 3; S.weeks = 5; S.earned.cycle = when(0); S.latest = 'cycle'; S.fresh = true; }
    if (full) S.total += 1;
    const wk = $('#wk');
    wk.innerHTML = `<div class="scroll summary">
      <div style="padding-top:max(10px,env(safe-area-inset-top))"><h1 data-rise>${full ? 'Treino concluído' : 'Treino incompleto'}</h1></div>
      <div class="big3" data-rise><div class="glass"><b data-count="${full ? 49 : minutes}">${full ? 49 : minutes}</b><span>minutos</span></div><div class="glass"><b data-count="${sets}">${sets}</b><span>de ${setsAll()} séries</span></div><div class="glass"><b data-count="${Math.round(volume)}">${Math.round(volume).toLocaleString('pt-BR')}</b><span>kg levantados</span></div></div>
      ${first ? `<div data-rise><div class="week">${[0, 1, 2].map(() => '<i><b data-grow></b></i>').join('')}</div><div class="week-label"><span><b>3 de 3</b> treinos nesta semana</span><span>Semana cumprida</span></div></div>
      <div class="stage">${Art.barbell(S.weeks, 'Barra com ' + S.weeks + ' anilhas')}<p data-rise><b>Uma anilha nova na barra.</b></p></div>
      <button type="button" class="btn primary wide tall shine" data-rise data-act="claim">Receber a medalha</button>`
        : full ? '<p class="muted" data-rise>Mais um treino na conta. A anilha desta semana já está na barra.</p>'
        : '<p class="muted" data-rise>No app, um treino incompleto fica salvo assim e só conta para a semana com metade das séries.</p>'}
      <button type="button" class="btn wide" data-rise data-act="wk-close">Voltar ao início</button></div>`;
    if (!reduced()) { enter(wk); if (first) Art.loadBar($('.bar-svg', wk), true); $$('.bar-svg .plate', wk).forEach(p => { if (+p.dataset.n < S.weeks - 1) p.getAnimations().forEach(a => a.cancel()); }); }
  }
  function leaveWorkout() {
    clearInterval(tickTimer);
    const wk = $('#wk');
    wk.id = '';
    close(wk, [{ transform: 'none' }, { transform: 'translateY(100%)' }], 300);
    const b = $('[data-act="start"]', pages[0]);
    if (b) b.textContent = W && !W.finished ? 'Continuar treino A' : 'Começar treino A';
  }
  function repaint() {
    VIEWS.forEach((_, i) => paint(i));
    seen = new Set([current]);
    drawTabs();
    enter(pages[current]);
  }

  // ---------- ações ----------
  const actions = {
    go: el => go(+el.dataset.i),
    soon: () => toast('No protótipo, este botão não faz nada.'),
    reload: el => Art.loadBar($('.bar-svg', el)),
    acc: el => {
      const i = +el.dataset.i; S.open = S.open === i ? -1 : i;
      $$('.acc', pages[1]).forEach((s, k) => { s.classList.toggle('open', k === S.open); $('button', s).setAttribute('aria-expanded', k === S.open); });
    },
    series: el => { S.series = +el.dataset.i; S.point = 5; $$('.seg button', pages[2]).forEach((b, k) => b.setAttribute('aria-pressed', k === S.series)); $('#chart').innerHTML = chart(); enter($('#chart')); },
    point: el => { S.point = +el.dataset.i; $('#chart').innerHTML = chart(); },
    medal: el => detail(el.dataset.id),
    flip: () => detailSpin && detailSpin.flip(),
    'detail-close': () => close($('.detail', layer)),
    replay: el => celebrate(el.dataset.id),
    'cele-close': () => close($('.cele', layer)),
    claim: el => { el.remove(); celebrate('cycle'); },
    tech: el => { S.tech = !S.tech; el.setAttribute('aria-checked', S.tech); },
    calm: el => { S.calm = !S.calm; el.setAttribute('aria-checked', S.calm); document.body.classList.toggle('calm', S.calm); },
    level: () => sheet(`<h2>Nível 3</h2><p class="muted">O convite para mudar de ficha aparece quando os três itens estiverem completos.</p><ul class="checks"><li>${tick}Mais séries por músculo na semana</li><li>${tick}Bi set para ganhar tempo</li><li>${tick}Drop set e rest-pause da semana 2 à 5</li></ul><button type="button" class="btn wide" data-act="sheet-close">Fechar</button>`),
    'sheet-close': closeSheet,
    'sheet-bg': (el, e) => { if (e.target === el) closeSheet(); },
    start: startWorkout,
    'wk-leave': leaveWorkout,
    'wk-close': () => { leaveWorkout(); W = null; repaint(); pages[current].scrollTop = 0; },
    step: el => {
      const x = W.items[W.i], k = el.dataset.k, d = +el.dataset.d;
      const inc = k === 'w' ? profile.steps[ex(x.it.ex).eq] || 2 : ex(x.it.ex).timed ? 5 : 1;
      x[k] = Math.max(0, x[k] + d * inc);
      const b = $('#v-' + k + ' b'); b.textContent = nf.format(x[k]);
      if (!reduced()) anim(b, [{ transform: `translateY(${d * 60}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 160 });
    },
    effort: el => { $('#ex .warn').hidden = true; W.effort = +el.dataset.v; $$('#ex .effort button').forEach(b => b.setAttribute('aria-pressed', b === el)); },
    done: el => concludeSet(el),
    rest: el => { W.rest = Math.max(Date.now() + 1000, W.rest + el.dataset.d * 1000); W.total = Math.max(W.total, (W.rest - Date.now()) / 1000); tickClock(); },
    'rest-skip': () => endRest(),
    'wk-end': () => {
      if (setsDone() === setsAll()) return finishWorkout(true);
      sheet(`<h2>Encerrar o treino?</h2><p class="muted">Você registrou ${setsDone()} de ${setsAll()} séries.</p>
        <button type="button" class="btn primary wide" data-act="fill">Preencher o resto e ver a comemoração</button><p class="muted" style="text-align:center;font-size:12.5px">Atalho só do protótipo.</p>
        <button type="button" class="btn wide" data-act="partial">Encerrar como incompleto</button><button type="button" class="btn quiet wide" data-act="sheet-close">Continuar treinando</button>`);
    },
    fill: () => { closeSheet(); fillRest(); finishWorkout(true); },
    partial: () => { closeSheet(); finishWorkout(false); }
  };
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (el && actions[el.dataset.act]) actions[el.dataset.act](el, e);
  });
  addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !layer.lastElementChild) return;
    const top = layer.lastElementChild;
    if (top.classList.contains('full')) leaveWorkout(); else close(top);
  });

  Art.defs();
  VIEWS.forEach((_, i) => paint(i));
  drawTabs();
  pages.forEach((p, i) => { p.inert = i !== 0; });
  (document.fonts ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 900))]) : Promise.resolve()).then(() => activate(0, true));
})();
