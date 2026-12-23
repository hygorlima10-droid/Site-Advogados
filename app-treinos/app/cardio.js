/* Cardio: meta semanal, registro e telas. Dados separados dos treinos: nada daqui entra na barra, na sequência ou nas medalhas de musculação.
   A regra da meta fica em engine.js; os dados, em store.js (documento `cardio` e coleção `log/cardio`). */
(function (root) {
  'use strict';
  const E = root.Engine, V = root.Views, W = root.Watch, X = root.Exercises, Store = root.Store;
  const { btn, choice, nf, fmtDate } = V;
  const OUT = 'cubic-bezier(.23,1,.32,1)', DRAWER = 'cubic-bezier(.32,.72,0,1)';
  const reduced = () => root.Motion.reduced();
  let A = null;   // o que o app empresta (S, render, openSheet, swap...)
  // ready: os dados já chegaram. ok: a conta respondeu (ou há cópia neste aparelho).
  const D = { state: E.cleanCardio(null), log: [], draft: null, ready: false, ok: true };
  const offline = () => Store.mode() === 'offline';
  const newId = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  function cleanDraft(d) {
    if (!d || !(d.startedAt > 0) || !(d.plan > 0) || typeof d.id !== 'string') return null;
    return { id: d.id, startedAt: d.startedAt, paused: Math.max(0, d.paused || 0), pausedAt: Math.max(0, d.pausedAt || 0), plan: d.plan };
  }
  const saveDraft = () => Store.saveCardioDraft(D.draft);

  // ---------- dados ----------
  // Recebe o que foi lido. null = não deu para ler: nada é mostrado como vazio nem gravado por cima.
  function load(data) {
    D.ready = true; D.ok = !!data;
    const unsaved = Store.cardioUnsaved();
    D.state = data && unsaved ? E.mergeCardio(data.state, unsaved) : E.cleanCardio(data && data.state);
    D.log = ((data && data.log) || []).map(E.cleanCardioEntry).filter(Boolean);
    Object.keys(Store.seenMedals()).forEach(id => { if (E.CARDIO_IDS.includes(id)) D.state.seen[id] = true; });
    todo = []; known = data && data.state ? E.cleanCardio(data.state).updated : 0;
    D.draft = cleanDraft(Store.cardioDraft());
    // Salvou e o app fechou antes de limpar o rascunho: não conta duas vezes.
    if (D.draft && D.log.some(c => c.id === D.draft.id)) { D.draft = null; saveDraft(); }
    clearInterval(tick); if (D.draft && $full) tick = setInterval(draw, 250);
    if (data && unsaved) sync();
  }
  // Lê a conta, soma e só então grava: outro aparelho pode ter mudado. Sem conseguir ler, não grava.
  // todo: mudanças de ajuste ainda não gravadas. known: a última versão dos ajustes que este aparelho leu ou gravou.
  // Se a conta aparecer com versão mais nova, outro aparelho mexeu: as daqui são refeitas, em ordem, sobre a dele.
  let job = Promise.resolve(true), era = 0, todo = [], known = 0, wiping = false;
  const stamp = last => Math.max(Date.now(), last + 1, known + 1); // vale mesmo com o relógio de outro aparelho adiantado
  function sync() {
    const mine = era;
    job = job.then(async () => {
      if (offline() || !D.ready || !D.ok || wiping || mine !== era) return false;
      const remote = await Store.readCardioState();
      if (mine !== era) return false;
      const before = JSON.stringify(D.state), theirs = remote ? E.cleanCardio(remote) : null;
      let next;
      if (theirs && todo.length && theirs.updated > known) {
        next = E.mergeCardio(D.state, Object.assign({}, theirs, { updated: Math.max(theirs.updated, D.state.updated + 1) }));
        todo.forEach(fn => fn(next));
        next.updated = stamp(theirs.updated);
      } else next = E.mergeCardio(remote, D.state);
      D.state = next;
      const sent = next.updated, done = todo.length;
      const worthy = next.on || next.asked || Object.keys(next.earned).length || remote;
      if (worthy && JSON.stringify(next) !== JSON.stringify(theirs || E.cleanCardio(null)) && (await Store.saveCardioState(next)) === false) return false;
      if (mine !== era) return false;
      known = sent;
      todo = todo.slice(done); // o que chegou enquanto a gravação ia fica para a próxima volta
      if (!todo.length) Store.saveCardioUnsaved(null);
      if (JSON.stringify(D.state) !== before && A && !isOpen()) A.refresh();
      return true;
    }).catch(() => { if (A && mine === era && todo.length) A.failed(() => sync()); return false; }); // sem nada a gravar, falha calada
    return job;
  }
  // Mudança de ajuste (ligar, meta): marca a versão, para valer sobre uma cópia mais antiga.
  // A cópia "ainda não gravada" fica no aparelho, para sobreviver ao app fechar sem conexão.
  function change(fn) {
    if (!D.ok || offline()) return job;
    fn(D.state); D.state.updated = stamp(D.state.updated);
    todo.push(fn);
    Store.saveCardioUnsaved(D.state);
    return sync();
  }
  // Enquanto apaga tudo, nada do cardio é gravado; se o apagamento falhar, volta ao normal.
  const halt = (on = true) => { era++; wiping = on; };

  // ---------- regra ----------
  const worth = E.cardioWorth;
  const cleared = () => E.cardioCleared(A.S.profile);
  // Semanas leves na musculação: a meta de cardio não sobe.
  function light(S) {
    const set = new Set(S.sessions.filter(s => s.deload).map(s => E.weekKey(s.date)));
    if (S.plan && E.isDeload(S.plan)) set.add(E.weekKey(E.today()));
    return set;
  }
  const weeks = (S, profile = S.profile) => E.cardioWeeks(D.state, D.log, profile, light(S));
  function now(S) {
    const k = E.weekKey(E.today());
    let w = weeks(S)[k];
    if (!w) { const done = D.log.filter(c => E.weekKey(c.date) === k).reduce((a, c) => a + worth(c), 0); w = { goal: D.state.base, done, met: done >= D.state.base }; }
    const { n, each } = E.cardioSplit(w.goal), left = Math.max(0, w.goal - w.done);
    return Object.assign({ p: Math.min(1, w.done / w.goal), n, each, next: left ? Math.max(10, Math.min(each, Math.ceil(left / 5) * 5)) : each }, w);
  }
  // Conquistada uma vez, não se perde, mesmo que o registro seja apagado depois.
  function medalStatus(S, extra) {
    const st = E.cardioMedals(weeks(S), extra ? D.log.concat(extra) : D.log, S.sessions, S.plan.days);
    Object.entries(D.state.earned).forEach(([id, date]) => { st.earned[id] = date; st.progress[id] = [st.progress[id][1], st.progress[id][1]]; });
    return st;
  }
  function award(S) {
    if (!D.ready || !D.ok || offline() || !S.plan || !S.profile) return job;
    const { earned } = medalStatus(S), fresh = Object.keys(earned).filter(id => !D.state.earned[id]);
    if (!fresh.length) return job;
    fresh.forEach(id => { D.state.earned[id] = earned[id]; });
    return sync();
  }
  const unseen = () => !D.ready || offline() ? [] : E.CARDIO_IDS.filter(id => D.state.earned[id] && !D.state.seen[id]);
  function markSeen(ids) {
    const seen = {};
    ids.forEach(id => { D.state.seen[id] = seen[id] = true; });
    Store.rememberSeen(seen);
    sync();
  }

  // ---------- telas ----------
  const label = c => `Cardio da semana: ${c.done} de ${c.goal} minutos`;
  const watch = c => W.html(c.p, label(c));
  const clock = s => { const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0'); return h ? h + ':' + String(m).padStart(2, '0') + ':' + x : m + ':' + x; };
  const elapsed = () => { const d = D.draft; return d ? Math.max(0, Math.floor(((d.pausedAt || Date.now()) - d.startedAt - d.paused) / 1000)) : 0; };

  // O cronômetro fica de pé na mesma cena da barra; os dois números dividem a linha de baixo.
  const scene = S => D.state.on ? `<button type="button" class="cw-stand" data-act="cardio" data-k="cardio-watch" aria-label="${label(now(S))}. Fazer cardio">${watch(now(S))}</button>` : '';
  const note = c => c.met ? 'Meta de cardio cumprida' : 'de cardio nesta semana';
  function stats(S, st) {
    const lift = `<div><div><b class="big">${st.done}</b> de ${st.goal} treinos</div><div class="week-dots" aria-hidden="true">${Array.from({ length: st.goal }, (_, i) => `<i class="${i < st.done ? 'on' : ''}"></i>`).join('')}</div></div>`;
    if (!D.state.on) return '';
    const c = now(S);
    return `<div class="duo"><div class="time"><div><b class="big" data-cardio>${c.done}</b> de ${c.goal} min</div><span class="muted" data-cardio-note>${note(c)}</span></div>${lift}</div>`;
  }
  function action(S) {
    if (!D.ready) return '';
    if (D.draft) return E.canTrain(S.profile, S.plan) === 'ok' ? btn('cardio-resume', `Continuar cardio, <span data-mini>${clock(elapsed())}</span>`, 'block') : btn('cardio-resume', 'Encerrar o cardio em andamento', 'block');
    if (!D.ok) return '<p class="muted">Cardio indisponível agora.</p>';
    if (D.state.on) return btn('cardio', now(S).met ? 'Registrar mais cardio' : 'Fazer cardio', 'block', E.canTrain(S.profile, S.plan) === 'ok' ? '' : 'disabled');
    return D.state.asked || offline() ? '' : `<div class="note"><b>Novo: meta de cardio</b><br>O app calcula os minutos da semana pelo seu objetivo.<div class="row wrap actions">${btn('cardio-setup', 'Criar minha meta', 'small')}${btn('cardio-no', 'Agora não', 'small quiet')}</div></div>`;
  }

  const legDay = S => { const w = S.plan.workouts[E.nextWorkoutIndex(S.plan, S.sessions)]; const t = w.items.reduce((a, i) => a + i.sets, 0); return w.items.filter(i => ['quadriceps', 'posterior', 'gluteo', 'panturrilha', 'adutores'].includes(X.BY_ID[i.ex].m)).reduce((a, i) => a + i.sets, 0) * 2 >= t; };
  let pick = null;
  const TIMES = [10, 15, 20, 30, 40, 50, 60];
  function sheet(S) {
    const c = now(S), custom = pick.other;
    return `<p>${c.met ? 'Meta da semana cumprida. O que vier agora é extra.' : `Hoje, ${c.next} min em ritmo de conversa.`} ${legDay(S) ? 'É dia de perna: prefira bicicleta ou caminhada, depois do treino.' : 'Se for treinar, deixe para depois da musculação.'}</p>
      ${btn('c-start', `Começar ${c.next} min`, pick.min ? 'block' : 'primary block big-btn')}
      <div class="effort-ask"><fieldset class="ask"><legend><b>Já fez? Toque no tempo</b></legend><div class="chips four">${TIMES.map(n => `<button type="button" class="chip" data-act="c-min" data-v="${n}" aria-pressed="${!custom && pick.min === n}"><b>${n}</b><span>min</span></button>`).join('')}<button type="button" class="chip" data-act="c-other" aria-pressed="${!!custom}"><span>Outro</span></button></div></fieldset></div>
      <div class="unfold ${pick.min ? 'on' : ''}" ${pick.min ? '' : 'inert'}><div class="stack">
        <div class="stepper other" ${custom ? '' : 'hidden'}><b class="big" aria-live="polite">${pick.min || 25}<small> min</small></b><div>${btn('c-step', '−', '', 'data-v="-5" aria-label="Menos 5 minutos"')}${btn('c-step', '+', '', 'data-v="5" aria-label="Mais 5 minutos"')}</div></div>
        <div class="choices pair">${choice('cDay', '0', 'Hoje', !pick.day)}${choice('cDay', '1', 'Ontem', pick.day === 1)}</div>
        ${breath()}
        ${btn('c-save', `Salvar ${pick.min || ''} min`, 'primary block big-btn')}</div></div>`;
  }
  const breath = () => cleared() ? '<p class="muted">Respeite o limite que seu médico indicou.</p>' : `<fieldset class="field"><legend>Como estava o fôlego?</legend><div class="choices pair">${choice('cEffort', 'mod', 'Moderado', pick.effort !== 'forte', 'Dava para conversar')}${choice('cEffort', 'forte', 'Forte, vale o dobro', pick.effort === 'forte', 'Só palavras soltas')}</div></fieldset>`;
  const invite = S => { if (!D.state.on || !D.ok || D.draft) return ''; const c = now(S); return c.met ? '' : `<div class="panel cardio-invite">${watch(c)}<div class="stack"><div><b class="big">${c.done}</b> de ${c.goal} min<br><span class="muted">de cardio nesta semana</span></div>${btn('c-start', `Começar ${c.next} min`, 'block')}</div></div>`; };

  function full(S) {
    const d = D.draft;
    return `<div class="rest-full cardio-full ${d.pausedAt ? 'paused' : ''}" role="dialog" aria-modal="true" aria-labelledby="cardio-title">
      <h2 class="kicker" id="cardio-title" tabindex="-1">Cardio</h2>
      ${W.html(now(S).p, 'Tempo de cardio', `<b class="t" data-t role="timer"></b><small>de ${d.plan} min</small>`)}
      <p class="late" role="status"></p>
      <div class="panel up"><b>Ritmo de conversa</b><span>Respiração mais forte, mas ainda dá para falar uma frase inteira.</span></div>
      <div class="row adj">${btn('cardio-pause', d.pausedAt ? 'Continuar' : 'Pausar', 'big-btn')}${btn('cardio-end', 'Encerrar', 'big-btn')}</div>
      <div class="row more-rest">${btn('cardio-tuck', 'Voltar ao app', 'quiet')}${btn('cardio-bad', 'Não me sinto bem', 'quiet')}</div></div>`;
  }

  const GOALS = { gordura: 'Para perder gordura, mais minutos ajudam, junto com a alimentação.', massa: 'Para ganhar massa, este tempo cuida do coração sem atrapalhar o músculo.', forca: 'Para ganhar força, este tempo cuida do coração sem roubar o seu treino.' };
  // `plan`: o que o questionário pede (na prévia da ficha); sem ele, vale o que está ligado.
  function prescription(S, profile, plan) {
    const fresh = plan && plan.on && !plan.keep;
    if (plan ? !plan.on : !D.state.on) return '';
    const g = fresh ? plan.base : now(S).goal, top = Math.max(g, E.cardioTarget(profile)), { n, each } = E.cardioSplit(g);
    return `<section class="panel stack"><div class="row between"><h3>Cardio da semana</h3><span class="dose">${n} × ${each} min</span></div><p>Em ritmo de conversa, depois da musculação ou em outro dia.</p>
      <details class="inside" data-open="cardio-why"><summary><span class="muted">Por que ${g} min?</span></summary><p class="muted">${GOALS[profile.goal1] || 'É o tempo recomendado para a saúde de adultos.'} ${g < top ? `Você está em ${g} e sobe ${E.cardioStep(profile)} min a cada semana cumprida, até ${top}.` : 'Você já está na meta final.'}</p></details></section>`;
  }
  function medals(S, medalDate) {
    const st = medalStatus(S), A = root.Art, n = Object.keys(st.earned).length;
    if (!D.ready || (!D.state.on && !n)) return '';
    const need = { cardio1: 'Faça 10 min', lap1: 'Cumpra a meta da semana', both: 'Treinos e cardio na mesma semana', m1000: nf.format(st.progress.m1000[0]) + ' de 1.000' };
    return `<section class="panel stack" data-rise><div class="row between"><h3>Cardio</h3><span class="muted">${n} de 4</span></div><div class="shelf two">${A.CARDIO_MEDALS.map(m => `<button type="button" class="medal" data-act="medal" data-id="${m.id}" data-k="medal-${m.id}"><span class="coin" data-pop>${A.coin(m.id, { locked: !st.earned[m.id] })}</span><b>${m.name}</b><small>${st.earned[m.id] ? medalDate(st.earned[m.id]) : need[m.id]}</small></button>`).join('')}</div></section>`;
  }
  function chart(S) {
    if (!D.state.on && !D.log.length) return '';
    const all = weeks(S), keys = Object.keys(all).sort().slice(-8), H = 132, top = 20, max = Math.max(60, ...keys.map(k => Math.max(all[k].goal, all[k].done))), y = v => top + (H - top) * (1 - v / max), w = 328 / keys.length, bw = Math.min(26, w - 10);
    const met = Object.values(all).filter(v => v.met).length;
    return `<div class="panel stack"><h3>Cardio por semana</h3><svg class="chart bars-chart" viewBox="0 0 328 ${H + 22}" role="img" aria-label="${keys.map(k => `Semana de ${fmtDate(k)}: ${all[k].done} de ${all[k].goal} minutos`).join('. ')}"><line class="grid" x1="0" x2="328" y1="${H}" y2="${H}"/>${keys.map((k, i) => { const v = all[k], x = i * w + (w - bw) / 2, h = Math.max(2, H - y(v.done)), last = i === keys.length - 1;
      return `<rect class="b ${v.met ? 'met' : ''}" x="${x}" y="${H - h}" width="${bw}" height="${h}" rx="5"/><line class="goal" x1="${x - 4}" x2="${x + bw + 4}" y1="${y(v.goal)}" y2="${y(v.goal)}"/><text class="value" x="${x + bw / 2}" y="${Math.min(y(v.goal), H - h) - 6}" text-anchor="middle">${v.done}</text><text class="axis" x="${x + bw / 2}" y="${H + 17}" text-anchor="middle">${last && k === E.weekKey(E.today()) ? 'atual' : k.slice(8) + '/' + k.slice(5, 7)}</text>`; }).join('')}</svg>
      <p class="muted">Minutos por semana. O traço é a meta; verde, meta cumprida. ${met} ${met === 1 ? 'volta completa' : 'voltas completas'}.</p></div>`;
  }
  const historyRow = c => `<li><button type="button" class="done-set" style="border:0" data-act="cardio-entry" data-id="${c.id}"><span><b>Cardio</b>${c.effort === 'forte' ? ' <span class="tag">Forte</span>' : ''}<br><span class="muted">${fmtDate(c.date)}</span></span><span>${c.min} min</span><svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></li>`;
  function settings(S) {
    if (!D.ready || offline()) return '';
    if (!D.ok) return '<div class="panel stack"><h3>Cardio</h3><p class="muted">Indisponível agora.</p></div>';
    const g = D.state.on ? now(S).goal : 0;
    return `<div class="panel stack"><h3>Cardio</h3><label class="check"><input type="checkbox" data-change="cardio-on" data-k="cardio-on" ${D.state.on ? 'checked' : ''}> <span>Ter uma meta de cardio<br><span class="muted">Desligar não apaga o que você já fez.</span></span></label>
      ${D.state.on ? `<div class="row between"><span>Meta desta semana</span><div class="row">${btn('cardio-goal', '−', 'small', 'data-v="-10" aria-label="Menos 10 minutos"')}<b class="dose" style="min-width:68px;text-align:center">${g} min</b>${btn('cardio-goal', '+', 'small', 'data-v="10" aria-label="Mais 10 minutos"')}</div></div>` : ''}</div>`;
  }
  const HOURS = [['zero', 'Nada'], ['h1', 'Até 1 hora'], ['h2', 'De 1 a 2 horas'], ['mais', 'Mais de 2 horas']];
  function question(p) {
    if (!D.ok) return '';
    const keep = p.cardioKeep && D.state.on;
    return `<fieldset class="field"><legend>Quer uma meta de cardio?</legend><div class="choices pair">${choice('cardioOn', 's', 'Quero', p.cardioOn === 's')}${choice('cardioOn', 'n', 'Só musculação', p.cardioOn === 'n')}</div></fieldset>
      ${p.cardioOn !== 's' ? '' : keep ? '<p class="muted">Sua meta de cardio atual continua e acompanha o novo objetivo aos poucos.</p>' : `<fieldset class="field"><legend>Quanto cardio você já faz por semana?</legend><div class="choices pair">${HOURS.map(([k, v]) => choice('cardioNow', k, v, p.cardioNow === k)).join('')}</div><p class="muted">Conta caminhada rápida, bicicleta, corrida e escada.</p></fieldset>`}`;
  }
  const answered = p => !D.ok || p.cardioOn === 'n' || (p.cardioOn === 's' && !!(p.cardioNow || (p.cardioKeep && D.state.on)));
  function planned(p, profile) {
    if (!p || p.cardioOn !== 's') return { on: false };
    if (p.cardioKeep && D.state.on) return { on: true, keep: true };
    return p.cardioNow ? { on: true, base: E.cardioStart(profile || p, p.cardioNow) } : { on: false };
  }
  // Ficha aceita: aplica a resposta do questionário.
  function accept(p) {
    if (!D.ok || !p || !p.cardioOn) return;
    const c = planned(p, A.S.profile);
    if (c.on) { if (!c.keep) turnOn(c.base); }
    else if (D.state.on) toggle(false, true);
    else change(st => { st.asked = true; });
  }
  // Nova ficha: a resposta já vem como está hoje.
  const prefill = p => { if (D.state.on) Object.assign(p, { cardioOn: 's', cardioKeep: true }); else if (D.state.asked) p.cardioOn = 'n'; };

  // ---------- movimento ----------
  let $full = null, tick = 0;
  const nameIt = (el, on) => { if (el) el.style.viewTransitionName = on ? 'watch' : ''; };
  const standing = () => document.querySelector('[data-tab="hoje"] .cw-stand .cw');
  const ready = el => Promise.race([W.mount(el).ready, new Promise(r => setTimeout(r, 400))]);
  const count = (el, from, to, ms) => { if (!el) return; if (reduced() || from === to) { el.textContent = to; return; } const t0 = performance.now(); const f = t => { const k = Math.min(1, (t - t0) / ms); el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); if (k < 1 && el.isConnected) requestAnimationFrame(f); }; requestAnimationFrame(f); };
  const show = () => { $full.innerHTML = full(A.S); A.$app.inert = true; draw(true); return $full.querySelector('.cw'); };
  let held = false, zero = false; // zero: a coroa ainda não afundou, o relógio espera em 0:00
  function draw(first) {
    const el = $full.firstElementChild, d = D.draft, s = zero ? 0 : elapsed();
    document.querySelectorAll('[data-mini]').forEach(n => { n.textContent = clock(s); });
    if (!el || !d) return;
    A.$app.inert = true; if (!d.pausedAt) A.awake(true);
    const t = el.querySelector('[data-t]'); t.textContent = clock(s); t.classList.toggle('long', s >= 3600);
    if (!held && !first) W.set(el.querySelector('.cw'), s / (d.plan * 60));
    const done = s >= d.plan * 60;
    if (done && !el.classList.contains('done')) {
      el.classList.add('done'); el.querySelector('.late').textContent = 'Tempo de hoje completo. Pode encerrar ou seguir.';
      el.querySelector('[data-act="cardio-end"]').classList.add('primary');
      if (!first && !held) { held = true; const c = el.querySelector('.cw'); W.set(c, .985); W.to(c, 1, 300).then(() => { held = false; }); }
    }
  }
  // Abrir: o cronômetro da tela cresce até o centro, zera como um cronômetro de verdade e a coroa afunda.
  function open(from, fresh) {
    held = true; zero = !!fresh;
    let big = null;
    nameIt(from, true);
    A.swap('cardio', async () => {
      nameIt(from, false); A.dropSheet(); A.S.tab = 'hoje'; A.render({ top: true });
      big = show(); nameIt(big, true); await ready(big);
    }, async () => {
      nameIt(big, false); if (!big || !big.isConnected) { zero = false; return; }
      const p = zero || !D.draft ? 0 : elapsed() / (D.draft.plan * 60);
      await W.to(big, Math.min(p, 1), 620);
      if (fresh) { await W.press(big); if (D.draft) { D.draft.startedAt = Date.now(); saveDraft(); } zero = false; }
      held = false; draw();
    });
    clearInterval(tick); tick = setInterval(draw, 250); A.awake(true);
  }
  // Fechar: o caminho de volta. Se algo foi salvo, a esfera anda e o número conta.
  function close(before) {
    const big = $full.querySelector('.cw'), sheetOpen = !!A.$sheet.firstChild; let small = null, num = null, line = null;
    held = true; nameIt(big, !!big);
    A.hold(true);
    A.swap('cardio-back', async () => {
      nameIt(big, false); $full.innerHTML = ''; if (sheetOpen) A.dropSheet(); A.$app.inert = false; A.render({ top: !!big });
      small = standing(); num = document.querySelector('[data-tab="hoje"] [data-cardio]'); line = document.querySelector('[data-tab="hoje"] [data-cardio-note]');
      // O número conta antes de o texto dizer que a meta foi cumprida.
      if (small && before) { W.mount(small); W.set(small, before.p); num.textContent = before.done; line.textContent = note(before); }
      if (small && big) { nameIt(small, true); await ready(small); }
    }, async () => {
      nameIt(small, false); held = false;
      if (before && small) { const c = now(A.S); count(num, before.done, c.done, 900); await W.to(small, c.p); if (!reduced()) await new Promise(r => setTimeout(r, 200)); if (line) line.textContent = note(c); }
      A.hold(false);
    });
    if (!D.draft) { clearInterval(tick); A.awake(false); }
  }
  function record(min, effort, day) {
    const c = now(A.S), d = D.draft;
    const entry = E.cleanCardioEntry({ id: d ? d.id : newId(), date: day ? E.addDays(E.today(), -day) : d ? E.ymd(new Date(d.startedAt)) : E.today(), startedAt: d ? d.startedAt : Date.now(), min, effort: cleared() ? 'mod' : effort, goalMin: c.goal, source: d ? 'timer' : 'manual' });
    D.log = D.log.filter(x => x.id !== entry.id).concat(entry);
    // A cópia neste aparelho é feita na hora; o envio para a conta segue sozinho.
    Store.saveCardio(entry).then(ok => { if (ok === false && Store.mode() === 'local') A.failed(() => Store.saveCardio(entry)); });
    D.draft = null; saveDraft(); award(A.S);
    return { p: c.p, done: c.done, met: c.met };
  }
  const allowed = () => E.canTrain(A.S.profile, A.S.plan) === 'ok';
  // A triagem não deixa continuar: só dá para guardar o que já foi feito ou descartar.
  function stop() {
    const d = D.draft;
    if (!d) return;
    if (!d.pausedAt) { d.pausedAt = Date.now(); saveDraft(); face(); }
    let min = Math.round(elapsed() / 60);
    if (min > d.plan + 30) min = d.plan;
    A.openSheet('Cardio encerrado', `<p>A triagem pede atenção antes de continuar.${min >= 5 ? ' O que já foi feito pode ser guardado.' : ''}</p>${min >= 5 ? btn('c-save', `Salvar ${min} min`, 'primary block big-btn') : ''}${btn('c-drop', 'Descartar', 'quiet block')}`, act => {
      if ((act !== 'c-save' && act !== 'c-drop') || !D.draft) return;
      if (act === 'c-save') record(min, 'mod', 0); else { D.draft = null; saveDraft(); }
      A.closeSheet(); if (isOpen()) close(); else { clearInterval(tick); A.awake(false); A.render(); }
    });
  }
  function begin(from) {
    if (D.draft) return allowed() ? open(from || standing()) : stop();
    if (A.S.active) { A.closeSheet(); return A.toast('Termine ou descarte o treino antes de começar o cardio.'); }
    if (!allowed()) return;
    D.draft = { id: newId(), startedAt: Date.now(), paused: 0, pausedAt: 0, plan: now(A.S).next }; saveDraft(); open(from || standing(), true);
  }
  function log() {
    pick = { min: 0, day: 0, effort: 'mod', other: false };
    const paint = () => { const s = A.$sheet.querySelector('.sheet'), at = s.scrollTop, head = s.firstElementChild.outerHTML; s.innerHTML = head + sheet(A.S); s.scrollTop = at; };
    new Image().src = 'img/cardio/g.webp'; // a foto grande já fica pronta para a tela cheia
    A.openSheet('Fazer cardio', sheet(A.S), (act, el) => {
      if (act === 'c-start') return begin();

      if (act === 'c-min' || act === 'c-other') {
        const was = pick.min; pick.other = act === 'c-other'; pick.min = pick.other ? pick.min || 25 : +el.dataset.v; paint();
        const s = A.$sheet.querySelector('.sheet'), chip = s.querySelector('.chip[aria-pressed="true"]'); root.Motion.tap(chip); chip.focus({ preventScroll: true });
        const u = s.querySelector('.unfold');
        if (!was && !reduced()) { const h = u.scrollHeight; u.animate([{ height: 0, opacity: 0 }, { height: h + 'px', opacity: 1 }], { duration: 300, easing: DRAWER }); }
        return s.scrollTo({ top: s.scrollHeight, behavior: reduced() ? 'auto' : 'smooth' });
      }
      if (act === 'c-step') { pick.min = Math.max(5, Math.min(240, pick.min + +el.dataset.v)); paint(); const f = A.$sheet.querySelector('.other .big'); root.Motion.nudge(f, +el.dataset.v); return A.$sheet.querySelector(`[data-act="c-step"][data-v="${el.dataset.v}"]`).focus({ preventScroll: true }); }
      if (act === 'c-save') { const before = record(pick.min, pick.effort, pick.day); A.closeSheet(); close(before); }
    });
  }
  function finish() {
    const d = D.draft, big = $full.querySelector('.cw');
    if (!d) return;
    let min = Math.round(elapsed() / 60);
    if (!d.pausedAt) d.pausedAt = Date.now(); saveDraft(); face(); W.press(big);
    if (min < 5) return A.openSheet('Menos de 5 minutos', `<p>É pouco para registrar.</p>${btn('c-more', 'Continuar o cardio', 'primary block big-btn')}${btn('c-drop', 'Descartar', 'quiet block')}`, act => { A.closeSheet(); if (act === 'c-more') resume(); else { D.draft = null; saveDraft(); close(); } });
    const forgot = min > d.plan + 30;
    // Cronômetro esquecido ligado: parte do planejado, não do que o relógio marcou.
    if (forgot) min = d.plan;
    pick = { min, day: 0, effort: 'mod', other: false };
    // O relevo da medalha que vai sair fica pronto enquanto a pessoa responde, não no meio da animação.
    if (root.Medal3D) setTimeout(() => { const old = medalStatus(A.S).earned, next = medalStatus(A.S, [{ id: d.id, date: E.today(), startedAt: d.startedAt, min, effort: 'mod' }]).earned; const id = ['both', 'm1000', 'lap1', 'cardio1'].find(i => next[i] && !old[i]); if (id) root.Medal3D.warm(id, V.medalDate(next[id]), true); }, 450);
    A.openSheet(forgot ? 'Quanto você fez?' : min + ' min de cardio', `${forgot ? `<p>O relógio marcou ${clock(elapsed())}.</p><div class="effort-ask"><div class="chips four">${TIMES.concat(90).map(n => `<button type="button" class="chip" data-act="c-min" data-v="${n}" aria-pressed="${n === min}"><b>${n}</b><span>min</span></button>`).join('')}</div></div>` : ''}${breath()}${btn('c-save', `Salvar ${min} min`, 'primary block big-btn')}${btn('c-more', 'Voltar ao cardio', 'quiet block')}`, (act, el) => {
      if (act === 'c-min') { pick.min = +el.dataset.v; A.$sheet.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c === el)); A.$sheet.querySelector('[data-act="c-save"]').textContent = `Salvar ${pick.min} min`; }
      if (act === 'c-more') { A.closeSheet(); resume(); }
      if (act === 'c-save' && D.draft) close(record(pick.min, pick.effort, 0));
    });
  }
  function resume() { const d = D.draft; if (d && !allowed()) return stop(); if (d && d.pausedAt) { d.paused += Date.now() - d.pausedAt; d.pausedAt = 0; saveDraft(); } face(); }
  function face() { const el = $full.firstElementChild; if (!el || !D.draft) return; const p = !!D.draft.pausedAt; el.classList.toggle('paused', p); el.querySelector('[data-act="cardio-pause"]').textContent = p ? 'Continuar' : 'Pausar'; el.querySelector('.kicker').textContent = p ? 'Cardio pausado' : 'Cardio'; }

  function entry(id) {
    const c = D.log.find(x => x.id === id);
    if (!c) return;
    A.openSheet('Cardio, ' + fmtDate(c.date), `<p>${c.min} min, ${c.effort === 'forte' ? 'forte: vale ' + c.min * 2 + ' na meta' : 'moderado'}.</p>${offline() ? '' : btn('c-del', 'Apagar', 'danger block')}`, act => {
      if (act !== 'c-del') return;
      D.log = D.log.filter(x => x.id !== c.id); Store.deleteCardio(c.id); A.closeSheet(); A.render();
      A.toast('Cardio apagado.', 'Desfazer', () => { D.log = D.log.concat(c); Store.saveCardio(c); A.render(); }, 8000);
    });
  }
  function setup() {
    A.openSheet('Quanto cardio você já faz?', `<p>Por semana, contando caminhada rápida, bicicleta, corrida e escada.</p><div class="stack">${HOURS.map(([k, v]) => btn('c-base', v, 'block', `data-v="${k}"`)).join('')}</div>`, (act, el) => {
      if (act !== 'c-base') return;
      turnOn(E.cardioStart(A.S.profile, el.dataset.v)); A.closeSheet(); A.render();
      const w = standing(); if (w && !reduced()) w.parentNode.animate([{ opacity: 0, transform: 'translateX(-40px)' }, { opacity: 1, transform: 'none' }], { duration: 480, easing: DRAWER });
    });
  }
  const actions = {
    cardio: () => D.draft ? (allowed() ? open(standing()) : stop()) : allowed() ? log() : A.render(),
    'cardio-resume': () => { if (D.draft) begin(); },
    'cardio-tuck': () => close(),
    'cardio-pause': () => { const d = D.draft; if (!d) return; W.press($full.querySelector('.cw')); if (d.pausedAt) return resume(); d.pausedAt = Date.now(); saveDraft(); face(); },
    'cardio-end': finish,
    'cardio-bad': () => { if (D.draft && !D.draft.pausedAt) { D.draft.pausedAt = Date.now(); saveDraft(); face(); } A.openSheet('Pare agora', '<p>Dor no peito, desmaio ou falta de ar fora do normal: ligue para o SAMU, 192.</p><p>O cronômetro está pausado.</p><a class="btn primary block big-btn" style="text-align:center;text-decoration:none" href="tel:192">Ligar para o 192</a>'); },
    'cardio-setup': setup,
    'cardio-no': () => { change(st => { st.asked = true; }); A.render(); },
    'cardio-goal': el => { if (!D.state.on) return; const top = cleared() ? E.CARDIO_MAX_CLEARED : E.CARDIO_MAX; turnOn(Math.max(E.CARDIO_MIN, Math.min(top, now(A.S).goal + +el.dataset.v))); A.render(); },
    'cardio-entry': el => entry(el.dataset.id)
  };
  // Meta nova vale desta semana em diante; as anteriores ficam gravadas, para gráfico e medalhas não mudarem.
  // A foto do perfil e das semanas leves é a de quando a mudança foi pedida, mesmo que ela seja refeita depois.
  function freezer() {
    const profile = A.S.profile, rest = light(A.S);
    return st => {
      if (!st.on || !profile) return 0;
      const w = E.cardioWeeks(st, D.log, profile, rest), k = E.weekKey(E.today()), goal = w[k].goal;
      st.past = {}; Object.keys(w).filter(x => x < k).forEach(x => { st.past[x] = w[x].goal; });
      return goal;
    };
  }
  function turnOn(base) {
    const freeze = freezer();
    return change(st => { freeze(st); st.on = st.asked = true; st.base = base; st.since = E.weekKey(E.today()); });
  }
  function toggle(on, quiet) {
    if (on) turnOn(D.state.base);
    else { const freeze = freezer(); change(st => { const goal = freeze(st); if (goal) { st.base = goal; st.past[E.weekKey(E.today())] = goal; } st.on = false; st.asked = true; }); }
    if (!quiet) A.render();
  }
  // Antes de o perfil mudar (novo objetivo, triagem, backup): a meta de hoje continua e o passado fica como foi.
  function keepGoal() {
    if (!D.state.on || !A.S.profile) return;
    const freeze = freezer();
    change(st => { if (!st.on) return; st.base = freeze(st); st.since = E.weekKey(E.today()); });
  }

  // ---------- backup ----------
  const backup = () => D.ok && (D.state.on || D.state.asked || D.log.length || Object.keys(D.state.earned).length) ? { state: D.state, log: D.log } : undefined;
  // Registros são somados pelo id; ajustes do arquivo valem, e medalha conquistada não se perde.
  async function restore(data) {
    if (!data) return true;
    const entries = (Array.isArray(data.log) ? data.log : []).map(E.cleanCardioEntry).filter(Boolean);
    const ids = new Set(entries.map(c => c.id));
    D.log = D.log.filter(c => !ids.has(c.id)).concat(entries);
    let ok = true;
    for (const c of entries) ok = (await Store.saveCardio(c)) !== false && ok;
    if (data.state) {
      if (!D.ok) return false; // sem ler a conta, os ajustes dela não são substituídos
      D.state = E.mergeCardio(Object.assign({}, D.state, { updated: 0 }), Object.assign({}, data.state, { updated: 1 }));
      D.state.updated = stamp(D.state.updated);
      todo = []; // o arquivo substitui os ajustes
      Store.saveCardioUnsaved(D.state);
      ok = (await sync()) && ok;
    }
    return ok;
  }
  function reset() { halt(false); todo = []; known = 0; clearInterval(tick); Object.assign(D, { state: E.cleanCardio(null), log: [], draft: null, ok: true }); }

  const isOpen = () => !!($full && $full.firstChild);
  function attach(app) { A = app; $full = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'cardio' })); Object.assign(app.actions, actions); }
  function field(el) { if (!pick) return false; if (el.name === 'cDay') pick.day = +el.value; else if (el.name === 'cEffort') pick.effort = el.value; else return false; return true; }

  root.Cardio = { attach, load, halt, refresh: () => { if (D.ready && D.ok && (D.state.on || D.state.asked)) sync(); }, field, toggle, begin, scene, stats, action, invite, prescription, planned, question, answered, accept, prefill, keepGoal, medals, medalStatus, award, unseen, markSeen, chart, historyRow, settings, backup, restore, reset, busy: () => !!D.draft, isOpen, get on() { return D.state.on; }, get available() { return D.ok; }, get log() { return D.log; }, get state() { return D.state; }, _now: now };
})(window);
