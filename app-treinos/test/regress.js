const path = require('path'); const A = path.resolve(__dirname, '../app');
global.window = global; window.Exercises = require(A + '/exercises.js'); const E = require(A + '/engine.js'); window.Engine = E;
const X = window.Exercises; let n = 0, fail = 0; const ok = (c, m) => { n++; if (!c) { fail++; console.log('FALHA', m); } };
const base = { goal1: 'forca', goal2: '', exp: 'm6', intensity: 'intensa', days: 3, minutes: 60, cardio: 0, equip: 'completa', split: 'auto', spare: [], priority: [], avoid: [], deficit: false, superset: false, steps: { maq: 5, cabo: 2.5, halter: 2, barra: 2.5 }, screening: { status: 'ok', date: E.today() } };
const P = E.cleanProfile(base);
// 1. triagem bloqueada
const blocked = E.cleanProfile({ ...base, screening: { status: 'blocked', date: E.today() } });
ok(blocked && E.canTrain(blocked, null) === 'blocked', 'bloqueio');
ok(E.canTrain({ ...base, screening: { status: 'cleared', date: E.today() } }, { intensity: 'intensa' }) === 'replan', 'ficha anterior ao alerta');
ok(E.canTrain(P, { intensity: 'intensa' }) === 'ok', 'normal');
// Opus, 2ª rodada: ficha de força anterior ao alerta e restauração de backup
const oldPlan = E.cleanPlan(E.buildPlan(E.cleanProfile({ ...base, intensity: 'leve' })));
const cleared = E.cleanProfile({ ...base, intensity: 'leve', screening: { status: 'cleared', date: E.today() } });
ok(E.canTrain(cleared, oldPlan) === 'replan', 'ficha de força leve anterior ao alerta');
ok(E.canTrain(cleared, E.cleanPlan(E.buildPlan(cleared))) === 'ok', 'ficha nova liberada');
const S_ = (status, date) => ({ status, date });
ok(E.strictestScreening(S_('blocked', '2026-12-22'), S_('ok', '2026-11-01')).status === 'blocked', 'backup antigo não desbloqueia');
ok(E.strictestScreening(S_('blocked', '2026-12-22'), S_('ok', '2026-12-22')).status === 'blocked', 'mesmo dia: mais restritiva');
ok(E.strictestScreening(S_('ok', '2026-12-22'), S_('cleared', '2026-12-22')).status === 'cleared', 'liberado vence ok');
ok(E.strictestScreening(null, S_('ok', '2026-01-01')).status === 'ok', 'sem perfil atual');
ok(E.buildPlan(E.cleanProfile({ ...base, equip: 'casa' })).notes.some(t => /barra ou máquinas/.test(t)), 'aviso de força sem barra');
// 6. força
for (const equip of ['completa', 'maquinas', 'halteres', 'casa']) for (const days of [2,3,4,5,6]) for (const split of ['auto','abc']) {
  const plan = E.buildPlan(E.cleanProfile({ ...base, equip, days, split }));
  for (const w of plan.workouts) for (const it of w.items) if (it.repMax <= 6) { const x = X.BY_ID[it.ex]; ok(x.comp && !x.uni && x.pattern !== 'lunge' && (x.eq === 'barra' || x.eq === 'maq'), 'pesado em ' + x.name + ' ' + equip); }
}
const full = E.buildPlan(P);
ok(full.workouts.every(w => w.items.some(i => i.repMax <= 6 && X.BY_ID[i.ex].eq === 'barra')), 'força com barra em cada treino');
// 5. contagem
const one = E.cleanSession({ id: 's1', date: E.today(), planId: 'p', workoutId: 'A', workoutName: 'A', startedAt: 1, endedAt: 2, plannedTotal: 20, goalDays: 3, items: [{ ex: 'supino_barra' in X.BY_ID ? 'supino_barra' : X.LIST[0].id, planned: 3, repMin: 8, repMax: 12, rir: 2, sets: [{ w: 10, r: 8 }, { w: 10, r: 8 }, { w: 10, r: 8 }] }] });
ok(one.plannedTotal === 20 && !E.counts(one), '1 de 8 não conta');
// 7. ciclo novo
const next = E.buildPlan(P, E.today(), full.workouts.flatMap(w => w.items.map(i => i.ex)));
ok(JSON.stringify(next.workouts.map(w => w.items.map(i => i.ex))) !== JSON.stringify(full.workouts.map(w => w.items.map(i => i.ex))), 'ciclo novo muda exercícios');
const item = { ex: X.LIST[0].id, sets: 3, repMin: 8, repMax: 12, rir: 2 };
const hist = Array.from({ length: 6 }, (_, i) => ({ date: E.addDays('2026-10-01', i * 7), repMin: 8, repMax: 12, planned: 3, sets: [{ w: 50, r: 8, rir: 1 }] }));
ok(E.isStalled(item, hist) && !E.isStalled(item, hist, null, '2026-12-01'), 'estagnação zera no ciclo novo');
// 11. cargas existentes
const top = [{ date: E.today(), repMin: 8, repMax: 12, planned: 3, sets: [{ w: 100, r: 12, rir: 2 }, { w: 100, r: 12, rir: 2 }, { w: 100, r: 12, rir: 2 }] }];
ok(E.suggest(item, top, { today: E.today(), step: 1.25 }).weights[0] === 101.25, 'passo 1,25');
const old = [{ date: E.addDays(E.today(), -30), repMin: 8, repMax: 12, planned: 3, sets: [{ w: 35, r: 10, rir: 2 }] }];
ok(E.suggest(item, old, { today: E.today(), step: 5 }).weights[0] % 5 === 0, 'retorno múltiplo do passo');
// 3. repetir gravação não volta à versão antiga; 4. banco indisponível
(async () => {
  let saved = null, failFirst = true;
  const doc = p => ({ get: async () => ({ exists: false, data: () => null, metadata: {} }), set: async v => { if (p.endsWith('/plan') && failFirst) { failFirst = false; await new Promise(r => setTimeout(r, 30)); throw { code: 'invalid_argument' }; } if (p.endsWith('/plan')) saved = v; }, delete: async () => {} });
  const col = () => { const q = { orderBy: () => q, limit: () => q, get: async () => ({ docs: [], metadata: {} }) }; return q; };
  window.claude = { use: async k => k === 'db' ? { doc, collection: col } : { id: async () => 'u9' } };
  require(A + '/store.js'); const S = window.Store;
  await S.init(() => {});
  const a = S.savePlan({ n: 1 }), b = S.savePlan({ n: 2 }); await a; await b; await S.retry();
  ok(saved && saved.n === 2, 'versão mais nova após erro: ' + JSON.stringify(saved));
  window.claude = { use: async () => null };
  await S.init(() => {}).then(() => ok(false, 'nodb deveria falhar'), e => ok(e.message === 'nodb', 'nodb'));
  console.log(n, 'verificações,', fail, 'falhas');
})();
