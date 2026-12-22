const E = require('../app/engine.js'); const X = require('../app/exercises.js');
let n = 0, fail = 0; const ok = (c, m) => { n++; if (!c) { fail++; console.log('FALHA', m); } };
const ex = X.LIST.find(e => e.eq === 'halter' && !e.timed).id;
const sess = (date, o = {}) => E.cleanSession({ id: o.id || 's' + date + (o.k || ''), date, planId: o.planId || 'p1', workoutId: 'A', goalDays: 3, startedAt: o.at || 1, plannedTotal: o.planned || 3,
  items: [{ ex, planned: 3, repMin: 8, repMax: 12, pain: !!o.pain, sets: o.sets || [{ w: 20, r: 10, rir: 2 }, { w: 20, r: 10, rir: 2 }, { w: 20, r: 10, rir: 2 }] }], deload: !!o.deload });
const day = (base, k) => E.addDays(base, k);
const mon = '2026-10-05';
const got = (list, now) => E.medalStatus(list, 3, 'p1', now || '2026-12-22').earned;

ok(Object.keys(got([])).length === 0, 'sem treinos, sem medalhas');
ok(got([sess(mon)]).first === mon && !got([sess(mon)]).week1, 'primeiro treino');
ok(!got([sess(mon, { planned: 20 })]).first, 'menos da metade das séries não conta');
const week = [0, 2, 4].map(k => sess(day(mon, k)));
ok(got(week).week1 === day(mon, 4), 'semana cumprida');
ok(!got([0, 0, 0].map((k, i) => sess(mon, { k: 'x' + i }))).week1, 'três no mesmo dia contam um');
const weeks = w => [].concat(...Array.from({ length: w }, (_, i) => [0, 2, 4].map(k => sess(day(mon, i * 7 + k)))));
ok(!got(weeks(3)).streak4 && got(weeks(4)).streak4 === day(mon, 25), '4 semanas seguidas');
const gap = weeks(5).filter(s => !(s.date >= day(mon, 14) && s.date < day(mon, 21)));
ok(got(gap).streak4 === day(mon, 32), 'perdoa uma semana perdida: ' + got(gap).streak4);
ok(!got(weeks(3)).t10, '9 treinos ainda não são 10');
ok(got(weeks(4)).t10 === day(mon, 3 * 7), '10º treino: ' + got(weeks(4)).t10);
ok(!got(weeks(5)).cycle && got(weeks(6)).cycle === day(mon, 35), 'ciclo conta a 6ª semana no próprio treino');
ok(!got(weeks(6).map((s, i) => Object.assign({}, s, { planId: i < 9 ? 'p1' : 'p2' }))).cycle, 'ficha trocada no meio não fecha ciclo');
ok(got([sess(mon), sess(day(mon, 14))]).back === day(mon, 14) && !got([sess(mon), sess(day(mon, 13))]).back, 'de volta após 14 dias');
const up = (second, o = {}) => got([sess(mon), sess(day(mon, 2), Object.assign({ sets: [second, second, second] }, o))]).evo;
ok(up({ w: 22, r: 8, rir: 2 }) === day(mon, 2), 'mais carga é evolução');
ok(up({ w: 20, r: 11, rir: 1 }) === day(mon, 2), 'mais repetições é evolução');
ok(!up({ w: 20, r: 10, rir: 2 }) && !up({ w: 18, r: 14, rir: 2 }) && !up({ w: 22, r: 4, rir: 2 }), 'igual, menos carga ou abaixo da faixa não é');
ok(!up({ w: 22, r: 10, rir: 0 }) && !up({ w: 22, r: 10, rir: 2 }, { pain: true }) && !up({ w: 22, r: 10, rir: 2 }, { deload: true }), 'no limite, com dor ou em semana leve não é');
ok(!got([sess(mon), sess(day(mon, 2), { sets: [{ w: 15, r: 10, rir: 2 }, { w: 15, r: 10, rir: 2 }] }), sess(day(mon, 4))]).evo, 'voltar à carga antiga não é evolução');
ok(!got([sess(mon), sess(day(mon, 9), { planned: 20 }), sess(day(mon, 18))]).back, 'treino curto no meio interrompe a ausência');
ok(E.MEDAL_RANK.slice().sort().join() === E.MEDAL_IDS.slice().sort().join(), 'ordem de dificuldade com todas');
const st = E.medalStatus(weeks(2).concat(sess(day(mon, 14))), 3, 'p1', day(mon, 15));
ok(st.progress.week1[0] === 1 && st.progress.week1[1] === 3 && st.progress.streak4[0] === 2 && st.progress.cycle[0] === 3 && st.progress.t10[0] === 7, 'progresso ' + JSON.stringify(st.progress));
ok(Object.keys(st.progress).length === E.MEDAL_IDS.length, 'progresso de todas');

ok(JSON.stringify(E.cleanMedals(null)) === '{"v":1,"earned":{},"seen":{}}', 'sem documento');
const c = E.cleanMedals({ earned: { first: mon, hack: mon, t10: 'ontem' }, seen: { first: true, x: true } });
ok(Object.keys(c.earned).join() === 'first' && Object.keys(c.seen).join() === 'first', 'só ids e datas válidas');
const m = E.mergeMedals({ earned: { first: day(mon, 5) }, seen: {} }, { earned: { first: mon, t10: mon }, seen: { t10: true } });
ok(m.earned.first === mon && m.earned.t10 === mon && m.seen.t10 && !m.seen.first, 'soma de backup');
// ficha antiga sem avisos adiados e nova com eles
const plan = E.buildPlan(E.cleanProfile({ screening: { status: 'ok', date: E.today() }, exp: 'm6' }), E.today());
ok(E.cleanPlan(plan).snooze.ease === 0 && E.cleanPlan(Object.assign({}, plan, { snooze: { stall: mon, ease: 2 } })).snooze.stall === mon, 'avisos adiados sobrevivem ao salvar');
console.log(n, 'verificações,', fail, 'falhas');
