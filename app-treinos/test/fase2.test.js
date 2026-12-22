const E = require('../app/engine.js'); const X = require('../app/exercises.js');
let n = 0, fail = 0; const ok = (c, m) => { n++; if (!c) { fail++; console.log('FALHA', m); } };
const base = { v:1, screening:{status:'ok',date:'2026-12-01'}, goal1:'massa', goal2:'', exp:'m18', intensity:'intensa', days:4, minutes:60, cardio:0, equip:'completa', split:'auto', spare:[], priority:[], avoid:[], deficit:false, superset:true, methods:true, steps:{maq:5,cabo:2.5,halter:2,barra:2.5} };
const today = '2026-12-22';
const tech = plan => plan.workouts.map(w => new Set(w.items.map(i => i.method ? i.ex : (/^(bi|tri)/.test(i.ss || '') ? i.ss : null)).filter(Boolean)));
const seen = {}; let plans = 0;
for (const exp of ['novo','retorno','m6','m18','a3']) for (const intensity of ['leve','moderada','intensa']) for (const days of [2,3,4,5,6]) for (const minutes of [30,45,60,90])
for (const equip of Object.keys(E.EQUIPMENT)) for (const spare of [[], ['joelho','ombro']]) for (const priority of [[], ['peito','biceps']]) for (const status of ['ok','cleared']) for (const deficit of [false, true]) {
  const p = { ...base, exp, intensity, days, minutes, equip, spare, priority, deficit, screening: { status, date: '2026-12-01' } };
  const plan = E.buildPlan(p, today); plans++;
  const eff = E.effective(p), tag = [exp,intensity,days,minutes,equip,spare.length,status,deficit].join('/');
  const t = tech(plan);
  if (!eff.methods) ok(t.every(s => !s.size), 'técnica sem permissão ' + tag);
  const per = !deficit && intensity === 'intensa' ? 2 : 1;
  ok(t.every(s => s.size <= per), 'técnicas demais ' + tag);
  const weekly = {};
  plan.workouts.forEach(w => {
    const groups = {};
    w.items.forEach(i => {
      const x = X.BY_ID[i.ex];
      ok(!x.joints.some(j => spare.includes(j)), 'região poupada ' + tag);
      if (i.method) { seen[i.method] = 1; ok(E.TECH_OK.has(i.ex) && i.repMax > 6 && !i.pyramid && !i.ss, 'técnica fora da lista ' + i.ex + ' ' + tag); weekly[x.m] = (weekly[x.m] || 0) + days / plan.workouts.length; }
      if (/^(bi|tri)/.test(i.ss || '')) (groups[i.ss] = groups[i.ss] || []).push(i);
    });
    Object.entries(groups).forEach(([id, g]) => {
      seen[E.groupType(id)] = 1;
      ok(g.length === (id.startsWith('tri') ? 3 : 2), 'tamanho do grupo ' + id + ' ' + tag);
      ok(g.every(i => X.BY_ID[i.ex].m === X.BY_ID[g[0].ex].m && i.sets === g[0].sets), 'grupo de músculos ou séries diferentes ' + tag);
      ok(g.slice(1).every(i => !X.BY_ID[i.ex].comp && ['maq','cabo','halter'].includes(X.BY_ID[i.ex].eq)) && g.every(i => i.repMax > 6 && X.BY_ID[i.ex].eq !== 'barra'), 'grupo com exercício proibido ' + g.map(i => i.ex) + ' ' + tag);
      const at = g.map(i => w.items.indexOf(i)); ok(at.every((v, k) => k === 0 || v === at[k - 1] + 1), 'grupo separado ' + tag);
      if (eff.level < 4) ok(!id.startsWith('tri'), 'tri set abaixo do nível 4 ' + tag);
      weekly[X.BY_ID[g[0].ex].m] = (weekly[X.BY_ID[g[0].ex].m] || 0) + days / plan.workouts.length;
    });
    ok(E.estimateMinutes(w) <= minutes + 1, 'tempo ' + tag + ' ' + E.estimateMinutes(w));
  });
  ok(Object.values(weekly).every(v => v <= 2.0001), 'mais de 2 vezes por semana ' + tag);
  ok(plan.level === eff.level && plan.cycle.n === 1 && plan.cycle.start === today, 'nível e ciclo ' + tag);
  const again = E.cleanPlan(JSON.parse(JSON.stringify(plan)));
  ok(JSON.stringify(again.workouts) === JSON.stringify(plan.workouts) && again.level === plan.level, 'ida e volta ' + tag);
}
ok(['bi','drop','rp','tri'].every(k => seen[k]), 'algum método nunca aparece ' + Object.keys(seen));

// ciclo: a semana só anda em semanas com treino
const plan = E.buildPlan(base, '2026-10-05');
const ses = (date, extra = {}) => ({ id: 's' + date, date, planId: plan.id, startedAt: 0, items: [], feel: 'certo', ...extra });
ok(E.cycleInfo(plan, [], '2026-10-05').week === 1, 'semana 1');
ok(E.cycleInfo(plan, [ses('2026-10-05'), ses('2026-10-07')], '2026-10-09').week === 1, 'mesma semana');
ok(E.cycleInfo(plan, [ses('2026-10-05'), ses('2026-12-14')], '2026-12-22').week === 3, 'pausa não pula');
const six = ['2026-10-05','2026-10-12','2026-10-19','2026-10-26','2026-11-02','2026-11-09'].map(d => ses(d));
ok(E.cycleInfo(plan, six, '2026-11-16').done && !E.cycleInfo(plan, six, '2026-11-10').done, 'fim do ciclo');
const old = JSON.parse(JSON.stringify(plan)); delete old.cycle; old.level = 2;
ok(E.cleanPlan({ ...old, createdAt: '2025-01-01' }).cycle.start === E.today(), 'ficha antiga começa hoje');

// esforço por semana
const bench = X.BY_ID.bench_db, iso = X.BY_ID.curl_cable;
ok(E.waveRir(1, iso, 1, plan) === 2 && E.waveRir(2, iso, 5, plan) === 1 && E.waveRir(1, iso, 5, plan) === 1 && E.waveRir(2, bench, 5, plan) === 2 && E.waveRir(3, iso, 1, { level: 1 }) === 3 && E.waveRir(3, iso, 5, { level: 3, cleared: true }) === 3, 'onda de esforço');

// liberação das técnicas
const wi = plan.workouts.findIndex(w => w.items.some(i => i.method));
ok(wi >= 0, 'ficha com técnica');
const item = plan.workouts[wi].items.find(i => i.method), hist = (dates, pain) => dates.map((d, k) => ses(d, { planId: plan.id, items: [{ ex: item.ex, sets: [{ w: 20, r: 10, rir: 2 }], planned: 3, repMin: 8, repMax: 12, pain: pain && k === dates.length - 1 }] }));
const run = (sessions, now, prof = base) => E.sessionPlan({ plan, index: wi, sessions, profile: prof, now }).find(i => i.ex === item.ex);
ok(!run([], '2026-10-05').method && run([], '2026-10-05').hold === 'week', 'semana 1 segura');
const three = hist(['2026-10-05','2026-10-06','2026-10-07']);
ok(run(three, '2026-10-12').method === item.method, 'semana 2 libera');
ok(!run(three.slice(0, 2), '2026-10-12').method && run(three.slice(0, 2), '2026-10-12').hold === 'history', 'pouco histórico');
ok(!run(hist(['2026-10-05','2026-10-06','2026-10-07'], true), '2026-10-12').method, 'dor segura');
ok(!run(three, '2026-10-12', { ...base, methods: false }).method, 'desligado no perfil');
ok(!run(three, '2026-10-12', { ...base, screening: { status: 'cleared', date: '2026-10-01' } }).method, 'liberado sem técnica');
const grp = plan.workouts.findIndex(w => w.items.some(i => /^(bi|tri)/.test(i.ss || '')));
if (grp >= 0) ok(E.sessionPlan({ plan, index: grp, sessions: [], profile: base, now: '2026-10-05' }).every(i => !/^(bi|tri)/.test(i.ss || '')), 'grupo desfeito na semana 1');

// etapas
const it = { method: 'drop', planned: 2, sets: [{ w: 20 }, { w: 20 }] };
ok(E.pendingStage(it, 3) && !E.pendingStage({ ...it, sets: [{ w: 20 }] }, 3), 'etapa pendente');
ok(!E.pendingStage({ ...it, sets: [{}, { stages: [{ w: 15, r: 6 }] }] }, 3) && E.pendingStage({ ...it, sets: [{}, { stages: [{ w: 15, r: 6 }] }] }, 4), 'drops por nível');
ok(!E.pendingStage({ ...it, techDone: true }, 4) && !E.pendingStage({ ...it, pain: true }, 4), 'encerrada ou com dor');
ok(E.stageLoad('drop', 50, 5) === 40 && E.stageLoad('drop', 10, 2.5) === 7.5 && E.stageLoad('rp', 50, 5) === 50, 'carga da etapa');
ok(E.cleanSession({ id: 's', date: today, items: [{ ex: item.ex, planned: 3, sets: [{ w: 20, r: 9, rir: 1, stages: [{ w: 15, r: 6 }] }], arr: 'bi', pos: 2 }], swapped: ['ext', 'nada'] }).items[0].sets[0].stages[0].r === 6, 'etapa salva');

// gerador com histórico
const prof = { ...base, exp: 'm6', intensity: 'moderada', days: 3, superset: false };
const first = E.buildPlan(prof, '2026-10-05');
const [a, b, c] = first.workouts[0].items;
const days = ['2026-10-05','2026-10-12','2026-10-19','2026-10-26','2026-11-02'];
const sessions = days.map((d, k) => ({ id: 'h' + k, date: d, planId: first.id, startedAt: k, feel: 'certo', durationMin: 75, partial: false, swapped: k >= 3 ? [c.ex] : [], items: [
  { ex: a.ex, planned: a.sets, repMin: a.repMin, repMax: a.repMax, rir: a.rir, pain: k === 4, sets: [{ w: 20, r: 10, rir: 2 }] },
  { ex: b.ex, planned: b.sets, repMin: b.repMin, repMax: b.repMax, rir: b.rir, pain: false, sets: [{ w: 30 + k * 2, r: 10, rir: 2 }] }] }));
const next = E.buildPlan(prof, '2026-11-09', [], { plan: first, sessions });
const ids = next.workouts.flatMap(w => w.items.map(i => i.ex));
ok(!ids.includes(a.ex), 'dor não sai'); ok(!ids.includes(c.ex), 'pulado não sai: ' + c.ex); ok(ids.includes(b.ex), 'progredindo fica');
ok(next.changes.some(t => /teve dor/.test(t)) && next.changes.some(t => /pulado ou trocado/.test(t)) && next.changes.some(t => /evoluindo/.test(t)), 'mudanças: ' + next.changes.join(' | '));
ok(next.cycle.n === 2 && next.cycle.start === '2026-11-09', 'ciclo 2');
ok(next.notes.some(t => /acima dos 60/.test(t)), 'aviso de tempo');
ok(next.notes.some(t => /em média/.test(t)), 'aviso de frequência');
const hard = sessions.map(s => ({ ...s, feel: 'pesado', swapped: [], items: s.items.map(i => ({ ...i, pain: false, sets: [{ w: 20, r: 8, rir: 0 }, { w: 20, r: 8, rir: 0 }], rir: 2 })) }));
const L = E.learn(first, hard, prof, '2026-11-09');
ok(Object.values(L.volume).some(v => v.delta < 0) && Object.values(L.volume).every(v => v.delta >= -2), 'reduz volume: ' + JSON.stringify(L.volume));
ok(Object.values(E.learn(first, hard.map(s => ({ ...s, feel: 'certo' })), prof, '2026-11-09').volume).every(v => v.delta >= 0), 'sem pesado não reduz');
ok(E.learn(first, hard.slice(0, 2), prof, '2026-11-09').volume && !Object.keys(E.learn(first, hard.slice(0, 2), prof, '2026-11-09').volume).length, 'pouco dado não ajusta');
ok(E.learn(null, [], prof).avoid.length === 0, 'sem ficha anterior');
const third = E.buildPlan(prof, '2026-12-14', [], { plan: next, sessions });
ok(!third.workouts.some(w => w.items.some(i => i.ex === a.ex)) && third.changes.some(t => /Segue de fora/.test(t)), 'dor continua fora no ciclo seguinte');

// estagnação: nível 3 pede mais sessões; mudar o arranjo recomeça
const si = { ex: 'curl_cable', sets: 3, repMin: 10, repMax: 15, rir: 2, pyramid: false };
const flat = (m, step, extra = () => ({})) => Array.from({ length: m }, (_, k) => ({ date: E.addDays('2026-09-01', k * step), sets: [{ w: 20, r: 11, rir: 2 }, { w: 20, r: 11, rir: 2 }, { w: 20, r: 11, rir: 2 }], planned: 3, repMin: 10, repMax: 15, arr: '', pos: 4, ...extra(k) }));
ok(E.isStalled(si, flat(5, 7), null, null, 2), 'nível 2');
ok(!E.isStalled(si, flat(5, 7), null, null, 3) && E.isStalled(si, flat(7, 7), null, null, 3), 'nível 3 pede mais');
ok(!E.isStalled(si, flat(8, 2), null, null, 3), 'nível 3 pede 3 semanas');
ok(!E.isStalled(si, flat(6, 7, k => ({ arr: k >= 4 ? 'bi' : '' })), null, null, 2), 'mudou o arranjo');
ok(!E.isStalled(si, flat(6, 7, k => ({ pos: k >= 4 ? 0 : 4 })), null, null, 2), 'mudou o lugar');
// revisão do Opus
const strong = { ...base, exp: 'm6', goal1: 'forca', intensity: 'moderada', days: 3, superset: false };
const bulk = E.buildPlan({ ...strong, goal1: 'massa' }, '2026-10-05');
const lifted = bulk.workouts.flatMap(w => w.items).map(i => ({ ex: i.ex, planned: i.sets, repMin: i.repMin, repMax: i.repMax, rir: 2, sets: [{ w: 20, r: 10, rir: 2 }] }));
const rising = [0, 1].map(k => ({ id: 'r' + k, date: E.addDays('2026-10-06', k * 7), planId: bulk.id, startedAt: k, feel: 'certo', items: lifted.map(i => ({ ...i, sets: [{ w: 20 + k * 2, r: 10, rir: 2 }] })) }));
const heavy = E.buildPlan(strong, '2026-10-20', [], { plan: bulk, sessions: rising });
ok(heavy.workouts.every(w => w.items.some(i => i.repMax <= 6)), '4: força sem série pesada');
const pl = E.buildPlan({ ...base, goal1: 'forca' }, '2026-10-05');
for (const w of pl.workouts) for (let i = 0; i < w.items.length; i++) if (w.items[i].method) for (const alt of E.alternatives(w.items[i].ex, base)) {
  const c = JSON.parse(JSON.stringify(pl)), wi = pl.workouts.indexOf(w), f = E.replaceItem(c, { ...base, goal1: 'forca' }, wi, i, alt.id);
  ok(!f.method || (E.TECH_OK.has(f.ex) && f.repMax > 6), '1: técnica indevida na troca ' + f.ex);
}
const forged = JSON.parse(JSON.stringify(bulk)); Object.assign(forged.workouts[0].items[0], { ex: 'back_sq', method: 'drop', repMin: 3, repMax: 6 }); forged.level = 3;
ok(E.cleanPlan(forged).workouts[0].items[0].method === null, '1: importada');
ok(E.sessionPlan({ plan: forged, index: 0, sessions: [], profile: base, now: '2026-10-12' })[0].method === null, '1: na sessão');
ok(E.stageLoad('drop', 5, 5) === null && E.stageLoad('drop', 30, 2.5) === 22.5, '2: carga não baixa');
ok(!E.pendingStage({ method: 'rp', planned: 1, sets: [{ w: 20, rir: 0 }] }, 3), '3: no limite');
ok(E.pendingStage({ method: 'drop', planned: 1, sets: [{ w: 20, rir: 0, stages: [{ w: 15, r: 5 }] }] }, 4), '3: segunda etapa segue');
ok(!E.pendingStage({ method: 'drop', planned: 1, sets: [{ w: 20, rir: 1, stages: [{}] }, { w: 20, rir: 2 }] }, 3), '9: série extra não repete');
const again = E.buildPlan(prof, '2026-10-05'), it0 = again.workouts[0].items[0];
const flatS = [0, 7, 14, 21, 28, 35].map((d, k) => ({ id: 'z' + k, date: E.addDays('2026-10-05', d), planId: again.id, startedAt: k, feel: 'certo', items: [{ ex: it0.ex, planned: it0.sets, repMin: it0.repMin, repMax: it0.repMax, rir: it0.rir, sets: Array(it0.sets).fill({ w: 40, r: it0.repMin + 1, rir: it0.rir }) }] }));
ok(E.review({ profile: prof, plan: again, sessions: flatS, today: '2026-11-10' }).exercises.some(a2 => a2.ex === it0.ex), '5: estagnado no ciclo');
ok(!E.review({ profile: prof, plan: { ...again, cycle: { n: 2, start: '2026-11-10' } }, sessions: flatS, today: '2026-11-10' }).exercises.length, '5: ciclo repetido começa limpo');
for (const days2 of [3, 4, 5]) for (const exp2 of ['m6', 'm18', 'a3']) {
  const prf = { ...base, exp: exp2, intensity: 'intensa', days: days2 }, old2 = E.buildPlan(prf, '2026-10-05');
  const tired = [0, 2, 7, 9, 14].map((d, k) => ({ id: 'q' + k, date: E.addDays('2026-10-05', d), planId: old2.id, startedAt: k, feel: 'pesado', items: old2.workouts.flatMap(w => w.items).map(i => ({ ex: i.ex, planned: i.sets, repMin: i.repMin, repMax: i.repMax, rir: 3, sets: [{ w: 20, r: 8, rir: 0 }, { w: 20, r: 8, rir: 0 }] })) }));
  const nw = E.buildPlan(prf, '2026-10-26', [], { plan: old2, sessions: tired });
  for (const line of nw.changes) { const m2 = line.match(/: de ([\d,]+) para ([\d,]+) séries/); if (m2) ok(parseFloat(m2[2].replace(',', '.')) < parseFloat(m2[1].replace(',', '.')), '6: ' + line); }
}
const cur = { ex: 'curl_cable', sets: 3, repMin: 10, repMax: 15, rir: 2, pyramid: false, arr: 'bi', follower: true };
const before = [{ date: '2026-12-15', sets: [{ w: 20, r: 12, rir: 2 }], planned: 3, repMin: 10, repMax: 15, arr: '' }];
const sg = E.suggest(cur, before, { today: '2026-12-22', step: 2.5 });
ok(sg.kind === 'arranjo' && sg.weights[0] === 17.5 && sg.reps[0] === 10, '8: segundo do bi set ' + JSON.stringify(sg.weights));
ok(E.suggest(cur, [{ ...before[0], arr: undefined }], { today: '2026-12-22', step: 2.5 }).kind !== 'arranjo', '8: histórico antigo não muda');
console.log(n, 'verificações,', fail, 'falhas,', plans, 'fichas');
