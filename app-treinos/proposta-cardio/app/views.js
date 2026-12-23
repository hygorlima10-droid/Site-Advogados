/* Telas: funções que recebem o estado e devolvem HTML. Todo texto vindo de dados passa por esc(). */
(function (root) {
  'use strict';
  const E = root.Engine, X = root.Exercises;
  const esc = v => String(v === null || v === undefined ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const nf = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
  const fmtDate = s => new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }).format(E.toDate(s));
  const rest = s => s >= 120 && s % 60 === 0 ? (s / 60) + ' min' : s + ' s';
  const rirLabel = r => r >= 4 ? '4 ou mais' : String(r);
  // Onde parar a série, em palavras: o alvo do app é quantas repetições ainda sairiam.
  const stopAt = (ex, r) => r === 0 ? 'Vá até não conseguir mais.' : ex.timed ? 'Pare antes do limite.' : 'Pare quando ainda conseguir fazer mais ' + Math.min(r, 4) + '.';
  const range = it => (X.BY_ID[it.ex].timed ? it.repMin + '–' + it.repMax + ' s' : it.pyramid ? E.ceilings(it).join(', ') + ' reps' : it.repMin + '–' + it.repMax + ' reps');
  const methodTags = it => {
    const type = E.groupType(it.ss);
    return `${type ? `<span class="tag method">${E.METHOD_NAMES[type]}</span>` : ''}${it.method ? `<span class="tag method">${E.METHOD_NAMES[it.method]} na última série</span>` : ''}${it.pyramid ? '<span class="tag method">Pirâmide</span>' : ''}`;
  };
  const goalText = p => E.GOALS[p.goal1] + (p.goal2 ? ' e ' + E.GOALS[p.goal2].toLowerCase() : '');

  // data-k identifica o botão para o foco voltar a ele depois de redesenhar a tela.
  const btn = (act, label, cls = '', attrs = '') => {
    const key = act + (attrs.match(/data-(?:w|i|d|f|ex)="[^"]*"/g) || []).join('').replace(/"/g, '');
    return `<button type="button" class="btn ${cls}" data-act="${act}" data-k="${key}" ${attrs}>${label}</button>`;
  };
  const choice = (name, value, label, checked, sub = '', type = 'radio', disabled = false) =>
    `<label class="choice"><input type="${type}" name="${name}" value="${esc(value)}" data-k="${name}:${esc(value)}" ${checked ? 'checked' : ''} ${disabled ? 'disabled' : ''}><span>${label}${sub ? `<small>${sub}</small>` : ''}</span></label>`;

  // A barra enche com seis anilhas; a sétima semana começa outra.
  const barCount = plates => plates ? (plates - 1) % 6 + 1 : 0;
  function barbell(plates) {
    const n = barCount(plates);
    return root.Art.barbell(n, n ? 'Barra com ' + n + (n === 1 ? ' anilha' : ' anilhas') + ', uma por semana cumprida' : 'Barra ainda sem anilhas');
  }
  const BAR_ICON = '<svg viewBox="0 0 24 12" aria-hidden="true"><path d="M1 6h22M5 1v10M8 2v8M16 2v8M19 1v10"/></svg>';
  function weeksText(plates) {
    if (!plates) return 'Cumpra a meta da semana para colocar a primeira anilha na barra.';
    const bars = Math.floor((plates - 1) / 6);
    return `<b>${plates} ${plates === 1 ? 'semana cumprida' : 'semanas cumpridas'}.</b>${plates % 6 === 0 ? ' Barra completa.' : ''}${bars ? ` <span class="bars" aria-hidden="true">${BAR_ICON.repeat(Math.min(bars, 8))}</span> ${bars} ${bars === 1 ? 'barra completa antes desta.' : 'barras completas antes desta.'}` : ''}`;
  }

  // ---------- primeiro acesso ----------
  const QUESTIONS = [
    ['heart', 'Algum médico já disse que você tem problema no coração?'],
    ['chest', 'Sente dor no peito, em repouso ou ao se esforçar?'],
    ['faint', 'Já desmaiou ou perdeu o equilíbrio por tontura no último ano?'],
    ['pressure', 'Tem pressão alta sem controle?'],
    ['chronic', 'Tem doença crônica com restrição ou orientação médica contra se exercitar?'],
    ['surgery', 'Fez cirurgia nos últimos 6 meses?'],
    ['injury', 'Tem lesão ou dor que o exercício pode piorar?'],
    ['pregnant', 'Está grávida ou teve parto nas últimas 12 semanas?']
  ];

  const screeningDone = o => o.adult && QUESTIONS.every(q => o.answers[q[0]] !== undefined);
  const missingText = o => { const n = (o.adult ? 0 : 1) + QUESTIONS.filter(q => o.answers[q[0]] === undefined).length; return n ? (n === 1 ? 'Falta 1 resposta' : 'Faltam ' + n + ' respostas') : ''; };
  const stepsBar = (n, total) => `<div class="steps-bar" role="img" aria-label="Passo ${n} de ${total}">${Array.from({ length: total }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>`;

  function onboarding(S) {
    const o = S.onb, p = o.profile;
    const nav = (ok, label = 'Continuar', back = true) => `<div class="row">${back ? btn('onb-back', 'Voltar', 'quiet') : ''}${btn('onb-next', label, 'primary grow', ok ? '' : 'disabled')}</div>`;

    if (o.step === 'welcome') return `
      <div class="stack" style="padding-top:8vh">${barbell(3)}
        <h1>Seu treino, montado para você e ajustado a cada semana</h1>
        <p>Responda a uma triagem rápida, escolha objetivo e rotina e receba fichas completas. Depois, registre cargas e repetições.</p>
      </div>
      ${btn('onb-start', 'Começar a triagem', 'primary block big-btn')}
      <label class="btn quiet block" style="text-align:center;cursor:pointer">Restaurar um backup<input type="file" accept="application/json,.json" data-change="import" hidden></label>`;

    if (o.step === 'screening') {
      const done = screeningDone(o);
      return `${stepsBar(1, 5)}<h1>Triagem de saúde</h1>
        <p class="muted">Triagem simplificada, que não substitui avaliação médica. Suas respostas não são guardadas, só o resultado.</p>
        <div class="panel"><label class="check"><input type="checkbox" name="adult" data-k="adult" ${o.adult ? 'checked' : ''}> Tenho 18 anos ou mais</label></div>
        <div class="panel"><ul class="list">${QUESTIONS.map(([id, text]) => `<li class="question"><span id="q-${id}">${text}</span>
          <div class="choices" role="radiogroup" aria-labelledby="q-${id}">${choice('q_' + id, 'n', 'Não', o.answers[id] === false)}${choice('q_' + id, 's', 'Sim', o.answers[id] === true)}</div></li>`).join('')}</ul></div>
        <p class="muted" data-minor ${o.adult ? 'hidden' : ''}>Este app é apenas para maiores de 18 anos.</p>
        <p class="muted missing" data-missing role="status">${missingText(o)}</p>
        ${nav(done)}`;
    }
    if (o.step === 'clearance') return `${stepsBar(1, 5)}<h1>Fale com um médico antes</h1>
      <div class="note bad">Uma ou mais respostas indicam risco. Você só poderá montar a ficha depois de confirmar que um médico liberou.</div>
      <div class="panel"><label class="check"><input type="checkbox" name="cleared" data-k="cleared" ${o.cleared ? 'checked' : ''}> Passei por avaliação médica e tenho liberação para fazer musculação.</label></div>
      <p class="muted">Com liberação, a ficha fica em intensidade leve e sem métodos avançados. A confirmação vale por 6 meses.</p>
      ${nav(o.cleared)}`;

    if (o.step === 'goal') return `${stepsBar(2, 5)}<h1>O que você quer?</h1>
      <fieldset class="field"><legend>Objetivo principal</legend><div class="choices col">
        ${[['massa', 'Mais volume muscular'], ['gordura', 'Emagrecer preservando músculo'], ['forca', 'Levantar mais peso'], ['resistencia', 'Aguentar mais repetições'], ['manutencao', 'Treinar menos e não perder'], ['saude', 'Disposição e bem-estar']].map(([k, s]) => choice('goal1', k, E.GOALS[k], p.goal1 === k, s)).join('')}
      </div></fieldset>
      <fieldset class="field"><legend>Objetivo secundário, se quiser</legend><div class="choices">
        ${choice('goal2', '', 'Nenhum', !p.goal2)}${Object.keys(E.GOALS).filter(k => k !== p.goal1 && k !== 'manutencao').map(k => choice('goal2', k, E.GOALS[k], p.goal2 === k)).join('')}
      </div></fieldset>
      ${nav(!!p.goal1)}`;

    if (o.step === 'level') return `${stepsBar(3, 5)}<h1>Sua experiência</h1>
      <fieldset class="field"><legend>Há quanto tempo treina?</legend><div class="choices col">
        ${Object.entries(E.EXPERIENCE).map(([k, v]) => choice('exp', k, v, p.exp === k)).join('')}</div></fieldset>
      <fieldset class="field"><legend>Intensidade</legend><div class="choices col">
        ${[['leve', 'Você para quando ainda conseguiria fazer mais 3'], ['moderada', 'Para quando ainda conseguiria mais 2 ou 3'], ['intensa', 'Para quando ainda conseguiria mais 1 ou 2']].map(([k, s]) => choice('intensity', k, E.INTENSITY[k], (o.cleared ? 'leve' : p.intensity) === k, s, 'radio', o.cleared && k !== 'leve')).join('')}</div></fieldset>
      ${nav(!!p.exp)}`;

    if (o.step === 'routine') return `${stepsBar(4, 5)}<h1>Sua rotina</h1>
      <fieldset class="field"><legend>Dias de musculação por semana</legend><div class="choices days">${[2, 3, 4, 5, 6].map(n => choice('days', n, n, p.days === n)).join('')}</div></fieldset>
      <div class="field"><label for="minutes">Minutos de musculação por treino</label><select id="minutes" name="minutes" data-k="minutes">${[30, 40, 45, 50, 60, 75, 90].map(n => `<option value="${n}" ${p.minutes === n ? 'selected' : ''}>${n} minutos</option>`).join('')}</select></div>
      ${p.days >= 3 ? `<fieldset class="field"><legend>Divisão dos treinos</legend><div class="choices col">
        ${choice('split', 'auto', 'Recomendada', p.split !== 'abc', 'Cada músculo mais de uma vez por semana, quando os dias permitem')}
        ${choice('split', 'abc', 'ABC por músculo', p.split === 'abc', 'Peito e tríceps, costas e bíceps, pernas')}</div></fieldset>` : ''}
      ${root.Cardio.question(p)}
      ${nav(p.cardioOn === 'n' || (p.cardioOn === 's' && !!p.cardioNow))}`;

    // local
    const level = E.effective(Object.assign({}, p, { screening: { status: o.cleared ? 'cleared' : 'ok' } })).level;
    const inten = o.cleared ? 'leve' : p.intensity;
    return `${stepsBar(5, 5)}<h1>Onde e como</h1>
      <fieldset class="field"><legend>Equipamento</legend><div class="choices col">${Object.entries(E.EQUIPMENT).map(([k, v]) => choice('equip', k, v.label, p.equip === k)).join('')}</div></fieldset>
      <fieldset class="field"><legend>Regiões que você prefere poupar</legend><div class="choices">${['joelho', 'ombro', 'lombar'].map(j => choice('spare', j, j[0].toUpperCase() + j.slice(1), p.spare.includes(j), '', 'checkbox')).join('')}</div>
        <p class="muted">O app evita os exercícios que mais exigem essas regiões. Isso não garante que os demais sejam seguros para uma lesão.</p></fieldset>
      <fieldset class="field"><legend>Músculos prioritários, até 2</legend><div class="choices">${E.MAJOR.map(m => choice('priority', m, X.MUSCLES[m], p.priority.includes(m), '', 'checkbox', p.priority.length >= 2 && !p.priority.includes(m))).join('')}</div></fieldset>
      <div class="panel"><label class="check"><input type="checkbox" name="deficit" data-k="deficit" ${p.deficit ? 'checked' : ''}> <span>Estou em dieta para perder peso<br><span class="muted">Muda o que o app considera um bom resultado.</span></span></label>
      ${level >= 2 && inten !== 'leve' ? `<label class="check"><input type="checkbox" name="superset" data-k="superset" ${p.superset ? 'checked' : ''}> <span>Usar super séries<br><span class="muted">Dois exercícios de músculos opostos, um logo após o outro. Economiza tempo e cansa mais.</span></span></label>` : ''}
      ${level >= 3 && inten !== 'leve' ? `<label class="check"><input type="checkbox" name="methods" data-k="methods" ${p.methods !== false ? 'checked' : ''}> <span>Usar técnicas avançadas<br><span class="muted">${level >= 4 ? 'Bi set, tri set, drop set e rest-pause' : 'Bi set, drop set e rest-pause'}, só em máquinas, polias e halteres leves.</span></span></label>` : ''}</div>
      ${nav(true, 'Gerar minha ficha')}`;
  }

  // ---------- ficha ----------
  // Fichas já salvas guardam o aviso antigo: mostra com o texto novo.
  const noteText = (n, plan) => { const m = /^No tempo escolhido, ficam abaixo da faixa: (.*)\. Aumentar os minutos ou os dias resolve\.$/.exec(n); return m ? E.lowNote(plan.days, plan.minutes, m[1].split(', ')) : n; };
  const dayName = w => w.name.endsWith(' ' + w.id) ? w.name.slice(0, -w.id.length - 1) : w.name;
  const shortRow = it => `<li class="plan-row"><span class="grow"><b>${esc(X.BY_ID[it.ex].name)}</b><span class="tags">${methodTags(it)}</span></span><span class="dose">${dose(it)}</span></li>`;
  // A regra de parada vale para quase tudo: é dita uma vez, no alto.
  function stopRule(plan) {
    const count = {}; let total = 0;
    plan.workouts.forEach(w => w.items.forEach(i => { if (!X.BY_ID[i.ex].timed) { count[i.rir] = (count[i.rir] || 0) + 1; total++; } }));
    const r = Object.keys(count).sort((a, b) => count[b] - count[a])[0];
    return r > 0 ? `<p class="rule">${count[r] === total ? 'Em todas as séries' : 'Em quase todas as séries'}, pare quando ainda der para fazer mais ${Math.min(Number(r), 4)}.</p>` : '';
  }
  function itemLine(it) {
    const ex = X.BY_ID[it.ex];
    return `<b>${esc(ex.name)}</b><div class="muted">${it.sets}×, ${range(it)}, descanso ${rest(it.rest)}. ${stopAt(ex, it.rir)}</div>
      ${methodTags(it)}`;
  }
  function volume(plan, profile) {
    const rows = E.volumeReport(plan, profile);
    const max = Math.max(16, ...rows.map(r => Math.max(r.sets, r.hi)));
    return `<div class="panel stack"><h3>Séries por músculo na semana</h3>${rows.map(r => `<div class="vol ${r.status === 'abaixo' ? 'low' : r.status === 'acima' ? 'high' : ''}">
      <span>${X.MUSCLES[r.m]}</span><span class="track" role="img" aria-label="${nf.format(r.sets)} séries, faixa de ${r.lo} a ${r.hi}: ${r.status === 'ok' ? 'na faixa' : r.status}"><span class="band" style="left:${r.lo / max * 100}%;width:${(r.hi - r.lo) / max * 100}%"></span><span class="bar" style="width:${Math.min(100, r.sets / max * 100)}%"></span></span><span>${nf.format(r.sets)}</span></div>`).join('')}
      <p class="muted">A faixa verde é a meta do seu nível.${rows.some(r => r.status === 'abaixo') ? ' Laranja: abaixo da meta.' : ''}${rows.some(r => r.status === 'acima') ? ' Rosa: acima da meta.' : ''} Séries em músculo auxiliar contam como meia.</p></div>`;
  }

  function preview(S) {
    const plan = S.preview.plan, profile = S.preview.profile;
    return `<h1>Sua ficha está pronta</h1>
      <p>${esc(plan.split)}, ${plan.days} dias por semana, nível ${plan.level}, ${E.INTENSITY[plan.intensity].toLowerCase()}. Objetivo: ${esc(goalText(profile).toLowerCase())}.</p>
      ${stopRule(plan)}
      ${plan.changes && plan.changes.length ? `<div class="panel stack"><h3>O que mudou neste ciclo</h3><ul class="list">${plan.changes.map(c => `<li>${esc(c)}</li>`).join('')}</ul></div>` : ''}
      ${plan.notes.map(n => `<div class="note">${esc(noteText(n, plan))}</div>`).join('')}
      ${plan.workouts.map((w, i) => `<details class="panel" ${i ? '' : 'open'}><summary><span><h3>Treino ${w.id}</h3><span class="muted">${esc(dayName(w))} · ${w.items.length} exercícios · ${E.estimateMinutes(w)} min</span></span></summary>
        <ul class="list">${w.items.map(shortRow).join('')}</ul></details>`).join('')}
      ${root.Cardio.prescription(profile, root.Cardio.planned(S.onb && S.onb.profile))}
      <details class="fold"><summary><span class="muted">Ver as séries por músculo</span></summary>${volume(plan, profile)}</details>
      ${btn('plan-adjust', 'Ajustar respostas', 'quiet block')}
      <div class="dock">${btn('plan-accept', 'Usar esta ficha', 'primary block big-btn')}</div>`;
  }

  // ---------- hoje ----------
  function today(S) {
    const { plan, sessions, profile } = S;
    const stats = E.weekStats(sessions, plan.days);
    const next = S.pick !== null && plan.workouts[S.pick] ? S.pick : E.nextWorkoutIndex(plan, sessions);
    const w = plan.workouts[next];
    const rv = E.review({ profile, plan, sessions });
    const deload = E.isDeload(plan);
    const dismissed = S.dismissed;
    const offline = S.mode === 'offline';
    const alerts = offline ? [] : rv.exercises.filter(a => !dismissed.has(a.ex));
    const gate = E.canTrain(profile, plan);
    const cycle = E.cycleInfo(plan, sessions);
    const sum = cycle.done ? E.cycleSummary(plan, sessions) : null;
    const mine = sessions.filter(x => x.planId === plan.id);
    const waves = plan.workouts.some(x => x.items.some(i => E.waveRir(i.rir, X.BY_ID[i.ex], cycle.week, plan) !== i.rir));
    const easeWeek = cycle.week === 6 && !cycle.done && !deload && !offline && (plan.level >= 3 || E.fatigued(mine));
    const gateNote = {
      blocked: ['A triagem apontou um risco. Os treinos ficam bloqueados até você passar por avaliação médica.', 'redo-screening', 'Atualizar a triagem'],
      expired: ['Sua liberação médica passou de 6 meses. Refaça a triagem antes de treinar.', 'redo-screening', 'Refazer triagem'],
      replan: ['Depois do alerta na triagem, esta ficha não vale mais. Gere uma ficha leve.', 'new-plan', 'Gerar ficha leve']
    }[gate];
    // Segurança fica sempre à vista; os outros avisos aparecem um por vez.
    const alertNote = a => `<div class="note ${a.kind === 'dor' ? 'bad' : ''}"><b>${esc(X.BY_ID[a.ex].name)}</b><br>${esc(a.text)}
        <div class="row wrap actions">${(a.actions || []).map(x => btn('fix-' + x, ({ add_set: 'Somar 1 série', swap: 'Trocar exercício', deload: 'Fazer semana leve', remove: 'Tirar da ficha', range: a.range ? 'Mudar para ' + a.range.join('–') + ' reps' : '', tech: 'Drop set na última série' })[x], 'small', `data-ex="${a.ex}" data-w="${a.wi}" data-i="${a.index}"`)).join('')}${btn('dismiss', 'Agora não', 'small quiet', `data-ex="${a.ex}"`)}</div></div>`;
    const others = [];
    const snooze = plan.snooze || {};
    if (rv.planStalled && !deload && !offline && !(snooze.stall > E.today())) others.push(`<div class="note">Metade ou mais dos exercícios principais parou de evoluir. Pode ser hora de uma semana leve ou de um novo ciclo.<div class="row wrap actions">${btn('deload', 'Fazer semana leve', 'small')}${btn('new-cycle', 'Montar novo ciclo', 'small')}${btn('later', 'Agora não', 'small quiet', 'data-ex="_plan"')}</div></div>`);
    if (easeWeek && snooze.ease !== cycle.n) others.push(`<div class="note">Última semana do ciclo. É uma boa hora para uma semana leve.<div class="row wrap actions">${btn('deload', 'Fazer semana leve', 'small')}${btn('later', 'Agora não', 'small quiet', 'data-ex="_ease"')}</div></div>`);
    alerts.filter(a => a.kind !== 'dor').forEach(a => others.push(alertNote(a)));
    return `<header class="row between"><h1>Hoje</h1>${stats.streak ? `<span class="tag">${stats.streak === 1 ? '1 semana seguida' : stats.streak + ' semanas seguidas'}</span>` : ''}</header>
      <section class="panel stack week-panel" aria-label="Sua semana">${barbell(stats.plates)}${root.Cardio.scene(S)}${root.Cardio.stats(S, stats)}
        ${root.Cardio.on ? '' : `<div class="row between"><div><b class="big">${stats.done}</b> de ${stats.goal} treinos nesta semana</div>
        <div class="week-dots" aria-hidden="true">${Array.from({ length: stats.goal }, (_, i) => `<i class="${i < stats.done ? 'on' : ''}"></i>`).join('')}</div></div>`}
        <p class="muted">${weeksText(stats.plates)}${cycle.done ? '' : ` Ciclo ${cycle.n}, semana ${cycle.week} de ${cycle.total}${!waves ? '' : cycle.week === 1 ? ': semana de adaptação, pare uma repetição antes' : cycle.week === 5 ? ': semana mais puxada' : ''}.`}</p>${root.Cardio.on ? root.Cardio.action(S) : ''}</section>${root.Cardio.on ? '' : root.Cardio.action(S)}
      ${sum && !offline ? `<section class="panel stack"><h2>Ciclo ${cycle.n} concluído</h2><p>${sum.sessions} treinos registrados.${sum.gains.length ? ' Cargas que subiram:' : ''}</p>
        ${sum.gains.length ? `<ul class="list">${sum.gains.slice(0, 5).map(g => `<li class="row between"><span>${esc(X.BY_ID[g.ex].name)}</span><b>${nf.format(g.from)} → ${nf.format(g.to)} kg</b></li>`).join('')}</ul>` : ''}
        ${btn('new-cycle', 'Gerar próximo ciclo', 'primary block')}${btn('repeat-cycle', 'Repetir esta ficha por mais um ciclo', 'block')}</section>` : ''}
      ${gateNote ? `<div class="note bad">${gateNote[0]} ${offline ? '' : btn(gateNote[1], gateNote[2], 'small')}</div>` : ''}
      ${deload ? `<div class="note ok">Semana leve até ${fmtDate(plan.deloadUntil)}: menos séries e parando mais longe do limite. ${offline ? '' : btn('deload-end', 'Encerrar', 'small')}</div>` : ''}
      ${S.active ? `<section class="active-card stack"><h2>Treino ${esc(S.active.workoutId)} em andamento</h2><p class="muted">${S.active.items.reduce((a, i) => a + i.sets.length, 0)} séries registradas. Ele continua aberto até você encerrar.</p>
          ${btn('resume', 'Continuar treino', 'primary block big-btn', gate === 'ok' ? '' : 'disabled')}${btn('discard', 'Descartar treino', 'quiet small')}</section>`
        : `<section class="active-card stack"><div class="row between"><h2>Treino ${w.id}</h2><span class="muted">${E.estimateMinutes(w)} min</span></div>
          <p>${esc(dayName(w))}. ${w.items.length} exercícios.</p>
          ${btn('start', 'Começar treino ' + w.id, 'primary block big-btn', w.items.length && gate === 'ok' ? `data-i="${next}"` : 'disabled')}
          <div class="row wrap"><span class="muted">Fazer outro:</span>${plan.workouts.map((x, i) => i === next ? '' : btn('pick', x.id, 'small', `data-i="${i}" aria-label="Escolher treino ${x.id}"`)).join('')}</div>
          <details class="inside" data-open="today" ${S.open.has('today') ? 'open' : ''}><summary><span class="muted">Ver os exercícios</span></summary><ul class="list">${w.items.map(shortRow).join('')}</ul></details></section>`}
      ${alerts.filter(a => a.kind === 'dor').map(alertNote).join('')}
      ${others[0] || ''}${others.length > 1 ? `<p class="muted more">${others.length === 2 ? 'Mais 1 aviso depois deste.' : 'Mais ' + (others.length - 1) + ' avisos depois deste.'}</p>` : ''}`;
  }

  // ---------- abrindo com sinal ruim ----------
  function loading(profile, plan, sessions, open) {
    const stats = E.weekStats(sessions, plan.days), w = plan.workouts[E.nextWorkoutIndex(plan, sessions)];
    return `<header class="row between"><h1>Hoje</h1></header>
      <p class="note" role="status">Buscando sua conta. Enquanto isso, esta é a última cópia deste aparelho.</p>
      <section class="panel stack week-panel">${barbell(stats.plates)}<div><b class="big">${stats.done}</b> de ${stats.goal} treinos nesta semana</div></section>
      <section class="active-card stack"><h2>Treino ${w.id}</h2><p>${esc(dayName(w))}. ${w.items.length} exercícios.</p>
        ${btn('', open ? 'Treino em andamento: aguarde' : 'Começar treino ' + w.id, 'primary block big-btn', 'disabled')}
        <ul class="list">${w.items.map(shortRow).join('')}</ul></section>`;
  }

  // ---------- treino ----------
  const EFFORT = [[0, '0', 'no limite'], [1, '1', 'muito difícil'], [2, '2', 'difícil'], [3, '3', 'moderado'], [4, '4+', 'fácil']];
  const EFFORT_TIMED = [[0, 'Limite'], [1, 'Difícil'], [2, 'Na medida'], [4, 'Fácil']];
  const clock = ms => { const t = Math.floor(ms / 1000), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, sec = String(t % 60).padStart(2, '0'); return h ? h + ':' + String(m).padStart(2, '0') + ':' + sec : m + ':' + sec; };
  const loadText = w => w ? nf.format(w) + ' kg × ' : '';
  function effortText(ex, rir) {
    if (rir === null || rir === undefined) return '';
    if (ex.timed) return (EFFORT_TIMED.find(e => e[0] >= rir) || EFFORT_TIMED[3])[1].toLowerCase();
    return rir === 0 ? 'no limite' : 'dava mais ' + (rir >= 4 ? '4 ou mais' : rir);
  }
  // Histórico: o esforço aparece uma vez por exercício; por série só se as respostas diferirem.
  const sameEffort = (ex, sets) => { const all = sets.map(s => effortText(ex, s.rir)); return all.length && all.every(e => e === all[0]) ? all[0] : ''; };
  function doneLabel(ex, s, quiet) {
    const e = quiet ? '' : effortText(ex, s.rir);
    const extra = (s.stages || []).map(t => ' + ' + loadText(t.w) + t.r).join('');
    return loadText(s.w) + s.r + (ex.timed ? ' s' : ' reps') + (e ? ', ' + e : '') + extra;
  }
  function effortLines(ex, sets) {
    const e = sameEffort(ex, sets);
    return (e ? '<b>' + e[0].toUpperCase() + e.slice(1) + '</b><br>' : '') + sets.map(s => doneLabel(ex, s, !!e)).join('<br>');
  }
  const liftedKg = a => Math.round(a.items.reduce((t, i) => { const x = X.BY_ID[i.ex], hands = x.eq === 'halter' && !x.one ? 2 : 1; return t + i.sets.reduce((u, s) => u + (x.timed ? 0 : [s].concat(s.stages || []).reduce((v, st) => v + st.w * st.r * hands, 0)), 0); }, 0));

  // O que foi feito da última vez, junto da série: é a comparação que interessa na hora.
  function lastTime(S) {
    const it = S.active.items[S.active.idx], last = E.exposures(it.ex, S.sessions).filter(h => h.sets.length).pop();
    return last ? `<p class="last-in"><span class="muted">Última vez, ${fmtDate(last.date)}</span><br><b>${last.sets.map(s => loadText(s.w) + s.r).join(' · ')}</b></p>` : '';
  }

  // Formulário da série atual, igual nas duas visões.
  function entry(S) {
    const a = S.active, it = a.items[a.idx], ex = X.BY_ID[it.ex], d = S.input;
    const n = it.sets.length, total = it.planned, editing = S.editSet !== null;
    const stage = !editing && E.pendingStage(it, a.level);
    if (n >= total && !editing && !stage) return `<h2>Exercício concluído</h2>${a.items.some(x => !x.skipped && x.sets.length < x.planned) ? btn('next', 'Próximo exercício', 'primary block big-btn') : btn('finish', 'Encerrar treino', 'primary block big-btn')}${btn('extra-set', 'Fazer mais uma série', 'quiet block')}${it.pain ? '' : btn('effort', effortOf(it) === null ? 'Marcar o esforço' : `<span>Esforço: ${effortText(ex, effortOf(it))}</span><span class="change">Mudar</span>`, 'quiet block effort-line', 'data-k="effort"')}`;
    const bodyweight = ex.eq === 'peso' || ex.eq === 'elas';
    const perHand = ex.eq === 'halter' ? (ex.one ? ' do halter' : ' por halter') : ex.eq === 'barra' ? ' com a barra' : '';
    const step = (name, label, value, unit) => `<div class="stepper"><label><span class="muted">${unit}</span><input type="number" inputmode="decimal" min="0" step="any" name="${name}" data-k="${name}" value="${value === null ? '' : value}" placeholder="0" aria-label="${label}"></label>
      <div>${btn('step', '−', '', `data-f="${name}" data-d="-1" aria-label="Diminuir ${label}"`)}${btn('step', '+', '', `data-f="${name}" data-d="1" aria-label="Aumentar ${label}"`)}</div></div>`;
    if (stage) {
      const done = (it.sets[n - 1].stages || []).length, drop = it.method === 'drop';
      return `<h2>${E.METHOD_NAMES[it.method]}${done ? ', parte ' + (done + 1) : ''}</h2>
        <div class="note ok">${drop ? 'Baixe a carga e continue sem descanso, parando antes de a técnica falhar.' : 'Respire de 15 a 20 segundos e faça mais repetições com a mesma carga.'}</div>
        <div class="steppers">${bodyweight ? '' : step('w', 'carga', d.w, 'kg' + perHand)}${step('r', 'repetições', d.r, ex.uni ? 'reps de cada lado' : 'repetições')}</div>
        ${btn('stage', drop ? 'Registrar drop' : 'Registrar repetições', 'primary block big-btn')}
        ${btn('stage-skip', done ? 'Encerrar a técnica' : 'Já cheguei ao limite', 'quiet block')}`;
    }
    const sug = S.suggestion, k = Math.min(n, sug.reps.length - 1);
    const goal = !editing && !S.hint && sug.kind !== 'calibrar' ? `<span class="muted">Meta: ${loadText(sug.weights[k])}${sug.reps[k]}${ex.timed ? ' s' : ''}</span>` : '';
    return `<div class="row between"><h2>${editing ? 'Corrigir série ' + (S.editSet + 1) : 'Série ' + (n + 1) + ' de ' + total}</h2>${goal}</div>
      ${lastTime(S)}
      ${!S.hint && !editing && sug.note ? `<p class="muted">${esc(sug.note)}</p>` : ''}
      ${S.hint && !editing ? `<div class="note ok">${esc(S.hint)}</div>` : ''}
      ${sug.kind === 'calibrar' && n && !editing && !ex.timed && it.sets[n - 1].rir === null ? `<div class="feel" role="group" aria-label="Como ficou a carga da série anterior"><span class="muted">A carga ficou</span>${[[4, 'Leve'], [it.rir, 'Certa'], [0, 'Pesada']].map(([v, l]) => btn('load-feel', l, 'small', `data-v="${v}"`)).join('')}</div>` : ''}
      <div class="steppers">${bodyweight ? '' : step('w', 'carga', d.w, 'kg' + perHand)}${step('r', ex.timed ? 'segundos' : 'repetições', d.r, ex.timed ? 'segundos' : ex.uni ? 'reps de cada lado' : 'repetições')}</div>
      ${btn('log', editing ? 'Salvar correção' : 'Concluir série', 'primary block big-btn')}
      ${editing ? `<div class="grid2">${btn('cancel-edit', 'Cancelar', 'quiet')}${btn('del-set', 'Apagar série', 'danger')}</div>` : ''}`;
  }

  // Antes do formulário: o aquecimento. A dica de carga fica junto da "Última vez".
  function tip(S) {
    const a = S.active, it = a.items[a.idx], sug = S.suggestion;
    const warm = it.repMax <= 6 && !it.sets.length ? `<p class="muted"><b>Aqueça antes:</b> ${[[0.5, 8], [0.7, 5], [0.85, 3]].map(([f, r]) => sug.weights[0] ? nf.format(Math.round(sug.weights[0] * f)) + ' kg × ' + r : r + ' reps com ' + Math.round(f * 100) + '% da carga').join(', depois ')}. Estas séries não são registradas.</p>` : '';
    return warm;
  }
  const tagsFor = (a, it) => {
    const type = E.groupType(it.ss);
    const mates = it.ss ? a.items.filter(o => o !== it && o.ss === it.ss).map(o => esc(X.BY_ID[o.ex].name)) : [];
    const held = it.held ? it.hold === 'week' ? E.METHOD_NAMES[it.held] + ' entra da semana 2 à 5 do ciclo. Hoje, séries normais.'
      : it.hold === 'history' ? E.METHOD_NAMES[it.held] + ' libera depois de 3 treinos sem dor neste exercício. Hoje, séries normais.' : '' : '';
    return `${mates.length ? `<span class="tag method">${E.METHOD_NAMES[type]} com ${mates.join(' e ')}</span><p class="muted">Faça um depois do outro e descanse só no fim da volta.</p>` : ''}${it.method ? `<span class="tag method">${E.METHOD_NAMES[it.method]} na última série</span>` : ''}${it.pyramid ? '<span class="tag method">Pirâmide: suba a carga a cada série</span>' : ''}${it.pain ? '<span class="tag method">Marcado com dor</span>' : ''}${held ? `<p class="muted">${held}</p>` : ''}`;
  };
  const actionsGrid = it => `<div class="grid2">${btn('swap-now', 'Trocar exercício', '', it.sets.length ? 'disabled' : '')}${btn('skip', 'Pular exercício', '')}${btn('tip', 'Como fazer', '')}${btn('pain', 'Senti dor', 'danger')}</div>`;
  const warmup = a => !a.items.some(x => x.sets.length) ? '<p class="warm"><b>Aqueça:</b> 5 min de caminhada ou bicicleta e uma série bem leve do primeiro exercício.</p>' : '';

  function exerciseView(S) {
    const a = S.active, it = a.items[a.idx], ex = X.BY_ID[it.ex];
    return `<div class="exercise stack">${warmup(a)}
      <div><h1>${esc(ex.name)}</h1>
        <p class="muted">Exercício ${a.idx + 1} de ${a.items.length}. ${X.MUSCLES[ex.m]} · ${X.EQUIP[ex.eq]}. ${range(it)}. ${stopAt(ex, it.rir)}</p>${tagsFor(a, it)}</div>
      <div class="active-card stack">
        ${tip(S)}${entry(S)}
        ${it.sets.length ? `<div class="done-list">${it.sets.map((s, i) => `<button type="button" class="done-set" data-act="edit-set" data-x="${a.idx}" data-i="${i}" data-k="set${a.idx}-${i}" aria-label="Corrigir série ${i + 1}"><span>Série ${i + 1}</span><span>${doneLabel(ex, Object.assign({}, s, { rir: null }))}</span></button>`).join('')}</div>` : ''}</div>
      ${actionsGrid(it)}</div>`;
  }

  const isDone = it => it.sets.length >= it.planned;
  const statusOf = it => isDone(it) ? 'Feito' : it.skipped ? (it.replaced ? 'Trocado' : 'Pulado') : it.sets.length + ' de ' + it.planned;
  // Onde estou no treino: um traço por exercício, preenchido pelas séries feitas. Só mostra; quem navega é a lista.
  const trail = a => `<div class="progress" role="img" aria-label="Exercício ${a.idx + 1} de ${a.items.length}">${a.items.map((x, i) => `<i data-k="dash${i}" class="${i === a.idx ? 'current' : ''}${x.skipped && !isDone(x) ? ' skipped' : ''}"><s data-p="${Math.min(1, x.sets.length / x.planned)}" style="transform:scaleX(${Math.min(1, x.sets.length / x.planned)})"></s></i>`).join('')}</div>`;
  const ico = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

  // O treino inteiro, só quando a pessoa pede.
  const effortOf = it => { const r = it.sets.map(s => s.rir).filter(v => v !== null && v !== undefined); return r.length ? Math.round(r.reduce((t, v) => t + v, 0) / r.length) : null; };
  // Uma pergunta por exercício (ou uma por grupo conjugado, com uma linha para cada).
  function effortAsk(S, list) {
    return `<div class="effort-ask">${list.map(i => {
      const it = S.active.items[i], ex = X.BY_ID[it.ex], cur = effortOf(it);
      const opts = ex.timed ? EFFORT_TIMED.map(([v, l]) => [v, '', l]) : EFFORT;
      const many = it.sets.length === 1 ? 'Na série feita.' : 'Na média das ' + it.sets.length + ' séries.';
      return `<fieldset class="ask" data-row="${i}"><legend><b>${esc(ex.name)}</b><span class="muted">${ex.timed ? 'Em média, como foi cada série?' : many}${it.sets.some(s => s.stages) ? ' Sem contar a técnica.' : ''}</span></legend>
        <div class="chips ${ex.timed ? 'four' : ''}">${opts.map(([v, n, w]) => `<button type="button" class="chip" data-act="effort-pick" data-i="${i}" data-v="${v}" aria-pressed="${cur === v}">${n ? `<b>${n}</b>` : ''}<span>${w}</span></button>`).join('')}</div></fieldset>`;
    }).join('')}<p class="muted" data-rest></p></div>`;
  }

  function workoutList(S) {
    const a = S.active, p = E.progressOf(a), kg = liftedKg(a);
    const row = (it, i) => {
      const ex = X.BY_ID[it.ex], cur = i === a.idx;
      const how = !it.ss && it.method ? E.METHOD_NAMES[it.method] : !it.ss && it.pyramid ? 'Pirâmide' : '';
      return `<li><button type="button" data-act="pick" data-i="${i}" class="${cur ? 'current' : ''}" ${cur ? 'aria-current="step"' : ''}>
        <span class="n">${i + 1}</span>
        <span class="what"><b>${esc(ex.name)}</b><span class="muted">${it.planned} séries, ${range(it)}${how ? ' · ' + how : ''}</span>${it.sets.length ? `<span class="muted">${it.sets.map(s => loadText(s.w) + s.r + (ex.timed ? ' s' : '')).join(' · ')}</span>` : ''}</span>
        <span class="tag ${isDone(it) ? 'ok' : ''}">${statusOf(it)}</span></button></li>`;
    };
    // Conjugados ficam juntos, com o nome do método uma vez só.
    let rows = '', open = null;
    a.items.forEach((it, i) => {
      const ss = it.ss || null;
      if (ss !== open) {
        if (open) rows += '</ol></li>';
        if (ss) rows += `<li class="group"><span class="muted">${E.METHOD_NAMES[E.groupType(ss)]}: um depois do outro</span><ol class="wk-list">`;
        open = ss;
      }
      rows += row(it, i);
    });
    if (open) rows += '</ol></li>';
    return `<p class="muted">${p.done} de ${p.planned} séries${kg ? ' · ' + nf.format(kg) + ' kg movidos' : ''}</p>
      <ol class="wk-list">${rows}</ol>
      ${btn('pick-finish', 'Encerrar treino', 'block')}`;
  }

  function workout(S) {
    const a = S.active;
    if (a.finishing) return finish(S);
    return `<header class="wk-head">
        <div class="wk-top">${btn('leave', ico('M15 5l-7 7 7 7'), 'icon quiet', 'aria-label="Voltar. O treino continua"')}
          <div class="wk-time"><span class="wk-label muted"><span class="w">Treino ${esc(a.workoutId)}${a.deload ? ', semana leve' : a.week ? ', semana ' + a.week : ''}</span><span class="x" aria-hidden="true">${esc(X.BY_ID[a.items[a.idx].ex].name)}</span></span><b data-elapsed role="timer" aria-label="Tempo de treino">${clock(E.elapsedMs(a))}</b></div>
          ${btn('list', ico('M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01'), 'icon', 'data-k="wk-list" aria-haspopup="dialog" aria-label="Ver a lista do treino"')}${btn('finish', ico('M6 21V4h12l-3 4.5 3 4.5H6'), 'icon', 'data-k="wk-finish" aria-label="Encerrar treino"')}</div>
        ${trail(a)}
      </header>
      ${exerciseView(S)}
      <div id="timer-slot"></div>`;
  }

  // Treino deixado aberto há horas.
  function stale(S) {
    const a = S.active, p = E.progressOf(a), sets = a.items.reduce((t, i) => t + i.sets.length, 0);
    const when = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(a.lastAt || a.startedAt));
    return `<h1>Você deixou um treino aberto</h1>
      <p>Treino ${esc(a.workoutId)}, ${p.done} de ${p.planned} séries. Última atividade: ${when}.</p>
      ${sets ? btn('stale-save', 'Encerrar treino', 'primary block big-btn') : ''}
      ${btn('stale-continue', 'Continuar treinando', (sets ? '' : 'primary ') + 'block big-btn')}
      ${btn('discard', 'Descartar treino', 'quiet block')}`;
  }

  function cardioField(S) {
    const a = S.active, plan = S.plan.cardio, is = v => a.cardioSet && a.cardioMin === v;
    const other = a.cardioSet && a.cardioMin !== 0 && a.cardioMin !== plan ? a.cardioMin : '';
    const field = `<input id="cardioMin" name="cardioMin" data-k="cardioMin" type="number" inputmode="numeric" min="0" max="300" value="${other}">`;
    if (!plan) return `<div class="field"><label for="cardioMin">Minutos de cardio, se fez</label>${field}</div>`;
    return `<fieldset class="field"><legend>Fez o cardio?</legend><div class="choices">${choice('cardioQ', '0', 'Não', is(0))}${choice('cardioQ', plan, 'Sim, ' + plan + ' min', is(plan))}</div>
      <label for="cardioMin" class="muted">Outro tempo, em minutos</label>${field}</fieldset>`;
  }

  function finish(S) {
    const a = S.active, p = E.progressOf(a);
    const sets = a.items.reduce((s, i) => s + i.sets.length, 0), mins = E.durationMin(a);
    return `<div class="topbar">${btn('unfinish', 'Voltar ao treino', 'small quiet')}</div>
      <h1>Como foi o treino ${esc(a.workoutId)}?</h1>
      <p>${sets} ${sets === 1 ? 'série registrada' : 'séries registradas'}${mins ? ', ' + mins + ' min' : ''}.</p>
      ${p.done < p.planned ? `<div class="note">Você fez ${p.done} de ${p.planned} séries.${p.pct < 50 ? ' Menos da metade não conta para a meta da semana.' : ''}</div>` : ''}
      <fieldset class="field"><legend>No geral, pareceu</legend><div class="choices">${[['leve', 'Leve'], ['certo', 'Na medida'], ['pesado', 'Pesado demais']].map(([k, v]) => choice('feel', k, v, a.feel === k)).join('')}</div></fieldset>
      <div class="panel"><label class="check"><input type="checkbox" name="badDay" data-k="badDay" ${a.badDay ? 'checked' : ''}> <span>Dormi mal ou estava indisposto<br><span class="muted">Este treino não conta para avaliar estagnação.</span></span></label></div>
      ${btn('save-session', 'Salvar treino', 'primary block big-btn', sets ? '' : 'disabled')}
      ${sets ? '' : '<p class="muted">Registre ao menos uma série para salvar.</p>'}
      ${btn('discard', 'Descartar treino', 'quiet block')}`;
  }

  // ---------- fichas ----------
  // Resumo de uma linha: "3 × 8–12"; na pirâmide, o teto de cada série.
  const dose = it => X.BY_ID[it.ex].timed ? it.sets + ' × ' + range(it) : it.pyramid ? E.ceilings(it).join(' · ') : it.sets + ' × ' + it.repMin + '–' + it.repMax;
  function plans(S) {
    const { plan, profile } = S;
    return `<h1>Sua ficha</h1>
      <p>${esc(plan.split)}, ${plan.days} dias, ${plan.minutes} min, nível ${plan.level}, ${E.INTENSITY[plan.intensity].toLowerCase()}.</p>
      ${plan.changes && plan.changes.length ? `<details class="panel" data-open="changes" ${S.open.has('changes') ? 'open' : ''}><summary><h3>O que mudou neste ciclo</h3></summary><ul class="list">${plan.changes.map(c => `<li>${esc(c)}</li>`).join('')}</ul></details>` : ''}
      ${plan.notes.map(n => `<div class="note">${esc(noteText(n, plan))}</div>`).join('')}
      ${plan.workouts.map((w, wi) => {
        const editing = S.editW === wi;
        const rows = w.items.map((it, i) => editing ? `<li>${itemLine(it)}<div class="item-actions">
          ${btn('sets', '−', 'small', `data-w="${wi}" data-i="${i}" data-d="-1" aria-label="Menos uma série"`)}${btn('sets', '+', 'small', `data-w="${wi}" data-i="${i}" data-d="1" aria-label="Mais uma série"`)}
          ${it.method || ['bi', 'tri'].includes(E.groupType(it.ss)) ? btn('no-tech', 'Sem técnica', 'small', `data-w="${wi}" data-i="${i}"`) : ''}
          ${btn('swap-plan', 'Trocar', 'small', `data-w="${wi}" data-i="${i}"`)}${btn('remove', 'Remover', 'small quiet', `data-w="${wi}" data-i="${i}"`)}</div></li>`
          : `<li class="plan-row"><span class="grow"><b>${esc(X.BY_ID[it.ex].name)}</b><span class="tags">${methodTags(it)}</span></span><span class="dose">${dose(it)}</span></li>`).join('');
        return `<details class="panel" data-open="w${wi}" ${S.open.has('w' + wi) ? 'open' : ''}><summary><span><h3>Treino ${w.id}</h3><span class="muted">${esc(dayName(w))}, ${w.items.length} exercícios, ${E.estimateMinutes(w)} min</span></span></summary>
        <div class="edit-row">${btn('edit-w', editing ? 'Concluir edição' : 'Editar treino', 'small', `data-w="${wi}"`)}</div>
        <ul class="list">${rows}</ul>
        ${editing ? btn('add', 'Adicionar exercício', 'small', `data-w="${wi}"`) : ''}</details>`;
      }).join('')}
      ${root.Cardio.prescription(profile)}
      ${volume(plan, profile)}
      <details class="panel"><summary><h3>O que são os métodos</h3></summary><ul class="list">
        <li><b>Super série</b><div class="muted">Dois exercícios de músculos opostos em sequência, com descanso só depois do segundo.</div></li>
        <li><b>Pirâmide</b><div class="muted">A cada série a carga sobe e as repetições caem.</div></li>
        <li><b>Quantas ainda daria para fazer</b><div class="muted">São as repetições a mais que você conseguiria, com boa técnica, quando parou a série. Fez 10 e ainda sairiam 2: a resposta é 2.</div></li>
        <li><b>Bi set e tri set</b><div class="muted">Dois ou três exercícios do mesmo músculo em sequência, com descanso só no fim. Níveis 3 e 4.</div></li>
        <li><b>Drop set</b><div class="muted">Na última série, baixe cerca de 20% da carga e continue sem descanso. Níveis 3 e 4.</div></li>
        <li><b>Rest-pause</b><div class="muted">Na última série, respire 15 a 20 segundos e faça mais repetições com a mesma carga. Níveis 3 e 4.</div></li>
        <li><b>Ciclo de 6 semanas</b><div class="muted">A semana 1 é mais leve, as semanas 2 a 5 avançam e a 6 pode ser leve. A semana só conta quando há treino.</div></li></ul></details>
      ${btn('new-plan', 'Gerar nova ficha', 'block')}`;
  }

  // ---------- evolução ----------
  // Pontos de um exercício: a carga de referência de cada treino, ou o total de repetições quando não há carga.
  function series(sessions, ex) {
    const h = E.exposures(ex, sessions).filter(x => x.sets.length && !x.deload);
    const weighted = !X.BY_ID[ex].timed && h.some(x => x.sets.some(s => s.w > 0));
    return { unit: weighted ? 'kg' : X.BY_ID[ex].timed ? 's' : 'reps', points: h.slice(-20).map(x => ({ date: x.date, v: weighted ? E.referenceWeight(x.sets, x.repMin) : x.sets.reduce((t, s) => t + s.r, 0) })) };
  }
  const shortDate = d => d.slice(8, 10) + '/' + d.slice(5, 7);
  function lineChart(S) {
    const ids = Array.from(new Set(S.sessions.flatMap(s => s.items.filter(i => i.sets.length).map(i => i.ex))));
    const list = ids.map(id => ({ id, n: E.exposures(id, S.sessions).filter(x => x.sets.length).length })).sort((a, b) => b.n - a.n || X.BY_ID[a.id].name.localeCompare(X.BY_ID[b.id].name, 'pt-BR'));
    if (!list.length) return '';
    // Abre no exercício composto mais treinado, que é o que melhor mostra a evolução.
    const ex = list.some(o => o.id === S.chartEx) ? S.chartEx : (list.find(o => X.BY_ID[o.id].comp) || list[0]).id;
    const { unit, points } = series(S.sessions, ex);
    const label = unit === 'kg' ? 'Carga por treino, em kg' : unit === 's' ? 'Segundos por treino' : 'Repetições por treino';
    const head = `<h3>Evolução por exercício</h3><div class="field"><label for="chartEx" class="muted">Exercício</label><select id="chartEx" name="chartEx" data-k="chartEx" data-change="chart">${list.map(o => `<option value="${o.id}" ${o.id === ex ? 'selected' : ''}>${esc(X.BY_ID[o.id].name)}</option>`).join('')}</select></div>`;
    if (points.length < 2) return `<div class="panel stack">${head}<p class="muted">O gráfico aparece a partir do segundo treino com este exercício.</p></div>`;
    const W = 320, H = 160, L = 34, R = 34, T = 14, B = 24;
    const values = points.map(p => p.v), lo = Math.min(...values), hi = Math.max(...values), pad = (hi - lo) * 0.15 || Math.max(1, hi * 0.1);
    const min = Math.max(0, lo - pad), max = hi + pad;
    const x = i => L + i * (W - L - R) / (points.length - 1), y = v => T + (max - v) * (H - T - B) / (max - min);
    const sel = S.chartPoint !== null && S.chartPoint < points.length ? S.chartPoint : points.length - 1;
    const grid = [lo, hi].filter((v, i) => i === 0 || v !== lo).map(v => `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="axis" x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${nf.format(v)}</text>`).join('');
    const path = points.map((p, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p.v).toFixed(1)).join('');
    const slot = (W - L - R) / (points.length - 1);
    const dots = points.map((p, i) => `<g data-act="point" data-i="${i}"><rect x="${x(i) - slot / 2}" y="0" width="${slot}" height="${H}" fill="transparent"/><circle class="dot ${i === sel ? 'sel' : ''}" cx="${x(i)}" cy="${y(p.v)}" r="${i === sel ? 6 : 4}"/></g>`).join('');
    const last = points.length - 1;
    return `<div class="panel stack">${head}
      <p class="muted">${label}</p>
      <svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}: de ${nf.format(points[0].v)} em ${shortDate(points[0].date)} a ${nf.format(points[last].v)} em ${shortDate(points[last].date)}. Todos os valores estão em Ver em tabela.">
        ${grid}<path class="line" d="${path}"/>${dots}
        <text class="value" x="${x(last) + 9}" y="${y(points[last].v) + 4}">${nf.format(points[last].v)}</text>
        <text class="axis" x="${L}" y="${H - 6}">${shortDate(points[0].date)}</text><text class="axis" x="${W - R}" y="${H - 6}" text-anchor="end">${shortDate(points[last].date)}</text>
      </svg>
      <p aria-live="polite">${fmtDate(points[sel].date)}: <b>${nf.format(points[sel].v)} ${unit}</b></p>
      <details data-open="table" ${S.open.has('table') ? 'open' : ''}><summary><span class="muted">Ver em tabela</span></summary><table class="data"><thead><tr><th scope="col">Data</th><th scope="col">${unit}</th></tr></thead><tbody>${points.slice().reverse().map(p => `<tr><td>${fmtDate(p.date)}</td><td>${nf.format(p.v)}</td></tr>`).join('')}</tbody></table></details></div>`;
  }
  function muscleSets(S) {
    const from = E.addDays(E.today(), -6), done = {};
    S.sessions.filter(s => s.date >= from).forEach(s => s.items.forEach(i => {
      const ex = X.BY_ID[i.ex], n = i.sets.length;
      done[ex.m] = (done[ex.m] || 0) + n;
      ex.sec.forEach(m => { done[m] = (done[m] || 0) + n * 0.5; });
    }));
    const goal = E.volumeReport(S.plan, S.profile);
    const max = Math.max(16, ...goal.map(r => Math.max(r.hi, done[r.m] || 0)));
    return `<div class="panel stack"><h3>Séries feitas por músculo nos últimos 7 dias</h3>${goal.map(r => { const v = done[r.m] || 0; return `<div class="vol ${v < r.lo ? 'low' : ''}"><span>${X.MUSCLES[r.m]}</span><span class="track" role="img" aria-label="${nf.format(v)} séries, meta de ${r.lo} a ${r.hi}"><span class="band" style="left:${r.lo / max * 100}%;width:${(r.hi - r.lo) / max * 100}%"></span><span class="bar" style="width:${Math.min(100, v / max * 100)}%"></span></span><span>${nf.format(v)}</span></div>`; }).join('')}
      <p class="muted">A faixa verde é a meta semanal da sua ficha. Laranja: abaixo da meta.</p></div>`;
  }
  function month(S) {
    const from = E.addDays(E.today(), -27), list = S.sessions.filter(s => s.date >= from), times = list.map(s => s.durationMin).filter(v => v > 0);
    const n = list.length;
    return `<p class="muted month">Nas últimas 4 semanas: ${n} ${n === 1 ? 'treino' : 'treinos'}${times.length ? ', com duração média de ' + Math.round(times.reduce((a, b) => a + b, 0) / times.length) + ' min' : ''}.</p>`;
  }
  const CHEV = '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  function progress(S) {
    const sessions = S.sessions.slice().sort((a, b) => b.date.localeCompare(a.date) || b.startedAt - a.startedAt);
    if (!sessions.length) return `<h1>Evolução</h1><div class="panel stack"><p>Seu histórico aparece aqui depois do primeiro treino salvo.</p>${btn('go-today', 'Ver o treino de hoje', 'primary')}</div>`;
    const stats = E.weekStats(S.sessions, S.plan.days);
    const best = Object.entries(E.records(S.sessions)).sort((a, b) => b[1].date.localeCompare(a[1].date));
    return `<h1>Evolução</h1>
      <div class="panel stack"><div class="row between"><div><b class="big">${sessions.length}</b><div class="muted">treinos</div></div><div><b class="big">${stats.plates}</b><div class="muted">semanas cumpridas</div></div><div><b class="big">${stats.streak}</b><div class="muted">em sequência</div></div></div>
      ${month(S)}</div>
      ${lineChart(S)}
      ${root.Cardio.chart(S)}
      ${muscleSets(S)}
      <div class="panel"><h3>Melhores marcas</h3><ul class="list">${best.slice(0, S.allRecords ? 999 : 8).map(([id, r]) => `<li><button type="button" class="done-set" style="border:0" data-act="exercise" data-ex="${id}"><span>${esc(X.BY_ID[id].name)}</span><span style="text-align:right">${r.w ? nf.format(r.w) + ' kg × ' : ''}${r.r}</span>${CHEV}</button></li>`).join('')}</ul>
        ${best.length > 8 && !S.allRecords ? btn('all-records', 'Ver todas', 'small') : ''}</div>
      <div class="panel"><h3>Histórico</h3><ul class="list">${sessions.map(s => [s.date, s]).concat(root.Cardio.log.map(c => [c.date, c])).sort((a, b) => b[0].localeCompare(a[0]) || b[1].startedAt - a[1].startedAt).slice(0, S.historyCount).map(([, s]) => s.min ? root.Cardio.historyRow(s) : `<li><button type="button" class="done-set" style="border:0" data-act="session" data-id="${esc(s.id)}"><span><b>Treino ${esc(s.workoutId)}</b> ${s.partial ? '<span class="tag">Incompleto</span>' : ''}<br><span class="muted">${fmtDate(s.date)}${s.durationMin ? ', ' + s.durationMin + ' min' : ''}</span></span><span>${s.items.reduce((a, i) => a + i.sets.length, 0)} séries</span>${CHEV}</button></li>`).join('')}</ul>
        ${sessions.length + root.Cardio.log.length > S.historyCount ? btn('more', 'Mostrar mais', 'small') : ''}</div>`;
  }

  // ---------- medalhas ----------
  const medalDate = d => new Intl.DateTimeFormat('pt-BR', Object.assign({ day: 'numeric', month: 'long' }, d.slice(0, 4) === E.today().slice(0, 4) ? {} : { year: 'numeric' })).format(E.toDate(d));
  const NEED = { first: 'Faça um treino', week1: 'Cumpra uma semana', evo: 'Evolua em um exercício', t10: '10 treinos', streak4: '4 semanas seguidas', cycle: '6 semanas na mesma ficha', t50: '50 treinos', back: 'Voltar após 14 dias', t100: '100 treinos' };
  const progressText = (id, [have, need]) => need > 1 ? have + ' de ' + need + (id === 'cycle' || id === 'streak4' ? ' semanas' : ' treinos') : 'Ainda por conquistar';
  // Calcular exige percorrer o histórico inteiro: guarda o resultado enquanto os treinos não mudam.
  let cache = {};
  function status(S) {
    const key = [S.plan.id, S.plan.days, E.today()].join();
    if (cache.sessions !== S.sessions || cache.length !== S.sessions.length || cache.key !== key) cache = { sessions: S.sessions, length: S.sessions.length, key, value: E.medalStatus(S.sessions, S.plan.days, S.plan.id) };
    return cache.value;
  }
  function medals(S) {
    const A = root.Art, st = status(S), earned = S.medals ? S.medals.earned : st.earned;
    const order = id => A.MEDALS.findIndex(m => m.id === id), rank = id => E.MEDAL_RANK.indexOf(id);
    const got = A.MEDALS.map(m => m.id).filter(id => earned[id]);
    const latest = got.slice().sort((a, b) => earned[b].localeCompare(earned[a]) || rank(b) - rank(a))[0];
    const locked = A.MEDALS.map(m => m.id).filter(id => !earned[id]);
    // "De volta" não se busca de propósito: não vira a próxima meta.
    const next = locked.filter(id => id !== 'back').sort((a, b) => st.progress[b][0] / st.progress[b][1] - st.progress[a][0] / st.progress[a][1] || order(a) - order(b))[0];
    const C = 2 * Math.PI * 45;
    const cell = (id, small) => `<button type="button" class="medal" data-act="medal" data-id="${id}" data-k="medal-${id}"><span class="coin ${small ? 'small' : ''}" data-pop>${A.coin(id, { locked: !earned[id] })}</span><b>${A.BY_ID[id].name}</b><small>${earned[id] ? medalDate(earned[id]) : /^t\d/.test(id) ? st.progress[id].join(' de ') : NEED[id]}</small></button>`;
    return `<header class="row between"><h1>Medalhas</h1><span class="tag">${got.length} de ${A.MEDALS.length}</span></header>
      ${latest ? `<section class="hero-medal"><button type="button" data-act="medal" data-id="${latest}" data-k="medal-hero" aria-label="Ver de perto: ${A.BY_ID[latest].name}">${A.coin3d(latest, medalDate(earned[latest]))}</button>
        <h2 data-rise>${A.BY_ID[latest].name}</h2><p class="muted" data-rise>Conquistada em ${medalDate(earned[latest])}. Toque para ver de perto.</p></section>`
        : '<section class="panel stack"><p>Sua primeira medalha chega no primeiro treino salvo.</p></section>'}
      ${next ? `<button type="button" class="panel next" data-act="medal" data-id="${next}" data-k="medal-next" data-rise><span class="ring"><svg viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="45"/><circle class="go" data-ring cx="48" cy="48" r="45" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - st.progress[next][0] / st.progress[next][1])}"/></svg><span>${A.coin(next, { locked: true })}</span></span>
        <span class="grow"><span class="muted">Próxima</span><br><b class="next-name">${A.BY_ID[next].name}</b><br><span class="muted">${progressText(next, st.progress[next])}</span></span>${CHEV}</button>` : ''}
      ${got.length ? `<section class="panel stack" data-rise><h3>Conquistadas</h3><div class="shelf">${got.map(id => cell(id)).join('')}</div></section>` : ''}
      ${locked.length ? `<section class="panel stack" data-rise><h3>Ainda por vir</h3><div class="shelf">${locked.map(id => cell(id, true)).join('')}</div></section>` : ''}
      ${root.Cardio.medals(S, medalDate)}`;
  }
  // A medalha em destaque na aba: a última conquistada.
  function latestMedal(S) {
    const earned = S.medals && S.medals.earned;
    const id = earned && root.Art.MEDALS.map(m => m.id).filter(i => earned[i]).sort((a, b) => earned[b].localeCompare(earned[a]) || E.MEDAL_RANK.indexOf(b) - E.MEDAL_RANK.indexOf(a))[0];
    return id ? { id, date: medalDate(earned[id]) } : null;
  }
  function medalDetail(S, id) {
    const A = root.Art, m = A.BY_ID[id], own = A.CARDIO_MEDALS.includes(m), st = own ? root.Cardio.medalStatus(S) : status(S), date = !own && S.medals ? S.medals.earned[id] : st.earned[id], [have, need] = st.progress[id];
    return `<div class="detail" role="dialog" aria-modal="true" aria-label="${m.name}">
      ${date ? `<div class="drag">${A.coin3d(id, medalDate(date))}</div>` : `<div class="flat">${A.coin(id, { locked: true, detail: true })}</div>`}
      <h2>${m.name}</h2><p>${m.text}</p>
      ${date ? `<p class="muted">Conquistada em ${medalDate(date)}.<br>Arraste para os lados para girar.</p>`
        : `<p class="muted">${progressText(id, [have, need])}</p>${need > 1 ? `<div class="meter"><span style="transform:scaleX(${have / need})"></span></div>` : ''}`}
      <button type="button" class="btn quiet" data-act="layer-close">Fechar</button></div>`;
  }
  // Uma apresentação só, com todas as medalhas novas: a mais difícil em destaque.
  function celebration(S, ids) {
    const A = root.Art, main = ids[ids.length - 1], m = A.BY_ID[main], rest = ids.slice(0, -1);
    const title = ids.length > 1 ? ids.length + ' medalhas conquistadas' : 'Medalha conquistada';
    return `<div class="cele" role="dialog" aria-modal="true" aria-label="${title}: ${ids.map(i => A.BY_ID[i].name).join(', ')}">
      <div class="beam"></div>
      <p class="kicker">${title}</p>
      ${A.coin3d(main, medalDate(S.medals.earned[main] || root.Cardio.medalStatus(S).earned[main]))}
      <h2>${m.name}</h2><p class="line">${m.text}</p>
      ${rest.length ? `<ul class="others">${rest.map(i => `<li><span class="coin">${A.coin(i)}</span><small>${A.BY_ID[i].name}</small></li>`).join('')}</ul>` : ''}
      <button type="button" class="btn primary block big-btn" data-act="layer-close">Continuar</button>
      <canvas class="chalk" aria-hidden="true"></canvas></div>`;
  }

  // ---------- você ----------
  function you(S) {
    const p = S.profile;
    return `<h1>Você</h1>
      <div class="panel stack"><h3>Preferências</h3>
        <dl class="prefs">${[['Objetivo', goalText(p)], ['Experiência', E.EXPERIENCE[p.exp]], ['Dias por semana', p.days], ['Tempo de musculação', p.minutes + ' min'], ['Equipamento', E.EQUIPMENT[p.equip].label]].map(([k, val]) => `<div><dt>${k}</dt><dd>${esc(val)}</dd></div>`).join('')}</dl>
        ${btn('new-plan', 'Mudar e gerar nova ficha', 'block')}${btn('redo-screening', 'Refazer a triagem', 'quiet block')}</div>
      ${E.effective(p).level >= 3 && p.screening.status === 'ok' ? `<div class="panel"><label class="check"><input type="checkbox" data-change="methods" data-k="use-methods" ${p.methods !== false ? 'checked' : ''}> <span>Usar técnicas avançadas nos treinos<br><span class="muted">Desligado, os treinos saem só com séries normais.</span></span></label></div>` : ''}
      ${root.Cardio.settings(S)}
      <div class="panel stack"><h3>Menor aumento de carga</h3><p class="muted">Quanto sobe em cada equipamento da sua academia, em kg.</p>
        ${[['maq', 'Máquinas'], ['cabo', 'Polias'], ['halter', 'Halteres'], ['barra', 'Barra']].map(([k, label]) => `<div class="row between"><label for="step-${k}">${label}</label><input id="step-${k}" data-k="step-${k}" data-change="step" data-eq="${k}" type="number" inputmode="decimal" min="0.5" max="20" step="0.5" value="${p.steps[k]}" style="width:100px"></div>`).join('')}</div>
      ${p.avoid.length ? `<div class="panel"><h3>Exercícios que você tirou</h3><ul class="list">${p.avoid.map(id => `<li class="row between"><span>${esc(X.BY_ID[id].name)}</span>${btn('unavoid', 'Voltar a usar', 'small', `data-ex="${id}"`)}</li>`).join('')}</ul></div>` : ''}
      <div class="panel stack"><h3>Seus dados</h3>
        <p class="muted">${S.mode === 'cloud' ? 'Salvos na sua área privada deste artefato.' : 'Salvos só neste navegador. Faça backup para não perder.'}</p>
        ${btn('export', 'Fazer backup', 'block')}
        <label class="btn quiet block" style="text-align:center;cursor:pointer">Restaurar backup<input type="file" accept="application/json,.json" data-change="import" hidden></label></div>
      <p class="muted">Este app não substitui um profissional de educação física nem avaliação médica. Dor no peito, desmaio ou falta de ar fora do normal: pare e ligue para o SAMU, 192.</p>
      <div class="danger-zone">${btn('wipe', 'Apagar todos os meus dados', 'danger block')}</div>`;
  }

  const ICONS = {
    hoje: '<path d="M6 8v8M3 10v4M18 8v8M21 10v4M6 12h12"/>',
    fichas: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v3H9zM9 11h6M9 15h4"/>',
    evolucao: '<path d="M4 19h16M5 15l4-5 4 3 6-7"/>',
    medalhas: '<circle cx="12" cy="15" r="6"/><path d="M8.5 10L5 3h5l2 5 2-5h5l-3.5 7M12 13v4"/>',
    voce: '<circle cx="12" cy="8" r="4"/><path d="M5 20c1-4 4-6 7-6s6 2 7 6"/>'
  };
  const tabs = current => `<nav class="tabs" aria-label="Principal"><div>${[['hoje', 'Hoje'], ['fichas', 'Ficha'], ['evolucao', 'Evolução'], ['medalhas', 'Medalhas'], ['voce', 'Você']].map(([k, v]) => `<a href="#${k}" ${current === k ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>${v}</a>`).join('')}</div></nav>`;

  root.Views = { medalDate, workoutList, effortAsk, liftedKg, medals, medalDetail, celebration, esc, nf, fmtDate, rest, btn, choice, barbell, onboarding, preview, today, workout, plans, progress, you, tabs, doneLabel, range, QUESTIONS, screeningDone, clock, stale, effortLines, missingText, latestMedal, loading };
})(window);
