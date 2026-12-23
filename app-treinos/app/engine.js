/* Regras do app: gerador, progressão, estagnação e semanas. Sem DOM, testável no Node. */
(function (root) {
  'use strict';
  const X = root.Exercises || require('./exercises.js');

  const GOALS = {
    massa: 'Ganhar massa muscular', forca: 'Ganhar força', gordura: 'Perder gordura',
    resistencia: 'Ganhar resistência', manutencao: 'Manter o que tenho', saude: 'Saúde geral'
  };
  const EXPERIENCE = {
    novo: 'Nunca treinei', retorno: 'Estou voltando', m6: 'Treino há 6 a 18 meses', m18: 'Treino há 18 meses a 3 anos', a3: 'Treino há mais de 3 anos'
  };
  const INTENSITY = { leve: 'Leve', moderada: 'Moderada', intensa: 'Intensa' };
  const EQUIPMENT = {
    completa: { label: 'Academia completa', eq: ['maq', 'cabo', 'halter', 'barra', 'peso', 'elas'] },
    maquinas: { label: 'Só máquinas e polias', eq: ['maq', 'cabo', 'peso'] },
    halteres: { label: 'Halteres e elásticos', eq: ['halter', 'peso', 'elas'] },
    casa: { label: 'Em casa, sem pesos', eq: ['peso', 'elas'] }
  };
  const STEPS = { maq: 5, cabo: 2.5, halter: 2, barra: 2.5, elas: 0, peso: 0 };
  const MAJOR = ['peito', 'costas', 'quadriceps', 'posterior', 'gluteo', 'ombro_lat', 'biceps', 'triceps'];
  const VOLUME = { 1: [6, 10], 2: [8, 12], 3: [10, 16], 4: [12, 20] };
  const METHOD_NAMES = { ss: 'Super série', bi: 'Bi set', tri: 'Tri set', drop: 'Drop set', rp: 'Rest-pause' };
  // Únicos exercícios que recebem técnica: estáveis, em máquina, polia ou halter leve.
  const TECH_OK = new Set(['ext', 'curl_lie', 'curl_sit', 'curl_stand', 'pec', 'lat_m', 'lat_cable', 'lat_db', 'curl_db', 'curl_ham', 'curl_scott', 'curl_cable',
    'tri_rope', 'tri_bar', 'tri_over', 'tri_m', 'pulld', 'pulld_n', 'pulld_m', 'pulldown_str', 'row_m']);
  const CYCLE_WEEKS = 6;
  const REPS = {
    massa: { c: [8, 12], i: [10, 15], rc: 120, ri: 75 },
    forca: { main: [3, 6], c: [8, 12], i: [10, 15], rm: 180, rc: 120, ri: 90 },
    gordura: { c: [8, 12], i: [12, 15], rc: 90, ri: 60 },
    resistencia: { c: [15, 20], i: [15, 25], rc: 60, ri: 45 },
    manutencao: { c: [8, 12], i: [10, 15], rc: 90, ri: 60 },
    saude: { c: [8, 12], i: [10, 15], rc: 90, ri: 60 }
  };

  // ---------- datas ----------
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const today = () => ymd(new Date());
  const toDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return ymd(d); };
  const diffDays = (a, b) => Math.round((toDate(a) - toDate(b)) / 86400000);
  const weekKey = s => addDays(s, -((toDate(s).getDay() + 6) % 7));

  // ---------- perfil ----------
  const CLEARANCE_DAYS = 180;
  function clearanceExpired(profile, now = today()) {
    const s = profile && profile.screening;
    return !!s && s.status === 'cleared' && diffDays(now, s.date) > CLEARANCE_DAYS;
  }
  // 'ok' | 'blocked' (alerta sem liberação) | 'expired' (liberação vencida) | 'replan' (ficha anterior ao alerta)
  function canTrain(profile, plan, now = today()) {
    const s = profile && profile.screening;
    if (!s || s.status === 'blocked') return 'blocked';
    if (clearanceExpired(profile, now)) return 'expired';
    if (s.status === 'cleared' && plan && !plan.cleared) return 'replan';
    return 'ok';
  }
  // Restaurar um backup não pode desfazer um alerta: vale a triagem mais nova; no mesmo dia, a mais restritiva.
  function strictestScreening(a, b) {
    if (!a) return b;
    if (!b) return a;
    if (a.date !== b.date) return a.date > b.date ? a : b;
    const weight = { ok: 0, cleared: 1, blocked: 2 };
    return weight[a.status] >= weight[b.status] ? a : b;
  }
  function effective(profile) {
    const level = ({ m6: 2, m18: 3, a3: 4 })[profile.exp] || 1;
    const cleared = !!profile.screening && profile.screening.status !== 'ok';
    const intensity = cleared ? 'leve' : profile.intensity;
    return {
      level, cleared, intensity,
      superset: level >= 2 && intensity !== 'leve' && !!profile.superset,
      pyramid: level >= 2 && intensity === 'intensa',
      methods: level >= 3 && !cleared && intensity !== 'leve' && profile.methods !== false
    };
  }
  function rirFor(eff, ex) {
    let r = eff.level === 1 ? ({ leve: 3, moderada: 3, intensa: 2 })[eff.intensity]
      : ({ leve: 3, moderada: 2, intensa: 1 })[eff.intensity];
    if (eff.cleared) r = Math.max(r, 3);
    if (ex.comp && (ex.eq === 'barra' || ex.eq === 'halter')) r = Math.max(r, 2);
    return r;
  }

  // ---------- modelos de treino ----------
  const S = (pats, pr) => ({ pats: pats.split(' '), pr });
  const T = {
    fullA: { name: 'Corpo inteiro A', slots: [S('squat', 1), S('push_h', 1), S('pull_v', 1), S('knee_flex', 2), S('lat_raise', 2), S('core_anti', 3), S('tri_ext', 3), S('calf', 3)] },
    fullB: { name: 'Corpo inteiro B', slots: [S('hinge hip_ext', 1), S('push_v push_i', 1), S('pull_h', 1), S('knee_ext lunge squat', 2), S('fly push_i', 2), S('curl', 3), S('core_flex', 3), S('rear_delt', 3)] },
    fullBshort: { name: 'Corpo inteiro B', slots: [S('hinge hip_ext', 1), S('push_i push_v', 1), S('pull_h', 1), S('lunge knee_ext squat', 2), S('knee_flex', 2), S('lat_raise', 2), S('curl', 3), S('core_flex', 3), S('calf', 3)] },
    fullC: { name: 'Corpo inteiro C', slots: [S('lunge squat', 1), S('push_i push_h', 1), S('pull_v pull_h', 1), S('hip_ext hinge', 2), S('knee_flex', 2), S('lat_raise', 3), S('curl', 3), S('tri_ext', 3), S('calf', 3)] },
    upA: { name: 'Superior A', slots: [S('push_h', 1), S('pull_h', 1), S('push_v', 2), S('pull_v', 1), S('lat_raise', 2), S('curl', 2), S('tri_ext', 2), S('core_anti', 3)] },
    upB: { name: 'Superior B', slots: [S('push_i push_h', 1), S('pull_v', 1), S('fly', 2), S('pull_h', 1), S('rear_delt', 2), S('lat_raise', 3), S('tri_ext', 2), S('curl', 2)] },
    loA: { name: 'Inferior A', slots: [S('squat', 1), S('knee_flex', 1), S('lunge knee_ext', 2), S('hip_ext', 2), S('calf', 2), S('core_anti', 3)] },
    loB: { name: 'Inferior B', slots: [S('hinge hip_ext', 1), S('squat lunge', 1), S('knee_ext', 2), S('knee_flex', 2), S('abduction', 3), S('calf', 2), S('core_flex', 3)] },
    push: { name: 'Peito, ombros e tríceps', slots: [S('push_h', 1), S('push_i', 1), S('push_v', 1), S('lat_raise', 2), S('fly', 3), S('tri_ext', 2), S('tri_ext', 3)] },
    pull: { name: 'Costas e bíceps', slots: [S('pull_v', 1), S('pull_h', 1), S('pull_h pull_v', 2), S('rear_delt', 2), S('curl', 2), S('curl', 3), S('core_flex', 3)] },
    legs: { name: 'Pernas e abdômen', slots: [S('squat', 1), S('hinge', 1), S('knee_flex', 2), S('knee_ext', 2), S('hip_ext lunge', 2), S('calf', 2), S('core_anti', 3)] }
  };

  function chooseSplit(profile, level) {
    const d = profile.days;
    if (profile.split === 'abc' && d >= 3) return { label: 'ABC por músculo', list: ['push', 'pull', 'legs'] };
    if (d <= 2) return { label: 'Corpo inteiro A/B', list: ['fullA', 'fullBshort'] };
    if (d === 3) return level === 1
      ? { label: 'Corpo inteiro A/B alternado', list: ['fullA', 'fullBshort'] }
      : { label: 'Corpo inteiro A/B/C', list: ['fullA', 'fullB', 'fullC'] };
    if (d === 4 || level === 1) return { label: 'Superior e inferior', list: ['upA', 'loA', 'upB', 'loB'] };
    return { label: 'Empurrar, puxar e pernas', list: ['push', 'pull', 'legs'] };
  }

  // ---------- escolha de exercícios ----------
  const PENALTY = { pullup: 4, deadlift: 3, pullup_as: 2, bulgarian: 2, pike: 2, leg_raise: 1, back_ext: 1, slide_curl: 1, back_sq: 1, dip_bench: 2, pulldown_str: 1, curl_stand: 1, kickback: 1, pull_thru: 2.5, pallof: 3.5, hip_db: 1 };
  const RANK = {
    1: { maq: 0, cabo: 1, halter: 2, peso: 3, barra: 4, elas: 5 },
    2: { halter: 0, barra: 0, maq: 1, cabo: 1, peso: 3, elas: 6 }
  };
  RANK[3] = RANK[4] = RANK[2];
  function allowed(ex, profile, level) {
    return EQUIPMENT[profile.equip].eq.includes(ex.eq) && ex.lv <= level &&
      !ex.joints.some(j => (profile.spare || []).includes(j)) && !(profile.avoid || []).includes(ex.id);
  }
  const STRENGTH_RANK = { barra: 0, maq: 1, cabo: 2, halter: 3, peso: 4, elas: 6 };
  function candidates(pats, profile, level, opts = {}) {
    const rank = opts.strength ? STRENGTH_RANK : RANK[level];
    const score = c => rank[c.ex.eq] + (PENALTY[c.ex.id] || 0) + ((opts.rotate || []).includes(c.ex.id) ? 20 : (opts.keep || []).includes(c.ex.id) && (!opts.strength || heavyOk(c.ex)) ? -10 : 0);
    return X.LIST.map((ex, i) => ({ ex, i, p: pats.indexOf(ex.pattern) }))
      .filter(c => c.p >= 0 && allowed(c.ex, profile, level))
      .sort((a, b) => a.p - b.p || score(a) - score(b) || a.i - b.i);
  }
  const wantsStrength = (profile, eff) => eff.level >= 2 && !eff.cleared && (profile.goal1 === 'forca' || profile.goal2 === 'forca');
  // Séries pesadas só em exercício estável, com os dois lados juntos.
  const heavyOk = ex => ex.comp && !ex.uni && ex.pattern !== 'lunge' && (ex.eq === 'barra' || ex.eq === 'maq');

  function scheme(profile, eff, ex, priority) {
    let g1 = profile.goal1, g2 = profile.goal2 || '';
    if (eff.level === 1 || eff.cleared) { if (g1 === 'forca') g1 = 'saude'; if (g2 === 'forca') g2 = ''; }
    let comp = g1, iso = g2 || g1;
    if (g2 === 'forca') comp = 'forca';
    if (iso === 'forca') iso = g1 !== 'forca' ? g1 : 'massa';
    if (ex.timed) return { repMin: 20, repMax: 40, rest: 60, main: false };
    if (ex.comp) {
      const R = REPS[comp];
      const main = comp === 'forca' && priority === 1 && heavyOk(ex);
      return main ? { repMin: R.main[0], repMax: R.main[1], rest: R.rm, main: true }
        : { repMin: R.c[0], repMax: R.c[1], rest: R.rc, main: false };
    }
    const R = REPS[iso];
    return { repMin: R.i[0], repMax: R.i[1], rest: R.ri, main: false };
  }

  function makeItem(profile, eff, ex, priority) {
    const s = scheme(profile, eff, ex, priority);
    return { ex: ex.id, pr: priority, sets: eff.intensity === 'leve' ? 2 : 3, repMin: s.repMin, repMax: s.repMax, rest: s.rest, rir: rirFor(eff, ex), ss: null, pyramid: false, method: null };
  }

  // ---------- tempo ----------
  function execSeconds(item) {
    const ex = X.BY_ID[item.ex];
    const base = ex.timed ? item.repMax : item.repMax >= 18 ? 70 : item.repMax >= 15 ? 55 : 40;
    return ex.uni ? base * 2 : base;
  }
  function seconds(items) {
    let total = 300;
    const done = new Set();
    items.forEach(it => {
      if (done.has(it)) return;
      const group = it.ss ? items.filter(o => o.ss === it.ss) : [it];
      group.forEach(o => done.add(o));
      if (it.method) total += 60;
      if (group.length > 1) {
        const n = Math.max(...group.map(o => o.sets));
        total += group.reduce((t, o) => t + o.sets * execSeconds(o), 0) + (n - 1) * Math.max(...group.map(o => o.rest)) + 45 * group.length;
      } else total += it.sets * execSeconds(it) + (it.sets - 1) * it.rest + 75;
    });
    return total;
  }
  const estimateMinutes = w => Math.round(seconds(w.items) / 60);

  // ---------- volume ----------
  function weeklyVolume(plan) {
    const out = {};
    const factor = plan.days / plan.workouts.length; // média da rotação
    plan.workouts.forEach(w => w.items.forEach(it => {
      const ex = X.BY_ID[it.ex];
      if (!ex) return;
      out[ex.m] = (out[ex.m] || 0) + it.sets * factor;
      ex.sec.forEach(m => { out[m] = (out[m] || 0) + it.sets * factor * 0.5; });
    }));
    return out;
  }
  function targets(profile, eff, adjust) {
    const t = {};
    MAJOR.forEach(m => {
      const pri = (profile.priority || []).includes(m);
      // No nível 4, o volume alto vale só para os músculos prioritários.
      let [lo, hi] = profile.goal1 === 'manutencao' ? [4, 8] : VOLUME[eff.level === 4 && !pri ? 2 : eff.level];
      let aim = eff.intensity === 'leve' ? lo : eff.intensity === 'moderada' ? (lo + hi) / 2 : hi;
      if (profile.deficit) aim = Math.min(aim, (lo + hi) / 2);
      if (pri && eff.level < 4) { lo += 2; hi += 2; aim += 2; }
      const a = adjust && adjust[m];
      if (a) { aim = a.aim; if (a.cap) hi = Math.min(hi, aim + 0.5); lo = Math.min(lo, aim); }
      t[m] = { lo, hi, aim };
    });
    return t;
  }
  function volumeReport(plan, profile) {
    const v = weeklyVolume(plan), t = targets(profile, effective(profile));
    return MAJOR.map(m => {
      const sets = Math.round((v[m] || 0) * 2) / 2;
      return { m, sets, lo: t[m].lo, hi: t[m].hi, status: sets < t[m].lo ? 'abaixo' : sets > t[m].hi ? 'acima' : 'ok' };
    });
  }

  const PAIRS = [['push_h', 'pull_h'], ['push_i', 'pull_v'], ['curl', 'tri_ext'], ['knee_ext', 'knee_flex']];
  function pairUp(items) {
    let g = 0;
    PAIRS.forEach(([a, b]) => {
      const ok = (it, p) => !it.ss && X.BY_ID[it.ex].pattern === p && X.BY_ID[it.ex].eq !== 'barra' && it.repMax > 6;
      const first = items.find(it => ok(it, a));
      const second = items.find(it => ok(it, b));
      if (!first || !second) return;
      const id = 'ss' + (++g);
      first.ss = second.ss = id;
      first.sets = second.sets = Math.min(first.sets, second.sets);
      items.splice(items.indexOf(second), 1);
      items.splice(items.indexOf(first) + 1, 0, second);
    });
  }
  function unpairOrphans(items) {
    items.forEach(it => { if (it.ss && items.filter(o => o.ss === it.ss).length < (it.ss.startsWith('tri') ? 3 : 2)) it.ss = null; });
  }

  // Corta primeiro séries (até 2), depois exercícios de menor prioridade.
  function fitTime(items, budget, protectedMuscles) {
    const isProt = it => protectedMuscles.includes(X.BY_ID[it.ex].m);
    const byCut = () => items.map((it, i) => ({ it, i })).sort((a, b) => (isProt(a.it) - isProt(b.it)) || b.it.pr - a.it.pr || b.i - a.i).map(o => o.it);
    let guard = 0;
    while (seconds(items) > budget && guard++ < 80) {
      const trim = byCut().find(it => it.sets > 2 && (it.pr > 1 || items.every(o => o.pr === 1 || o.sets <= 2)));
      if (trim) {
        trim.sets--;
        items.filter(o => trim.ss && o.ss === trim.ss).forEach(o => { o.sets = trim.sets; });
        continue;
      }
      const drop = byCut().find(it => it.pr > 1 && !isProt(it)) || byCut().find(it => it.pr > 1);
      if (drop) { items.splice(items.indexOf(drop), 1); unpairOrphans(items); continue; }
      // Só restam os principais: reduz para 1 série antes de desistir de um padrão.
      const one = byCut().find(it => it.sets > 1);
      if (one && items.length <= 3) { one.sets--; continue; }
      if (items.length > 3) { items.splice(items.indexOf(byCut()[0]), 1); unpairOrphans(items); continue; }
      break;
    }
  }

  function balance(plan, profile, eff, adjust) {
    const t = targets(profile, eff, adjust), budget = profile.minutes * 60;
    const max = it => eff.level === 4 && (profile.priority || []).includes(X.BY_ID[it.ex].m) ? 5 : 4;
    for (let round = 0; round < 200; round++) {
      const v = weeklyVolume(plan);
      let changed = false;
      const over = MAJOR.filter(m => (v[m] || 0) > t[m].hi).sort((a, b) => (v[b] - t[b].hi) - (v[a] - t[a].hi));
      for (const m of over) {
        const all = plan.workouts.flatMap(w => w.items.map(it => ({ w, it }))).filter(o => X.BY_ID[o.it.ex].m === m);
        const trim = all.filter(o => o.it.sets > 2).sort((a, b) => b.it.pr - a.it.pr || b.it.sets - a.it.sets)[0];
        if (trim) {
          trim.it.sets--;
          trim.w.items.filter(o => trim.it.ss && o.ss === trim.it.ss).forEach(o => { o.sets = trim.it.sets; });
          changed = true; break;
        }
        const drop = all.find(o => o.it.pr === 3 && o.w.items.length > 3);
        if (drop) { drop.w.items.splice(drop.w.items.indexOf(drop.it), 1); unpairOrphans(drop.w.items); changed = true; break; }
      }
      if (changed) continue;
      const under = MAJOR.filter(m => (v[m] || 0) < t[m].aim).sort((a, b) => (t[b].aim - (v[b] || 0)) - (t[a].aim - (v[a] || 0)));
      for (const m of under) {
        // Exercícios principais recebem séries primeiro; isoladores não passam dos principais por mais de 1.
        const all = plan.workouts.flatMap(w => w.items.map(it => ({ w, it }))).filter(o => X.BY_ID[o.it.ex].m === m && o.it.sets < max(o.it))
          .sort((a, b) => a.it.pr - b.it.pr || a.it.sets - b.it.sets);
        for (const o of all) {
          const mates = o.it.ss ? o.w.items.filter(i => i.ss === o.it.ss) : [o.it];
          if (mates.some(i => i.sets >= max(i))) continue;
          const mains = o.w.items.filter(i => i.pr === 1);
          if (o.it.pr > 1 && mains.length && o.it.sets >= Math.max(...mains.map(i => i.sets)) + 1) continue;
          mates.forEach(i => i.sets++);
          const after = weeklyVolume(plan);
          const tooMuch = mates.some(i => [X.BY_ID[i.ex].m].concat(X.BY_ID[i.ex].sec).some(s => t[s] && after[s] > t[s].hi));
          if (seconds(o.w.items) > budget || tooMuch) { mates.forEach(i => i.sets--); continue; }
          changed = true; break;
        }
        if (changed) break;
      }
      if (!changed) break;
    }
  }

  // Se sobrou tempo, nenhum exercício principal fica com menos de 3 séries.
  function restoreMains(plan, profile, eff, adjust) {
    const t = targets(profile, eff, adjust), budget = profile.minutes * 60;
    plan.workouts.forEach(w => w.items.filter(i => i.pr === 1).forEach(item => {
      if (item.sets >= 3) return;
      const mates = item.ss ? w.items.filter(i => i.ss === item.ss) : [item];
      if (mates.some(i => { const a = adjust && adjust[X.BY_ID[i.ex].m]; return a && a.cap; })) return; // não desfaz um corte
      mates.forEach(i => i.sets++);
      const after = weeklyVolume(plan);
      const tooMuch = mates.some(i => [X.BY_ID[i.ex].m].concat(X.BY_ID[i.ex].sec).some(m => t[m] && after[m] > t[m].hi + 1.5));
      if (seconds(w.items) > budget || tooMuch) mates.forEach(i => i.sets--);
    }));
  }

  // ---------- técnicas ----------
  const groupType = id => id ? id.replace(/\d+$/, '') : '';
  const muscle = it => X.BY_ID[it.ex].m;
  const techOk = it => TECH_OK.has(it.ex) && it.repMax > 6 && !it.pyramid;
  // Do segundo exercício em diante, só isolador em máquina, polia ou halter.
  const isolator = ex => !ex.comp && !ex.timed && ['maq', 'cabo', 'halter'].includes(ex.eq);
  const partnerOk = it => isolator(X.BY_ID[it.ex]) && it.repMax > 6 && !it.pyramid;
  // Vale também para ficha importada ou exercício trocado.
  function groupOk(members, type) {
    return members.length === (type === 'tri' ? 3 : 2) && members.every(i => { const x = X.BY_ID[i.ex]; return i.repMax > 6 && !i.pyramid && !x.timed && x.eq !== 'barra' && x.m === muscle(members[0]); })
      && members.slice(1).every(partnerOk);
  }
  // Quantas vezes por ficha um músculo recebe técnica.
  const techUses = (plan, m) => plan.workouts.reduce((t, w) => t + w.items.filter(i => i.method && muscle(i) === m).length
    + new Set(w.items.filter(i => ['bi', 'tri'].includes(groupType(i.ss)) && muscle(i) === m).map(i => i.ss)).size, 0);
  const perWorkout = (profile, eff) => !profile.deficit && eff.intensity === 'intensa' ? 2 : 1;
  function addMethods(plan, profile, eff) {
    const types = eff.level >= 4 ? ['tri', 'drop', 'rp', 'bi'] : ['drop', 'bi', 'rp'];
    const weekly = {}, factor = plan.days / plan.workouts.length;
    const free = m => (weekly[m] || 0) + factor <= 2 + 1e-9; // no máximo 2 vezes por semana em cada músculo
    let n = 0;
    plan.workouts.forEach((w, wi) => {
      const solo = it => !it.ss && !it.method;
      const apply = type => {
        if (type === 'drop' || type === 'rp') {
          const it = w.items.filter(i => solo(i) && techOk(i) && free(muscle(i))).pop();
          if (!it) return null;
          it.method = type;
          if (estimateMinutes(w) > profile.minutes + 1) { it.method = null; return null; } // não cabe no tempo
          return muscle(it);
        }
        const size = type === 'tri' ? 3 : 2;
        for (const base of w.items) {
          const ex = X.BY_ID[base.ex], m = ex.m;
          if (!solo(base) || base.pyramid || base.repMax <= 6 || base.sets < 2 || ex.timed || ex.eq === 'barra' || !free(m)) continue;
          const group = [base].concat(w.items.filter(o => o !== base && solo(o) && partnerOk(o) && muscle(o) === m)).slice(0, size);
          if (group.length < 2) continue;
          const old = group.map(i => i.sets), extras = [];
          while (group.length < size) {
            const found = X.LIST.find(e => e.m === m && isolator(e) && allowed(e, profile, eff.level) && !w.items.some(i => i.ex === e.id));
            if (!found) break;
            const extra = makeItem(profile, eff, found, 3);
            w.items.push(extra); group.push(extra); extras.push(extra);
          }
          const undo = () => { extras.forEach(i => w.items.splice(w.items.indexOf(i), 1)); group.slice(0, old.length).forEach((i, k) => { i.ss = null; i.sets = old[k]; }); };
          if (group.length < size) { undo(); continue; }
          // Com exercício a mais, o tri set reparte as séries que já existiam para não inflar o volume.
          const id = type + (++n), sets = extras.length ? Math.max(2, Math.floor(old.reduce((t, v) => t + v, 0) / size)) : Math.min(...old);
          group.forEach(i => { i.ss = id; i.sets = sets; });
          const t = targets(profile, eff)[m];
          if (extras.length && (seconds(w.items) > profile.minutes * 60 + 60 || (t && weeklyVolume(plan)[m] > t.hi + 1))) { undo(); continue; }
          group.slice(1).forEach((o, k) => { w.items.splice(w.items.indexOf(o), 1); w.items.splice(w.items.indexOf(base) + 1 + k, 0, o); });
          return m;
        }
        return null;
      };
      let count = 0;
      for (let k = 0; k < types.length && count < perWorkout(profile, eff); k++) {
        const m = apply(types[(wi + k) % types.length]);
        if (m) { weekly[m] = (weekly[m] || 0) + factor; count++; }
      }
    });
  }

  // ---------- ciclo ----------
  // A semana do ciclo só avança em semanas com treino: uma pausa não pula etapas.
  function cycleInfo(plan, sessions, now = today()) {
    const c = plan.cycle || { n: 1, start: plan.createdAt }, cur = weekKey(now);
    const weeks = new Set(sessions.filter(s => s.planId === plan.id && s.date >= c.start && weekKey(s.date) < cur).map(s => weekKey(s.date)));
    const week = weeks.size + 1;
    return { n: c.n, week: Math.min(week, CYCLE_WEEKS), total: CYCLE_WEEKS, done: week > CYCLE_WEEKS, start: c.start };
  }
  function waveRir(rir, ex, week, plan) {
    if (plan.level < 2 || plan.cleared || plan.intensity === 'leve') return rir;
    if (week === 1) return Math.min(4, rir + 1);
    if (week === 5) return Math.min(rir, Math.max(ex.comp && (ex.eq === 'barra' || ex.eq === 'halter') ? 2 : 1, rir - 1));
    return rir;
  }
  const inOrder = sessions => sessions.slice().sort((a, b) => a.date.localeCompare(b.date) || a.startedAt - b.startedAt);
  // Só o ciclo atual conta para avaliar estagnação.
  const stallSince = plan => plan.cycle && plan.cycle.start > plan.createdAt ? plan.cycle.start : plan.createdAt;
  function fatigued(sessions) {
    const last = inOrder(sessions).slice(-3);
    return last.filter(s => s.feel === 'pesado').length >= 2 || (last.length === 3 && last.every(s => s.badDay));
  }
  function cycleSummary(plan, sessions) {
    const c = plan.cycle || { start: plan.createdAt };
    const mine = inOrder(sessions.filter(s => s.planId === plan.id && s.date >= c.start));
    const loads = {};
    mine.forEach(s => s.items.forEach(i => {
      if (!i.sets.length || s.deload || i.pain) return;
      const w = referenceWeight(i.sets, i.repMin);
      if (w > 0) (loads[i.ex] = loads[i.ex] || []).push(w);
    }));
    const gains = Object.keys(loads).map(ex => ({ ex, from: loads[ex][0], to: loads[ex][loads[ex].length - 1] })).filter(g => g.to > g.from)
      .sort((a, b) => (b.to - b.from) / b.from - (a.to - a.from) / a.from);
    return { sessions: mine.length, gains };
  }

  // Itens de um treino para hoje: semana leve, esforço da semana e técnicas liberadas.
  function sessionPlan({ plan, index, sessions, profile, now = today() }) {
    const w = plan.workouts[index], deload = isDeload(plan, now), info = cycleInfo(plan, sessions, now), eff = effective(profile);
    const on = !deload && info.week >= 2 && info.week <= 5;
    const ready = id => { const h = exposures(id, sessions); return h.length >= 3 && !h.slice(-3).some(x => x.pain); };
    const why = ids => !eff.methods || deload ? 'off' : !on ? 'week' : ids.every(ready) ? '' : 'history';
    return w.items.map((item, pos) => {
      const s = sessionItem(item, deload);
      if (s.method && !techOk(s)) s.method = null;
      if (s.method) {
        const hold = why([s.ex]);
        if (hold) { s.held = s.method; s.hold = hold; s.method = null; }
      }
      const type = groupType(s.ss);
      if (type === 'bi' || type === 'tri') {
        const members = w.items.filter(o => o.ss === item.ss);
        const hold = groupOk(members, type) ? why(members.map(o => o.ex)) : 'off';
        if (hold) { s.held = type; s.hold = hold; s.ss = null; }
      }
      if (!deload) s.rir = waveRir(s.rir, X.BY_ID[s.ex], info.week, plan);
      s.arr = groupType(s.ss) || (s.pyramid ? 'pir' : ''); s.pos = pos;
      return s;
    });
  }
  const maxStages = (method, level) => method === 'rp' || level >= 4 ? 2 : method === 'drop' ? 1 : 0;
  function pendingStage(item, level) {
    if (!item.method || item.techDone || item.pain || item.skipped || item.sets.length < item.planned || !item.sets.length) return false;
    if (item.sets.slice(0, -1).some(s => s.stages)) return false; // uma vez por exercício
    const last = item.sets[item.sets.length - 1], done = (last.stages || []).length;
    if (!done && last.rir === 0) return false; // já chegou ao limite na série principal
    return done < maxStages(item.method, level);
  }
  // Carga da etapa extra: no drop set, cerca de 22% a menos; no rest-pause, a mesma.
  function stageLoad(method, w, step) {
    if (method !== 'drop') return w;
    const v = step > 0 ? w - Math.max(1, Math.round(w * 0.22 / step)) * step : w * 0.78;
    return w > 0 && v > 0 ? round2(v) : null; // null: não há carga menor neste equipamento
  }

  // ---------- o que o histórico ensina ao gerador ----------
  function learn(prev, sessions, profile, now = today()) {
    const out = { avoid: [], swap: [], keep: [], volume: {}, notes: [] };
    if (!prev) return out;
    const all = inOrder(sessions), items = new Map();
    const hurts = ex => exposures(ex, sessions).slice(-3).some(x => x.pain);
    prev.workouts.forEach(w => w.items.forEach(i => { if (!items.has(i.ex)) items.set(i.ex, i); }));
    items.forEach((item, ex) => {
      const h = exposures(ex, sessions);
      if (hurts(ex)) return null; // já tratado abaixo
      const seen = all.filter(s => (s.swapped || []).includes(ex) || s.items.some(i => i.ex === ex)).slice(-3);
      const missed = seen.filter(s => (s.swapped || []).includes(ex) || s.items.some(i => i.ex === ex && i.skipped && !i.sets.length && !i.pain)).length;
      if (missed >= 2) return out.swap.push({ ex, why: 'skipped' });
      if (isStalled(item, h, prev.ack && prev.ack[ex], stallSince(prev), prev.level)) return out.swap.push({ ex, why: 'stalled' });
      const usable = h.filter(x => !x.deload && x.sets.length).slice(-2);
      if (usable.length < 2) return null;
      const load = x => referenceWeight(x.sets, x.repMin), reps = x => x.sets.reduce((t, st) => t + st.r, 0);
      if (load(usable[1]) > load(usable[0]) || (load(usable[1]) === load(usable[0]) && reps(usable[1]) > reps(usable[0]))) out.keep.push(ex);
      return null;
    });
    out.swap = out.swap.slice(0, Math.floor(items.size / 2)); // nunca troca mais da metade de uma vez
    new Set(all.flatMap(s => s.items.filter(i => i.pain).map(i => i.ex))).forEach(ex => { if (hurts(ex)) out.avoid.push({ ex, why: 'pain', inPrev: items.has(ex) }); });

    const mine = all.filter(s => s.planId === prev.id);
    const weeks = new Set(mine.map(s => weekKey(s.date)));
    if (mine.length >= 3 && weeks.size >= 2) {
      const before = weeklyVolume(prev), heavy = mine.slice(-3).filter(s => s.feel === 'pesado').length >= 2, tired = fatigued(mine);
      MAJOR.forEach(m => {
        let n = 0, sum = 0, hurt = false, seenIn = 0;
        mine.forEach(s => {
          let here = false;
          s.items.forEach(i => {
            if (X.BY_ID[i.ex].m !== m) return;
            if (i.pain) hurt = true;
            if (X.BY_ID[i.ex].timed) return;
            i.sets.forEach(st => { if (st.rir !== null) { n++; sum += st.rir - i.rir; here = true; } });
          });
          if (here) seenIn++;
        });
        if (seenIn < 3 || !before[m]) return;
        const diff = sum / n, stuck = out.swap.some(x => x.why === 'stalled' && X.BY_ID[x.ex].m === m);
        let delta = 0;
        if (diff <= -1 && n >= 6 && heavy) delta = -2;
        else if (stuck && diff >= -0.5 && diff <= 1 && !profile.deficit && !tired && !hurt) delta = 1;
        const limit = Math.max(1, Math.round(before[m] * 0.2));
        delta = Math.max(-limit, Math.min(limit, delta));
        if (delta) out.volume[m] = { aim: before[m] + delta, cap: delta < 0, delta };
      });
    }
    const full = Math.min(6, Math.floor(diffDays(now, prev.createdAt) / 7));
    if (full >= 2) {
      const from = addDays(now, -full * 7), done = mine.filter(s => s.date >= from).length;
      if (done < 0.7 * prev.days * full) out.notes.push('Nas últimas ' + full + ' semanas você fez em média ' + String(Math.round(done / full * 10) / 10).replace('.', ',') + ' treinos, e a ficha anterior tinha ' + prev.days + '. Se a rotina apertou, escolha menos dias.');
    }
    const times = mine.map(s => s.durationMin).filter(v => v > 0).sort((a, b) => a - b);
    const median = times.length >= 3 ? times[Math.floor(times.length / 2)] : 0;
    const cut = mine.slice(-6).filter(s => s.partial).length;
    if (median > prev.minutes + 10) out.notes.push('Seus treinos vinham levando cerca de ' + median + ' min, acima dos ' + prev.minutes + ' planejados. Vale reduzir o tempo da ficha.');
    else if (cut >= 3) out.notes.push(cut + ' dos últimos treinos ficaram incompletos. Vale reduzir o tempo da ficha.');
    return out;
  }

  function buildPlan(profile, now = today(), rotate = [], history = null) {
    const eff = effective(profile);
    const prev = history && history.plan;
    const learned = learn(prev, history ? history.sessions : [], profile, now);
    const hurt = learned.avoid.map(a => a.ex);
    const who = hurt.length ? Object.assign({}, profile, { avoid: (profile.avoid || []).concat(hurt) }) : profile;
    const out = rotate.concat(learned.swap.map(a => a.ex));
    const keep = prev ? prev.workouts.flatMap(w => w.items.map(i => i.ex)).filter(id => !out.includes(id)) : [];
    const split = chooseSplit(who, eff.level);
    const notes = [], used = new Set();
    const workouts = split.list.map((key, wi) => {
      const items = [], here = new Set();
      T[key].slots.forEach(slot => {
        const strength = slot.pr === 1 && wantsStrength(who, eff);
        const c = candidates(slot.pats, who, eff.level, { strength, rotate: out, keep }).filter(o => !here.has(o.ex.id));
        if (!c.length) {
          if (slot.pr === 1) notes.push('Sem exercício disponível para ' + PATTERN_NAMES[slot.pats[0]] + ' com o seu equipamento e restrições.');
          return;
        }
        const ex = (c.find(o => !used.has(o.ex.id)) || c[0]).ex;
        here.add(ex.id); used.add(ex.id);
        items.push(makeItem(who, eff, ex, (who.priority || []).includes(ex.m) ? 1 : slot.pr));
      });
      if (eff.superset) pairUp(items);
      fitTime(items, who.minutes * 60, who.priority || []);
      return { id: String.fromCharCode(65 + wi), name: T[key].name, items };
    });
    const plan = {
      v: 1, id: 'p' + Date.now().toString(36), createdAt: now, split: split.label,
      days: who.days, minutes: who.minutes, cardio: who.cardio,
      level: eff.level, intensity: eff.intensity, cleared: eff.cleared, goal1: who.goal1, goal2: who.goal2 || '',
      workouts, notes, changes: [], deloadUntil: null, ack: {},
      cycle: { n: prev ? cycleInfo(prev, history.sessions, now).n + (history.sessions.some(s => s.planId === prev.id) ? 1 : 0) : 1, start: now }
    };
    balance(plan, who, eff, learned.volume);
    if (eff.intensity !== 'leve') restoreMains(plan, who, eff, learned.volume);
    if (eff.pyramid) plan.workouts.forEach(w => {
      const it = w.items.find(i => { const e = X.BY_ID[i.ex]; return e.comp && !i.ss && i.sets >= 3 && i.repMax <= 15 && e.eq !== 'peso' && e.eq !== 'elas'; });
      if (it) it.pyramid = true;
    });
    if (eff.methods) addMethods(plan, who, eff);
    addNotes(plan, who, eff);
    if (prev) describeChanges(plan, prev, learned);
    return plan;
  }
  function describeChanges(plan, prev, learned) {
    const now = new Set(plan.workouts.flatMap(w => w.items.map(i => i.ex))), c = plan.changes, name = id => X.BY_ID[id].name;
    learned.avoid.forEach(a => c.push((a.inPrev ? 'Saiu ' + name(a.ex) + ': teve dor.' : 'Segue de fora ' + name(a.ex) + ', por dor anterior.')));
    learned.swap.filter(a => !now.has(a.ex)).forEach(a => c.push('Saiu ' + name(a.ex) + (a.why === 'stalled' ? ': parou de evoluir.' : ': foi pulado ou trocado duas vezes.')));
    const was = weeklyVolume(prev), is = weeklyVolume(plan), txt = v => String(Math.round(v * 2) / 2).replace('.', ',');
    Object.keys(learned.volume).forEach(m => {
      const d = learned.volume[m].delta, before = was[m] || 0, after = is[m] || 0;
      if (d > 0 ? after <= before : after >= before) return; // só anuncia o que aconteceu
      c.push(X.MUSCLES[m] + ': de ' + txt(before) + ' para ' + txt(after) + ' séries por semana, porque ' + (d > 0 ? 'travou com o esforço no alvo.' : 'o esforço passou do alvo.'));
    });
    const kept = learned.keep.filter(id => now.has(id)).length;
    if (kept) c.push(kept === 1 ? 'Mantido 1 exercício em que você vem evoluindo.' : 'Mantidos ' + kept + ' exercícios em que você vem evoluindo.');
    plan.notes.push(...learned.notes);
  }

  const PATTERN_NAMES = {
    squat: 'agachar', lunge: 'avanço', hinge: 'quadril para trás', hip_ext: 'extensão de quadril', knee_flex: 'flexão de joelho',
    knee_ext: 'extensão de joelho', push_h: 'empurrar na horizontal', push_i: 'empurrar inclinado', push_v: 'empurrar para cima',
    pull_h: 'remar', pull_v: 'puxar de cima', fly: 'crucifixo', lat_raise: 'elevação lateral', rear_delt: 'ombro posterior',
    curl: 'bíceps', tri_ext: 'tríceps', calf: 'panturrilha', core_flex: 'abdominal', core_anti: 'estabilidade do tronco',
    abduction: 'abdução', adduction: 'adução'
  };

  function lowNote(days, minutes, names) {
    const start = 'Com ' + days + ' dias de ' + minutes + ' min, ';
    const list = names.length > 1 ? names.slice(0, -1).join(', ') + ' e ' + names[names.length - 1] : names[0];
    return (names.length === 1 ? start + 'este músculo recebe menos séries que o ideal para o seu nível: ' + list + '.'
      : names.length < 5 ? start + 'estes músculos recebem menos séries que o ideal para o seu nível: ' + list + '.'
        : start + 'a ficha cobre o básico: ' + names.length + ' músculos ficam com menos séries que o ideal.') + ' Para mudar, aumente os dias ou os minutos.';
  }

  function addNotes(plan, profile, eff) {
    const n = plan.notes;
    if (eff.methods) n.push('Bi set, tri set, drop set e rest-pause entram da semana 2 à 5 do ciclo, em exercícios com pelo menos 3 treinos sem dor.');
    if (eff.level === 4 && !eff.cleared && !(profile.priority || []).length) n.push('No nível 4, escolha até 2 músculos prioritários para receberem de 12 a 20 séries.');
    if (eff.level === 4 && profile.days < 4) n.push('No nível 4, 4 dias ou mais por semana aproveitam melhor o volume.');
    if (eff.cleared) n.push('Como houve um alerta na triagem, a ficha fica em intensidade leve, parando quando ainda daria para fazer pelo menos mais 3 repetições, e sem métodos avançados.');
    if (eff.level === 1 && (profile.goal1 === 'forca' || profile.goal2 === 'forca')) n.push('Séries pesadas de 3 a 6 repetições entram no nível 2. Antes disso, o foco é aprender os movimentos.');
    if (wantsStrength(profile, eff) && !plan.workouts.some(w => w.items.some(i => i.repMax <= 6))) n.push('Séries pesadas de 3 a 6 repetições pedem barra ou máquinas. Com o equipamento escolhido, os exercícios principais ficam de 8 a 12.');
    if (eff.level === 1 && profile.days >= 5) n.push('Para quem está começando ou voltando, 3 ou 4 dias costumam bastar. Com ' + profile.days + ' dias, respeite ao menos um dia de descanso.');
    if (profile.equip === 'casa') n.push('Sem pesos, as puxadas dependem de um elástico bem preso, e a progressão de carga é limitada.');
    const low = volumeReport(plan, profile).filter(r => r.status === 'abaixo');
    if (low.length) n.push(lowNote(profile.days, profile.minutes, low.map(r => X.MUSCLES[r.m].toLowerCase())));
    plan.workouts.forEach(w => { if (estimateMinutes(w) > profile.minutes + 1) n.push('O treino ' + w.id + ' deve passar do tempo: cerca de ' + estimateMinutes(w) + ' min.'); });
  }

  function alternatives(exId, profile, excludeIds = []) {
    const ex = X.BY_ID[exId], eff = effective(profile);
    const related = { squat: ['lunge', 'knee_ext'], lunge: ['squat', 'knee_ext'], push_h: ['push_i', 'fly'], push_i: ['push_h', 'fly'], fly: ['push_h'], pull_v: ['pull_h'], pull_h: ['pull_v'], hinge: ['hip_ext'], hip_ext: ['hinge'], knee_flex: ['hinge'], knee_ext: ['squat'], core_flex: ['core_anti'], core_anti: ['core_flex'], push_v: ['lat_raise'] };
    return candidates([ex.pattern].concat(related[ex.pattern] || []), profile, eff.level)
      .map(c => c.ex).filter(e => e.id !== exId && !excludeIds.includes(e.id));
  }

  function replaceItem(plan, profile, wi, index, exId) {
    const w = plan.workouts[wi], old = w.items[index], eff = effective(profile);
    const fresh = makeItem(profile, eff, X.BY_ID[exId], old.pr);
    fresh.sets = old.sets; fresh.ss = old.ss;
    if (old.method && techOk(fresh)) fresh.method = old.method;
    w.items[index] = fresh;
    if (['bi', 'tri'].includes(groupType(old.ss))) { fresh.ss = null; unpairOrphans(w.items); w.items.forEach(o => { if (o.ss === old.ss) o.ss = null; }); }
    return fresh;
  }
  function addItem(plan, profile, wi, exId) {
    const it = makeItem(profile, effective(profile), X.BY_ID[exId], 3);
    plan.workouts[wi].items.push(it);
    return it;
  }
  function removeItem(plan, wi, index) {
    plan.workouts[wi].items.splice(index, 1);
    unpairOrphans(plan.workouts[wi].items);
  }

  // ---------- sessão ----------
  const isDeload = (plan, now = today()) => !!plan.deloadUntil && now <= plan.deloadUntil;
  function ceilings(item) {
    if (!item.pyramid) return Array(item.sets).fill(item.repMax);
    return Array.from({ length: item.sets }, (_, i) => Math.round(item.repMax - (item.repMax - item.repMin) * i / Math.max(1, item.sets - 1)));
  }
  function floors(item) {
    return item.pyramid ? ceilings(item).map(c => Math.max(1, c - 2)) : Array(item.sets).fill(item.repMin);
  }
  function sessionItem(item, deload) {
    const sets = deload ? Math.max(1, item.sets - 1) : item.sets;
    return Object.assign({}, item, { sets, rir: deload ? Math.min(4, item.rir + 2) : item.rir, pyramid: deload ? false : item.pyramid });
  }

  function exposures(exId, sessions) {
    const out = [];
    sessions.slice().sort((a, b) => a.date.localeCompare(b.date) || a.startedAt - b.startedAt).forEach(s => {
      s.items.forEach(it => {
        if (it.ex !== exId || (!it.sets.length && !it.pain)) return;
        out.push({ date: s.date, sets: it.sets, planned: it.planned, repMin: it.repMin, repMax: it.repMax, pain: !!it.pain, deload: !!s.deload, badDay: !!s.badDay, feel: s.feel || '', arr: it.arr, pos: it.pos });
      });
    });
    return out;
  }
  const topW = sets => Math.max(0, ...sets.map(s => s.w || 0));
  const avgRir = sets => { const r = sets.map(s => s.rir).filter(v => v !== null && v !== undefined); return r.length ? r.reduce((a, b) => a + b, 0) / r.length : null; };
  const half = v => Math.round(v * 2) / 2;
  const round2 = v => Math.round(v * 100) / 100;

  // Carga de referência de uma sessão: a usada em mais séries; no empate, a mais recente.
  function workingWeight(sets) {
    const seen = new Map();
    sets.forEach((s, i) => { const w = s.w || 0, c = seen.get(w) || { n: 0, last: 0 }; c.n++; c.last = i; seen.set(w, c); });
    let best = 0, top = null;
    seen.forEach((c, w) => { if (!top || c.n > top.n || (c.n === top.n && c.last > top.last)) { best = w; top = c; } });
    return best;
  }

  // Se o app sugeriu subir no meio do treino e a série correu bem, é dessa carga que se parte.
  function referenceWeight(sets, repMin) {
    const top = topW(sets), atTop = sets.filter(s => (s.w || 0) === top), last = atTop[atTop.length - 1];
    if (last && atTop.some(s => s.auto === 1) && last.r >= repMin && last.rir >= 1) return top;
    return workingWeight(sets);
  }

  // Ajuste para a próxima série a partir do esforço da que acabou.
  function nextSet({ item, setIndex, set, step, calibrating, noRaise, raised }) {
    const ex = X.BY_ID[item.ex];
    if (ex.timed || !(set.w > 0) || !(step > 0)) return null;
    const unknown = set.rir === null || set.rir === undefined; // o esforço só é perguntado no fim do exercício
    const at = list => list[Math.min(setIndex, list.length - 1)];
    const floor = at(floors(item)), ceil = at(ceilings(item)), kg = w => String(w).replace('.', ',') + ' kg';
    if (unknown && set.r >= floor) return null;
    if (set.rir === 0 || unknown) {
      if (set.r >= floor) return { w: set.w, dir: 0, note: 'Chegou ao limite dentro da faixa. Mantenha a carga e descanse 30 a 60 s a mais.' };
      const steps = floor - set.r >= 3 ? Math.max(1, Math.round(set.w * 0.1 / step)) : 1;
      const w = round2(set.w - steps * step);
      return w > 0 ? { w, dir: -1, note: 'Faltaram repetições. Baixe para ' + kg(w) + ' na próxima série.' } : null;
    }
    const easy = set.rir >= item.rir + 2 || (set.rir === 4 && item.rir >= 3);
    if (noRaise || !easy) return null;
    const w = round2(set.w + step);
    if (calibrating) return set.r >= floor ? { w, dir: 1, note: 'Ficou fácil. Suba para ' + kg(w) + ' até achar a sua carga.' } : null;
    if (!raised && set.r >= ceil && step / set.w <= 0.1 + 1e-9) return { w, dir: 1, note: 'Você ainda tinha folga no topo da faixa. Suba para ' + kg(w) + '.' };
    return null;
  }

  // ---------- tempo de treino ----------
  const HOUR = 3600000;
  const lastSetAt = a => Math.max(0, ...a.items.flatMap(i => i.sets.map(s => s.at || 0)));
  const isStale = (a, now = Date.now()) => now - (a.lastAt || a.updatedAt || a.startedAt || 0) > 3 * HOUR;
  // Tempo decorrido sem as pausas em que o treino ficou abandonado.
  function elapsedMs(a, end = Date.now()) {
    const paused = (a.pauses || []).reduce((t, p) => t + Math.max(0, Math.min(p.to, end) - Math.max(p.from, a.startedAt)), 0);
    return Math.max(0, end - a.startedAt - paused);
  }
  // Duração a gravar, em minutos. Parado há mais de 15 min, vale a última série. 0 = desconhecida.
  function durationMin(a, now = Date.now()) {
    const last = lastSetAt(a);
    if (!last && isStale(a, now)) return 0;
    const end = last && now - last > HOUR / 4 ? last : now;
    return Math.min(600, Math.round(elapsedMs(a, end) / 60000));
  }
  function progressOf(a) {
    // Mesma conta de counts(): todas as séries feitas contra o planejado, sem repetir o exercício trocado.
    const planned = a.items.filter(i => !i.replaced).reduce((t, i) => t + i.planned, 0);
    const done = Math.min(planned, a.items.reduce((t, i) => t + i.sets.length, 0));
    return { planned, done, pct: planned ? Math.floor(done * 100 / planned) : 0 };
  }

  function suggest(item, history, ctx) {
    const ex = X.BY_ID[item.ex], ceil = ceilings(item), floor = floors(item);
    const step = ctx.step === undefined ? STEPS[ex.eq] : ctx.step;
    const usable = history.filter(h => !h.pain && !h.deload && h.sets.length);
    const unit = ex.timed ? 'segundos' : 'repetições';
    if (!usable.length) return {
      kind: 'calibrar', weights: Array(item.sets).fill(null), reps: floor.slice(),
      note: ex.timed ? 'Primeira vez: segure com boa postura e anote o tempo.' : 'Primeira vez: comece leve e ajuste até parar quando ainda conseguiria fazer mais ' + item.rir + '. Essa carga vira o seu ponto de partida.'
    };
    const last = usable[usable.length - 1];
    // Se a carga mudou no meio do exercício, parte-se da carga usada em mais séries.
    const mixed = !item.pyramid && last.sets.some(s => (s.w || 0) !== (last.sets[0].w || 0));
    const base = mixed ? referenceWeight(last.sets, item.repMin) : 0;
    const same = mixed ? last.sets.filter(s => (s.w || 0) === base) : last.sets;
    const prevW = i => mixed ? base : last.sets[Math.min(i, last.sets.length - 1)].w || 0;
    const weights = Array.from({ length: item.sets }, (_, i) => prevW(i));
    const prevR = Array.from({ length: item.sets }, (_, i) => i < same.length ? same[i].r : floor[i]);
    const res = (kind, w, reps, note) => ({ kind, weights: w, reps, note });
    if (ctx.deload) return res('deload', weights, floor.slice(), 'Semana leve: mesma carga, menos séries e parando mais longe do limite.');
    if (last.repMin !== item.repMin || last.repMax !== item.repMax) return res('faixa', weights, floor.slice(), 'A faixa de ' + unit + ' mudou. Ajuste a carga para caber nela.');
    const latest = history[history.length - 1];
    if (latest.pain) return res('dor', weights, floor.slice(), 'Houve dor da última vez: não aumente a carga. Se incomodar de novo, troque o exercício.');
    const top = mixed ? base : topW(last.sets);
    const gap = diffDays(ctx.today || today(), last.date);
    // Cerca de 10% a menos, em degraus inteiros a partir da carga usada, para o peso existir no equipamento.
    const lighter = w => { const v = step > 0 ? w - Math.max(1, Math.round(w * 0.1 / step)) * step : w * 0.9; return v > 0 ? round2(v) : w; };
    if (gap >= 14) return res('retorno', weights.map(lighter), floor.slice(), 'Faz ' + gap + ' dias desde a última vez. Recomece um pouco mais leve.');

    if (item.arr !== undefined && last.arr !== undefined && item.arr !== last.arr) {
      const after = item.follower && (item.arr === 'bi' || item.arr === 'tri');
      return res('arranjo', after ? weights.map(lighter) : weights, floor.slice(), after
        ? 'Este exercício agora vem logo depois de outro do mesmo músculo: comece um pouco mais leve.'
        : 'A forma de fazer este exercício mudou: recomece no começo da faixa.');
    }

    const bumpTwo = limit => {
      const reps = prevR.slice();
      reps.map((r, i) => ({ i, room: limit[i] - r })).filter(o => o.room > 0).sort((a, b) => b.room - a.room || a.i - b.i)
        .slice(0, 2).forEach(o => { reps[o.i]++; });
      return reps;
    };
    const complete = last.sets.length >= Math.min(last.planned, item.sets);

    if (ex.timed || top === 0) {
      const all = complete && last.sets.every((s, i) => s.r >= ceil[Math.min(i, ceil.length - 1)]);
      if (all) return res('dificultar', weights, prevR.slice(), 'Você chegou ao topo da faixa. Troque por uma variação mais difícil.');
      return res('reps', weights, bumpTwo(ceil), 'Busque uma a mais que da última vez.');
    }

    if (mixed) return res('ajustar', weights, bumpTwo(ceil), 'A carga mudou no meio do treino. Comece já com ' + String(base).replace('.', ',') + ' kg em todas as séries.');

    // Degrau grande demais para a carga atual: amplia a faixa antes de subir.
    const pct = step / top;
    const extra = pct > 0.1 ? Math.min(8, Math.max(2, Math.round(pct * 30))) : 0;
    const limit = ceil.map(c => c + extra);
    const rir = avgRir(last.sets);
    const rirOk = rir === null || rir >= Math.max(1, item.rir - 1);
    const straight = item.pyramid || last.sets.every(s => s.w === top);
    const atTop = complete && straight && last.sets.every((s, i) => s.r >= limit[Math.min(i, limit.length - 1)]);
    if (atTop && rirOk && last.feel !== 'pesado' && !last.badDay && step > 0)
      return res('subir', weights.map(w => round2(w + step)), floor.slice(), 'Você fechou a faixa. Suba a carga.');

    const below = h => h.sets.every((s, i) => s.r < floor[Math.min(i, floor.length - 1)]);
    const wayBelow = last.sets.every((s, i) => s.r <= floor[Math.min(i, floor.length - 1)] - 3);
    if (below(last)) {
      const prev = usable[usable.length - 2];
      if (wayBelow || (prev && topW(prev.sets) === top && below(prev)))
        return res('reduzir', weights.map(w => Math.max(0, round2(w - step))), floor.slice(), 'A carga ficou alta para a faixa. Desça um degrau.');
      return res('manter', weights, floor.slice(), 'Ainda abaixo da faixa. Mantenha a carga e tente chegar lá.');
    }
    const note = atTop && !rirOk ? 'Faltou folga nas séries. Repita a carga com mais controle.'
      : extra && last.sets.every((s, i) => s.r >= ceil[Math.min(i, ceil.length - 1)]) ? 'O próximo peso é um salto grande. Vá até ' + limit[0] + ' repetições antes de subir.'
        : 'Mesma carga, uma repetição a mais.';
    return res('reps', weights, bumpTwo(limit), note);
  }

  // ---------- estagnação ----------
  function isStalled(item, history, ackDate, since, level = 2) {
    let usable = history.filter(h => !h.pain && !h.deload && !h.badDay && h.sets.length).slice(1); // a primeira é calibração
    if (since) usable = usable.filter(h => h.date >= since);
    const run = [];
    for (let i = usable.length - 1; i >= 0; i--) {
      const h = usable[i], next = run[0];
      if (h.repMin !== item.repMin || h.repMax !== item.repMax || h.planned !== item.sets) break;
      if (next && (referenceWeight(h.sets, h.repMin) !== referenceWeight(next.sets, next.repMin) || diffDays(next.date, h.date) >= 14)) break;
      // Mudou a forma ou o lugar do exercício no treino: a comparação recomeça.
      if (next && ((h.arr || '') !== (next.arr || '') || (h.pos >= 0 && next.pos >= 0 && Math.abs(h.pos - next.pos) >= 2))) break;
      if (ackDate && h.date <= ackDate) break;
      run.unshift(h);
    }
    if (run.length < (level >= 3 ? 5 : 4)) return false;
    if (level >= 3 && diffDays(run[run.length - 1].date, run[0].date) < 21) return false;
    // Só se comparam séries feitas na mesma carga, e em mesmo número.
    const same = h => { const w = referenceWeight(h.sets, h.repMin); return item.pyramid ? h.sets : h.sets.filter(s => (s.w || 0) === w); };
    const k = Math.min(...run.map(h => same(h).length));
    const metric = h => same(h).slice(0, k).reduce((a, s) => a + s.r, 0);
    const cut = run.length - 3;
    return Math.max(...run.slice(cut).map(metric)) <= Math.max(...run.slice(0, cut).map(metric));
  }

  function diagnose(ctx) {
    const { profile, plan, sessions, item, history } = ctx, now = ctx.today || today();
    const planSessions = sessions.filter(s => s.planId === plan.id);
    const since = [plan.createdAt, addDays(now, -20)].sort()[1];
    const elapsed = diffDays(now, since) + 1;
    const done = sessions.filter(s => s.date >= since).length;
    if (elapsed >= 7 && done < 0.6 * plan.days * elapsed / 7) return { kind: 'constancia', text: 'Os treinos ficaram espaçados. Antes de mudar a ficha, retome a frequência planejada.' };
    const recent = history.filter(h => !h.pain && !h.deload).slice(-3);
    const rirs = recent.map(h => avgRir(h.sets)).filter(v => v !== null);
    const sum = h => h.sets.reduce((a, s) => a + s.r, 0) / h.sets.length;
    const falling = recent.length === 3 && sum(recent[1]) <= sum(recent[0]) * 0.9 && sum(recent[2]) <= sum(recent[1]) * 0.9;
    if (fatigued(sessions) || falling) return { kind: 'fadiga', text: 'Há sinais de cansaço acumulado. Uma semana leve costuma destravar mais do que forçar.', actions: ['deload'] };
    if (!X.BY_ID[item.ex].timed && rirs.length && rirs.reduce((a, b) => a + b, 0) / rirs.length > item.rir + 1) return { kind: 'esforco', text: 'Você ainda está parando com muita folga. O alvo é parar quando daria para fazer só mais ' + item.rir + '.' };
    if (profile.deficit) return { kind: 'deficit', text: 'Em dieta para perder peso, manter a carga já é um bom resultado.' + (profile.exp === 'retorno' ? ' Como você está voltando, ainda dá para buscar uma repetição a mais.' : '') };
    if (!rirs.length) return { kind: 'perguntar', text: 'Para sugerir o próximo passo, responda como foi o exercício quando ele terminar, nos próximos treinos.' };
    const actions = [];
    if (item.sets < 4 && planSessions.length) {
      const trial = JSON.parse(JSON.stringify(plan));
      const w = trial.workouts.find(x => x.items.some(i => i.ex === item.ex));
      if (w) {
        const t = w.items.find(i => i.ex === item.ex);
        t.sets++;
        const m = X.BY_ID[item.ex].m, hi = targets(profile, effective(profile))[m];
        if (seconds(w.items) <= (profile.minutes + 2) * 60 && (!hi || weeklyVolume(trial)[m] <= hi.hi)) actions.push('add_set');
      }
    }
    // Outra faixa de repetições, quando o exercício aceita.
    let range = null;
    if (!X.BY_ID[item.ex].timed && !item.pyramid && item.repMax > 6 && item.repMax <= 15) range = item.repMax <= 12 ? [10, 15] : [8, 12];
    if (range) actions.push('range');
    // Subir a intensidade com uma técnica, só se o nível permitir.
    const eff = effective(profile), w = plan.workouts.find(x => x.items.some(i => i.ex === item.ex));
    const factor = plan.days / plan.workouts.length;
    if (eff.methods && plan.level >= 3 && w && !item.ss && !item.method && techOk(item)
      && (techUses(plan, X.BY_ID[item.ex].m) + 1) * factor <= 2 + 1e-9
      && w.items.filter(i => i.method || ['bi', 'tri'].includes(groupType(i.ss))).length < perWorkout(profile, eff)) actions.push('tech');
    actions.push('swap');
    return { kind: 'mudar', text: 'Sem melhora há algumas semanas, com bom esforço. Vale mudar uma coisa de cada vez.', actions, range };
  }

  function review(ctx) {
    const { profile, plan, sessions } = ctx, out = [];
    const seen = new Set();
    let mains = 0, stalledMains = 0;
    plan.workouts.forEach((w, wi) => w.items.forEach((item, index) => {
      if (seen.has(item.ex)) return;
      seen.add(item.ex);
      const history = exposures(item.ex, sessions);
      if (history.slice(-3).filter(h => h.pain).length >= 2) {
        out.push({ ex: item.ex, wi, index, kind: 'dor', text: 'Dor em dois treinos recentes. Tire este exercício e procure avaliação.', actions: ['remove', 'swap'] });
        return;
      }
      const stalled = isStalled(item, history, plan.ack && plan.ack[item.ex], stallSince(plan), plan.level);
      if (item.pr === 1 && history.length >= 5) { mains++; if (stalled) stalledMains++; }
      if (stalled) out.push(Object.assign({ ex: item.ex, wi, index }, diagnose({ profile, plan, sessions, item, history, today: ctx.today })));
    }));
    return { exercises: out, planStalled: mains >= 2 && stalledMains * 2 >= mains };
  }

  // ---------- semanas ----------
  function counts(session) {
    const planned = session.plannedTotal || session.items.reduce((a, i) => a + i.planned, 0);
    const done = session.items.reduce((a, i) => a + i.sets.length, 0);
    return planned > 0 && done * 2 >= planned;
  }
  function weekStats(sessions, goalNow, now = today()) {
    const weeks = {};
    sessions.slice().sort((a, b) => a.date.localeCompare(b.date) || a.startedAt - b.startedAt).forEach(s => {
      const k = weekKey(s.date);
      if (!weeks[k]) weeks[k] = { goal: s.goalDays || goalNow, done: 0 };
      if (counts(s)) weeks[k].done++;
    });
    const current = weekKey(now);
    const cur = weeks[current] || { goal: goalNow, done: 0 };
    const plates = Object.values(weeks).filter(complete).length;
    return { done: cur.done, goal: cur.goal, plates, streak: streakAt(weeks, current) };
  }
  const complete = w => !!w && w.done >= w.goal;
  // Semanas seguidas até a semana dada, perdoando uma semana perdida a cada 8.
  function streakAt(weeks, current) {
    const cur = weeks[current], first = Object.keys(weeks).sort()[0];
    let streak = complete(cur) ? 1 : 0, sinceForgive = 8;
    if (first) for (let k = addDays(current, -7); k >= first; k = addDays(k, -7)) {
      if (complete(weeks[k])) { streak++; sinceForgive++; }
      else if (sinceForgive >= 8 && complete(weeks[addDays(k, -7)])) sinceForgive = 0;
      else break;
    }
    return streak;
  }

  // ---------- medalhas ----------
  // Calculadas do histórico. Contam treinos com metade das séries ou mais, um por dia.
  const MEDAL_IDS = ['first', 'week1', 'evo', 't10', 'streak4', 'cycle', 't50', 'back', 't100'];
  const bestSet = sets => sets.reduce((b, x) => !b || x.w > b.w || (x.w === b.w && x.r > b.r) ? x : b, null);
  // Da mais simples à mais difícil: decide qual aparece em destaque.
  const MEDAL_RANK = ['first', 'week1', 'back', 'evo', 't10', 'streak4', 'cycle', 't50', 't100'];
  function medalStatus(sessions, goalNow, planId, now = today()) {
    const seen = new Set();
    const list = sessions.slice().sort((a, b) => a.date.localeCompare(b.date) || a.startedAt - b.startedAt)
      .filter(x => counts(x) && !seen.has(x.date) && seen.add(x.date));
    const earned = {}, weeks = {}, plans = {}, mark = {};
    const dates = sessions.filter(x => x.items.some(i => i.sets.length)).map(x => x.date).sort();
    const give = (id, date) => { if (!earned[id]) earned[id] = date; };
    list.forEach((x, n) => {
      const k = weekKey(x.date);
      if (!weeks[k]) weeks[k] = { goal: x.goalDays || goalNow, done: 0 };
      weeks[k].done++;
      give('first', x.date);
      if (n + 1 === 10) give('t10', x.date);
      if (n + 1 === 50) give('t50', x.date);
      if (n + 1 === 100) give('t100', x.date);
      if (complete(weeks[k])) { give('week1', x.date); if (!earned.streak4 && streakAt(weeks, k) >= 4) give('streak4', x.date); }
      // Qualquer treino salvo com série feita interrompe a ausência, mesmo incompleto.
      const before = dates.filter(d => d < x.date).pop();
      if (before && diffDays(x.date, before) >= 14) give('back', x.date);
      if (x.planId) {
        (plans[x.planId] = plans[x.planId] || new Set()).add(k);
        if (plans[x.planId].size >= CYCLE_WEEKS) give('cycle', x.date);
      }
      // Evolução: mais carga, ou mais repetições com a mesma carga, sem chegar ao limite e sem dor.
      x.items.forEach(it => {
        const best = bestSet(it.sets);
        if (!best || it.pain || x.deload) return;
        const top = mark[it.ex]; // a melhor marca até aqui: voltar a uma carga antiga não é evolução
        if (top && best.rir >= 1 && ((best.w > top.w && best.r >= (it.repMin || 1)) || (best.w === top.w && best.r > top.r))) give('evo', x.date);
        mark[it.ex] = top ? bestSet([top, best]) : best;
      });
    });
    const current = weekKey(now), cur = weeks[current] || { goal: goalNow, done: 0 };
    const total = n => [Math.min(list.length, n), n];
    const progress = {
      first: [0, 1], week1: [Math.min(cur.done, cur.goal), cur.goal], evo: [0, 1], t10: total(10), streak4: [Math.min(streakAt(weeks, current), 4), 4],
      cycle: [Math.min(plans[planId] ? plans[planId].size : 0, CYCLE_WEEKS), CYCLE_WEEKS], t50: total(50), back: [0, 1], t100: total(100)
    };
    return { earned, progress };
  }

  function nextWorkoutIndex(plan, sessions) {
    const mine = sessions.filter(s => s.planId === plan.id).sort((a, b) => a.date.localeCompare(b.date) || a.startedAt - b.startedAt);
    if (!mine.length) return 0;
    const i = plan.workouts.findIndex(w => w.id === mine[mine.length - 1].workoutId);
    return (i + 1) % plan.workouts.length;
  }

  function records(sessions) {
    const best = {};
    sessions.forEach(s => s.items.forEach(it => it.sets.forEach(set => {
      const ex = X.BY_ID[it.ex];
      if (!ex) return;
      const b = best[it.ex];
      if (!b || set.w > b.w || (set.w === b.w && set.r > b.r)) best[it.ex] = { w: set.w, r: set.r, date: s.date };
    })));
    return best;
  }
  const e1rm = (w, r) => (w > 0 && r >= 1 && r <= 10) ? half(r === 1 ? w : w * (1 + r / 30)) : null;

  // ---------- validação de dados importados ----------
  const num = (v, lo, hi, def) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : def; };
  const str = (v, max) => typeof v === 'string' ? v.slice(0, max) : '';
  const isDate = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
  const oneOf = (v, map, def) => Object.prototype.hasOwnProperty.call(map, v) ? v : def;
  const idOk = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(v);
  const known = id => Object.prototype.hasOwnProperty.call(X.BY_ID, id);
  const arr = v => Array.isArray(v) ? v : [];

  function cleanProfile(p) {
    if (!p || typeof p !== 'object') return null;
    const sc = p.screening || {};
    if (!['ok', 'cleared', 'blocked'].includes(sc.status) || !isDate(sc.date)) return null;
    return {
      v: 1, screening: { status: sc.status, date: sc.date },
      goal1: oneOf(p.goal1, GOALS, 'saude'), goal2: p.goal2 && oneOf(p.goal2, GOALS, '') || '',
      exp: oneOf(p.exp, EXPERIENCE, 'novo'), intensity: oneOf(p.intensity, INTENSITY, 'leve'),
      days: Math.round(num(p.days, 2, 6, 3)), minutes: Math.round(num(p.minutes, 30, 90, 50)), cardio: Math.round(num(p.cardio, 0, 60, 15)),
      equip: oneOf(p.equip, EQUIPMENT, 'completa'), split: p.split === 'abc' ? 'abc' : 'auto',
      spare: arr(p.spare).filter(j => ['joelho', 'ombro', 'lombar'].includes(j)),
      priority: arr(p.priority).filter(m => MAJOR.includes(m)).slice(0, 2),
      avoid: arr(p.avoid).filter(known), deficit: !!p.deficit, superset: !!p.superset, methods: p.methods !== false,
      steps: { maq: num(p.steps && p.steps.maq, 0.5, 20, 5), cabo: num(p.steps && p.steps.cabo, 0.5, 20, 2.5), halter: num(p.steps && p.steps.halter, 0.5, 10, 2), barra: num(p.steps && p.steps.barra, 0.5, 20, 2.5) }
    };
  }
  // "Conquistada" e "já mostrada" ficam separadas, para a comemoração aparecer uma vez só.
  // ---------- cardio ----------
  // Meta semanal em minutos moderados; um minuto forte vale dois (OMS 2020). Separada da musculação:
  // não entra na barra, na sequência nem nas medalhas de treino.
  const CARDIO_START = { zero: 40, h1: 60, h2: 90, mais: 150 };
  const CARDIO_IDS = ['cardio1', 'lap1', 'm1000', 'both'];
  const CARDIO_MIN = 40, CARDIO_MAX = 300, CARDIO_MAX_CLEARED = 150;
  const cardioWorth = c => c.min * (c.effort === 'forte' ? 2 : 1);
  const cardioCleared = p => !!(p && p.screening && p.screening.status !== 'ok');
  const cardioHeavy = p => !!p && (p.days * p.minutes >= 300 || p.intensity === 'intensa');
  function cardioTarget(p) {
    if (cardioCleared(p)) return CARDIO_MAX_CLEARED;
    if (!p) return 150;
    const fat = p.goal1 === 'gordura', build = g => g === 'massa' || g === 'forca';
    const t = fat && !build(p.goal2) ? 200 : fat || p.goal2 === 'gordura' || p.deficit ? 180 : 150;
    return cardioHeavy(p) ? Math.min(t, 180) : t;
  }
  const cardioStep = p => cardioHeavy(p) || cardioCleared(p) ? 10 : 15;
  const cardioStart = (p, now) => cardioCleared(p) ? CARDIO_MIN : CARDIO_START[now] || CARDIO_MIN;
  function cardioSums(log) {
    const out = {};
    log.forEach(c => { const k = weekKey(c.date); out[k] = (out[k] || 0) + cardioWorth(c); });
    return out;
  }
  // A meta é refeita a partir da base e dos registros: dois aparelhos chegam sempre ao mesmo número.
  // `past` guarda a meta das semanas anteriores a uma mudança; `light` são as semanas leves (a meta não sobe).
  function cardioWeeks(state, log, profile, light = new Set(), now = today()) {
    const out = {}, sums = cardioSums(log), put = (k, goal) => { out[k] = { goal, done: sums[k] || 0, met: (sums[k] || 0) >= goal }; };
    Object.entries(state.past || {}).forEach(([k, goal]) => put(k, goal));
    if (!state.on) return out;
    const end = weekKey(now), first = state.since && weekKey(state.since) < end ? weekKey(state.since) : end;
    const top = cardioTarget(profile), step = cardioStep(profile);
    let goal = cardioCleared(profile) ? Math.min(state.base, CARDIO_MAX_CLEARED) : state.base, low = 0;
    for (let k = first; k <= end; k = addDays(k, 7)) {
      put(k, goal);
      if (k === end) break;
      const done = sums[k] || 0;
      if (done >= goal) { if (!light.has(k) && goal < top) goal = Math.min(top, goal + step); low = 0; }
      else if (done * 2 >= goal || k === first) low = 0; // a primeira semana, começada no meio, só conta a favor
      else if (++low >= 2) { goal = Math.max(CARDIO_MIN, goal - 15); low = 0; }
    }
    return out;
  }
  const cardioSplit = goal => { const n = Math.max(2, Math.min(5, Math.ceil(goal / 30))); return { n, each: Math.round(goal / n / 5) * 5 }; };
  // Medalhas de cardio. `weeks` vem de cardioWeeks; a semana completa pede também a meta de musculação.
  function cardioMedals(weeks, log, sessions, goalNow) {
    const earned = {}, acc = {}, lifted = {};
    let total = 0;
    sessions.filter(counts).forEach(s => { const k = weekKey(s.date); (lifted[k] = lifted[k] || { goal: s.goalDays || goalNow, dates: [] }).dates.push(s.date); });
    const give = (id, date) => { if (!earned[id] || date < earned[id]) earned[id] = date; };
    log.slice().sort((a, b) => a.date.localeCompare(b.date) || a.startedAt - b.startedAt).forEach(c => {
      const k = weekKey(c.date), l = lifted[k];
      acc[k] = (acc[k] || 0) + cardioWorth(c); total += c.min;
      if (c.min >= 10) give('cardio1', c.date);
      if (total >= 1000) give('m1000', c.date);
      if (weeks[k] && acc[k] >= weeks[k].goal) {
        give('lap1', c.date);
        if (l && l.dates.length >= l.goal) { const day = l.dates.slice().sort()[l.goal - 1]; give('both', day > c.date ? day : c.date); }
      }
    });
    return { earned, total, progress: { cardio1: [earned.cardio1 ? 1 : 0, 1], lap1: [earned.lap1 ? 1 : 0, 1], both: [earned.both ? 1 : 0, 1], m1000: [Math.min(1000, total), 1000] } };
  }
  // Estado do cardio: ajustes, metas das semanas passadas e medalhas. Fica num documento
  // separado para uma versão antiga do app, aberta em outra aba, não apagar nada ao limpar o que não conhece.
  function cleanCardio(d) {
    const past = {}, earned = {}, seen = {};
    Object.entries((d && d.past) || {}).slice(-300).forEach(([k, v]) => { if (isDate(k)) past[k] = Math.round(num(v, CARDIO_MIN, CARDIO_MAX, CARDIO_MIN)); });
    CARDIO_IDS.forEach(id => { if (d && d.earned && isDate(d.earned[id])) earned[id] = d.earned[id]; if (d && d.seen && d.seen[id]) seen[id] = true; });
    return { v: 1, on: !!(d && d.on), asked: !!(d && d.asked), base: Math.round(num(d && d.base, CARDIO_MIN, CARDIO_MAX, CARDIO_MIN)), since: d && isDate(d.since) ? d.since : '', past, earned, seen, updated: num(d && d.updated, 0, 1e14, 0) };
  }
  // Soma duas cópias (dois aparelhos, ou um backup): os ajustes são os mais novos; medalha conquistada não se perde.
  function mergeCardio(a, b) {
    const x = cleanCardio(a), y = cleanCardio(b), [old, now] = x.updated > y.updated ? [y, x] : [x, y];
    const earned = Object.assign({}, old.earned);
    Object.keys(now.earned).forEach(id => { if (!earned[id] || now.earned[id] < earned[id]) earned[id] = now.earned[id]; });
    return Object.assign({}, now, { asked: x.asked || y.asked, past: Object.assign({}, old.past, now.past), earned, seen: Object.assign({}, old.seen, now.seen) });
  }
  function cleanCardioEntry(c) {
    if (!c || !idOk(c.id) || !isDate(c.date)) return null;
    const min = Math.round(num(c.min, 0, 600, 0));
    return min ? { v: 1, id: c.id, date: c.date, startedAt: num(c.startedAt, 0, 1e14, 0), min, effort: c.effort === 'forte' ? 'forte' : 'mod', goalMin: Math.round(num(c.goalMin, 0, CARDIO_MAX, 0)), source: c.source === 'timer' ? 'timer' : 'manual' } : null;
  }

  function cleanMedals(m) {
    const earned = {}, seen = {};
    MEDAL_IDS.forEach(id => {
      if (m && m.earned && isDate(m.earned[id])) earned[id] = m.earned[id];
      if (m && m.seen && m.seen[id]) seen[id] = true;
    });
    return { v: 1, earned, seen };
  }
  // Na restauração de um backup as medalhas são somadas: vale a data mais antiga.
  function mergeMedals(a, b) {
    const x = cleanMedals(a), y = cleanMedals(b);
    Object.keys(y.earned).forEach(id => { if (!x.earned[id] || y.earned[id] < x.earned[id]) x.earned[id] = y.earned[id]; });
    Object.assign(x.seen, y.seen);
    return x;
  }
  function cleanItem(i) {
    if (!i || !known(i.ex)) return null;
    const repMin = Math.round(num(i.repMin, 1, 120, 8));
    return {
      ex: i.ex, pr: Math.round(num(i.pr, 1, 3, 2)), sets: Math.round(num(i.sets, 1, 6, 3)), repMin,
      repMax: Math.round(num(i.repMax, repMin, 120, Math.max(repMin, 12))), rest: Math.round(num(i.rest, 0, 600, 90)),
      rir: Math.round(num(i.rir, 0, 4, 3)), ss: i.ss && idOk(i.ss) ? i.ss : null, pyramid: !!i.pyramid, method: ['drop', 'rp'].includes(i.method) && TECH_OK.has(i.ex) && Math.round(num(i.repMax, repMin, 120, Math.max(repMin, 12))) > 6 && !i.pyramid ? i.method : null
    };
  }
  // Ficha anterior aos ciclos: se é recente, o ciclo conta desde a criação; se é antiga, começa hoje.
  function cleanCycle(p) {
    if (p.cycle && isDate(p.cycle.start)) return { n: Math.round(num(p.cycle.n, 1, 999, 1)), start: p.cycle.start };
    const made = isDate(p.createdAt) ? p.createdAt : today();
    return { n: 1, start: diffDays(today(), made) > 42 ? today() : made };
  }
  function cleanPlan(p) {
    if (!p || !idOk(p.id) || !Array.isArray(p.workouts) || !p.workouts.length) return null;
    const ack = {};
    Object.keys(p.ack || {}).forEach(k => { if (known(k) && isDate(p.ack[k])) ack[k] = p.ack[k]; });
    return {
      v: 1, id: p.id, createdAt: isDate(p.createdAt) ? p.createdAt : today(), split: str(p.split, 60),
      days: Math.round(num(p.days, 2, 6, 3)), minutes: num(p.minutes, 30, 90, 50), cardio: num(p.cardio, 0, 60, 15),
      level: Math.round(num(p.level, 1, 4, 1)), intensity: oneOf(p.intensity, INTENSITY, 'leve'), cleared: !!p.cleared, goal1: oneOf(p.goal1, GOALS, 'saude'), goal2: oneOf(p.goal2, GOALS, ''),
      workouts: p.workouts.slice(0, 6).map((w, i) => ({ id: String.fromCharCode(65 + i), name: str(w && w.name, 60), items: arr(w && w.items).map(cleanItem).filter(Boolean) })),
      notes: arr(p.notes).slice(0, 12).map(n => str(n, 300)), changes: arr(p.changes).slice(0, 20).map(n => str(n, 200)), deloadUntil: isDate(p.deloadUntil) ? p.deloadUntil : null, ack,
      // avisos adiados: estagnação da ficha até uma data; semana leve até o fim do ciclo
      snooze: { stall: p.snooze && isDate(p.snooze.stall) ? p.snooze.stall : null, ease: Math.round(num(p.snooze && p.snooze.ease, 0, 999, 0)) },
      cycle: cleanCycle(p)
    };
  }
  function cleanSession(s) {
    if (!s || !idOk(s.id) || !isDate(s.date)) return null;
    return {
      v: 1, id: s.id, date: s.date, planId: idOk(s.planId) ? s.planId : '', workoutId: str(s.workoutId, 2), workoutName: str(s.workoutName, 60),
      startedAt: num(s.startedAt, 0, 9e15, 0), endedAt: num(s.endedAt, 0, 9e15, 0), feel: ['leve', 'certo', 'pesado'].includes(s.feel) ? s.feel : '',
      badDay: !!s.badDay, deload: !!s.deload, plannedTotal: Math.round(num(s.plannedTotal, 0, 200, 0)), durationMin: Math.round(num(s.durationMin, 0, 600, 0)), partial: !!s.partial, goalDays: Math.round(num(s.goalDays, 2, 6, 3)), cardioMin: num(s.cardioMin, 0, 300, 0),
      swapped: arr(s.swapped).filter(known).slice(0, 20),
      items: arr(s.items).filter(i => i && known(i.ex)).slice(0, 20).map(i => {
        const out = {
          ex: i.ex, name: X.BY_ID[i.ex].name, planned: Math.round(num(i.planned, 1, 6, 3)), repMin: num(i.repMin, 1, 120, 8), repMax: num(i.repMax, 1, 120, 12),
          rir: num(i.rir, 0, 4, 3), pain: !!i.pain, skipped: !!i.skipped,
          sets: arr(i.sets).slice(0, 12).map(cleanSet)
        };
        if (typeof i.arr === 'string') out.arr = str(i.arr, 4);
        if (i.pos >= 0) out.pos = Math.round(num(i.pos, 0, 30, 0));
        return out;
      })
    };
  }
  function cleanSet(x) {
    const set = { w: num(x && x.w, 0, 1000, 0), r: Math.round(num(x && x.r, 0, 600, 0)), rir: x && x.rir !== null && x.rir !== undefined ? num(x.rir, 0, 4, null) : null };
    if (x && x.at) set.at = num(x.at, 0, 9e15, 0);
    if (x && (x.auto === 1 || x.auto === -1)) set.auto = x.auto;
    if (x && Array.isArray(x.stages) && x.stages.length) set.stages = x.stages.slice(0, 2).map(t => ({ w: num(t && t.w, 0, 1000, 0), r: Math.round(num(t && t.r, 0, 600, 0)) }));
    return set;
  }
  // Treino em andamento, inclusive os salvos pela versão anterior.
  function cleanActive(d) {
    if (!d || !idOk(d.id) || !isDate(d.date) || !Array.isArray(d.items) || !d.items.length) return null;
    const items = [];
    for (const i of d.items) {
      if (!i || !known(i.ex) || !Array.isArray(i.sets)) return null;
      const item = cleanItem(Object.assign({}, i, { sets: i.planned }));
      Object.assign(item, { planned: Math.round(num(i.planned, 1, 6, 3)), sets: i.sets.slice(0, 12).map(cleanSet), pain: !!i.pain, skipped: !!i.skipped, replaced: !!i.replaced, techDone: !!i.techDone, asked: !!i.asked, arr: str(i.arr, 4) });
      if (i.pos >= 0) item.pos = Math.round(num(i.pos, 0, 30, 0));
      if (METHOD_NAMES[i.held]) { item.held = i.held; item.hold = ['off', 'week', 'history'].includes(i.hold) ? i.hold : 'off'; }
      items.push(item);
    }
    const startedAt = num(d.startedAt, 0, 9e15, Date.now());
    return {
      swapped: arr(d.swapped).filter(known).slice(0, 20), week: Math.round(num(d.week, 1, 6, 1)), level: Math.round(num(d.level, 1, 4, 1)),
      id: d.id, planId: idOk(d.planId) ? d.planId : '', workoutId: str(d.workoutId, 2), workoutName: str(d.workoutName, 60), date: d.date, startedAt, deload: !!d.deload, items,
      idx: Math.round(num(d.idx, 0, items.length - 1, 0)), restEndsAt: num(d.restEndsAt, 0, 9e15, 0), restCompact: !!d.restCompact, restTotal: num(d.restTotal, 0, 900, 0),
      finishing: !!d.finishing, feel: ['leve', 'certo', 'pesado'].includes(d.feel) ? d.feel : 'certo', badDay: !!d.badDay, cardioMin: num(d.cardioMin, 0, 300, 0), cardioSet: !!d.cardioSet,
      lastAt: num(d.lastAt || d.updatedAt, 0, 9e15, startedAt), updatedAt: num(d.updatedAt, 0, 9e15, 0), view: d.view === 'focus' ? 'focus' : 'all', minimized: !!d.minimized,
      pauses: arr(d.pauses).slice(0, 20).map(p => ({ from: num(p && p.from, 0, 9e15, 0), to: num(p && p.to, 0, 9e15, 0) }))
    };
  }

  const api = {
    lowNote, METHOD_NAMES, TECH_OK, CYCLE_WEEKS, groupType, cycleInfo, waveRir, cycleSummary, sessionPlan, pendingStage, maxStages, stageLoad, learn, fatigued,
    GOALS, EXPERIENCE, INTENSITY, EQUIPMENT, STEPS, MAJOR, PATTERN_NAMES, CLEARANCE_DAYS,
    today, addDays, diffDays, weekKey, toDate, effective, canTrain, strictestScreening, clearanceExpired, chooseSplit, buildPlan, estimateMinutes,
    weeklyVolume, volumeReport, alternatives, allowed, replaceItem, addItem, removeItem,
    isDeload, sessionItem, ceilings, floors, exposures, suggest, nextSet, workingWeight, referenceWeight, isStale, elapsedMs, durationMin, progressOf, cleanActive, isStalled, diagnose, review,
    counts, weekStats, MEDAL_IDS, MEDAL_RANK, CARDIO_IDS, CARDIO_MIN, CARDIO_MAX, CARDIO_MAX_CLEARED, ymd, cardioCleared, cardioTarget, cardioStep, cardioStart, cardioWeeks, cardioSplit, cardioMedals, cardioWorth, cleanCardio, mergeCardio, cleanCardioEntry, medalStatus, cleanMedals, mergeMedals, nextWorkoutIndex, records, e1rm, cleanProfile, cleanPlan, cleanSession
  };
  root.Engine = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
