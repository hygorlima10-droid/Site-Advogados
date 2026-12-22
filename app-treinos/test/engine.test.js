const E = require('../app/engine.js');
const X = require('../app/exercises.js');
let fails = [], n = 0;
const ok = (c, m) => { n++; if (!c) fails.push(m); };
const base = { v:1, screening:{status:'ok',date:'2026-12-01'}, goal1:'gordura', goal2:'resistencia', exp:'retorno', intensity:'moderada', days:3, minutes:50, cardio:15, equip:'completa', split:'auto', spare:[], priority:[], avoid:[], deficit:false, superset:true };

// combinações
let maxOver = 0, lowMains = 0;
for (const goal1 of Object.keys(E.GOALS)) for (const exp of Object.keys(E.EXPERIENCE)) for (const intensity of Object.keys(E.INTENSITY))
for (const days of [2,3,4,5,6]) for (const minutes of [30,45,50,60,90]) for (const equip of Object.keys(E.EQUIPMENT))
for (const spare of [[],['joelho','ombro','lombar']]) {
  const p = { ...base, goal1, goal2:'', exp, intensity, days, minutes, equip, spare };
  const tag = [goal1,exp,intensity,days,minutes,equip,spare.length].join('/');
  let plan;
  try { plan = E.buildPlan(p); } catch (e) { fails.push('crash ' + tag + ' ' + e.message); continue; }
  const level = E.effective(p).level;
  for (const w of plan.workouts) {
    ok(w.items.length >= (spare.length || equip==='casa' ? 1 : 3), 'poucos ' + tag + ' ' + w.name + ' ' + w.items.length);
    ok(new Set(w.items.map(i=>i.ex)).size === w.items.length, 'repetido ' + tag);
    for (const it of w.items) {
      ok(E.allowed(X.BY_ID[it.ex], p, level), 'proibido ' + tag + ' ' + it.ex);
      ok(it.sets >= 1 && it.sets <= 4, 'séries ' + tag + ' ' + it.sets);
      ok(it.repMin <= it.repMax, 'faixa ' + tag);
      if (level === 1) ok(!it.ss && !it.pyramid, 'método no nível 1 ' + tag);
    }
    maxOver = Math.max(maxOver, E.estimateMinutes(w) - minutes);
  }
}
ok(maxOver <= 1, 'tempo estourado em ' + maxOver + ' min');

// planos representativos
for (const [label, p] of [['retorno 3x50', base], ['m6 massa 4x60', {...base, exp:'m6', goal1:'massa', goal2:'', days:4, minutes:60, intensity:'intensa'}], ['casa', {...base, equip:'casa'}]]) {
  const plan = E.buildPlan(p);
  console.log('\n==', label, plan.split);
  plan.workouts.forEach(w => console.log(' ', w.id, w.name, E.estimateMinutes(w)+'min:', w.items.map(i => `${X.BY_ID[i.ex].name} ${i.sets}x${i.repMin}-${i.repMax}${i.ss?' ['+i.ss+']':''}${i.pyramid?' (pir)':''}`).join(' | ')));
  console.log('  vol', E.volumeReport(plan, p).map(r => r.m+':'+r.sets+(r.status==='ok'?'':'('+r.status+')')).join(' '));
  plan.notes.forEach(t => console.log('  nota:', t));
}

// progressão
const item = { ex:'chest_m', pr:1, sets:3, repMin:8, repMax:12, rest:90, rir:2, ss:null, pyramid:false };
const exp = (date, w, reps, rir=2, extra={}) => ({ date, sets: reps.map(r=>({w,r,rir})), planned:3, repMin:8, repMax:12, pain:false, deload:false, badDay:false, feel:'certo', ...extra });
const sug = (h, t='2026-12-20', o={}) => E.suggest(item, h, { today:t, step:5, ...o });
ok(sug([]).kind === 'calibrar', 'calibrar');
let s = sug([exp('2026-12-18', 60, [12,12,12])]); ok(s.kind==='subir' && s.weights[0]===65, 'subir '+JSON.stringify(s));
s = sug([exp('2026-12-18', 60, [12,12,12], 0)]); ok(s.kind!=='subir', 'RIR 0 não sobe');
s = sug([exp('2026-12-18', 20, [12,12,12])]); ok(s.kind==='reps' && s.reps.some(r=>r>12), 'degrau grande amplia '+JSON.stringify(s));
s = sug([exp('2026-12-18', 20, [20,20,20])]); ok(s.kind==='subir', 'sobe após ampliar');
s = sug([exp('2026-12-16', 25, [12,12,12]), exp('2026-12-18', 30, [6,6,6])]); ok(s.kind==='manter', 'tolera 1ª queda '+s.kind);
s = sug([exp('2026-12-14', 30, [7,7,7]), exp('2026-12-18', 30, [6,7,7])]); ok(s.kind==='reduzir', 'reduz na 2ª '+s.kind);
s = sug([exp('2026-12-18', 60, [13,13,12].map(x=>x-3))]); ok(s.kind==='reps' && s.reps.reduce((a,b)=>a+b)===31, 'meta +2 '+JSON.stringify(s));
s = sug([exp('2026-11-01', 60, [10,10,10])]); ok(s.kind==='retorno' && s.weights[0]===55, 'retorno');
s = sug([exp('2026-12-10', 60, [10,10,10]), exp('2026-12-18', 60, [], null, {pain:true, sets:[]})]); ok(s.kind==='dor', 'dor '+s.kind);
s = sug([exp('2026-12-18', 60, [12,12,12])], '2026-12-20', {deload:true}); ok(s.kind==='deload' && s.weights[0]===60, 'deload');

// estagnação
const H = arr => arr.map((r,i) => exp(E.addDays('2026-11-01', i*4), 60, r));
ok(!E.isStalled(item, H([[9,9,9],[9,9,9],[9,9,9],[9,9,9]])), 'calibração excluída');
ok(E.isStalled(item, H([[9,9,9],[10,10,10],[10,10,10],[10,10,10],[10,10,10]])), 'travado');
ok(E.isStalled(item, H([[9,9,9],[12,11,11],[11,11,11],[12,11,11],[11,11,11]])), 'oscilação é travado');
ok(!E.isStalled(item, H([[9,9,9],[9,9,9],[9,9,9],[10,9,9],[10,10,9]])), 'progredindo');
ok(!E.isStalled(item, H([[9,9,9],[10,10,10],[10,10,10],[10,10,10],[10,10,10]]), '2026-11-13'), 'ack reinicia');

// 12 semanas: progressão, platô, pausa, dor
const profile = { ...base, exp:'m6', goal1:'massa', goal2:'', days:3, superset:false };
const plan = E.buildPlan(profile, '2026-09-07');
const sessions = []; let date = '2026-09-07'; const loads = {};
for (let i = 0; i < 36; i++) {
  date = E.addDays('2026-09-07', i*2 + Math.floor(i/3) + (i>24?20:0));
  const wi = E.nextWorkoutIndex(plan, sessions), w = plan.workouts[wi];
  sessions.push({ id:'s'+i, date, startedAt:i, planId:plan.id, workoutId:w.id, feel:'certo', badDay:false, deload:false, goalDays:3, items: w.items.map(it => {
    const sg = E.suggest(it, E.exposures(it.ex, sessions), { today:date, step:5 });
    const weight = sg.weights[0] === null ? 40 : sg.weights[0];
    loads[it.ex] = weight;
    const cap = i < 14 ? sg.reps : sg.reps.map(() => it.repMin + 1);
    return { ex:it.ex, planned:it.sets, repMin:it.repMin, repMax:it.repMax, rir:it.rir, pain: it.ex==='chest_m' && i>30, sets: cap.map(r => ({ w:weight, r, rir: it.rir })) };
  })});
}
const rv = E.review({ profile, plan, sessions, today: E.addDays(date,1) });
console.log('\nrevisão:', rv.planStalled, rv.exercises.slice(0,6).map(e => e.ex+':'+e.kind+':'+(e.actions||[]).join(',')).join(' '), 'total', rv.exercises.length);
ok(rv.exercises.length > 0, 'platô detectado');
console.log('semanas', E.weekStats(sessions, 3, date));
ok(E.cleanSession(JSON.parse(JSON.stringify(sessions[0]))).items.length === sessions[0].items.length, 'sessão limpa');
ok(E.cleanPlan(JSON.parse(JSON.stringify(plan))).workouts.length === plan.workouts.length, 'plano limpo');
ok(E.cleanProfile(base).days === 3, 'perfil limpo');
console.log(`\n${n} verificações, ${fails.length} falhas`);
const uniq = {}; fails.forEach(f => { const k=f.split(' ')[0]; (uniq[k]=uniq[k]||[]).push(f); });
for (const k in uniq) console.log(k, uniq[k].length, uniq[k].slice(0,4));
