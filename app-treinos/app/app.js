/* Estado e eventos. */
(function () {
  'use strict';
  const E = window.Engine, X = window.Exercises, V = window.Views, Store = window.Store;
  const { esc, btn } = V;
  const $app = document.getElementById('app');
  const $sheet = document.getElementById('sheet-root');
  const $toast = document.getElementById('toast');
  const $layer = document.getElementById('layer');
  const TABS = ['hoje', 'fichas', 'evolucao', 'medalhas', 'voce'];
  const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const copy = v => JSON.parse(JSON.stringify(v));

  const S = {
    ready: false, mode: 'local', profile: null, plan: null, sessions: [], active: null,
    tab: 'hoje', inWorkout: false, onb: null, preview: null,
    input: { w: null, r: 10, rir: null }, hint: '', autoSet: null, stale: false, editSet: null, backTo: null, suggestion: null, pick: null,
    medals: null, dismissed: new Set(), open: new Set(), historyCount: 10, allRecords: false, editW: null, chartEx: '', chartPoint: null
  };

  const blankProfile = () => ({ goal1: '', goal2: '', exp: '', intensity: 'moderada', days: 3, minutes: 50, cardio: 15, split: 'auto', equip: 'completa', spare: [], priority: [], avoid: [], deficit: false, superset: true, methods: true, steps: { maq: 5, cabo: 2.5, halter: 2, barra: 2.5 } });
  const newOnboarding = (step, profile) => ({ step, adult: false, answers: {}, cleared: false, screened: null, profile: Object.assign(blankProfile(), profile ? copy(profile) : {}) });

  // ---------- abas com deslize ----------
  // Uma moldura fixa com uma página por aba, cada uma com a própria rolagem.
  const VIEWS = { hoje: V.today, fichas: V.plans, evolucao: V.progress, medalhas: V.medals, voce: V.you };
  let pager = null, settle = 0, others = 0, tapped = null;
  const paged = () => !!pager && pager.isConnected;
  const pageOf = tab => pager.querySelector(`[data-tab="${tab}"]`);
  const banner = () => S.mode === 'local' ? '<div class="note">Seus dados estão salvos só neste navegador.</div>' : '';
  // O endereço é trocado sem criar um passo no "voltar" do navegador.
  const setHash = () => { try { history.replaceState(history.state, '', '#' + S.tab); } catch (e) { /* endereço fixo */ } };
  const paint = tab => { pageOf(tab).innerHTML = `<div class="page">${VIEWS[tab](S)}${tab === 'hoje' ? banner() : ''}</div>`; };
  const setInert = () => { if (paged()) TABS.forEach(t => { pageOf(t).inert = t !== S.tab; }); };
  function markTab() {
    $app.querySelectorAll('.tabs a').forEach(a => a.getAttribute('href') === '#' + S.tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  }
  const visited = new Set();
  // A entrada toca uma vez por aba, e nunca escondida atrás de uma comemoração.
  function welcome(tab) {
    if (!paged() || visited.has(tab) || $layer.firstChild) return;
    if ((S.medals && E.MEDAL_IDS.some(id => S.medals.earned[id] && !S.medals.seen[id])) || window.Cardio.unseen().length) return;
    visited.add(tab);
    window.Motion.enter(pageOf(tab));
  }
  // Com o app aberto de um dia para o outro, semana, ciclo e avisos são refeitos.
  let day = E.today();
  function newDay() {
    if (day === E.today()) return false;
    day = E.today();
    return true;
  }
  function arrive(tab) { S.tab = tab; markTab(); setHash(); if (newDay()) render(); welcome(tab); }
  function buildPager() {
    document.body.classList.add('paged');
    window.scrollTo(0, 0);
    $app.innerHTML = `<main id="main" class="pager">${TABS.map(t => `<section class="tabpage" data-tab="${t}"></section>`).join('')}</main>${V.tabs(S.tab)}`;
    pager = $app.querySelector('.pager');
    paint(S.tab); later(900);
    pager.scrollLeft = TABS.indexOf(S.tab) * pager.clientWidth;
    pager.addEventListener('scroll', () => {
      const at = pager.scrollLeft / pager.clientWidth;
      // A entrada começa quando a aba aparece na borda, nunca com ela já na tela.
      if (tapped === null && Math.abs(at - TABS.indexOf(S.tab)) > .02) welcome(TABS[at > TABS.indexOf(S.tab) ? Math.ceil(at) : Math.floor(at)] || S.tab);
      // Numa troca por toque no menu, as abas do caminho não contam.
      if (tapped !== null) { if (Math.abs(at - tapped) * pager.clientWidth < 2) tapped = null; }
      else if (TABS[Math.round(at)] && TABS[Math.round(at)] !== S.tab) arrive(TABS[Math.round(at)]);
      clearTimeout(settle);
      settle = setTimeout(setInert, 140);
    }, { passive: true });
    ['pointerdown', 'touchstart', 'wheel'].forEach(t => pager.addEventListener(t, () => { tapped = null; paintOthers(); }, { passive: true }));
    setInert(); markTab(); setHash(); welcome(S.tab);
  }
  let pending = false;
  function paintOthers() {
    if (!pending || !paged()) return;
    pending = false; clearTimeout(others);
    TABS.forEach(t => { if (t !== S.tab) paint(t); });
  }
  function later(ms) { pending = true; clearTimeout(others); others = setTimeout(paintOthers, ms); }
  function go(tab) {
    if (!paged()) { S.tab = tab; setHash(); return render({ top: true }); }
    const smooth = window.Motion.reduced() ? 'auto' : 'smooth';
    if (tab === S.tab) return pageOf(tab).scrollTo({ top: 0, behavior: smooth });
    paintOthers();
    TABS.forEach(t => { pageOf(t).inert = false; });
    tapped = TABS.indexOf(tab);
    arrive(tab);
    pager.scrollTo({ left: tapped * pager.clientWidth, behavior: smooth });
    clearTimeout(settle);
    settle = setTimeout(setInert, 500);
  }
  function seeing(el) {
    const page = paged() && el.closest('.tabpage');
    if (page && page.dataset.tab !== S.tab) arrive(page.dataset.tab);
  }
  window.addEventListener('resize', () => { if (paged()) pager.scrollLeft = TABS.indexOf(S.tab) * pager.clientWidth; });

  // ---------- render ----------
  function render(opts = {}) {
    if (!S.ready) return;
    // Mantém abertos os treinos que estavam abertos na aba Ficha.
    $app.querySelectorAll('details[data-open]').forEach(d => d.open ? S.open.add(d.dataset.open) : S.open.delete(d.dataset.open));
    const active = document.activeElement, key = active && active.dataset ? active.dataset.k : null;
    const fills = [...$app.querySelectorAll('.progress s')].map(n => Number(n.dataset.p));
    let html = null;
    if (S.preview) html = V.preview(S);
    else if (S.onb) html = V.onboarding(S);
    else if (S.stale && S.active) html = V.stale(S);
    else if (S.inWorkout && S.active) html = V.workout(S);
    else if (S.mode === 'offline') html = `<div class="note">Sem conexão. Dá para terminar o treino: ele fica neste aparelho e vai para a sua conta depois. ${btn('reconnect', 'Tentar conectar', 'small')}</div>${VIEWS[S.tab](S)}`;
    let scope = $app;
    if (html !== null) {
      pager = null;
      document.body.classList.remove('paged');
      $app.innerHTML = `<main id="main" class="page full">${html}</main>`;
      if (opts.top) window.scrollTo(0, 0);
      nameInHeader();
      window.Motion.dashes($app.querySelectorAll('.progress s'), fills);
    } else {
      if (!paged()) buildPager();
      else {
        paint(S.tab);
        // A aba foi trocada por código (restaurar backup): o paginador e o menu acompanham.
        if (tapped === null && Math.round(pager.scrollLeft / pager.clientWidth) !== TABS.indexOf(S.tab)) {
          pager.scrollLeft = TABS.indexOf(S.tab) * pager.clientWidth; setInert(); markTab();
        }
        // As outras abas ficam para depois (ou para o primeiro toque); mudança só visual não as afeta.
        if (!opts.only) later(1200);
      }
      scope = pageOf(S.tab);
      if (opts.top) scope.scrollTop = 0;
    }
    const same = key && !opts.top ? scope.querySelector(`[data-k="${CSS.escape(key)}"]`) : null;
    if (same && !same.disabled) same.focus({ preventScroll: true });
    else if (opts.top || key) { const h = scope.querySelector('h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
    drawTimer();
    setTimeout(maybeCelebrate, 0);
  }

  // ---------- medalhas ----------
  // Conquistada uma vez, não se perde, mesmo que o treino seja apagado depois.
  function awardMedals() {
    if (!S.medals || S.mode === 'offline' || !S.plan) return;
    const { earned } = E.medalStatus(S.sessions, S.plan.days, S.plan.id);
    const fresh = Object.keys(earned).filter(id => !S.medals.earned[id]);
    if (!fresh.length) return;
    fresh.forEach(id => { S.medals.earned[id] = earned[id]; });
    Store.saveMedals(S.medals);
  }
  // Depois da abertura, outro aparelho ou outra aba podem ter conquistado ou mostrado medalhas:
  // lê a conta, soma e só então grava. Sem conseguir ler, não grava.
  let medalJob = Promise.resolve();
  function syncMedals() {
    medalJob = medalJob.then(async () => {
      if (S.mode === 'offline' || !S.plan) return;
      const remote = E.cleanMedals(await Store.readMedals());
      if (!S.plan) return; // apagaram tudo enquanto lia
      const next = E.mergeMedals(E.mergeMedals(remote, S.medals), { seen: Store.seenMedals() });
      const { earned } = E.medalStatus(S.sessions, S.plan.days, S.plan.id);
      Object.keys(earned).forEach(id => { if (!next.earned[id]) next.earned[id] = earned[id]; });
      S.medals = E.cleanMedals(next);
      if (JSON.stringify(S.medals) !== JSON.stringify(remote)) await Store.saveMedals(S.medals);
    }).catch(() => {});
    return medalJob;
  }
  let holding = false, spin = null, returnTo = null;
  function maybeCelebrate() {
    if (holding || window.Cardio.isOpen() || !paged() || $sheet.firstChild || $layer.firstChild) return;
    const train = S.medals ? E.MEDAL_RANK.filter(id => S.medals.earned[id] && !S.medals.seen[id]) : [];
    const cardio = window.Cardio.unseen();
    const ids = cardio.concat(train); // a de musculação, quando há, fica em destaque
    if (!ids.length) return;
    if (train.length) {
      train.forEach(id => { S.medals.seen[id] = true; });
      Store.rememberSeen(S.medals.seen);
      syncMedals();
    }
    if (cardio.length) window.Cardio.markSeen(cardio);
    const el = openLayer(V.celebration(S, ids));
    spin = window.Motion.celebrate(el);
  }
  // Troca de lugar com View Transitions; sem suporte ou com movimento reduzido, a troca é imediata.
  let moving = null, swapping = false; // swapping: a troca foi pedida e a tela nova ainda não entrou
  function swap(kind, change, after) {
    const done = () => { if (after) after(); };
    if (!document.startViewTransition || window.Motion.reduced() || document.hidden) { change(); return done(); }
    if (moving) moving.skipTransition();
    document.documentElement.dataset.vt = kind;
    swapping = true;
    let ran = false;
    const run = () => { if (ran) return; ran = true; swapping = false; return change(); };
    const t = moving = document.startViewTransition(run);
    setTimeout(run, 700); // se o navegador não chamar a troca, ela acontece assim mesmo
    const end = () => { if (moving === t) { moving = null; delete document.documentElement.dataset.vt; } done(); };
    t.finished.then(end, end); t.ready.catch(() => {});
    return t;
  }
  const MOVES = { start: 'forward', resume: 'forward', 'stale-continue': 'forward', leave: 'back', 'onb-start': 'forward', 'onb-next': 'forward', 'onb-back': 'back', 'plan-accept': 'forward', 'plan-adjust': 'back' };
  let medalFrom = null;
  const named = (el, on) => { if (el) el.style.viewTransitionName = on ? 'medal' : ''; };
  function openMedal(el) {
    const from = el.querySelector('.c3d, .coin');
    let layer = null, target = null;
    const open = () => { named(from, false); layer = openLayer(V.medalDetail(S, el.dataset.id)); target = layer.querySelector('.drag, .flat'); };
    medalFrom = from;
    if (!document.startViewTransition || window.Motion.reduced()) { open(); spin = window.Motion.detail(layer); return; }
    named(from, true);
    let ready;
    const turned = new Promise(ok => { ready = ok; });
    swap('medal', () => { open(); named(target, true); spin = window.Motion.detail(layer, turned); }, () => { named(target, false); ready(); });
  }
  function openLayer(html) {
    returnTo = document.activeElement;
    $toast.hidden = true;
    $layer.innerHTML = html;
    $app.inert = true;
    const el = $layer.firstElementChild, button = el.querySelector('button');
    if (button) button.focus({ preventScroll: true });
    return el;
  }
  function closeLayer() {
    const el = $layer.firstElementChild;
    if (!el || el.dataset.closing) return;
    el.dataset.closing = '1';
    if (spin) spin.stop();
    spin = null;
    const clear = () => {
      if ($layer.firstElementChild !== el) return;
      $layer.innerHTML = '';
      $app.inert = false;
      if (returnTo && document.contains(returnTo)) returnTo.focus({ preventScroll: true });
      welcome(S.tab);
    };
    const back = medalFrom && medalFrom.isConnected ? medalFrom : null, target = el.querySelector('.drag, .flat');
    medalFrom = null;
    if (window.Motion.reduced() || !el.animate) return clear();
    if (back && target && document.startViewTransition) {
      named(target, true);
      return swap('medal', () => { named(target, false); named(back, true); clear(); }, () => named(back, false));
    }
    el.style.pointerEvents = 'none';
    el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
    setTimeout(clear, 200);
  }

  // ---------- avisos e folhas ----------
  let toastTimer = 0, toastAction = null;
  function toast(text, label, action, ms = 5000) {
    clearTimeout(toastTimer);
    $toast.dataset.keep = ms ? '' : '1';
    toastAction = action || null;
    $toast.innerHTML = `<span>${esc(text)}</span>${label ? `<button type="button" class="btn small" data-act="toast-action">${esc(label)}</button>` : ''}`;
    $toast.classList.toggle('top', S.inWorkout);
    $toast.hidden = false;
    if (ms) toastTimer = setTimeout(() => { $toast.hidden = true; }, ms);
  }
  const saveError = () => toast('Não foi possível salvar. Verifique a conexão.', 'Tentar de novo', () => Store.retry(), 0);

  let sheetReturn = null, sheetHandler = null, sheetClosed = null;
  function openSheet(title, body, handler) {
    if (!$sheet.firstChild) sheetReturn = document.activeElement;
    $toast.hidden = true; // o aviso não pode cobrir os botões da folha
    sheetHandler = handler || null; sheetClosed = null;
    $sheet.innerHTML = `<div class="scrim" data-act="sheet-bg"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title"><div class="row between"><h2 id="sheet-title">${esc(title)}</h2>${btn('sheet-close', 'Fechar', 'small quiet')}</div>${body}</div></div>`;
    $app.inert = true;
    if (!window.CSSStartingStyleRule) window.Motion.rise($sheet.querySelector('.sheet')); // iOS antigo não anima a entrada pelo CSS
    $sheet.querySelector('[data-act="sheet-close"]').focus();
  }
  function closeSheet() {
    const scrim = $sheet.firstChild;
    if (!scrim) return;
    $app.inert = false; sheetHandler = null;
    const after = sheetClosed; sheetClosed = null;
    scrim.classList.add('closing');
    setTimeout(() => { if ($sheet.firstChild === scrim) { $sheet.innerHTML = ''; maybeCelebrate(); maybeAsk(); } }, 210);
    if (sheetReturn && document.contains(sheetReturn)) sheetReturn.focus({ preventScroll: true });
    if (after) after();
  }
  const confirmSheet = (title, text, label, yes) => openSheet(title, `<p>${esc(text)}</p>${btn('confirm-yes', label, 'danger block')}`, act => { if (act === 'confirm-yes') { closeSheet(); yes(); } });

  // ---------- ficha ----------
  function persistPlan() { Store.savePlan(S.plan); }
  function persistProfile() { Store.saveProfile(S.profile); }

  // O resultado da triagem vale na hora, mesmo que a pessoa abandone o questionário.
  function recordScreening(status) {
    const screening = { status, date: E.today() };
    const base = S.profile || Object.assign(blankProfile(), S.onb ? S.onb.profile : {});
    // A triagem muda o teto da meta de cardio: o que já passou fica como foi.
    if (base.screening && base.screening.status !== status) window.Cardio.keepGoal();
    S.profile = E.cleanProfile(Object.assign({}, base, { screening }));
    persistProfile();
    return screening;
  }
  function blockedNow() {
    if (E.canTrain(S.profile, S.plan) === 'ok') return false;
    S.inWorkout = false; render({ top: true });
    return true;
  }

  function generate() {
    const o = S.onb, p = o.profile;
    const screening = o.screened || (S.profile && S.profile.screening);
    if (!screening || screening.status === 'blocked') { S.onb.step = 'screening'; return render({ top: true }); }
    const profile = E.cleanProfile(Object.assign({}, p, { screening }));
    const plan = E.buildPlan(profile, E.today(), [], S.plan ? { plan: S.plan, sessions: S.sessions } : null);
    S.preview = { profile, plan };
    render({ top: true });
  }

  function exerciseChoices(title, list, pick) {
    const body = list.length ? `<ul class="list">${list.map(e => `<li><button type="button" class="done-set" style="border:0" data-act="choose" data-ex="${e.id}"><span>${esc(e.name)}<br><span class="muted">${X.MUSCLES[e.m]} · ${X.EQUIP[e.eq]}</span></span><span>Usar</span></button></li>`).join('')}</ul>`
      : '<p>Não há outro exercício compatível com o seu equipamento e restrições.</p>';
    openSheet(title, body, (act, el) => { if (act === 'choose') { closeSheet(); pick(el.dataset.ex); } });
  }

  function swapInPlan(wi, index, done) {
    const w = S.plan.workouts[wi], item = w.items[index];
    exerciseChoices('Trocar ' + X.BY_ID[item.ex].name, E.alternatives(item.ex, S.profile, w.items.map(i => i.ex)), id => {
      E.replaceItem(S.plan, S.profile, wi, index, id);
      if (done) done();
      persistPlan(); render(); toast('Exercício trocado.');
    });
  }
  function removeFromPlan(wi, index) {
    const before = copy(S.plan.workouts[wi].items);
    const planId = S.plan.id;
    E.removeItem(S.plan, wi, index);
    persistPlan(); render();
    toast('Exercício removido.', 'Desfazer', () => { if (S.plan.id !== planId) return; S.plan.workouts[wi].items = before; persistPlan(); render(); });
  }
  function startDeload() {
    S.plan.deloadUntil = E.addDays(E.today(), 6);
    S.plan.workouts.forEach(w => w.items.forEach(i => { S.plan.ack[i.ex] = S.plan.deloadUntil; }));
    persistPlan(); render({ top: true }); toast('Semana leve ativada por 7 dias.');
  }

  // ---------- treino ----------
  function startWorkout(index) {
    const w = S.plan.workouts[index], deload = E.isDeload(S.plan);
    const today = E.sessionPlan({ plan: S.plan, index, sessions: S.sessions, profile: S.profile });
    S.active = {
      id: uid('s'), planId: S.plan.id, workoutId: w.id, workoutName: w.name, date: E.today(), startedAt: Date.now(), deload,
      week: E.cycleInfo(S.plan, S.sessions).week, level: S.plan.level, swapped: [],
      items: today.map(i => Object.assign(i, { planned: i.sets, sets: [], pain: false, skipped: false })),
      idx: 0, restEndsAt: 0, restTotal: 0, finishing: false, feel: 'certo', badDay: false, cardioMin: 0, cardioSet: false,
      view: 'all', minimized: false, pauses: []
    };
    S.inWorkout = true; S.pick = null;
    prepare(); saveDraft(); render({ top: true });
  }
  // lastAt = última ação da pessoa; é o que define um treino abandonado.
  function saveDraft() {
    if (S.active) S.active.lastAt = Date.now();
    return Store.saveActive(S.active);
  }

  // Meta e valores iniciais da próxima série.
  function prepare() {
    const a = S.active, it = a.items[a.idx], ex = X.BY_ID[it.ex];
    S.editSet = null;
    const goal = { ex: it.ex, sets: it.planned, repMin: it.repMin, repMax: it.repMax, rir: it.rir, pyramid: it.pyramid, arr: it.arr, follower: !!it.ss && a.items.filter(o => o.ss === it.ss).indexOf(it) > 0 };
    const step = S.profile.steps[ex.eq] !== undefined ? S.profile.steps[ex.eq] : E.STEPS[ex.eq];
    S.suggestion = E.suggest(goal, E.exposures(it.ex, S.sessions), { today: a.date, step, deload: a.deload });
    const n = it.sets.length, i = Math.min(n, S.suggestion.reps.length - 1);
    const prev = it.sets[n - 1];
    const suggested = S.suggestion.weights[i];
    // Da segunda série em diante, o formulário repete o que foi feito na anterior. A pirâmide segue a ficha.
    const same = prev && !it.pyramid;
    const w = same || (prev && suggested === null) ? prev.w : suggested;
    const r = same ? prev.r : S.suggestion.reps[i];
    S.hint = ''; S.autoSet = null; S.offer = null;
    const adj = prev ? E.nextSet({
      item: goal, setIndex: n - 1, set: prev, step, calibrating: S.suggestion.kind === 'calibrar', raised: it.sets.some(x => x.auto === 1),
      noRaise: S.profile.screening.status !== 'ok' || a.deload || it.pain || it.pyramid || ['retorno', 'dor'].includes(S.suggestion.kind)
    }) : null;
    // O app sugere, a pessoa decide: a carga só muda se ela tocar em "Usar".
    if (adj) {
      S.hint = adj.note;
      if (adj.w !== w) S.offer = { w: adj.w, dir: adj.dir };
      else if (adj.dir) S.autoSet = { w: adj.w, dir: adj.dir };
    }
    S.input = { w, r, rir: null };
    S.prepared = { w, r: S.input.r };
    if (E.pendingStage(it, a.level)) {
      const last = it.sets[n - 1];
      S.hint = ''; S.autoSet = null; S.offer = null;
      S.input = { w: stageWeight(it), r: Math.max(1, Math.round(last.r * (it.method === 'drop' ? 0.6 : 0.35))), rir: null };
    }
  }
  // Carga da próxima etapa, sempre a partir da etapa anterior. null = não dá para baixar.
  function stageWeight(it) {
    const last = it.sets[it.sets.length - 1], done = last.stages || [];
    const eq = X.BY_ID[it.ex].eq, step = S.profile.steps[eq] !== undefined ? S.profile.steps[eq] : E.STEPS[eq];
    return E.stageLoad(it.method, done.length ? done[done.length - 1].w : last.w, step);
  }

  function showCurrent() { render({ top: true }); clearRest(); maybeAsk(); }
  function nameInHeader() {
    const head = $app.querySelector('.wk-head'), h = $app.querySelector('.exercise h1');
    if (head && h) head.classList.toggle('named', h.getBoundingClientRect().bottom < head.getBoundingClientRect().bottom);
  }
  window.addEventListener('scroll', nameInHeader, { passive: true });
  // Com o descanso rodando, rola o suficiente para "Concluir série" ficar acima do cronômetro.
  function clearRest() {
    const bar = $app.querySelector('.timer'), log = $app.querySelector('[data-act="log"]');
    if (!bar || !log) return;
    const over = log.getBoundingClientRect().bottom + 8 - bar.getBoundingClientRect().top;
    if (over > 0) window.scrollBy(0, over);
  }
  function goTo(i) {
    const a = S.active, was = a.idx;
    S.backTo = null;
    a.idx = Math.max(0, Math.min(a.items.length - 1, i));
    prepare(); saveDraft(); showCurrent();
    if (a.idx !== was) window.Motion.nextExercise($app.querySelector('.exercise'), a.idx < was ? -1 : 1);
  }
  function checkStale() {
    if (!S.active || S.active.finishing || !E.isStale(S.active)) return false;
    S.stale = true; S.inWorkout = false;
    return true;
  }
  // O tempo abandonado não entra na duração do treino.
  function closePause() {
    const a = S.active;
    a.pauses = (a.pauses || []).concat({ from: a.lastAt || a.startedAt, to: Date.now() });
    S.stale = false; a.minimized = false; S.inWorkout = true;
  }
  function askFinish() {
    const a = S.active, p = E.progressOf(a), any = a.items.some(i => i.sets.length);
    const end = () => { a.finishing = true; a.restEndsAt = 0; saveDraft(); render({ top: true }); };
    if (any && p.done >= p.planned) return end();
    openSheet(any ? 'Encerrar antes do fim?' : 'Encerrar treino', `
      <p>${any ? 'Você fez ' + p.done + ' de ' + p.planned + ' séries. Na próxima tela você salva o treino.' : 'Nenhuma série registrada ainda.'}</p>
      ${any ? btn('end-partial', 'Encerrar treino', 'primary block') : ''}${btn('end-keep', 'Continuar treinando', any ? 'block' : 'primary block')}${btn('end-drop', 'Descartar treino', 'danger block')}`, act => {
      closeSheet();
      if (act === 'end-partial') end();
      if (act === 'end-drop') actions.discard();
    });
  }

  function nextPending(from) {
    const a = S.active;
    for (let k = 1; k <= a.items.length; k++) {
      const i = (from + k) % a.items.length, x = a.items[i];
      if (!x.skipped && x.sets.length < x.planned) return i;
    }
    return -1;
  }

  function logSet() {
    const a = S.active, it = a.items[a.idx], ex = X.BY_ID[it.ex];
    const bodyweight = ex.eq === 'peso' || ex.eq === 'elas';
    const r = Math.round(Number(S.input.r));
    const w = bodyweight ? 0 : Number(S.input.w);
    if (!(r > 0)) return toast(ex.timed ? 'Informe os segundos.' : 'Informe as repetições.');
    if (!bodyweight && !(w > 0)) return toast('Informe a carga em kg.');
    $toast.hidden = true;
    const prior = S.editSet !== null ? it.sets[S.editSet] : it.asked ? it.sets[it.sets.length - 1] : null; // série extra herda
    const set = { w: Math.min(1000, w), r: Math.min(600, r), rir: prior ? prior.rir : null };
    if (S.editSet !== null) {
      const old = it.sets[S.editSet];
      if (old.at) set.at = old.at;
      if (old.auto && old.w === set.w) set.auto = old.auto;
      if (old.stages) set.stages = old.stages;
      it.sets[S.editSet] = set;
      if (S.backTo !== null) return goTo(S.backTo);
      prepare(); saveDraft(); return render();
    }
    set.at = Date.now();
    if (S.autoSet && S.autoSet.w === set.w) set.auto = S.autoSet.dir;
    it.sets.push(set); it.skipped = false;
    const row = 'set' + a.idx + '-' + (it.sets.length - 1), from = a.idx;
    const celebrateSet = () => {
      window.Motion.setDone($app.querySelector(`[data-k="${row}"]`));
      if (a.idx === from && S.hint) window.Motion.loadChanged($app.querySelector('.exercise'));
    };
    if (!it.sets.some(x => x.stages)) it.techDone = false;
    let without = '';
    if (E.pendingStage(it, a.level)) {
      if (stageWeight(it) !== null) {
        a.restEndsAt = 0;
        if (it.method === 'rp') { a.restTotal = 15; a.restEndsAt = Date.now() + 15000; }
        prepare(); saveDraft(); showForm(); return celebrateSet();
      }
      it.techDone = true; without = 'Não há carga menor neste equipamento; hoje sem drop set.';
    } else if (it.method && !it.techDone && it.sets.length === it.planned && set.rir === 0) without = 'Você já chegou ao limite; hoje sem técnica.';
    advance();
    celebrateSet();
    if (without) toast(without);
    maybeAsk();
  }

  // Esforço: perguntado quando o exercício (ou o grupo) termina.
  function due(it) {
    const a = S.active, over = x => x.skipped || x.sets.length >= x.planned;
    if (it.asked || it.pain || !it.sets.length || !it.sets.some(s => s.rir === null) || E.pendingStage(it, a.level)) return false;
    return it.ss ? a.items.filter(o => o.ss === it.ss).every(over) : over(it);
  }
  let askTimer = 0;
  function maybeAsk() {
    clearTimeout(askTimer);
    if (!S.active || !S.active.items.some(due)) return;
    askTimer = setTimeout(() => {
      const a = S.active;
      if (!a || a.finishing || !S.inWorkout || S.editSet !== null || $sheet.firstChild || $layer.firstChild || $rest.querySelector('.rest-full:not(.leaving)')) return;
      const list = a.items.map((it, i) => due(it) ? i : -1).filter(i => i >= 0);
      if (!list.length) return;
      // O exercício da tela está fechado e entra na pergunta: depois da resposta, vem o próximo.
      const here = a.items[a.idx], nx = nextPending(a.idx);
      openEffort(list, { then: list.includes(a.idx) && here.sets.length >= here.planned && nx >= 0 ? () => goTo(nx) : null, now: true });
    }, 450); // a série registrada aparece antes da pergunta
  }
  function openEffort(list, { again = false, then = null, now = false } = {}) {
    const a = S.active, left = new Set(list);
    const reps = list.every(i => !X.BY_ID[a.items[i].ex].timed);
    openSheet(reps ? 'Quantas repetições a mais daria para fazer?' : 'Como foi?', V.effortAsk(S, list), (act, el) => {
      if (act !== 'effort-pick') return;
      const i = Number(el.dataset.i), v = Number(el.dataset.v), it = a.items[i];
      it.sets.forEach(s => { if (again || s.rir === null) s.rir = v; }); // o que já foi registrado fica
      it.asked = true;
      el.parentNode.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c === el));
      window.Motion.tap(el);
      left.delete(i);
      saveDraft();
      if (left.size) return;
      const sheet = $sheet.firstChild;
      setTimeout(() => {
        if ($sheet.firstChild !== sheet || S.active !== a) return;
        if (i === a.idx && S.editSet === null) prepare();
        render(); closeSheet(); drawTimer();
      }, 180);
    });
    sheetClosed = () => { // fechar sem responder também conta: não insiste
      list.forEach(i => { a.items[i].asked = true; });
      saveDraft();
      if (!then) return;
      if (now) return then(); // o próximo exercício já entra atrás da pergunta que desce
      setTimeout(() => { if (S.active === a && S.inWorkout && !a.finishing && !$sheet.firstChild) then(); }, 230);
    };
    window.Motion.stagger($sheet.querySelectorAll('.chip'));
    drawTimer();
  }

  // Depois de uma série: próximo do grupo, próximo exercício ou próxima série, com o descanso certo.
  function advance() {
    const a = S.active, it = a.items[a.idx], ex = X.BY_ID[it.ex];
    const open = x => !x.skipped && x.sets.length < x.planned;
    const mates = it.ss ? a.items.filter(o => o !== it && o.ss === it.ss && open(o)) : [];
    const at = o => a.items.indexOf(o);
    // Bi set, tri set e super série: vai direto ao seguinte; o descanso vem no fim da volta.
    const later = mates.find(o => at(o) > a.idx && o.sets.length < it.sets.length);
    if (later) { a.restEndsAt = 0; return goTo(at(later)); }
    const anyLeft = a.items.some(open);
    a.restEndsAt = 0;
    if (anyLeft) { a.restTotal = it.ss ? Math.max(...a.items.filter(o => o.ss === it.ss).map(o => o.rest)) : it.rest; a.restEndsAt = Date.now() + a.restTotal * 1000; }
    if (mates.length) return goTo(at(mates.slice().sort((x, y) => x.sets.length - y.sets.length || at(x) - at(y))[0]));
    if (it.sets.length >= it.planned) {
      const nx = nextPending(a.idx);
      // Com pergunta a fazer, o exercício concluído fica na tela; o próximo entra depois da resposta.
      if (nx >= 0 && !due(it)) return goTo(nx);
      if (nx < 0) a.restEndsAt = 0;
    }
    prepare(); saveDraft(); render(); clearRest();
  }
  function showForm() {
    render();
    const form = $app.querySelector('[data-act="stage"]');
    if (form) { form.scrollIntoView({ block: 'end' }); window.scrollBy(0, 150); form.focus({ preventScroll: true }); }
  }
  function logStage() {
    const a = S.active, it = a.items[a.idx], ex = X.BY_ID[it.ex];
    const bodyweight = ex.eq === 'peso' || ex.eq === 'elas';
    const r = Math.round(Number(S.input.r)), w = bodyweight ? 0 : Number(S.input.w);
    if (!E.pendingStage(it, a.level)) return;
    if (!(r > 0)) return toast('Informe as repetições.');
    if (!bodyweight && !(w > 0)) return toast('Informe a carga em kg.');
    const last = it.sets[it.sets.length - 1];
    last.stages = (last.stages || []).concat({ w: Math.min(1000, w), r: Math.min(600, r) });
    if (E.pendingStage(it, a.level) && stageWeight(it) !== null) {
      if (it.method === 'rp') { a.restTotal = 15; a.restEndsAt = Date.now() + 15000; }
      prepare(); saveDraft(); return showForm();
    }
    it.techDone = true; advance();
    maybeAsk();
  }

  function markPain() {
    const a = S.active, it = a.items[a.idx];
    it.pain = true; saveDraft(); render();
    const used = a.items.map(i => i.ex);
    openSheet('Pare este exercício', `
      <div class="note bad">Dor no peito, desmaio ou falta de ar fora do normal: pare o treino e ligue para o SAMU, 192.</div>
      <p>Não insista com dor. O app não vai sugerir mais carga neste exercício. Se a dor persistir, procure avaliação.</p>
      ${btn('pain-swap', 'Ver substitutos', 'primary block')}${btn('pain-skip', 'Pular exercício', 'block')}`, act => {
      if (act === 'pain-swap') {
        closeSheet();
        exerciseChoices('Substituir', E.alternatives(it.ex, S.profile, used), id => swapNow(id, true));
      }
      if (act === 'pain-skip') { closeSheet(); skip(); }
    });
  }
  function swapNow(id, fromPain) {
    const a = S.active, it = a.items[a.idx];
    const tmp = { workouts: [{ items: [copy(it)] }] };
    const fresh = E.replaceItem(tmp, S.profile, 0, 0, id);
    // Trocar um exercício de bi set ou tri set desfaz o grupo de hoje.
    if (['bi', 'tri'].includes(E.groupType(it.ss))) { const id0 = it.ss; a.items.forEach(o => { if (o.ss === id0) o.ss = null; }); }
    Object.assign(fresh, { planned: it.planned, sets: [], pain: false, skipped: false, ss: it.ss, rir: it.rir, method: null, pos: it.pos, arr: it.ss ? it.arr : '' });
    // O registro da dor precisa ficar no histórico, mesmo com a troca.
    if (fromPain || it.sets.length) { it.skipped = true; it.replaced = true; it.ss = null; a.items.splice(a.idx + 1, 0, fresh); a.idx++; }
    else { a.swapped = (a.swapped || []).concat(it.ex); a.items[a.idx] = fresh; }
    a.restEndsAt = 0; prepare(); saveDraft(); render({ top: true });
  }
  function skip() {
    const a = S.active, it = a.items[a.idx];
    it.skipped = true; a.restEndsAt = 0;
    const nx = nextPending(a.idx);
    if (nx >= 0) { goTo(nx); return maybeAsk(); }
    saveDraft(); render();
    const list = a.items.map((x, i) => due(x) ? i : -1).filter(i => i >= 0);
    if (list.length) openEffort(list, { then: askFinish }); else askFinish();
  }

  let saving = false;
  async function saveSession() {
    const a = S.active;
    if (saving || !a) return;
    saving = true;
    const p = E.progressOf(a), lastSet = Math.max(0, ...a.items.flatMap(i => i.sets.map(x => x.at || 0)));
    const session = E.cleanSession({
      id: a.id, date: a.date, planId: a.planId, workoutId: a.workoutId, workoutName: a.workoutName, startedAt: a.startedAt, endedAt: lastSet || Date.now(),
      durationMin: E.durationMin(a), partial: p.done < p.planned,
      feel: a.feel, badDay: a.badDay, deload: a.deload, goalDays: S.plan.days,
      // 5. conta o treino inteiro, inclusive o que não foi feito
      plannedTotal: p.planned, cardioMin: a.cardioSet ? Number(a.cardioMin) || 0 : 0, swapped: a.swapped || [],
      items: a.items.filter(i => i.sets.length || i.pain || i.skipped)
    });
    const before = E.weekStats(S.sessions, S.plan.days), oldBest = E.records(S.sessions);
    S.sessions = S.sessions.filter(s => s.id !== session.id).concat(session);
    const after = E.weekStats(S.sessions, S.plan.days), best = E.records([session]);
    const prs = Object.keys(best).filter(id => oldBest[id] && (best[id].w > oldBest[id].w || (best[id].w === oldBest[id].w && best[id].r > oldBest[id].r)));
    S.active = null; S.inWorkout = false; S.tab = 'hoje'; setHash();
    holding = true; // a comemoração espera o treino ser gravado
    render({ top: true });
    const numbers = [[session.durationMin, 'minutos'], [a.items.reduce((t, i) => t + i.sets.length, 0), 'séries'], [V.liftedKg(a), 'kg movidos']].filter(n => n[0] > 0);
    const loadOf = r => (r.w ? V.nf.format(r.w) + ' kg × ' : '') + r.r;
    const lines = `<div class="big3">${numbers.map(([v, l]) => `<div><b class="big">${V.nf.format(v)}</b><span class="muted">${l}</span></div>`).join('')}</div>
      ${session.partial ? '<p>Treino incompleto: ' + p.done + ' de ' + p.planned + ' séries.</p>' : ''}${S.mode === 'offline' ? '<div class="note">Salvo neste aparelho. Vai para a sua conta quando o app abrir com conexão.</div>' : ''}${after.plates > before.plates ? V.barbell(after.plates) + '<div class="note ok"><b>Semana cumprida.</b> ' + (after.plates % 6 === 0 ? 'Barra completa, com seis anilhas.' : after.plates > 6 && after.plates % 6 === 1 ? 'Você começou uma barra nova; as anteriores continuam contadas.' : 'Uma anilha nova entrou na sua barra.') + '</div>' : `<p>${after.done} de ${after.goal} treinos nesta semana.</p>`}
      ${prs.length ? `<div class="panel"><h3>Recordes de hoje</h3><ul class="list">${prs.map(id => `<li><b>${esc(X.BY_ID[id].name)}</b><br>${loadOf(best[id])}<span class="muted">, antes ${loadOf(oldBest[id])}</span></li>`).join('')}</ul></div>` : ''}
      ${window.Cardio.invite(S)}
      ${btn('sheet-close', 'Concluir', 'primary block big-btn')}`;
    openSheet('Treino ' + session.workoutId + (session.partial ? ' salvo' : ' concluído'), lines, act => { if (act === 'c-start') window.Cardio.begin($sheet.querySelector('.cw')); });
    if (!window.Motion.reduced()) $sheet.querySelectorAll('.big3 .big').forEach(window.Motion.countUp);
    if (after.plates > before.plates) window.Art.loadBar($sheet.querySelector('.bar-svg'), true);
    const pending = Store.saveSession(session); // já deixa uma cópia neste aparelho
    saving = false;
    const ok = await pending;
    if (ok === false && S.mode !== 'cloud' && !S.active) {
      // Nada foi gravado: o treino volta a ficar em andamento.
      S.active = a; S.sessions = S.sessions.filter(x => x.id !== session.id);
      Store.saveActive(a); closeSheet(); holding = false; render({ top: true });
      return toast('Não foi possível gravar neste aparelho. Libere espaço ou faça um backup.', 'Backup', exportData, 0);
    }
    if (ok !== false && !S.active) Store.saveActive(null); // não apaga um treino começado enquanto salvava
    if (ok !== false) { await syncMedals(); window.Cardio.award(S); }
    holding = false;
    maybeCelebrate();
  }

  // ---------- cronômetro ----------
  // ---------- descanso ----------
  // Um relógio por vez: enquanto o descanso corre, o tempo do treino sai de cena (e continua contando).
  let timerShown = false, resting = false, closing = 0, audio = null, awake = null;
  const $rest = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'rest' }));
  const clockText = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  const dial = cls => `<div class="dial ${cls}"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28"/><circle class="arc" cx="32" cy="32" r="28"/></svg><b data-t role="timer" aria-label="Descanso restante"></b></div>`;
  const adjust = cls => btn('rest-adj', '−15 s', cls, 'data-d="-15" aria-label="Menos 15 segundos"') + btn('rest-adj', '+15 s', cls, 'data-d="15" aria-label="Mais 15 segundos"');

  // Som: preferência deste aparelho. O áudio só toca se for liberado dentro de um toque.
  const soundOn = () => { try { return localStorage.getItem('anilha.sound') !== 'off'; } catch (e) { return true; } };
  function unlockSound() {
    try { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; audio = audio || new A(); if (audio.state !== 'running') audio.resume(); } catch (e) { /* sem áudio */ }
  }
  function beep() {
    window.__beeps = (window.__beeps || 0) + 1;
    if (!soundOn() || !audio || audio.state !== 'running') return; // bipe atrasado confunde mais que ajuda
    try {
      [0, .22, .44].forEach((at, i) => {
        const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
        o.frequency.value = i === 2 ? 1320 : 990;
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.35, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .16);
        o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .18);
      });
    } catch (e) { /* sem áudio */ }
  }
  const speaker = () => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/>${soundOn() ? '<path d="M17 8.5a5 5 0 010 7M19.5 6a9 9 0 010 12"/>' : '<path d="M17 9l5 6M22 9l-5 6"/>'}</svg>`;
  // Tela acesa durante o descanso, onde o aparelho permitir.
  function keepAwake(on) {
    if (!on) { if (awake) { awake.release().catch(() => {}); awake = null; } return; }
    if (awake || !navigator.wakeLock || document.hidden) return;
    const lock = navigator.wakeLock.request('screen');
    awake = { release: () => lock.then(l => l.release()) };
    lock.then(l => l.addEventListener('release', () => { awake = null; }), () => { /* não permitido */ });
  }

  // Tela cheia só em descanso de verdade: nunca nos 15 s do rest-pause nem com etapa de técnica para anotar.
  const fits = a => a.restTotal >= 30 && !a.restCompact && !E.pendingStage(a.items[a.idx], a.level);
  function wantsFull(a) {
    return fits(a) && S.editSet === null && !a.items.some(due) && !$sheet.firstChild && !$layer.firstChild && Date.now() - (a.restEndsAt - a.restTotal * 1000) >= 700;
  }
  function upNext(a) {
    const it = a.items[a.idx], ex = X.BY_ID[it.ex], group = it.ss ? a.items.filter(o => o.ss === it.ss) : [it];
    const load = S.input.w ? V.nf.format(S.input.w) + ' kg × ' : '';
    return `<div class="panel up"><span class="muted">A seguir</span><b>${group.map(o => esc(X.BY_ID[o.ex].name)).join(' + ')}</b><span>${group.length > 1 ? esc(ex.name) + ': ' : ''}série ${Math.min(it.sets.length + 1, it.planned)} de ${it.planned} · ${load}${S.input.r}${ex.timed ? ' s' : ' reps'}</span></div>`;
  }
  function openRest(a) {
    clearTimeout(closing);
    $rest.innerHTML = `<div class="rest-full" role="dialog" aria-modal="true" aria-labelledby="rest-title">
      <button type="button" class="sound" data-act="rest-sound" aria-pressed="${soundOn()}" aria-label="Som no fim do descanso">${speaker()}</button>
      <h2 class="kicker" id="rest-title" tabindex="-1">Descanso</h2>${dial('huge')}<p class="late" role="status"></p>${upNext(a)}
      <div class="row adj">${adjust('big-btn')}</div>
      <button type="button" class="btn block big-btn main" data-act="rest-stop">Pular descanso</button>
      <div class="row more-rest">${btn('rest-tuck', 'Ver o treino', 'quiet')}${btn('rest-fix', 'Corrigir série', 'quiet')}</div></div>`;
    $app.inert = true;
    if (!$toast.dataset.keep) $toast.hidden = true; // um erro de gravação continua à vista
    const el = $rest.firstElementChild;
    el.querySelector('#rest-title').focus({ preventScroll: true });
    if (window.Motion.reduced()) return;
    const out = 'cubic-bezier(.23,1,.32,1)';
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: out });
    el.querySelector('.dial').animate([{ transform: 'translate(-30vw,36vh) scale(.26)' }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.32,.72,0,1)' });
    [...el.querySelectorAll('.kicker,.up,.adj,.main,.more-rest')].forEach((n, i) => n.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: 140 + i * 45, easing: out, fill: 'backwards' }));
  }
  function closeRest() {
    const el = $rest.firstElementChild;
    if (!el || el.classList.contains('leaving')) return;
    el.classList.add('leaving');
    maybeAsk();
    $app.inert = !!($sheet.firstChild || $layer.firstChild);
    const log = $app.querySelector('[data-act="log"]');
    if (log && !$app.inert) log.focus({ preventScroll: true });
    if (window.Motion.reduced()) { $rest.innerHTML = ''; return; }
    el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(28px)' }], { duration: 200, easing: 'cubic-bezier(.32,.72,0,1)', fill: 'forwards' });
    closing = setTimeout(() => { $rest.innerHTML = ''; }, 230);
  }
  // O relógio do treino sai e volta; o nome do treino ocupa o centro enquanto isso.
  function hideClock(on) {
    const box = $app.querySelector('.wk-time');
    if (box) {
      const changed = on !== resting;
      box.classList.toggle('resting', on);
      if (changed && !window.Motion.reduced()) box.querySelector('b').animate(on
        ? [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-12px) scale(.9)' }]
        : [{ opacity: 0, transform: 'translateY(-12px) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.23,1,.32,1)' });
    }
    resting = on;
  }
  // Fim do descanso: fica na tela até a pessoa tocar, contando há quanto tempo acabou.
  function showDone(a, over) {
    const el = $rest.querySelector('.rest-full:not(.leaving)');
    if (!el.classList.contains('done')) {
      el.classList.add('done');
      el.querySelector('.kicker').textContent = 'Hora da série';
      el.querySelectorAll('.adj,.more-rest [data-act="rest-fix"]').forEach(n => n.remove());
      const main = el.querySelector('.main');
      main.textContent = 'Começar série'; main.classList.add('primary');
      el.querySelector('[data-t]').textContent = '0:00';
      el.querySelector('.arc').style.strokeDashoffset = 0;
    }
    el.querySelector('.late').textContent = over >= 5 ? 'Terminou há ' + clockText(over) : '';
  }
  function alertEnd(a) {
    if (a.rang === a.restEndsAt) return;
    a.rang = a.restEndsAt;
    beep();
    try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) { /* sem vibração */ }
  }
  function drawTimer() {
    const slot = document.getElementById('timer-slot');
    const a = S.active;
    if (!slot || !a || !a.restEndsAt) {
      timerShown = false; if (slot) slot.innerHTML = '';
      hideClock(false); keepAwake(false); closeRest();
      return;
    }
    const left = Math.max(0, Math.ceil((a.restEndsAt - Date.now()) / 1000));
    let open = $rest.querySelector('.rest-full:not(.leaving)');
    if (left === 0) {
      alertEnd(a); keepAwake(false); slot.innerHTML = '';
      const wait = $sheet.querySelector('[data-rest]');
      if (wait) { wait.textContent = 'Descanso terminado. Hora da série.'; return; }
      if (!open && wantsFull(a)) { openRest(a); open = $rest.firstElementChild; }
      if (open) { hideClock(true); timerShown = true; return showDone(a, Math.floor((Date.now() - a.restEndsAt) / 1000)); }
      a.restEndsAt = 0; timerShown = false; hideClock(false); saveDraft();
      return toast('Descanso terminado.');
    }
    const frac = Math.min(1, left / Math.max(1, a.restTotal));
    if (!slot.firstChild) {
      slot.innerHTML = `<div class="timer"><button type="button" class="open" data-act="rest-full" aria-label="Ampliar o descanso">${dial('')}<span class="label">Descanso</span></button><div class="row">${adjust('small')}${btn('rest-stop', 'Pular', 'small quiet', 'aria-label="Pular descanso"')}</div></div>`;
      slot.style.display = 'contents';
    }
    hideClock(true); keepAwake(true);
    if (!open && wantsFull(a)) openRest(a);
    [slot, $rest].forEach(root => {
      const t = root.querySelector('[data-t]'), arc = root.querySelector('.arc');
      if (t) t.textContent = clockText(left);
      if (arc) arc.style.strokeDashoffset = 175.93 * (1 - frac);
    });
    const inSheet = $sheet.querySelector('[data-rest]');
    if (inSheet) inSheet.textContent = 'Descanso: ' + clockText(left);
    const big = $rest.querySelector('.rest-full');
    if (big) big.classList.toggle('last', left <= 3);
    timerShown = true;
  }
  setInterval(() => {
    if (!S.inWorkout || !S.active) return;
    if (S.active.restEndsAt) drawTimer();
    const el = $app.querySelector('[data-elapsed]'), text = V.clock(E.elapsedMs(S.active));
    if (el && el.textContent !== text) el.textContent = text;
  }, 250);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    if (S.ready) window.Cardio.refresh();
    if (S.inWorkout && checkStale()) return render({ top: true });
    if (timerShown) drawTimer();
    if (S.ready && !S.onb && !S.inWorkout && newDay()) render();
  });

  // ---------- backup ----------
  async function exportData() {
    const data = JSON.stringify({ app: 'anilha', v: 1, exportedAt: new Date().toISOString(), profile: S.profile, plan: S.plan, sessions: S.sessions, medals: S.medals || undefined, cardio: window.Cardio.backup(), active: S.active || undefined }, null, 1);
    if (!window.Cardio.available) toast('O backup sai sem o cardio, que está indisponível agora.', null, null, 0);
    const dl = Store.downloads();
    if (dl) {
      try { await dl.save({ filename: 'anilha-backup-' + E.today() + '.json', data }); return; }
      catch (e) { if (e && e.code === 'declined') return; }
    }
    openSheet('Backup', `<p>Copie o texto e guarde em um arquivo com final .json.</p><textarea readonly aria-label="Conteúdo do backup">${esc(data)}</textarea>${btn('copy-backup', 'Copiar', 'primary block')}`, act => {
      if (act !== 'copy-backup') return;
      const ta = $sheet.querySelector('textarea'); ta.select();
      navigator.clipboard.writeText(ta.value).then(() => toast('Backup copiado.'), () => toast('Selecione o texto e copie manualmente.'));
    });
  }
  async function importData(file) {
    let raw;
    try {
      if (file.size > 8e6) throw new Error('grande');
      raw = JSON.parse(await file.text());
      if (!raw || raw.app !== 'anilha') throw new Error('formato');
    } catch (e) { return toast('Este arquivo não é um backup do Anilha.'); }
    const profile = E.cleanProfile(raw.profile), plan = E.cleanPlan(raw.plan);
    const sessions = (Array.isArray(raw.sessions) ? raw.sessions : []).map(E.cleanSession).filter(Boolean);
    if (!profile || !plan) return toast('O backup está incompleto.');
    const cardios = raw.cardio && Array.isArray(raw.cardio.log) ? raw.cardio.log.filter(E.cleanCardioEntry).length : 0;
    openSheet('Restaurar backup', `<p>O arquivo tem uma ficha e ${sessions.length} treinos${cardios ? ' e ' + cardios + (cardios === 1 ? ' registro' : ' registros') + ' de cardio' : ''}. A ficha e as preferências atuais serão substituídas; os treinos serão somados aos que já existem.</p>${btn('import-yes', 'Restaurar', 'primary block')}`, async act => {
      if (act !== 'import-yes') return;
      closeSheet();
      toast('Restaurando…', null, null, 0);
      await syncMedals(); // tenta de novo se as medalhas da conta não tinham sido lidas
      const skipped = !S.medals && raw.medals;
      profile.screening = E.strictestScreening(S.profile && S.profile.screening, profile.screening); // restaurar não desfaz um alerta
      window.Cardio.keepGoal(); // antes de o perfil do arquivo entrar
      S.profile = profile; S.plan = plan; S.onb = null; S.preview = null;
      const ids = new Set(sessions.map(s => s.id));
      S.sessions = S.sessions.filter(s => !ids.has(s.id)).concat(sessions);
      if (S.medals) S.medals = E.mergeMedals(S.medals, raw.medals);
      // O treino que estava aberto volta junto, sem passar por cima de um que esteja em andamento aqui.
      const open = E.cleanActive(raw.active);
      const restored = !S.active && open && !S.sessions.some(s => s.id === open.id);
      if (restored) { open.minimized = true; S.active = open; S.inWorkout = false; }
      S.tab = 'hoje'; setHash(); render({ top: true });
      let ok = true;
      ok = (await Store.saveProfile(profile)) !== false && ok;
      ok = (await Store.savePlan(plan)) !== false && ok;
      for (const s of sessions) ok = (await Store.saveSession(s)) !== false && ok;
      const cardioOk = await window.Cardio.restore(raw.cardio);
      if (restored) ok = (await Store.saveActive(S.active)) !== false && ok;
      if (ok) { await syncMedals(); await window.Cardio.award(S); render(); }
      const left = [skipped && 'as medalhas', !cardioOk && 'o cardio'].filter(Boolean).join(' e ');
      if (ok) toast(left ? 'Backup restaurado, menos ' + left + '. Restaure de novo mais tarde.' : 'Backup restaurado.', null, null, left ? 0 : 5000); else saveError();
    });
  }

  // ---------- ações ----------
  const ONB = ['screening', 'goal', 'level', 'routine', 'place'];
  const actions = {
    'onb-start': () => { S.onb.step = 'screening'; render({ top: true }); },
    'onb-back': () => {
      const o = S.onb;
      if (o.step === 'clearance') o.step = 'screening';
      else if (o.step === 'screening') { if (S.plan) S.onb = null; else o.step = 'welcome'; }
      else if (o.step === 'goal' && S.plan) S.onb = null;
      else o.step = ONB[Math.max(0, ONB.indexOf(o.step) - 1)];
      render({ top: true });
    },
    'onb-next': () => {
      const o = S.onb;
      if (o.step === 'screening' && !V.screeningDone(o)) return;
      if (o.step === 'clearance' && !o.cleared) return;
      if (o.step === 'screening') {
        const risk = V.QUESTIONS.some(q => o.answers[q[0]]);
        if (risk) { o.screened = null; recordScreening('blocked'); o.step = 'clearance'; }
        else { o.cleared = false; o.screened = recordScreening('ok'); o.step = 'goal'; }
      } else if (o.step === 'clearance') { o.screened = recordScreening('cleared'); o.step = 'goal'; }
      else if (o.step === 'place') return generate();
      else o.step = ONB[ONB.indexOf(o.step) + 1];
      render({ top: true });
    },
    'plan-accept': () => {
      window.Cardio.keepGoal(); // antes de trocar o objetivo
      const asked = S.onb && S.onb.profile;
      S.profile = S.preview.profile; S.plan = S.preview.plan;
      window.Cardio.accept(asked);
      S.preview = null; S.onb = null; S.pick = null; S.editW = null; S.dismissed.clear();
      persistProfile(); persistPlan();
      S.tab = 'hoje'; setHash(); render({ top: true });
    },
    'plan-adjust': () => { S.preview = null; S.onb.step = 'goal'; render({ top: true }); },
    'new-plan': () => {
      if (S.active) return toast('Termine ou descarte o treino em andamento antes.');
      if (window.Cardio.busy()) return toast('Encerre o cardio antes.');
      const o = newOnboarding('goal', S.profile);
      window.Cardio.prefill(o.profile);
      o.screened = S.profile.screening; o.cleared = S.profile.screening.status === 'cleared';
      if (S.profile.screening.status === 'blocked' || E.clearanceExpired(S.profile)) return actions['redo-screening']();
      S.onb = o; render({ top: true });
    },
    // 7. ciclo novo: troca o que estagnou
    'new-cycle': () => actions['new-plan'](),
    later: el => {
      const snooze = S.plan.snooze || (S.plan.snooze = { stall: null, ease: 0 });
      if (el.dataset.ex === '_plan') snooze.stall = E.addDays(E.today(), 14);
      else snooze.ease = E.cycleInfo(S.plan, S.sessions).n;
      persistPlan(); render();
    },
    // O botão fica no mesmo lugar da tela, mesmo com a lista mudando de tamanho.
    'edit-w': el => {
      const i = Number(el.dataset.w), top = el.getBoundingClientRect().top;
      S.editW = S.editW === i ? null : i; render({ only: true });
      const now = paged() && pageOf(S.tab).querySelector(`[data-k="edit-wdata-w=${i}"]`);
      if (now) pageOf(S.tab).scrollTop += now.getBoundingClientRect().top - top;
    },
    'repeat-cycle': () => {
      S.plan.cycle = { n: E.cycleInfo(S.plan, S.sessions).n + 1, start: E.today() };
      persistPlan(); render({ top: true }); toast('Novo ciclo iniciado com a mesma ficha.');
    },
    stage: logStage,
    'stage-skip': () => { S.active.items[S.active.idx].techDone = true; advance(); maybeAsk(); },
    point: el => { S.chartPoint = Number(el.dataset.i); render({ only: true }); },
    'no-tech': el => {
      const items = S.plan.workouts[el.dataset.w].items, it = items[el.dataset.i], group = it.ss;
      if (['bi', 'tri'].includes(E.groupType(group))) items.forEach(o => { if (o.ss === group) o.ss = null; });
      it.method = null; persistPlan(); render(); toast('Sem técnica neste exercício.');
    },
    'fix-range': el => {
      const it = S.plan.workouts[el.dataset.w].items[el.dataset.i];
      const range = it.repMax <= 12 ? [10, 15] : [8, 12];
      it.repMin = range[0]; it.repMax = range[1];
      S.plan.ack[it.ex] = E.today(); persistPlan(); render(); toast('Nova faixa a partir do próximo treino.');
    },
    'fix-tech': el => {
      const it = S.plan.workouts[el.dataset.w].items[el.dataset.i];
      it.method = 'drop';
      S.plan.ack[it.ex] = E.today(); persistPlan(); render(); toast('Drop set na última série, da semana 2 à 5 do ciclo.');
    },
    'redo-screening': () => {
      if (S.active) return toast('Termine ou descarte o treino em andamento antes.');
      if (window.Cardio.busy()) return toast('Encerre o cardio antes.');
      S.onb = newOnboarding('screening', S.profile); render({ top: true });
    },
    start: el => { if (window.Cardio.busy()) return toast('Encerre o cardio antes de começar o treino.'); if (!blockedNow()) startWorkout(Number(el.dataset.i)); },
    pick: el => { S.pick = Number(el.dataset.i); render({ only: true }); },
    resume: () => {
      if (window.Cardio.busy()) return toast('Encerre o cardio antes de continuar o treino.');
      if (blockedNow()) return;
      if (checkStale()) return render({ top: true });
      S.inWorkout = true; S.active.minimized = false; prepare(); saveDraft(); showCurrent();
    },
    leave: () => { S.inWorkout = false; S.active.minimized = true; S.backTo = null; saveDraft(); render({ top: true }); },
    discard: () => confirmSheet('Descartar treino', 'As séries deste treino serão apagadas.', 'Descartar', () => { S.active = null; S.inWorkout = false; S.stale = false; Store.saveActive(null); render({ top: true }); }),
    list: () => openSheet('Treino ' + S.active.workoutId, V.workoutList(S), (act, el) => {
      if (act === 'pick-finish') { closeSheet(); return askFinish(); }
      if (act !== 'pick') return;
      const i = Number(el.dataset.i);
      closeSheet();
      if (i !== S.active.idx || S.editSet !== null) goTo(i);
    }),
    'stale-continue': () => { if (blockedNow()) return; closePause(); prepare(); saveDraft(); showCurrent(); },
    'stale-save': () => { closePause(); S.active.finishing = true; S.active.restEndsAt = 0; Store.saveActive(S.active); render({ top: true }); },
    reconnect: () => boot({}),
    next: () => { const n = nextPending(S.active.idx); goTo(n >= 0 ? n : S.active.idx + 1); },
    finish: askFinish,
    unfinish: () => { if (E.isStale(S.active)) closePause(); S.active.finishing = false; prepare(); saveDraft(); render({ top: true }); maybeAsk(); },
    'save-session': saveSession,
    step: el => {
      const f = el.dataset.f, it = S.active.items[S.active.idx], ex = X.BY_ID[it.ex];
      const size = f === 'r' ? (ex.timed ? 5 : 1) : (S.profile.steps[ex.eq] || 1);
      const next = Math.max(0, Math.round(((Number(S.input[f]) || 0) + Number(el.dataset.d) * size) * 100) / 100);
      S.input[f] = next;
      const field = $app.querySelector(`input[name="${f}"]`);
      if (field) { field.value = next; window.Motion.nudge(field, Number(el.dataset.d)); }
    },
    log: logSet,
    'edit-set': el => {
      const x = Number(el.dataset.x), i = Number(el.dataset.i);
      if (x !== S.active.idx) { S.active.idx = x; prepare(); }
      const set = S.active.items[x].sets[i];
      S.editSet = i; S.input = { w: set.w || null, r: set.r, rir: set.rir }; render();
      const form = $app.querySelector('[data-act="log"]');
      if (form) form.scrollIntoView({ block: 'center' });
    },
    'use-w': () => {
      const o = S.offer;
      if (!o) return;
      S.input.w = S.prepared.w = o.w;
      if (o.dir) S.autoSet = { w: o.w, dir: o.dir };
      S.offer = null; S.hint = '';
      render(); window.Motion.loadChanged($app.querySelector('.exercise'));
    },
    'cancel-edit': () => { if (S.backTo !== null) return goTo(S.backTo); prepare(); render(); },
    'del-set': () => { const it = S.active.items[S.active.idx]; it.sets.splice(S.editSet, 1); if (!it.sets.some(x => x.stages)) it.techDone = false; if (!it.sets.length) it.asked = false; prepare(); saveDraft(); render(); },
    effort: () => openEffort([S.active.idx], { again: true }),
    'load-feel': el => { const it = S.active.items[S.active.idx]; it.sets[it.sets.length - 1].rir = Number(el.dataset.v); saveDraft();
      const now = { ...S.input }, was = S.prepared || {};
      prepare();
      if (now.w !== was.w) S.input.w = now.w;
      // Quem diz como a carga ficou está pedindo o ajuste: ele entra, a não ser que a carga já tenha sido mexida.
      else if (S.offer) { S.input.w = S.prepared.w = S.offer.w; if (S.offer.dir) S.autoSet = { w: S.offer.w, dir: S.offer.dir }; S.offer = null; }
      if (now.r !== was.r) S.input.r = now.r;
      render(); window.Motion.loadChanged($app.querySelector('.exercise')); },
    'extra-set': () => { const it = S.active.items[S.active.idx]; it.planned = Math.min(6, it.planned + 1); prepare(); saveDraft(); render(); },
    skip,
    tip: () => { const ex = X.BY_ID[S.active.items[S.active.idx].ex]; openSheet(ex.name, `<p>${esc(ex.tip)}</p><p class="muted">Amplitude completa e sem dor. Controle a descida.</p>`); },
    pain: markPain,
    'swap-now': () => {
      const a = S.active, it = a.items[a.idx];
      exerciseChoices('Trocar hoje', E.alternatives(it.ex, S.profile, a.items.map(i => i.ex)), id => swapNow(id, false));
    },
    'rest-adj': el => { const a = S.active; a.restEndsAt = Math.max(Date.now(), a.restEndsAt + Number(el.dataset.d) * 1000); a.restTotal = Math.max(1, a.restTotal + Number(el.dataset.d)); saveDraft(); drawTimer(); },
    'rest-stop': () => { S.active.restEndsAt = 0; saveDraft(); drawTimer(); },
    'rest-tuck': () => {
      S.active.restCompact = true;
      if (S.active.restEndsAt <= Date.now()) S.active.restEndsAt = 0;
      saveDraft(); closeRest(); drawTimer(); clearRest();
    },
    'rest-full': () => { S.active.restCompact = false; saveDraft(); openRest(S.active); drawTimer(); },
    'rest-fix': () => {
      let last = null;
      S.active.items.forEach((it, x) => it.sets.forEach((set, i) => { if (!last || (set.at || 0) > last.at) last = { x, i, at: set.at || 0 }; }));
      closeRest();
      S.backTo = last && last.x !== S.active.idx ? S.active.idx : null;
      if (last) actions['edit-set']({ dataset: { x: last.x, i: last.i } });
    },
    'rest-sound': el => {
      try { localStorage.setItem('anilha.sound', soundOn() ? 'off' : 'on'); } catch (e) { /* sem armazenamento */ }
      unlockSound(); el.innerHTML = speaker(); el.setAttribute('aria-pressed', soundOn()); if (soundOn() && audio) audio.resume().then(beep, () => {});
    },

    sets: el => {
      const items = S.plan.workouts[el.dataset.w].items, it = items[el.dataset.i];
      const n = Math.max(1, Math.min(6, it.sets + Number(el.dataset.d)));
      items.filter(o => o === it || (it.ss && o.ss === it.ss)).forEach(o => { o.sets = n; });
      persistPlan(); render();
    },
    'swap-plan': el => swapInPlan(Number(el.dataset.w), Number(el.dataset.i)),
    remove: el => removeFromPlan(Number(el.dataset.w), Number(el.dataset.i)),
    add: el => {
      const wi = Number(el.dataset.w), have = S.plan.workouts[wi].items.map(i => i.ex), level = E.effective(S.profile).level;
      const list = X.LIST.filter(e => !have.includes(e.id) && E.allowed(e, S.profile, level)).sort((a, b) => X.MUSCLES[a.m].localeCompare(X.MUSCLES[b.m], 'pt-BR'));
      exerciseChoices('Adicionar exercício', list, id => { E.addItem(S.plan, S.profile, wi, id); persistPlan(); render(); toast('Exercício adicionado.'); });
    },

    'fix-add_set': el => {
      const items = S.plan.workouts[el.dataset.w].items, it = items[el.dataset.i];
      const n = Math.min(6, it.sets + 1);
      items.filter(o => o === it || (it.ss && o.ss === it.ss)).forEach(o => { o.sets = n; });
      S.plan.ack[it.ex] = E.today(); persistPlan(); render(); toast('Uma série a mais a partir do próximo treino.');
    },
    'fix-swap': el => {
      const wi = Number(el.dataset.w), i = Number(el.dataset.i), id = el.dataset.ex;
      swapInPlan(wi, i, () => { S.plan.ack[id] = E.today(); });
    },
    'fix-remove': el => {
      const id = el.dataset.ex;
      S.profile.avoid = Array.from(new Set(S.profile.avoid.concat(id))); persistProfile();
      S.plan.workouts.forEach(w => { for (let i = w.items.length - 1; i >= 0; i--) if (w.items[i].ex === id) E.removeItem(S.plan, S.plan.workouts.indexOf(w), i); });
      persistPlan(); render(); toast('Exercício retirado da ficha.');
    },
    'fix-deload': startDeload,
    deload: startDeload,
    'deload-end': () => { S.plan.deloadUntil = null; persistPlan(); render(); },
    dismiss: el => { S.dismissed.add(el.dataset.ex); S.plan.ack[el.dataset.ex] = E.today(); persistPlan(); render(); },

    'go-today': () => go('hoje'),
    more: () => { S.historyCount += 20; render({ only: true }); },
    'all-records': () => { S.allRecords = true; render({ only: true }); },
    exercise: el => {
      const ex = X.BY_ID[el.dataset.ex], h = E.exposures(ex.id, S.sessions).filter(x => x.sets.length).reverse().slice(0, 20);
      const top = E.records(S.sessions)[ex.id], est = top ? E.e1rm(top.w, top.r) : null;
      openSheet(ex.name, `${est ? `<p>Máximo estimado para 1 repetição: <b>${V.nf.format(est)} kg</b></p>` : ''}<ul class="list">${h.map(x => `<li><b>${V.fmtDate(x.date)}</b>${x.deload ? ' <span class="tag">semana leve</span>' : ''}${x.pain ? ' <span class="tag">dor</span>' : ''}<div class="muted">${V.effortLines(ex, x.sets)}</div></li>`).join('')}</ul>`);
    },
    session: el => {
      const s = S.sessions.find(x => x.id === el.dataset.id);
      if (!s) return;
      openSheet('Treino ' + s.workoutId + ', ' + V.fmtDate(s.date), `<ul class="list">${s.items.map(i => `<li><b>${esc(X.BY_ID[i.ex].name)}</b>${i.pain ? ' <span class="tag">dor</span>' : ''}<div class="muted">${i.sets.length ? V.effortLines(X.BY_ID[i.ex], i.sets) : 'Sem séries'}</div></li>`).join('')}</ul>${s.cardioMin ? `<p>Cardio: ${s.cardioMin} min</p>` : ''}${btn('session-delete', 'Apagar este treino', 'danger block')}`, act => {
        if (act !== 'session-delete') return;
        closeSheet();
        S.sessions = S.sessions.filter(x => x.id !== s.id); Store.deleteSession(s.id); render();
        toast('Treino apagado.', 'Desfazer', () => { S.sessions.push(s); Store.saveSession(s); render(); }, 8000);
      });
    },

    medal: openMedal,
    'layer-close': closeLayer,

    unavoid: el => { S.profile.avoid = S.profile.avoid.filter(i => i !== el.dataset.ex); persistProfile(); render(); },
    export: exportData,
    wipe: () => confirmSheet('Apagar tudo', 'Perfil, ficha e todo o histórico serão apagados. Não dá para desfazer. Se quiser guardar, faça um backup antes.', 'Apagar tudo', async () => {
      toast('Apagando…', null, null, 0);
      let ok = false;
      window.Cardio.halt();
      try { ok = await Store.deleteAll(S.sessions); } catch (e) { ok = false; }
      if (!ok) { window.Cardio.halt(false); return saveError(); }
      window.Cardio.reset();
      Object.assign(S, { profile: null, plan: null, sessions: [], medals: E.cleanMedals(null), active: null, inWorkout: false, tab: 'hoje', onb: newOnboarding('welcome') });
      $toast.hidden = true; setHash(); render({ top: true });
    })
  };

  document.addEventListener('click', ev => {
    if (S.inWorkout) unlockSound();
    const link = ev.target.closest('.tabs a');
    if (link) { ev.preventDefault(); return go(link.getAttribute('href').slice(1)); }
    const el = ev.target.closest('[data-act]');
    if (!el || el.disabled) return;
    const act = el.dataset.act;
    if (act === 'toast-action') { $toast.hidden = true; if (toastAction) toastAction(); return; }
    if (act === 'sheet-close') return closeSheet();
    if (act === 'sheet-bg') { if (ev.target === el) closeSheet(); return; }
    if (act === 'layer-close') return closeLayer();
    if ($sheet.contains(el)) { if (sheetHandler) sheetHandler(act, el); return; }
    seeing(el);
    if (!actions[act] || swapping) return;
    if (MOVES[act] && !$sheet.firstChild) swap(MOVES[act], () => actions[act](el));
    else actions[act](el);
  });

  function onField(el) {
    const { name, value, checked } = el;
    if (S.onb) {
      const o = S.onb, p = o.profile;
      if (name === 'adult') o.adult = checked;
      else if (name === 'cleared') o.cleared = checked;
      else if (name.startsWith('q_')) o.answers[name.slice(2)] = value === 's';
      else if (name === 'spare' || name === 'priority') p[name] = checked ? p[name].concat(value) : p[name].filter(v => v !== value);
      else if (name === 'deficit' || name === 'superset' || name === 'methods') p[name] = checked;
      else if (['days', 'minutes', 'cardio'].includes(name)) p[name] = Number(value);
      else if (name === 'cardioOn' || name === 'cardioNow') p[name] = value;
      else if (['goal1', 'goal2', 'exp', 'intensity', 'split', 'equip'].includes(name)) {
        p[name] = value;
        if (name === 'goal1' && (p.goal2 === value || value === 'manutencao')) p.goal2 = '';
      } else return;
      // Na triagem só o botão muda: redesenhar a tela a cada resposta pode engolir o toque seguinte.
      if (o.step === 'screening' || o.step === 'clearance') {
        $app.querySelector('[data-act="onb-next"]').disabled = o.step === 'screening' ? !V.screeningDone(o) : !o.cleared;
        const left = $app.querySelector('[data-missing]');
        if (left) left.textContent = V.missingText(o);
        const minor = $app.querySelector('[data-minor]');
        if (minor) minor.hidden = o.adult;
        return;
      }
      return render();
    }
    if (S.active) {
      if (name === 'w' || name === 'r') { S.input[name] = value === '' ? null : Number(value.replace(',', '.')); return; }
      if (name === 'feel') { S.active.feel = value; saveDraft(); return; }
      if (name === 'badDay') { S.active.badDay = checked; saveDraft(); return; }
    }
  }
  document.addEventListener('input', ev => { if (ev.target.name === 'w' || ev.target.name === 'r') onField(ev.target); });
  document.addEventListener('change', ev => {
    const el = ev.target;
    if (window.Cardio.field(el)) return;
    if (!$sheet.contains(el)) seeing(el);
    if (el.dataset.change === 'cardio-on') return window.Cardio.toggle(el.checked);
    if (el.dataset.change === 'import') { if (el.files[0]) importData(el.files[0]); el.value = ''; return; }
    if (el.dataset.change === 'chart') { S.chartEx = el.value; S.chartPoint = null; render({ only: true }); return; }
    if (el.dataset.change === 'methods') { S.profile.methods = el.checked; persistProfile(); toast('Salvo. Vale a partir do próximo treino.'); return; }
    if (el.dataset.change === 'step') {
      const v = Number(el.value);
      if (v >= 0.5 && v <= 20) { S.profile.steps[el.dataset.eq] = v; persistProfile(); toast('Salvo.'); }
      return;
    }
    if (el.name !== 'w' && el.name !== 'r') onField(el);
  });
  document.addEventListener('keydown', ev => {
    const $cardio = document.getElementById('cardio');
    const top = $layer.firstChild ? $layer : $sheet.firstChild ? $sheet : $rest.firstChild ? $rest : $cardio.firstChild ? $cardio : null;
    if (!top) return;
    if (ev.key === 'Escape') return top === $layer ? closeLayer() : top === $rest ? actions['rest-tuck']() : top === $cardio ? actions['cardio-tuck']() : closeSheet();
    if (ev.key === 'Tab') {
      const f = [...top.querySelectorAll('button:not(:disabled),input,textarea,select')];
      const first = f[0], last = f[f.length - 1];
      if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
      else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
    }
  });

  window.addEventListener('hashchange', () => {
    const h = location.hash.slice(1);
    if (!TABS.includes(h) || (h === S.tab && !S.inWorkout)) return;
    if (paged()) return go(h);
    S.tab = h; S.inWorkout = false; render({ top: true });
  });

  window.Cardio.attach({ S, actions, $app, $sheet, render, openSheet, closeSheet, swap, awake: keepAwake, toast,
    // Chegaram dados de outro aparelho: redesenha a aba sem mexer no que está aberto.
    refresh: () => { if (S.ready && paged() && !$sheet.firstChild && !$layer.firstChild) render(); },
    failed: again => toast('Não foi possível salvar. Verifique a conexão.', 'Tentar de novo', () => { Store.retry(); again(); }, 0),
    dropSheet: () => { $sheet.innerHTML = ''; sheetHandler = null; sheetClosed = null; $app.inert = false; },
    hold: on => { holding = on; if (!on) maybeCelebrate(); } });

  // ---------- início ----------
  window.Art.defs();
  // Nada aqui grava nem responde a toque: é uma foto do que o aparelho já tinha.
  function showCopy(copy) {
    if (S.ready) return;
    const profile = E.cleanProfile(copy.profile), plan = E.cleanPlan(copy.plan);
    if (!profile || !plan) return;
    const sessions = (copy.sessions || []).map(E.cleanSession).filter(Boolean);
    $app.innerHTML = `<main id="main" class="page">${V.loading(profile, plan, sessions, !!(copy.active && copy.active.id))}</main>`;
  }
  let boots = 0;
  async function boot(saved, mode) {
    const run = ++boots; // só a tentativa mais nova mexe na tela
    S.ready = false;
    const loading = () => { $app.innerHTML = '<main id="main" class="page"><p class="loading" role="status">Carregando seus treinos…</p></main>'; };
    // Toda tentativa mostra a espera: sem ela, a tela anterior ficaria na frente sem responder.
    if (mode !== 'offline' && !$app.querySelector('.loading')) loading();
    // A conta pode demorar a responder. A tela avisa e continua esperando: abre sozinha quando ela chegar.
    const slow = setTimeout(() => {
      if (run !== boots || !$app.querySelector('.loading')) return;
      const here = Store.copyHere();
      actions.offline = () => { loading(); boot(saved, 'offline'); };
      $app.innerHTML = `<main id="main" class="page full"><h1>Ainda conectando à sua conta</h1><p class="loading" role="status">O app abre sozinho assim que ela responder.</p><p>Se demorar, feche o app do Claude por completo e abra de novo. Seus dados não foram apagados.</p>${here ? btn('offline', here.active ? 'Continuar o treino deste aparelho' : 'Continuar o cardio deste aparelho', 'primary block') : ''}${btn('reload', 'Recarregar a página', 'block')}</main>`;
      actions.reload = () => location.reload();
    }, 20000);
    try {
      const data = mode === 'offline' ? Store.initOffline() : await Store.init(saveError, mode === 'local', showCopy);
      if (run !== boots) return clearTimeout(slow);
      if (!data) throw new Error('offline');
      S.mode = Store.mode();
      S.profile = E.cleanProfile(data.profile);
      S.plan = E.cleanPlan(data.plan);
      S.sessions = (data.sessions || []).map(E.cleanSession).filter(Boolean);
      S.active = E.cleanActive(data.active);
      S.medals = data.medals === undefined && S.mode === 'cloud' ? null : E.mergeMedals(data.medals, { seen: Store.seenMedals() });
      S.inWorkout = false; S.stale = false;
      try { window.Cardio.load(data.cardio); } catch (e) { console.warn('cardio', e); window.Cardio.load(null); }
      if (S.plan && data.plan && !data.plan.cycle) persistPlan();
    } catch (e) {
      clearTimeout(slow);
      if (run !== boots) return;
      const nodb = e && e.message === 'nodb';
      const kept = Store.initOffline();
      // Sem banco, pedir de novo na mesma página devolve a mesma resposta: só reabrir resolve.
      $app.innerHTML = `<main id="main" class="page full"><h1>${nodb ? 'Não foi possível acessar seus dados' : 'Não foi possível carregar'}</h1><p>Seus dados não foram apagados. ${nodb ? 'Feche o app do Claude por completo e abra de novo. Se continuar, confira se você entrou na sua conta.' : 'Verifique a conexão e tente de novo.'}</p>${btn('reload', nodb ? 'Recarregar a página' : 'Tentar de novo', 'primary block')}${kept ? btn('offline', kept.active ? 'Continuar o treino deste aparelho' : 'Continuar o cardio deste aparelho', 'block') : ''}${nodb && Store.hasLocalOnly() ? btn('local-only', 'Abrir o que está salvo só neste navegador', 'quiet block') : ''}</main>`;
      actions['local-only'] = () => { loading(); boot(saved, 'local'); };
      actions.reload = () => { if (nodb) return location.reload(); loading(); boot(saved); };
      actions.offline = () => { loading(); boot(saved, 'offline'); };
      return;
    }
    clearTimeout(slow);
    S.ready = true;
    const h = location.hash.slice(1);
    if (TABS.includes(h)) S.tab = h;
    if (!S.profile || !S.plan) S.onb = newOnboarding('welcome', S.profile);
    // Uma nova versão da página recarrega a tela: devolve o que estava sendo preenchido.
    if (saved && saved.onb && saved.onb.profile) S.onb = saved.onb;
    // Na primeira abertura com medalhas, o que já foi merecido entra de uma vez.
    awardMedals();
    try { window.Cardio.award(S); } catch (e) { console.warn('cardio', e); }
    // Fechar o app não encerra o treino: reabre direto nele, a menos que a pessoa tenha saído de propósito.
    if (S.active && !S.onb && E.canTrain(S.profile, S.plan) === 'ok' && !checkStale() && !S.active.minimized) { S.inWorkout = true; prepare(); }
    render();
    maybeAsk(); // pergunta que ficou sem resposta antes de o app fechar
    // Fora do treino, deixa o relevo da medalha em destaque pronto antes de a aba ser aberta.
    setTimeout(() => { const m = !S.inWorkout && S.plan && V.latestMedal(S); if (m && window.Medal3D) window.Medal3D.warm(m.id, m.date); }, 2500);
  }

  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ onb: S.onb, inWorkout: S.inWorkout }));
  if (hot && hot.ready) hot.ready(d => boot(d)); else boot((hot && hot.data) || {});
})();
