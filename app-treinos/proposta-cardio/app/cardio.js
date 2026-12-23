/* Cardio: meta semanal, registro e telas. Dados separados dos treinos: nada daqui entra na barra, na sequência ou nas medalhas de musculação.
   Protótipo: guarda só neste navegador (chave anilha.cardio). */
(function (root) {
  'use strict';
  const E = root.Engine, V = root.Views, W = root.Watch, X = root.Exercises;
  const { btn, choice, nf, fmtDate } = V, KEY = 'anilha.cardio';
  const OUT = 'cubic-bezier(.23,1,.32,1)', DRAWER = 'cubic-bezier(.32,.72,0,1)';
  const reduced = () => root.Motion.reduced();
  const blank = () => ({ v: 1, on: false, asked: false, base: 40, since: '', log: [], draft: null });
  let D = blank();
  try { D = Object.assign(D, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { /* começa vazio */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { /* sem armazenamento */ } };

  // ---------- regra ----------
  const START = { zero: 40, h1: 60, h2: 90, mais: 150 };
  const heavy = p => p.days * p.minutes >= 300 || p.intensity === 'intensa';
  const cleared = p => !!p.screening && p.screening.status !== 'ok';
  function target(p) {
    if (cleared(p)) return 150;
    const fat = p.goal1 === 'gordura', build = g => g === 'massa' || g === 'forca';
    const t = fat && !build(p.goal2) ? 200 : fat || p.goal2 === 'gordura' || p.deficit ? 180 : 150;
    return heavy(p) ? Math.min(t, 180) : t;
  }
  const worth = c => c.min * (c.effort === 'forte' ? 2 : 1);
  const sum = week => D.log.filter(c => E.weekKey(c.date) === week).reduce((a, c) => a + worth(c), 0);
  // A meta é refeita a partir da base e dos registros: dois aparelhos chegam sempre ao mesmo número.
  function weeks(p, now = E.today()) {
    const out = {}; Object.entries(D.past || {}).forEach(([k, goal]) => { const done = sum(k); out[k] = { goal, done, met: done >= goal }; });
    if (!D.on) return out;
    const end = E.weekKey(now), top = target(p), step = heavy(p) || cleared(p) ? 10 : 15;
    let goal = D.base, low = 0;
    for (let k = E.weekKey(D.since || now); k <= end; k = E.addDays(k, 7)) {
      const done = sum(k); out[k] = { goal, done, met: done >= goal };
      if (k === end) break;
      const rise = goal < top ? Math.min(top, goal + step) : goal;
      if (done >= goal) { goal = rise; low = 0; } else if (done * 2 >= goal) low = 0; else if (k !== E.weekKey(D.since || now) && ++low >= 2) { goal = Math.max(40, goal - 15); low = 0; }
    }
    return out;
  }
  const five = n => Math.round(n / 5) * 5;
  const split = goal => { const n = Math.max(2, Math.min(5, Math.ceil(goal / 30))); return { n, each: five(goal / n) }; };
  function now(S) {
    const w = weeks(S.profile)[E.weekKey(E.today())], { n, each } = split(w.goal), left = Math.max(0, w.goal - w.done);
    return Object.assign({ p: Math.min(1, w.done / w.goal), n, each, next: left ? Math.max(10, Math.min(each, Math.ceil(left / 5) * 5)) : each }, w);
  }
  function medalStatus(S) {
    const earned = {}, w = weeks(S.profile), log = D.log.slice().sort((a, b) => a.date.localeCompare(b.date)), acc = {}; let total = 0;
    const lifted = {}; S.sessions.filter(E.counts).forEach(s => { const k = E.weekKey(s.date); (lifted[k] = lifted[k] || { goal: s.goalDays || S.plan.days, dates: [] }).dates.push(s.date); });
    log.forEach(c => {
      const k = E.weekKey(c.date); acc[k] = (acc[k] || 0) + worth(c); total += c.min;
      if (c.min >= 10 && !earned.cardio1) earned.cardio1 = c.date;
      if (w[k] && acc[k] >= w[k].goal) {
        if (!earned.lap1) earned.lap1 = c.date;
        const l = lifted[k];
        if (!earned.both && l && l.dates.length >= l.goal) { const last = l.dates.slice().sort()[l.goal - 1]; earned.both = last > c.date ? last : c.date; }
      }
      if (total >= 1000 && !earned.m1000) earned.m1000 = c.date;
    });
    return { earned, progress: { cardio1: [0, 1], lap1: [0, 1], both: [0, 1], m1000: [Math.min(1000, total), 1000] } };
  }

  // ---------- telas ----------
  const label = c => `Cardio da semana: ${c.done} de ${c.goal} minutos`;
  const watch = c => W.html(c.p, label(c));
  const clock = s => { const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0'); return h ? h + ':' + String(m).padStart(2, '0') + ':' + x : m + ':' + x; };
  const elapsed = () => { const d = D.draft; return d ? Math.max(0, Math.floor(((d.pausedAt || Date.now()) - d.startedAt - d.paused) / 1000)) : 0; };

  // O cronômetro fica de pé na mesma cena da barra; os dois números dividem a linha de baixo.
  const scene = S => D.on ? `<button type="button" class="cw-stand" data-act="cardio" data-k="cardio-watch" aria-label="${label(now(S))}. Fazer cardio">${watch(now(S))}</button>` : '';
  function stats(S, st) {
    const lift = `<div><div><b class="big">${st.done}</b> de ${st.goal} treinos</div><div class="week-dots" aria-hidden="true">${Array.from({ length: st.goal }, (_, i) => `<i class="${i < st.done ? 'on' : ''}"></i>`).join('')}</div></div>`;
    if (!D.on) return '';
    const c = now(S);
    return `<div class="duo"><div class="time"><div><b class="big" data-cardio>${c.done}</b> de ${c.goal} min</div><span class="muted">${c.met ? 'Meta de cardio cumprida' : 'de cardio nesta semana'}</span></div>${lift}</div>`;
  }
  const action = S => !D.on ? (D.asked ? '' : `<div class="note"><b>Novo: meta de cardio</b><br>O app calcula os minutos da semana pelo seu objetivo.<div class="row wrap actions">${btn('cardio-setup', 'Criar minha meta', 'small')}${btn('cardio-no', 'Agora não', 'small quiet')}</div></div>`)
    : D.draft ? btn('cardio-resume', `Continuar cardio, <span data-mini>${clock(elapsed())}</span>`, 'block') : btn('cardio', now(S).met ? 'Registrar mais cardio' : 'Fazer cardio', 'block', E.canTrain(S.profile, S.plan) === 'ok' ? '' : 'disabled');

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
        ${breath(S)}
        ${btn('c-save', `Salvar ${pick.min || ''} min`, 'primary block big-btn')}</div></div>`;
  }
  const breath = S => cleared(S.profile) ? '<p class="muted">Respeite o limite que seu médico indicou.</p>' : `<fieldset class="field"><legend>Como estava o fôlego?</legend><div class="choices pair">${choice('cEffort', 'mod', 'Moderado', pick.effort !== 'forte', 'Dava para conversar')}${choice('cEffort', 'forte', 'Forte, vale o dobro', pick.effort === 'forte', 'Só palavras soltas')}</div></fieldset>`;
  const invite = S => { if (!D.on || D.draft) return ''; const c = now(S); return c.met ? '' : `<div class="panel cardio-invite">${watch(c)}<div class="stack"><div><b class="big">${c.done}</b> de ${c.goal} min<br><span class="muted">de cardio nesta semana</span></div>${btn('c-start', `Começar ${c.next} min`, 'block')}</div></div>`; };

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
  function prescription(profile, data = D) {
    if (!data.on) return '';
    const g = data === D ? weeks(profile)[E.weekKey(E.today())].goal : data.base, top = Math.max(g, target(profile)), { n, each } = split(g);
    return `<section class="panel stack"><div class="row between"><h3>Cardio da semana</h3><span class="dose">${n} × ${each} min</span></div><p>Em ritmo de conversa, depois da musculação ou em outro dia.</p>
      <details class="inside" data-open="cardio-why"><summary><span class="muted">Por que ${g} min?</span></summary><p class="muted">${GOALS[profile.goal1] || 'É o tempo recomendado para a saúde de adultos.'} ${g < top ? `Você está em ${g} e sobe ${heavy(profile) || cleared(profile) ? 10 : 15} min a cada semana cumprida, até ${top}.` : 'Você já está na meta final.'}</p></details></section>`;
  }
  function medals(S, medalDate) {
    const st = medalStatus(S), A = root.Art, n = Object.keys(st.earned).length;
    if (!D.on && !n) return '';
    const need = { cardio1: 'Faça 10 min', lap1: 'Cumpra a meta da semana', both: 'Treinos e cardio na mesma semana', m1000: nf.format(st.progress.m1000[0]) + ' de 1.000' };
    return `<section class="panel stack" data-rise><div class="row between"><h3>Cardio</h3><span class="muted">${n} de 4</span></div><div class="shelf two">${A.CARDIO_MEDALS.map(m => `<button type="button" class="medal" data-act="medal" data-id="${m.id}" data-k="medal-${m.id}"><span class="coin" data-pop>${A.coin(m.id, { locked: !st.earned[m.id] })}</span><b>${m.name}</b><small>${st.earned[m.id] ? medalDate(st.earned[m.id]) : need[m.id]}</small></button>`).join('')}</div></section>`;
  }
  function chart(S) {
    if (!D.on && !D.log.length) return '';
    const all = weeks(S.profile), keys = Object.keys(all).sort().slice(-8), H = 132, top = 20, max = Math.max(60, ...keys.map(k => Math.max(all[k].goal, all[k].done))), y = v => top + (H - top) * (1 - v / max), w = 328 / keys.length, bw = Math.min(26, w - 10);
    const met = Object.values(all).filter(v => v.met).length;
    return `<div class="panel stack"><h3>Cardio por semana</h3><svg class="chart bars-chart" viewBox="0 0 328 ${H + 22}" role="img" aria-label="${keys.map(k => `Semana de ${fmtDate(k)}: ${all[k].done} de ${all[k].goal} minutos`).join('. ')}"><line class="grid" x1="0" x2="328" y1="${H}" y2="${H}"/>${keys.map((k, i) => { const v = all[k], x = i * w + (w - bw) / 2, h = Math.max(2, H - y(v.done)), last = i === keys.length - 1;
      return `<rect class="b ${v.met ? 'met' : ''}" x="${x}" y="${H - h}" width="${bw}" height="${h}" rx="5"/><line class="goal" x1="${x - 4}" x2="${x + bw + 4}" y1="${y(v.goal)}" y2="${y(v.goal)}"/><text class="value" x="${x + bw / 2}" y="${Math.min(y(v.goal), H - h) - 6}" text-anchor="middle">${v.done}</text><text class="axis" x="${x + bw / 2}" y="${H + 17}" text-anchor="middle">${last && k === E.weekKey(E.today()) ? 'atual' : k.slice(8) + '/' + k.slice(5, 7)}</text>`; }).join('')}</svg>
      <p class="muted">Minutos por semana. O traço é a meta; verde, meta cumprida. ${met} ${met === 1 ? 'volta completa' : 'voltas completas'}.</p></div>`;
  }
  const historyRow = c => `<li><button type="button" class="done-set" style="border:0" data-act="cardio-entry" data-id="${c.id}"><span><b>Cardio</b>${c.effort === 'forte' ? ' <span class="tag">Forte</span>' : ''}<br><span class="muted">${fmtDate(c.date)}</span></span><span>${c.min} min</span><svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></li>`;
  function settings(S) {
    const g = D.on ? now(S).goal : 0;
    return `<div class="panel stack"><h3>Cardio</h3><label class="check"><input type="checkbox" data-change="cardio-on" data-k="cardio-on" ${D.on ? 'checked' : ''}> <span>Ter uma meta de cardio<br><span class="muted">Desligar não apaga o que você já fez.</span></span></label>
      ${D.on ? `<div class="row between"><span>Meta desta semana</span><div class="row">${btn('cardio-goal', '−', 'small', 'data-v="-10" aria-label="Menos 10 minutos"')}<b class="dose" style="min-width:68px;text-align:center">${g} min</b>${btn('cardio-goal', '+', 'small', 'data-v="10" aria-label="Mais 10 minutos"')}</div></div>` : ''}</div>`;
  }
  const question = p => `<fieldset class="field"><legend>Quer uma meta de cardio?</legend><div class="choices pair">${choice('cardioOn', 's', 'Quero', p.cardioOn === 's')}${choice('cardioOn', 'n', 'Só musculação', p.cardioOn === 'n')}</div></fieldset>
      ${p.cardioOn === 's' ? `<fieldset class="field"><legend>Quanto cardio você já faz por semana?</legend><div class="choices pair">${[['zero', 'Nada'], ['h1', 'Até 1 hora'], ['h2', 'De 1 a 2 horas'], ['mais', 'Mais de 2 horas']].map(([k, v]) => choice('cardioNow', k, v, p.cardioNow === k)).join('')}</div><p class="muted">Conta caminhada rápida, bicicleta, corrida e escada.</p></fieldset>` : ''}`;
  const planned = p => p && p.cardioOn === 's' && p.cardioNow ? { on: true, base: cleared(p) ? 40 : START[p.cardioNow] } : { on: false };

  // ---------- movimento ----------
  let A = null, $full = null, tick = 0;   // A: o que o app empresta (S, render, openSheet, swap...)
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
      const p = zero ? 0 : elapsed() / (D.draft.plan * 60);
      await W.to(big, Math.min(p, 1), 620);
      if (fresh) { await W.press(big); D.draft.startedAt = Date.now(); zero = false; save(); }
      held = false; draw();
    });
    clearInterval(tick); tick = setInterval(draw, 250); A.awake(true);
  }
  // Fechar: o caminho de volta. Se algo foi salvo, a esfera anda e o número conta.
  function close(before) {
    const big = $full.querySelector('.cw'), sheetOpen = !!A.$sheet.firstChild; let small = null, num = null;
    held = true; nameIt(big, !!big);
    A.hold(true);
    A.swap('cardio-back', async () => {
      nameIt(big, false); $full.innerHTML = ''; if (sheetOpen) A.dropSheet(); A.$app.inert = false; A.render({ top: !!big });
      small = standing(); num = document.querySelector('[data-tab="hoje"] [data-cardio]');
      if (small && before) { W.mount(small); W.set(small, before.p); num.textContent = before.done; }
      if (small && big) { nameIt(small, true); await ready(small); }
    }, async () => {
      nameIt(small, false); held = false;
      if (before && small) { const c = now(A.S); count(num, before.done, c.done, 900); await W.to(small, c.p); }
      A.hold(false);
    });
    if (!D.draft) { clearInterval(tick); A.awake(false); }
  }
  function record(min, effort, day) {
    const c = now(A.S);
    D.log.push({ v: 1, id: 'c' + Date.now(), date: E.addDays(E.today(), -(day || 0)), startedAt: Date.now(), min, effort, goalMin: c.goal, source: D.draft ? 'timer' : 'manual' });
    D.draft = null; save();
    return { p: c.p, done: c.done };
  }
  function begin(from) { D.draft = { startedAt: Date.now(), paused: 0, pausedAt: 0, plan: now(A.S).next }; save(); open(from || standing(), true); }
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
    const min = Math.round(elapsed() / 60), d = D.draft, big = $full.querySelector('.cw');
    if (!d.pausedAt) d.pausedAt = Date.now(); save(); W.press(big);
    if (min < 5) return A.openSheet('Menos de 5 minutos', `<p>É pouco para registrar.</p>${btn('c-more', 'Continuar o cardio', 'primary block big-btn')}${btn('c-drop', 'Descartar', 'quiet block')}`, act => { A.closeSheet(); if (act === 'c-more') resume(); else { D.draft = null; save(); close(); } });
    pick = { min, day: 0, effort: 'mod', other: false };
    const forgot = min > d.plan + 30;
    // O relevo da medalha que vai sair fica pronto enquanto a pessoa responde, não no meio da animação.
    if (root.Medal3D) setTimeout(() => { const old = medalStatus(A.S).earned; D.log.push({ date: E.today(), min, effort: 'mod' }); const next = medalStatus(A.S).earned; D.log.pop(); const id = ['both', 'm1000', 'lap1', 'cardio1'].find(i => next[i] && !old[i]); if (id) root.Medal3D.warm(id, V.medalDate(next[id]), true); }, 450);
    A.openSheet(forgot ? 'Quanto você fez?' : min + ' min de cardio', `${forgot ? `<p>O relógio marcou ${clock(elapsed())}.</p><div class="effort-ask"><div class="chips four">${TIMES.concat(90).map(n => `<button type="button" class="chip" data-act="c-min" data-v="${n}" aria-pressed="false"><b>${n}</b><span>min</span></button>`).join('')}</div></div>` : ''}${breath(A.S)}${btn('c-save', `Salvar ${min} min`, 'primary block big-btn')}${btn('c-more', 'Voltar ao cardio', 'quiet block')}`, (act, el) => {
      if (act === 'c-min') { pick.min = +el.dataset.v; A.$sheet.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c === el)); A.$sheet.querySelector('[data-act="c-save"]').textContent = `Salvar ${pick.min} min`; }
      if (act === 'c-more') { A.closeSheet(); resume(); }
      if (act === 'c-save') close(record(pick.min, pick.effort, 0));
    });
  }
  function resume() { const d = D.draft; if (d && d.pausedAt) { d.paused += Date.now() - d.pausedAt; d.pausedAt = 0; save(); } face(); }
  function face() { const el = $full.firstElementChild; if (!el) return; const p = !!D.draft.pausedAt; el.classList.toggle('paused', p); el.querySelector('[data-act="cardio-pause"]').textContent = p ? 'Continuar' : 'Pausar'; el.querySelector('.kicker').textContent = p ? 'Cardio pausado' : 'Cardio'; }

  const actions = {
    cardio: () => E.canTrain(A.S.profile, A.S.plan) !== 'ok' ? A.render() : D.draft ? open(standing()) : log(),
    'cardio-resume': () => open(standing()),
    'cardio-tuck': () => close(),
    'cardio-pause': () => { const d = D.draft; W.press($full.querySelector('.cw')); if (d.pausedAt) return resume(); d.pausedAt = Date.now(); save(); face(); },
    'cardio-end': finish,
    'cardio-bad': () => { if (!D.draft.pausedAt) { D.draft.pausedAt = Date.now(); save(); face(); } A.openSheet('Pare agora', '<p>Dor no peito, desmaio ou falta de ar fora do normal: ligue para o SAMU, 192.</p><p>O cronômetro está pausado.</p><a class="btn primary block big-btn" style="text-align:center;text-decoration:none" href="tel:192">Ligar para o 192</a>'); },
    'cardio-setup': () => A.openSheet('Quanto cardio você já faz?', `<p>Por semana, contando caminhada rápida, bicicleta, corrida e escada.</p><div class="stack">${[['zero', 'Nada'], ['h1', 'Até 1 hora'], ['h2', 'De 1 a 2 horas'], ['mais', 'Mais de 2 horas']].map(([k, v]) => btn('c-base', v, 'block', `data-v="${k}"`)).join('')}</div>`, (act, el) => { if (act !== 'c-base') return; turnOn(cleared(A.S.profile) ? 40 : START[el.dataset.v]); A.closeSheet(); A.render(); const w = standing(); if (w && !reduced()) w.parentNode.animate([{ opacity: 0, transform: 'translateX(-40px)' }, { opacity: 1, transform: 'none' }], { duration: 480, easing: DRAWER }); }),
    'cardio-no': () => { D.asked = true; save(); A.render(); },
    'cardio-goal': el => { const top = cleared(A.S.profile) ? 150 : 300; turnOn(Math.max(40, Math.min(top, now(A.S).goal + +el.dataset.v))); A.render(); },
    'cardio-entry': el => { const c = D.log.find(x => x.id === el.dataset.id); A.openSheet('Cardio, ' + fmtDate(c.date), `<p>${c.min} min, ${c.effort === 'forte' ? 'forte: vale ' + c.min * 2 + ' na meta' : 'moderado'}.</p>${btn('c-del', 'Apagar', 'danger block')}`, act => { if (act !== 'c-del') return; D.log = D.log.filter(x => x !== c); save(); A.closeSheet(); A.render(); }); }
  };
  // Meta nova vale desta semana em diante; as anteriores ficam como foram.
  // As metas das semanas passadas ficam gravadas, para gráfico e medalhas não mudarem com uma meta ou objetivo novo.
  function freeze(p) { if (!D.on) return 0; const w = weeks(p), k = E.weekKey(E.today()), goal = w[k].goal; D.past = {}; Object.keys(w).filter(x => x < k).forEach(x => { D.past[x] = w[x].goal; }); return goal; }
  function turnOn(base) { freeze(A.S.profile); D.on = D.asked = true; D.base = base; D.since = E.weekKey(E.today()); save(); }
  function attach(app) { A = app; $full = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'cardio' })); Object.assign(app.actions, actions); if (D.draft) tick = setInterval(draw, 250); }
  function field(el) { if (!pick) return false; if (el.name === 'cDay') pick.day = +el.value; else if (el.name === 'cEffort') pick.effort = el.value; else return false; return true; }
  function toggle(on, quiet) { if (on) turnOn(D.base); else { const g = freeze(A.S.profile); if (g) { D.base = g; D.past[E.weekKey(E.today())] = g; } D.on = false; D.asked = true; save(); } if (!quiet) A.render(); }

  root.Cardio = { keepGoal: () => { if (D.on) turnOn(now(A.S).goal); }, attach, field, toggle, begin, scene, stats, action, invite, prescription, planned, medals, medalStatus, chart, historyRow, settings, question, turnOn, busy: () => !!D.draft, isOpen: () => !!($full && $full.firstChild), get on() { return D.on; }, get log() { return D.log; }, _now: now, get _d() { return D; }, _save: save };
})(window);
