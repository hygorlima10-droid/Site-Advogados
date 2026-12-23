const E = require('../app/engine.js'); const X = require('../app/exercises.js');
let n = 0, fail = 0; const ok = (c, m) => { n++; if (!c) { fail++; console.log('FALHA', m); } };
const ex = X.LIST.find(e => e.eq === 'maq' && !e.timed).id, H = 3600000;
const item = { ex, sets: 3, repMin: 8, repMax: 12, rir: 2, pyramid: false };
const next = (set, o = {}) => E.nextSet({ item, setIndex: 0, set, step: 5, calibrating: false, noRaise: false, raised: false, ...o });
ok(next({ w: 50, r: 7, rir: 0 }).w === 45, 'desce um degrau');
ok(next({ w: 100, r: 4, rir: 0 }).w === 90, '3+ abaixo: cerca de 10%');
ok(next({ w: 50, r: 9, rir: 0 }).dir === 0, 'limite na faixa mantém');
ok(next({ w: 50, r: 12, rir: 4 }).w === 55, 'sobe no topo');
ok(next({ w: 50, r: 11, rir: 4 }) === null, 'não sobe fora do topo');
ok(next({ w: 20, r: 12, rir: 4 }) === null, 'degrau > 10% não sobe');
ok(next({ w: 20, r: 8, rir: 4 }, { calibrating: true }).w === 25, 'calibrando sobe');
ok(next({ w: 50, r: 12, rir: 4 }, { noRaise: true }) === null, 'liberado/retorno não sobe');
ok(next({ w: 50, r: 12, rir: 4 }, { raised: true }) === null, 'só uma vez');
ok(next({ w: 50, r: 6, rir: 0 }, { noRaise: true }).dir === -1, 'descer vale sempre');
ok(next({ w: 50, r: 12, rir: 3 }) === null, 'sobra 3 com alvo 2 não sobe');
ok(E.workingWeight([{ w: 50 }, { w: 45 }, { w: 45 }]) === 45 && E.workingWeight([{ w: 50 }, { w: 45 }]) === 45, 'carga de referência');
const exp = (date, sets) => ({ date, sets, planned: 3, repMin: 8, repMax: 12, pain: false, deload: false, badDay: false, feel: 'certo' });
const mixed = E.suggest(item, [exp('2026-12-18', [{ w: 50, r: 7, rir: 0 }, { w: 45, r: 10, rir: 2 }, { w: 45, r: 9, rir: 1 }])], { today: '2026-12-21', step: 5 });
ok(mixed.weights.every(w => w === 45), 'próxima sessão parte de 45: ' + mixed.weights);
// depois de ajustar, volta a progredir
const after = E.suggest(item, [exp('2026-12-18', [{ w: 45, r: 12, rir: 2 }, { w: 45, r: 12, rir: 2 }, { w: 45, r: 12, rir: 2 }])], { today: '2026-12-21', step: 5 });
ok(after.kind === 'reps' || after.kind === 'subir', 'progride ' + after.kind);

// rascunho no formato da fase 1
const now = Date.now();
const old = { id: 's1', planId: 'p1', workoutId: 'A', workoutName: 'x', date: '2026-12-22', startedAt: now - 20 * 60000, deload: false, idx: 1, restEndsAt: 0, restTotal: 0, finishing: false, feel: 'certo', badDay: false, cardioMin: 15, updatedAt: now - 60000,
  items: [{ ex, pr: 1, sets: [{ w: 30, r: 10, rir: 2 }], planned: 3, repMin: 8, repMax: 12, rest: 90, rir: 2, ss: null, pyramid: false, pain: false, skipped: false }, { ex: X.LIST[1].id, pr: 2, sets: [], planned: 2, repMin: 8, repMax: 12, rest: 60, rir: 2, ss: null, pyramid: false, pain: false, skipped: false }] };
const a = E.cleanActive(JSON.parse(JSON.stringify(old)));
ok(a && a.items[0].sets.length === 1 && a.items[0].sets[0].w === 30 && a.items[0].planned === 3 && a.idx === 1 && a.view === 'all' && a.lastAt === old.updatedAt, 'rascunho antigo carrega');
ok(!E.isStale(a, now) && E.isStale(a, now + 4 * H), 'treino parado');
ok(E.durationMin(a, now) === 20, 'duração sem horários das séries: ' + E.durationMin(a, now));
ok(E.durationMin(a, now + 5 * H) === 0, 'parado sem horários: desconhecida');
a.items[0].sets[0].at = now - 30 * 60000; a.startedAt = now - 75 * 60000;
ok(E.durationMin(a, now) === 45, 'parado há 30 min: vale a última série ' + E.durationMin(a, now));
a.pauses = [{ from: now - 70 * 60000, to: now - 60 * 60000 }];
ok(E.durationMin(a, now) === 35, 'desconta pausa');
ok(E.progressOf(a).done === 1 && E.progressOf(a).planned === 5 && E.progressOf(a).pct === 20, 'progresso');
ok(E.cleanActive({ id: 'x' }) === null && E.cleanActive(null) === null, 'rascunho inválido');
const sess = E.cleanSession({ id: 's2', date: '2026-12-22', partial: true, durationMin: 33, items: [{ ex, planned: 3, sets: [{ w: 30, r: 10, rir: 1, at: now, auto: -1 }] }] });
ok(sess.partial && sess.durationMin === 33 && sess.items[0].sets[0].auto === -1 && sess.items[0].sets[0].at === now, 'sessão guarda campos novos');
const s1 = E.cleanSession({ id: 's3', date: '2026-12-01', items: [{ ex, planned: 3, sets: [{ w: 30, r: 10, rir: null }] }] });
ok(s1 && !s1.partial && s1.durationMin === 0 && !('at' in s1.items[0].sets[0]), 'sessão antiga');
// Opus: aumentos repetidos no meio do treino
const up = [{ w: 40, r: 12, rir: 2 }, { w: 40, r: 12, rir: 4 }, { w: 42.5, r: 10, rir: 2, auto: 1 }];
const s40 = E.suggest(item, [exp('2026-12-18', up)], { today: '2026-12-21', step: 2.5 });
ok(s40.weights.every(w => w === 42.5), 'parte da carga nova: ' + s40.weights);
ok(E.referenceWeight(up.concat({ w: 42.5, r: 10, rir: 2 }, { w: 40, r: 12, rir: 2 }, { w: 40, r: 12, rir: 2 }), 8) === 42.5, 'série extra sem marca');
ok(E.referenceWeight([{ w: 40, r: 12, rir: 2 }, { w: 40, r: 12, rir: 2 }, { w: 42.5, r: 5, rir: 0, auto: 1 }], 8) === 40, 'aumento que não correu bem');
const days = ['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07'];
const climbing = days.map((d, i) => exp(d, [{ w: 40 + i * 2.5, r: 12, rir: 4 }, { w: 40 + i * 2.5, r: 12, rir: 4 }, { w: 42.5 + i * 2.5, r: 10, rir: 2, auto: 1 }]));
ok(!E.isStalled(item, climbing), 'subindo a carga não é estagnação');
const flat = days.map(d => exp(d, [{ w: 40, r: 10, rir: 1 }, { w: 40, r: 10, rir: 1 }, { w: 40, r: 9, rir: 1 }]));
ok(E.isStalled(item, flat), 'parado continua sendo estagnação');
const prog = E.progressOf({ items: [{ planned: 3, replaced: true, sets: [{}] }, { planned: 3, sets: [{}] }, { planned: 4, sets: [] }] });
ok(prog.done === 2 && prog.planned === 7, 'conta igual à da semana');
// esforço só é perguntado no fim do exercício: sem ele, só repetições abaixo da faixa mudam a carga
ok(next({ w: 50, r: 7, rir: null }).w === 45, 'abaixo da faixa baixa sem perguntar');
ok(next({ w: 50, r: 8, rir: null }) === null && next({ w: 50, r: 12, rir: null }) === null, 'sem esforço não sobe nem mexe na faixa');
ok(E.cleanActive({ id: 'a1', date: '2026-12-23', planId: 'p', workoutId: 'A', startedAt: 1, items: [{ ex, planned: 3, repMin: 8, repMax: 12, asked: true, sets: [{ w: 50, r: 10, rir: null }] }] }).items[0].asked === true, 'pergunta já feita sobrevive ao recarregar');
console.log(n, 'verificações,', fail, 'falhas');
