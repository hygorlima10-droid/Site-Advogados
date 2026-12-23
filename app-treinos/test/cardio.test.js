// Regra da meta de cardio, medalhas e limpeza dos dados.
const E = require('../app/engine.js');
let n = 0, fail = 0; const ok = (c, m) => { n++; if (!c) { fail++; console.log('FALHA', m); } };
const prof = (extra) => Object.assign({ goal1: 'massa', goal2: '', deficit: false, days: 3, minutes: 50, intensity: 'moderada', screening: { status: 'ok' } }, extra);
ok(E.cardioTarget(prof()) === 150, 'massa 150');
ok(E.cardioTarget(prof({ goal1: 'gordura' })) === 200, 'gordura 200');
ok(E.cardioTarget(prof({ goal1: 'gordura', goal2: 'massa' })) === 180, 'gordura e massa 180');
ok(E.cardioTarget(prof({ goal1: 'massa', goal2: 'gordura' })) === 180, 'massa e gordura 180');
ok(E.cardioTarget(prof({ deficit: true })) === 180, 'dieta 180');
ok(E.cardioTarget(prof({ goal1: 'gordura', days: 6, minutes: 60 })) === 180, 'muita musculação: teto 180');
ok(E.cardioTarget(prof({ goal1: 'gordura', screening: { status: 'cleared' } })) === 150, 'liberação médica: 150');
ok(E.cardioStart(prof(), 'zero') === 40 && E.cardioStart(prof(), 'h2') === 90 && E.cardioStart(prof({ screening: { status: 'cleared' } }), 'mais') === 40, 'ponto de partida');

const NOW = '2026-12-23'; // quarta
const mon = w => E.addDays('2026-12-21', -7 * w); // w semanas atrás
const c = (date, min, effort = 'mod') => ({ v: 1, id: 'x' + date + min, date, startedAt: 1, min, effort });
const state = (base, weeksAgo, past) => ({ on: true, base, since: mon(weeksAgo), past: past || {} });
const goal = (st, log, p = prof(), light) => E.cardioWeeks(st, log, p, light || new Set(), NOW)[mon(0)].goal;
ok(goal(state(90, 0), []) === 90, 'primeira semana');
ok(goal(state(90, 1), [c(mon(1), 90)]) === 105, 'cumpriu: sobe 15');
ok(goal(state(90, 1), [c(mon(1), 45, 'forte')]) === 105, 'forte vale dobro');
ok(goal(state(90, 1), [c(mon(1), 50)]) === 90, 'metade ou mais: repete');
ok(goal(state(90, 3), [c(mon(3), 90)]) === 90, 'duas semanas fracas seguidas: desce 15');
ok(goal(state(90, 1), []) === 90, 'primeira semana vazia não conta contra');
ok(goal(state(40, 6), []) === 40, 'nunca abaixo de 40');
ok(goal(state(145, 1), [c(mon(1), 200)]) === 150, 'para no alvo');
ok(goal(state(200, 1), [c(mon(1), 200)]) === 200, 'ajuste manual acima do alvo não sobe nem desce');
ok(goal(state(90, 1), [c(mon(1), 90)], prof(), new Set([mon(1)])) === 90, 'semana leve: não sobe');
ok(goal(state(90, 1), [c(mon(1), 90)], prof({ screening: { status: 'cleared' } })) === 100, 'liberação médica: sobe 10');
ok(goal(state(200, 0), [], prof({ screening: { status: 'cleared' } })) === 150, 'liberação médica limita a base');
ok(goal({ on: true, base: 60, since: E.addDays(mon(0), 21), past: {} }, []) === 60, 'data no futuro não quebra');
ok(Object.keys(E.cardioWeeks({ on: false, past: { [mon(2)]: 60 } }, [c(mon(2), 60)], prof(), new Set(), NOW)).length === 1, 'desligado: fica o passado');
ok(E.cardioSplit(90).n === 3 && E.cardioSplit(90).each === 30 && E.cardioSplit(200).n === 5 && E.cardioSplit(200).each === 40 && E.cardioSplit(40).n === 2, 'divisão');

const lift = date => ({ date, startedAt: 1, items: [{ sets: [{}] }], plannedTotal: 1, goalDays: 2, partial: false });
const log = [c(mon(1), 8), c(E.addDays(mon(1), 1), 90)];
const weeks = E.cardioWeeks(state(90, 1), log, prof(), new Set(), NOW);
let m = E.cardioMedals(weeks, log, [], 2);
ok(m.earned.cardio1 === E.addDays(mon(1), 1) && m.earned.lap1 === E.addDays(mon(1), 1) && !m.earned.both && !m.earned.m1000, 'primeiro cardio e primeira volta ' + JSON.stringify(m.earned));
m = E.cardioMedals(weeks, log, [lift(mon(1)), lift(E.addDays(mon(1), 4))], 2);
ok(m.earned.both === E.addDays(mon(1), 4), 'semana completa na data que fechou as duas ' + m.earned.both);
ok(m.progress.m1000[0] === 98, 'minutos somados sem o dobro');
m = E.cardioMedals({}, [c(mon(1), 600), c(mon(0), 400)], [], 3);
ok(m.earned.m1000 === mon(0), '1.000 minutos');

ok(E.cleanCardioEntry({ id: 'a', date: NOW, min: 30, effort: 'x' }).effort === 'mod', 'esforço desconhecido vira moderado');
ok(!E.cleanCardioEntry({ id: 'a/b', date: NOW, min: 30 }) && !E.cleanCardioEntry({ id: 'a', date: 'ontem', min: 30 }) && !E.cleanCardioEntry({ id: 'a', date: NOW, min: 0 }), 'registro inválido');
ok(E.cleanCardio(null).on === false && E.cleanCardio({ base: 999, past: { x: 1, [NOW]: 5 } }).base === 300 && E.cleanCardio({ past: { x: 1, [NOW]: 5 } }).past[NOW] === 40, 'limpeza');
const cs = E.cleanCardio({ earned: { lap1: NOW, zzz: NOW, cardio1: 'x' }, seen: { lap1: true } });
ok(cs.earned.lap1 === NOW && !cs.earned.zzz && !cs.earned.cardio1 && cs.seen.lap1, 'medalhas de cardio no estado');
const older = { on: true, asked: true, base: 90, updated: 1, past: { '2026-12-07': 60 }, earned: { lap1: '2026-12-08', cardio1: '2026-12-01' } };
const newer = { on: false, base: 120, updated: 2, past: { '2026-12-14': 90 }, earned: { lap1: '2026-12-15' }, seen: { lap1: true } };
for (const mg of [E.mergeCardio(older, newer), E.mergeCardio(newer, older)])
  ok(!mg.on && mg.base === 120 && mg.asked && Object.keys(mg.past).length === 2 && mg.earned.lap1 === '2026-12-08' && mg.earned.cardio1 === '2026-12-01' && mg.seen.lap1, 'soma de duas cópias ' + JSON.stringify(mg));
ok(E.mergeCardio(null, older).on && E.mergeCardio(older, null).base === 90, 'cópia vazia não apaga');
console.log(`${n} verificações, ${fail} falhas`);
