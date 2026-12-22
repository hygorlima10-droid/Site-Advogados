/* Telas: funções que recebem o estado e devolvem HTML. Todo texto vindo de dados passa por esc(). */
(function (root) {
  'use strict';
  const E = root.Engine, X = root.Exercises;
  const esc = v => String(v === null || v === undefined ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const nf = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
  const fmtDate = s => new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }).format(E.toDate(s));
  const rest = s => s >= 120 && s % 60 === 0 ? (s / 60) + ' min' : s + ' s';
  const rirLabel = r => r >= 4 ? '4 ou mais' : String(r);
  const range = it => (X.BY_ID[it.ex].timed ? it.repMin + '–' + it.repMax + ' s' : it.pyramid ? E.ceilings(it).join(', ') + ' reps' : it.repMin + '–' + it.repMax + ' reps');
  const goalText = p => E.GOALS[p.goal1] + (p.goal2 ? ' e ' + E.GOALS[p.goal2].toLowerCase() : '');

  // data-k identifica o botão para o foco voltar a ele depois de redesenhar a tela.
  const btn = (act, label, cls = '', attrs = '') => {
    const key = act + (attrs.match(/data-(?:w|i|d|f|ex)="[^"]*"/g) || []).join('').replace(/"/g, '');
    return `<button type="button" class="btn ${cls}" data-act="${act}" data-k="${key}" ${attrs}>${label}</button>`;
  };
  const choice = (name, value, label, checked, sub = '', type = 'radio', disabled = false) =>
    `<label class="choice"><input type="${type}" name="${name}" value="${esc(value)}" data-k="${name}:${esc(value)}" ${checked ? 'checked' : ''} ${disabled ? 'disabled' : ''}><span>${label}${sub ? `<small>${sub}</small>` : ''}</span></label>`;

  function barbell(plates, fresh) {
    const COLORS = [['var(--p10)', 54, 10], ['var(--p15)', 68, 15], ['var(--p20)', 82, 20], ['var(--p25)', 96, 25]];
    const shown = Math.min(plates, 8);
    let out = '';
    for (let i = 0; i < shown; i++) {
      const [c, h, kg] = COLORS[(plates - shown + i) % 4];
      [[104 - i * 13, -24], [244 + i * 13, 24]].forEach(([x, from]) => {
        const isNew = fresh && i === shown - 1;
        out += `<g ${isNew ? `class="plate-new" style="--from:${from}px"` : ''}><rect x="${x}" y="${60 - h / 2}" width="12" height="${h}" rx="4" fill="${c}" stroke="rgba(255,255,255,.65)" stroke-width="1"/><text x="${x + 6}" y="60" transform="rotate(-90 ${x + 6} 60)" text-anchor="middle" dominant-baseline="central" font-size="8" font-weight="700" fill="#06181F">${kg}</text></g>`;
      });
    }
    return `<svg class="barbell" viewBox="0 0 360 120" role="img" aria-label="Barra com ${plates} ${plates === 1 ? 'par' : 'pares'} de anilhas, um por semana cumprida">
      <rect x="4" y="57" width="352" height="6" rx="3" fill="#C9D6DD"/>
      <rect x="117" y="52" width="6" height="16" rx="2" fill="#F4F8FB"/><rect x="237" y="52" width="6" height="16" rx="2" fill="#F4F8FB"/>
      <rect x="150" y="56" width="60" height="8" rx="2" fill="#8FA6B2"/>${out}</svg>`;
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
  const stepsBar = (n, total) => `<div class="steps-bar" role="img" aria-label="Passo ${n} de ${total}">${Array.from({ length: total }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>`;

  function onboarding(S) {
    const o = S.onb, p = o.profile;
    const nav = (ok, label = 'Continuar', back = true) => `<div class="row">${back ? btn('onb-back', 'Voltar', 'quiet') : ''}${btn('onb-next', label, 'primary grow', ok ? '' : 'disabled')}</div>`;

    if (o.step === 'welcome') return `
      <div class="stack" style="padding-top:8vh">${barbell(3, false)}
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
        ${nav(done)}`;
    }
    if (o.step === 'clearance') return `${stepsBar(1, 5)}<h1>Fale com um médico antes</h1>
      <div class="note bad">Uma ou mais respostas indicam risco. O gerador fica bloqueado até você confirmar que passou por avaliação e foi liberado.</div>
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
        ${[['leve', 'Termina cada série com 3 repetições de sobra'], ['moderada', 'Sobram 2 a 3 repetições'], ['intensa', 'Sobram 1 a 2 repetições']].map(([k, s]) => choice('intensity', k, E.INTENSITY[k], (o.cleared ? 'leve' : p.intensity) === k, s, 'radio', o.cleared && k !== 'leve')).join('')}</div></fieldset>
      ${nav(!!p.exp)}`;

    if (o.step === 'routine') return `${stepsBar(4, 5)}<h1>Sua rotina</h1>
      <fieldset class="field"><legend>Dias de musculação por semana</legend><div class="choices">${[2, 3, 4, 5, 6].map(n => choice('days', n, n + ' dias', p.days === n)).join('')}</div></fieldset>
      <div class="field"><label for="minutes">Minutos de musculação por treino</label><select id="minutes" name="minutes" data-k="minutes">${[30, 40, 45, 50, 60, 75, 90].map(n => `<option value="${n}" ${p.minutes === n ? 'selected' : ''}>${n} minutos</option>`).join('')}</select></div>
      <div class="field"><label for="cardio">Cardio depois do treino</label><select id="cardio" name="cardio" data-k="cardio">${[0, 10, 15, 20, 30, 45].map(n => `<option value="${n}" ${p.cardio === n ? 'selected' : ''}>${n ? n + ' minutos' : 'Sem cardio'}</option>`).join('')}</select></div>
      ${p.days >= 3 ? `<fieldset class="field"><legend>Divisão dos treinos</legend><div class="choices col">
        ${choice('split', 'auto', 'Recomendada', p.split !== 'abc', 'Cada músculo mais de uma vez por semana, quando os dias permitem')}
        ${choice('split', 'abc', 'ABC por músculo', p.split === 'abc', 'Peito e tríceps, costas e bíceps, pernas')}</div></fieldset>` : ''}
      ${nav(true)}`;

    // local
    const level = E.effective(Object.assign({ screening: { status: o.cleared ? 'cleared' : 'ok' } }, p)).level;
    const inten = o.cleared ? 'leve' : p.intensity;
    return `${stepsBar(5, 5)}<h1>Onde e como</h1>
      <fieldset class="field"><legend>Equipamento</legend><div class="choices col">${Object.entries(E.EQUIPMENT).map(([k, v]) => choice('equip', k, v.label, p.equip === k)).join('')}</div></fieldset>
      <fieldset class="field"><legend>Regiões que você prefere poupar</legend><div class="choices">${['joelho', 'ombro', 'lombar'].map(j => choice('spare', j, j[0].toUpperCase() + j.slice(1), p.spare.includes(j), '', 'checkbox')).join('')}</div>
        <p class="muted">O app evita os exercícios que mais exigem essas regiões. Isso não garante que os demais sejam seguros para uma lesão.</p></fieldset>
      <fieldset class="field"><legend>Músculos prioritários, até 2</legend><div class="choices">${E.MAJOR.map(m => choice('priority', m, X.MUSCLES[m], p.priority.includes(m), '', 'checkbox', p.priority.length >= 2 && !p.priority.includes(m))).join('')}</div></fieldset>
      <div class="panel"><label class="check"><input type="checkbox" name="deficit" data-k="deficit" ${p.deficit ? 'checked' : ''}> <span>Estou em dieta para perder peso<br><span class="muted">Muda o que o app considera um bom resultado.</span></span></label>
      ${level === 2 && inten !== 'leve' ? `<label class="check"><input type="checkbox" name="superset" data-k="superset" ${p.superset ? 'checked' : ''}> <span>Usar super séries<br><span class="muted">Dois exercícios de músculos opostos, um logo após o outro. Economiza tempo e cansa mais.</span></span></label>` : ''}</div>
      ${nav(true, 'Gerar minha ficha')}`;
  }

  // ---------- ficha ----------
  function itemLine(it) {
    const ex = X.BY_ID[it.ex];
    return `<b>${esc(ex.name)}</b><div class="muted">${it.sets}×, ${range(it)}, descanso ${rest(it.rest)}, ${rirLabel(it.rir)} de sobra</div>
      ${it.ss ? '<span class="tag method">Super série</span>' : ''}${it.pyramid ? '<span class="tag method">Pirâmide</span>' : ''}`;
  }
  function volume(plan, profile) {
    const rows = E.volumeReport(plan, profile);
    const max = Math.max(16, ...rows.map(r => Math.max(r.sets, r.hi)));
    return `<div class="panel stack"><h3>Séries por músculo na semana</h3>${rows.map(r => `<div class="vol ${r.status === 'abaixo' ? 'low' : r.status === 'acima' ? 'high' : ''}">
      <span>${X.MUSCLES[r.m]}</span><span class="track" role="img" aria-label="${nf.format(r.sets)} séries, faixa de ${r.lo} a ${r.hi}: ${r.status === 'ok' ? 'na faixa' : r.status}"><span class="band" style="left:${r.lo / max * 100}%;width:${(r.hi - r.lo) / max * 100}%"></span><span class="bar" style="width:${Math.min(100, r.sets / max * 100)}%"></span></span><span>${nf.format(r.sets)}</span></div>`).join('')}
      <p class="muted">A faixa verde é a meta do seu nível. Séries em músculo auxiliar contam como meia.</p></div>`;
  }

  function preview(S) {
    const plan = S.preview.plan, profile = S.preview.profile;
    return `<h1>Sua ficha está pronta</h1>
      <p>${esc(plan.split)}, ${plan.days} dias por semana, nível ${plan.level}, ${E.INTENSITY[plan.intensity].toLowerCase()}. Objetivo: ${esc(goalText(profile).toLowerCase())}.</p>
      ${plan.notes.map(n => `<div class="note">${esc(n)}</div>`).join('')}
      ${plan.workouts.map(w => `<div class="panel"><div class="row between"><h2>Treino ${w.id}</h2><span class="muted">${E.estimateMinutes(w)} min${plan.cardio ? ' + ' + plan.cardio + ' de cardio' : ''}</span></div><p class="muted">${esc(w.name)}</p>
        <ul class="list">${w.items.map(it => `<li>${itemLine(it)}</li>`).join('')}</ul></div>`).join('')}
      ${volume(plan, profile)}
      ${btn('plan-accept', 'Usar esta ficha', 'primary block big-btn')}
      ${btn('plan-adjust', 'Ajustar respostas', 'quiet block')}`;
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
    const gateNote = {
      blocked: ['A triagem apontou um risco. Os treinos ficam bloqueados até você passar por avaliação médica.', 'redo-screening', 'Atualizar a triagem'],
      expired: ['Sua liberação médica passou de 6 meses. Refaça a triagem antes de treinar.', 'redo-screening', 'Refazer triagem'],
      replan: ['Depois do alerta na triagem, esta ficha não vale mais. Gere uma ficha leve.', 'new-plan', 'Gerar ficha leve']
    }[gate];
    return `<header class="row between"><h1>Hoje</h1><span class="tag">${stats.streak === 1 ? '1 semana seguida' : stats.streak + ' semanas seguidas'}</span></header>
      <section class="panel stack" aria-label="Sua semana">${barbell(stats.plates, S.freshPlate)}
        <div class="row between"><div><b class="big">${stats.done}</b> de ${stats.goal} treinos nesta semana</div>
        <div class="week-dots" aria-hidden="true">${Array.from({ length: stats.goal }, (_, i) => `<i class="${i < stats.done ? 'on' : ''}"></i>`).join('')}</div></div>
        <p class="muted">${stats.plates ? stats.plates + (stats.plates === 1 ? ' semana cumprida, um par de anilhas na barra.' : ' semanas cumpridas, um par de anilhas por semana.') : 'Cumpra a meta da semana para colocar o primeiro par de anilhas.'}</p></section>
      ${gateNote ? `<div class="note bad">${gateNote[0]} ${offline ? '' : btn(gateNote[1], gateNote[2], 'small')}</div>` : ''}
      ${deload ? `<div class="note ok">Semana leve até ${fmtDate(plan.deloadUntil)}: menos séries e mais repetições de sobra. ${offline ? '' : btn('deload-end', 'Encerrar', 'small')}</div>` : ''}
      ${S.active ? `<section class="active-card stack"><h2>Treino ${esc(S.active.workoutId)} em andamento</h2><p class="muted">${S.active.items.reduce((a, i) => a + i.sets.length, 0)} séries registradas. O treino só termina quando você tocar em Encerrar.</p>
          ${btn('resume', 'Continuar treino', 'primary block big-btn', gate === 'ok' ? '' : 'disabled')}${btn('discard', 'Descartar treino', 'quiet small')}</section>`
        : `<section class="active-card stack"><div class="row between"><h2>Treino ${w.id}</h2><span class="muted">${E.estimateMinutes(w)} min${plan.cardio ? ' + ' + plan.cardio + ' de cardio' : ''}</span></div>
          <p>${esc(w.name)}. ${w.items.length} exercícios.</p>
          ${btn('start', 'Começar treino ' + w.id, 'primary block big-btn', w.items.length && gate === 'ok' ? `data-i="${next}"` : 'disabled')}
          <div class="row wrap"><span class="muted">Fazer outro:</span>${plan.workouts.map((x, i) => i === next ? '' : btn('pick', x.id, 'small', `data-i="${i}" aria-label="Escolher treino ${x.id}"`)).join('')}</div></section>`}
      ${rv.planStalled && !deload && !offline ? `<div class="note">Metade ou mais dos exercícios principais parou de evoluir. Pode ser hora de uma semana leve ou de um novo ciclo.<div class="row wrap" style="margin-top:8px">${btn('deload', 'Fazer semana leve', 'small')}${btn('new-cycle', 'Montar novo ciclo', 'small')}</div></div>` : ''}
      ${alerts.slice(0, 3).map(a => `<div class="note ${a.kind === 'dor' ? 'bad' : ''}"><b>${esc(X.BY_ID[a.ex].name)}</b><br>${esc(a.text)}
        <div class="row wrap" style="margin-top:8px">${(a.actions || []).map(x => btn('fix-' + x, ({ add_set: 'Somar 1 série', swap: 'Trocar exercício', deload: 'Fazer semana leve', remove: 'Tirar da ficha' })[x], 'small', `data-ex="${a.ex}" data-w="${a.wi}" data-i="${a.index}"`)).join('')}${btn('dismiss', 'Agora não', 'small quiet', `data-ex="${a.ex}"`)}</div></div>`).join('')}
      <details class="panel"><summary><h3>Exercícios do treino ${w.id}</h3></summary><ul class="list">${w.items.map(it => `<li>${itemLine(it)}</li>`).join('')}</ul></details>`;
  }

  // ---------- treino ----------
  const EFFORT = [[0, '0', 'limite'], [1, '1', 'muito difícil'], [2, '2', 'difícil'], [3, '3', 'moderado'], [4, '4+', 'fácil']];
  const EFFORT_TIMED = [[0, 'Limite'], [1, 'Difícil'], [2, 'Na medida'], [4, 'Fácil']];
  const clock = ms => { const t = Math.floor(ms / 1000), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, sec = String(t % 60).padStart(2, '0'); return h ? h + ':' + String(m).padStart(2, '0') + ':' + sec : m + ':' + sec; };
  const loadText = w => w ? nf.format(w) + ' kg × ' : '';
  function effortText(ex, rir) {
    if (rir === null || rir === undefined) return '';
    if (ex.timed) return (EFFORT_TIMED.find(e => e[0] >= rir) || EFFORT_TIMED[3])[1].toLowerCase();
    return rir === 0 ? 'no limite' : 'sobrou ' + rirLabel(rir);
  }
  function doneLabel(ex, s) {
    const e = effortText(ex, s.rir);
    return loadText(s.w) + s.r + (ex.timed ? ' s' : ' reps') + (e ? ', ' + e : '');
  }
  const liftedKg = a => Math.round(a.items.reduce((t, i) => { const x = X.BY_ID[i.ex], hands = x.eq === 'halter' && !x.uni ? 2 : 1; return t + i.sets.reduce((u, s) => u + (x.timed ? 0 : s.w * s.r * hands), 0); }, 0));

  // Formulário da série atual, igual nas duas visões.
  function entry(S) {
    const a = S.active, it = a.items[a.idx], ex = X.BY_ID[it.ex], d = S.input;
    const n = it.sets.length, total = it.planned, editing = S.editSet !== null;
    if (n >= total && !editing) return `<h2>Exercício concluído</h2>${a.items.some(x => !x.skipped && x.sets.length < x.planned) ? btn('next', 'Próximo exercício', 'primary block big-btn') : btn('finish', 'Finalizar treino', 'primary block big-btn')}${btn('extra-set', 'Fazer mais uma série', 'quiet block')}`;
    const bodyweight = ex.eq === 'peso' || ex.eq === 'elas';
    const perHand = ex.eq === 'halter' ? ' por halter' : ex.eq === 'barra' ? ' com a barra' : '';
    const step = (name, label, value, unit) => `<div class="stepper">${btn('step', '−', '', `data-f="${name}" data-d="-1" aria-label="Diminuir ${label}"`)}
      <label><span class="muted">${unit}</span><input type="number" inputmode="decimal" min="0" step="any" name="${name}" data-k="${name}" value="${value === null ? '' : value}" placeholder="0" aria-label="${label}"></label>
      ${btn('step', '+', '', `data-f="${name}" data-d="1" aria-label="Aumentar ${label}"`)}</div>`;
    const chips = ex.timed ? EFFORT_TIMED.map(([v, l]) => choice('rir', v, l, d.rir === v)) : EFFORT.map(([v, l, w]) => choice('rir', v, l, d.rir === v, w));
    return `<h2>${editing ? 'Corrigir série ' + (S.editSet + 1) : 'Série ' + (n + 1) + ' de ' + total}</h2>
      ${S.hint && !editing ? `<div class="note ok">${esc(S.hint)}</div>` : ''}
      ${bodyweight ? '' : step('w', 'carga', d.w, 'kg' + perHand)}
      ${step('r', ex.timed ? 'segundos' : 'repetições', d.r, ex.timed ? 'segundos' : ex.uni ? 'reps de cada lado' : 'repetições')}
      <fieldset class="field effort"><legend>Esforço${ex.timed ? '' : ': quantas repetições ainda daria para fazer?'}</legend><div class="rir ${ex.timed ? 'four' : ''}">${chips.join('')}</div></fieldset>
      ${btn('log', editing ? 'Salvar correção' : 'Concluir série', 'primary block big-btn')}
      ${editing ? `<div class="grid2">${btn('cancel-edit', 'Cancelar', 'quiet')}${btn('del-set', 'Apagar série', 'danger')}</div>` : ''}`;
  }

  function hints(S) {
    const a = S.active, it = a.items[a.idx], sug = S.suggestion;
    const last = E.exposures(it.ex, S.sessions).filter(h => h.sets.length).pop();
    const target = sug.reps.map((r, i) => loadText(sug.weights[i]) + r);
    const uniform = sug.weights.every(w => w === sug.weights[0]);
    const targetText = uniform ? loadText(sug.weights[0]) + sug.reps.join(' · ') : target.join(' · ');
    return `<div class="panel stack">
      ${last ? `<div><span class="muted">Última vez, ${fmtDate(last.date)}</span><br>${last.sets.map(s => loadText(s.w) + s.r).join(' · ')}</div>` : ''}
      ${sug.kind !== 'calibrar' ? `<div><span class="muted">Meta de hoje</span><br><b>${targetText}</b></div>` : ''}
      <p class="muted">${esc(sug.note)}</p>
      ${it.repMax <= 6 && !it.sets.length ? `<p class="muted"><b>Aqueça antes:</b> ${[[0.5, 8], [0.7, 5], [0.85, 3]].map(([f, r]) => sug.weights[0] ? nf.format(Math.round(sug.weights[0] * f)) + ' kg × ' + r : r + ' reps com ' + Math.round(f * 100) + '% da carga').join(', depois ')}. Estas séries não são registradas.</p>` : ''}</div>`;
  }

  const tagsFor = (a, it) => {
    const mate = it.ss ? a.items.find(o => o !== it && o.ss === it.ss) : null;
    return `${mate ? `<span class="tag method">Super série com ${esc(X.BY_ID[mate.ex].name)}</span>` : ''}${it.pyramid ? '<span class="tag method">Pirâmide: suba a carga a cada série</span>' : ''}${it.pain ? '<span class="tag method">Marcado com dor</span>' : ''}`;
  };
  const actionsGrid = it => `<div class="grid2">${btn('swap-now', 'Trocar exercício', '', it.sets.length ? 'disabled' : '')}${btn('skip', 'Pular exercício', '')}${btn('tip', 'Como fazer', '')}${btn('pain', 'Senti dor', 'danger')}</div>`;
  const warmup = a => !a.items.some(x => x.sets.length) ? '<div class="note ok">Aquecimento: 5 minutos de caminhada ou bicicleta e uma série bem leve do primeiro exercício.</div>' : '';

  function focusView(S) {
    const a = S.active, it = a.items[a.idx], ex = X.BY_ID[it.ex];
    return `<nav class="progress" aria-label="Exercícios">${a.items.map((x, i) => `<button type="button" data-act="goto" data-i="${i}" class="${i === a.idx ? 'current' : x.sets.length >= x.planned || x.skipped ? 'done' : ''}" aria-label="Ir para ${esc(X.BY_ID[x.ex].name)}" ${i === a.idx ? 'aria-current="step"' : ''}><i></i></button>`).join('')}</nav>
      ${warmup(a)}
      <div><h1>${esc(ex.name)}</h1>
        <p class="muted">Exercício ${a.idx + 1} de ${a.items.length}. ${X.MUSCLES[ex.m]} · ${X.EQUIP[ex.eq]}. ${range(it)}, ${rirLabel(it.rir)} de sobra.</p>${tagsFor(a, it)}</div>
      ${hints(S)}
      <div class="active-card stack">
        ${it.sets.length ? `<div>${it.sets.map((s, i) => `<button type="button" class="done-set" data-act="edit-set" data-x="${a.idx}" data-i="${i}" data-k="set${a.idx}-${i}" aria-label="Corrigir série ${i + 1}"><span>Série ${i + 1}</span><span>${doneLabel(ex, s)}</span></button>`).join('')}</div>` : ''}
        ${entry(S)}</div>
      ${actionsGrid(it)}`;
  }

  // Acompanhamento do treino inteiro: todos os exercícios, com o atual aberto para registrar.
  function allView(S) {
    const a = S.active;
    return `${warmup(a)}${a.items.map((it, i) => {
      const ex = X.BY_ID[it.ex], cur = i === a.idx, done = it.sets.length >= it.planned;
      const status = it.skipped && !done ? (it.replaced ? 'Trocado' : 'Pulado') : done ? 'Feito' : it.sets.length + ' de ' + it.planned;
      const rows = Array.from({ length: Math.max(it.planned, it.sets.length) }, (_, k) => {
        const s = it.sets[k];
        if (s) return `<li><button type="button" class="set-row done" data-act="edit-set" data-x="${i}" data-i="${k}" data-k="set${i}-${k}" aria-label="Corrigir série ${k + 1} de ${esc(ex.name)}"><b>${k + 1}</b><span>${doneLabel(ex, s)}</span></button></li>`;
        const now = cur && k === it.sets.length && S.editSet === null;
        return `<li><div class="set-row ${now ? 'now' : ''}"><b>${k + 1}</b><span class="muted">${now ? 'agora' : it.skipped ? 'não feita' : 'a fazer'}</span></div></li>`;
      }).join('');
      return `<section class="ex-card ${cur ? 'active-card current' : 'panel'} ${done ? 'finished' : ''}">
        <button type="button" class="ex-title" data-act="goto" data-i="${i}" data-k="ex${i}" aria-expanded="${cur}"><span><b>${esc(ex.name)}</b><span class="muted">${it.planned} séries, ${range(it)}</span></span><span class="tag ${done ? 'ok' : ''}">${status}</span></button>
        <ol class="sets">${rows}</ol>
        ${cur ? `<div class="stack">${tagsFor(a, it)}${hints(S)}${entry(S)}${actionsGrid(it)}</div>` : ''}</section>`;
    }).join('')}
    ${btn('finish', 'Encerrar treino', 'block big-btn', 'data-k="finish-end"')}`;
  }

  function workout(S) {
    const a = S.active;
    if (a.finishing) return finish(S);
    const p = E.progressOf(a), sets = a.items.reduce((t, i) => t + i.sets.length, 0), view = a.view === 'focus' ? 'focus' : 'all';
    return `<header class="wk-head">
        <div class="wk-top">${btn('leave', 'Sair', 'small quiet', 'aria-label="Sair sem encerrar o treino"')}
          <div class="wk-time"><span class="muted">Treino ${esc(a.workoutId)}${a.deload ? ', semana leve' : ''}</span><b data-elapsed role="timer" aria-label="Tempo de treino">${clock(E.elapsedMs(a))}</b></div>
          ${btn('finish', 'Encerrar', 'small')}</div>
        <div class="wk-bar" aria-hidden="true"><span style="transform:scaleX(${p.planned ? p.done / p.planned : 0})"></span></div>
        <div class="row between muted"><span>${p.done} de ${p.planned} séries</span><span>${sets ? nf.format(liftedKg(a)) + ' kg movidos' : ''}</span></div>
      </header>
      <div class="segmented" role="group" aria-label="Visão do treino">${[['all', 'Treino todo'], ['focus', 'Foco']].map(([k, l]) => btn('view', l, view === k ? 'on' : '', `data-f="${k}" aria-pressed="${view === k}"`)).join('')}</div>
      ${view === 'focus' ? focusView(S) : allView(S)}
      <div id="timer-slot"></div>`;
  }

  // Treino deixado aberto há horas.
  function stale(S) {
    const a = S.active, p = E.progressOf(a), sets = a.items.reduce((t, i) => t + i.sets.length, 0);
    const when = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(a.lastAt || a.startedAt));
    return `<h1>Você deixou um treino aberto</h1>
      <p>Treino ${esc(a.workoutId)}, ${p.done} de ${p.planned} séries. Última atividade: ${when}.</p>
      ${sets ? btn('stale-save', 'Salvar como incompleto', 'primary block big-btn') : ''}
      ${btn('stale-continue', 'Continuar treinando', (sets ? '' : 'primary ') + 'block big-btn')}
      ${btn('discard', 'Descartar treino', 'quiet block')}`;
  }

  function finish(S) {
    const a = S.active, p = E.progressOf(a);
    const sets = a.items.reduce((s, i) => s + i.sets.length, 0), mins = E.durationMin(a);
    return `<div class="topbar">${btn('unfinish', 'Voltar ao treino', 'small quiet')}</div>
      <h1>Como foi o treino ${esc(a.workoutId)}?</h1>
      <p>${sets} ${sets === 1 ? 'série registrada' : 'séries registradas'}${mins ? ', ' + mins + ' min' : ''}.</p>
      ${p.done < p.planned ? `<div class="note">Será salvo como incompleto: ${p.done} de ${p.planned} séries (${p.pct}%).${p.pct < 50 ? ' Abaixo da metade, não conta para a meta da semana.' : ''}</div>` : ''}
      <fieldset class="field"><legend>No geral, pareceu</legend><div class="choices">${[['leve', 'Leve'], ['certo', 'Na medida'], ['pesado', 'Pesado demais']].map(([k, v]) => choice('feel', k, v, a.feel === k)).join('')}</div></fieldset>
      <div class="panel"><label class="check"><input type="checkbox" name="badDay" data-k="badDay" ${a.badDay ? 'checked' : ''}> <span>Dormi mal ou estava indisposto<br><span class="muted">Este treino não conta para avaliar estagnação.</span></span></label></div>
      <div class="field"><label for="cardioMin">Minutos de cardio feitos</label><input id="cardioMin" name="cardioMin" data-k="cardioMin" type="number" inputmode="numeric" min="0" max="300" value="${a.cardioMin}"></div>
      ${btn('save-session', 'Salvar treino', 'primary block big-btn', sets ? '' : 'disabled')}
      ${sets ? '' : '<p class="muted">Registre ao menos uma série para salvar.</p>'}
      ${btn('discard', 'Descartar treino', 'quiet block')}`;
  }

  // ---------- fichas ----------
  function plans(S) {
    const { plan, profile } = S;
    return `<h1>Sua ficha</h1>
      <p>${esc(plan.split)}, ${plan.days} dias, ${plan.minutes} min${plan.cardio ? ' + ' + plan.cardio + ' de cardio' : ''}, nível ${plan.level}, ${E.INTENSITY[plan.intensity].toLowerCase()}.</p>
      ${btn('new-plan', 'Gerar nova ficha', 'primary block')}
      ${plan.notes.map(n => `<div class="note">${esc(n)}</div>`).join('')}
      ${plan.workouts.map((w, wi) => `<details class="panel" data-open="w${wi}" ${S.open.has('w' + wi) ? 'open' : ''}><summary><span><h3>Treino ${w.id}: ${esc(w.name)}</h3><span class="muted">${w.items.length} exercícios, ${E.estimateMinutes(w)} min</span></span></summary>
        <ul class="list">${w.items.map((it, i) => `<li>${itemLine(it)}<div class="item-actions">
          ${btn('sets', '−', 'small', `data-w="${wi}" data-i="${i}" data-d="-1" aria-label="Menos uma série"`)}${btn('sets', '+', 'small', `data-w="${wi}" data-i="${i}" data-d="1" aria-label="Mais uma série"`)}
          ${btn('swap-plan', 'Trocar', 'small', `data-w="${wi}" data-i="${i}"`)}${btn('remove', 'Remover', 'small quiet', `data-w="${wi}" data-i="${i}"`)}</div></li>`).join('')}</ul>
        ${btn('add', 'Adicionar exercício', 'small', `data-w="${wi}"`)}</details>`).join('')}
      ${volume(plan, profile)}
      <details class="panel"><summary><h3>O que são os métodos</h3></summary><ul class="list">
        <li><b>Super série</b><div class="muted">Dois exercícios de músculos opostos em sequência, com descanso só depois do segundo.</div></li>
        <li><b>Pirâmide</b><div class="muted">A cada série a carga sobe e as repetições caem.</div></li>
        <li><b>Repetições de sobra</b><div class="muted">Quantas você ainda conseguiria fazer com boa técnica ao parar a série.</div></li>
        <li><b>Bi set, tri set, drop set e rest-pause</b><div class="muted">Chegam na fase 2, com os níveis 3 e 4.</div></li></ul></details>`;
  }

  // ---------- evolução ----------
  function progress(S) {
    const sessions = S.sessions.slice().sort((a, b) => b.date.localeCompare(a.date) || b.startedAt - a.startedAt);
    if (!sessions.length) return `<h1>Evolução</h1><div class="panel stack"><p>Seu histórico aparece aqui depois do primeiro treino salvo.</p>${btn('go-today', 'Ver o treino de hoje', 'primary')}</div>`;
    const stats = E.weekStats(S.sessions, S.plan.days);
    const best = Object.entries(E.records(S.sessions)).sort((a, b) => b[1].date.localeCompare(a[1].date));
    return `<h1>Evolução</h1>
      <div class="panel row between"><div><b class="big">${sessions.length}</b><div class="muted">treinos</div></div><div><b class="big">${stats.plates}</b><div class="muted">semanas cumpridas</div></div><div><b class="big">${stats.streak}</b><div class="muted">em sequência</div></div></div>
      <div class="panel"><h3>Melhores marcas</h3><ul class="list">${best.slice(0, S.allRecords ? 999 : 8).map(([id, r]) => { const est = E.e1rm(r.w, r.r); return `<li><button type="button" class="done-set" style="border:0" data-act="exercise" data-ex="${id}"><span>${esc(X.BY_ID[id].name)}</span><span style="text-align:right">${r.w ? nf.format(r.w) + ' kg × ' : ''}${r.r}${est ? `<br><span class="muted">1RM estimado ${nf.format(est)} kg</span>` : ''}</span></button></li>`; }).join('')}</ul>
        ${best.length > 8 && !S.allRecords ? btn('all-records', 'Ver todas', 'small') : ''}</div>
      <div class="panel"><h3>Histórico</h3><ul class="list">${sessions.slice(0, S.historyCount).map(s => `<li><button type="button" class="done-set" style="border:0" data-act="session" data-id="${esc(s.id)}"><span><b>Treino ${esc(s.workoutId)}</b> ${s.partial ? '<span class="tag">Incompleto</span>' : ''}<br><span class="muted">${fmtDate(s.date)}${s.durationMin ? ', ' + s.durationMin + ' min' : ''}</span></span><span>${s.items.reduce((a, i) => a + i.sets.length, 0)} séries</span></button></li>`).join('')}</ul>
        ${sessions.length > S.historyCount ? btn('more', 'Mostrar mais', 'small') : ''}</div>`;
  }

  // ---------- você ----------
  function you(S) {
    const p = S.profile;
    return `<h1>Você</h1>
      <div class="panel stack"><h3>Preferências</h3>
        <p>${esc(goalText(p))}. ${E.EXPERIENCE[p.exp]}. ${p.days} dias, ${p.minutes} min, ${p.cardio} min de cardio. ${E.EQUIPMENT[p.equip].label}.</p>
        ${btn('new-plan', 'Mudar e gerar nova ficha', 'block')}${btn('redo-screening', 'Refazer a triagem', 'quiet block')}</div>
      <div class="panel stack"><h3>Menor aumento de carga</h3><p class="muted">Quanto sobe em cada equipamento da sua academia, em kg.</p>
        ${[['maq', 'Máquinas'], ['cabo', 'Polias'], ['halter', 'Halteres'], ['barra', 'Barra']].map(([k, label]) => `<div class="row between"><label for="step-${k}">${label}</label><input id="step-${k}" data-k="step-${k}" data-change="step" data-eq="${k}" type="number" inputmode="decimal" min="0.5" max="20" step="0.5" value="${p.steps[k]}" style="width:100px"></div>`).join('')}</div>
      ${p.avoid.length ? `<div class="panel"><h3>Exercícios que você tirou</h3><ul class="list">${p.avoid.map(id => `<li class="row between"><span>${esc(X.BY_ID[id].name)}</span>${btn('unavoid', 'Voltar a usar', 'small', `data-ex="${id}"`)}</li>`).join('')}</ul></div>` : ''}
      <div class="panel stack"><h3>Seus dados</h3>
        <p class="muted">${S.mode === 'cloud' ? 'Salvos na sua área privada deste artefato.' : 'Salvos só neste navegador. Faça backup para não perder.'}</p>
        ${btn('export', 'Fazer backup', 'block')}
        <label class="btn quiet block" style="text-align:center;cursor:pointer">Restaurar backup<input type="file" accept="application/json,.json" data-change="import" hidden></label>
        ${btn('wipe', 'Apagar todos os meus dados', 'danger block')}</div>
      <p class="muted">Este app não substitui um profissional de educação física nem avaliação médica. Dor no peito, desmaio ou falta de ar fora do normal: pare e ligue para o SAMU, 192.</p>`;
  }

  const ICONS = {
    hoje: '<path d="M6 8v8M3 10v4M18 8v8M21 10v4M6 12h12"/>',
    fichas: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v3H9zM9 11h6M9 15h4"/>',
    evolucao: '<path d="M4 19h16M5 15l4-5 4 3 6-7"/>',
    voce: '<circle cx="12" cy="8" r="4"/><path d="M5 20c1-4 4-6 7-6s6 2 7 6"/>'
  };
  const tabs = current => `<nav class="tabs" aria-label="Principal"><div>${[['hoje', 'Hoje'], ['fichas', 'Ficha'], ['evolucao', 'Evolução'], ['voce', 'Você']].map(([k, v]) => `<a href="#${k}" ${current === k ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>${v}</a>`).join('')}</div></nav>`;

  root.Views = { esc, nf, fmtDate, rest, btn, choice, onboarding, preview, today, workout, plans, progress, you, tabs, doneLabel, range, QUESTIONS, screeningDone, clock, stale };
})(window);
