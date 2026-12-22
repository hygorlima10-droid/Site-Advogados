/* Regras do app: gerador, progressão, estagnação e semanas. Sem DOM, testável no Node. */
(function (root) {
  'use strict';
  const X = root.Exercises || require('./exercises.js');

  const GOALS = {
    massa: 'Ganhar massa muscular', forca: 'Ganhar força', gordura: 'Perder gordura',
    resistencia: 'Ganhar resistência', manutencao: 'Manter o que tenho', saude: 'Saúde geral'
  };
  const EXPERIENCE = {
    novo: 'Nunca treinei', retorno: 'Estou voltando', m6: 'Treino há 6 a 18 meses', m18: 'Treino há mais de 18 meses'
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
  const VOLUME = { 1: [6, 10], 2: [8, 12] };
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
    const level = (profile.exp === 'm6' || profile.exp === 'm18') ? 2 : 1;
    const cleared = !!profile.screening && profile.screening.status !== 'ok';
    const intensity = cleared ? 'leve' : profile.intensity;
    return {
      level, cleared, intensity,
      superset: level === 2 && intensity !== 'leve' && !!profile.superset,
      pyramid: level === 2 && intensity === 'intensa'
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
  function allowed(ex, profile, level) {
    return EQUIPMENT[profile.equip].eq.includes(ex.eq) && ex.lv <= level &&
      !ex.joints.some(j => (profile.spare || []).includes(j)) && !(profile.avoid || []).includes(ex.id);
  }
  const STRENGTH_RANK = { barra: 0, maq: 1, cabo: 2, halter: 3, peso: 4, elas: 6 };
  function candidates(pats, profile, level, opts = {}) {
    const rank = opts.strength ? STRENGTH_RANK : RANK[level];
    const score = c => rank[c.ex.eq] + (PENALTY[c.ex.id] || 0) + ((opts.rotate || []).includes(c.ex.id) ? 20 : 0);
    return X.LIST.map((ex, i) => ({ ex, i, p: pats.indexOf(ex.pattern) }))
      .filter(c => c.p >= 0 && allowed(c.ex, profile, level))
      .sort((a, b) => a.p - b.p || score(a) - score(b) || a.i - b.i);
  }
  const wantsStrength = (profile, eff) => eff.level === 2 && !eff.cleared && (profile.goal1 === 'forca' || profile.goal2 === 'forca');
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
    return { ex: ex.id, pr: priority, sets: eff.intensity === 'leve' ? 2 : 3, repMin: s.repMin, repMax: s.repMax, rest: s.rest, rir: rirFor(eff, ex), ss: null, pyramid: false };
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
      const mate = it.ss && items.find(o => o !== it && o.ss === it.ss);
      if (mate) {
        done.add(mate);
        const n = Math.max(it.sets, mate.sets);
        total += it.sets * execSeconds(it) + mate.sets * execSeconds(mate) + (n - 1) * Math.max(it.rest, mate.rest) + 90;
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
  function targets(profile, eff) {
    const t = {};
    MAJOR.forEach(m => {
      let [lo, hi] = profile.goal1 === 'manutencao' ? [4, 8] : VOLUME[eff.level];
      let aim = eff.intensity === 'leve' ? lo : eff.intensity === 'moderada' ? (lo + hi) / 2 : hi;
      if (profile.deficit) { aim = Math.min(aim, (lo + hi) / 2); }
      if ((profile.priority || []).includes(m)) { lo += 2; hi += 2; aim += 2; }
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
    items.forEach(it => { if (it.ss && items.filter(o => o.ss === it.ss).length < 2) it.ss = null; });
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

  function balance(plan, profile, eff) {
    const t = targets(profile, eff), budget = profile.minutes * 60;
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
        const all = plan.workouts.flatMap(w => w.items.map(it => ({ w, it }))).filter(o => X.BY_ID[o.it.ex].m === m && o.it.sets < 4)
          .sort((a, b) => a.it.pr - b.it.pr || a.it.sets - b.it.sets);
        for (const o of all) {
          const mates = o.it.ss ? o.w.items.filter(i => i.ss === o.it.ss) : [o.it];
          if (mates.some(i => i.sets >= 4)) continue;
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
  function restoreMains(plan, profile, eff) {
    const t = targets(profile, eff), budget = profile.minutes * 60;
    plan.workouts.forEach(w => w.items.filter(i => i.pr === 1).forEach(item => {
      if (item.sets >= 3) return;
      const mates = item.ss ? w.items.filter(i => i.ss === item.ss) : [item];
      mates.forEach(i => i.sets++);
      const after = weeklyVolume(plan);
      const tooMuch = mates.some(i => [X.BY_ID[i.ex].m].concat(X.BY_ID[i.ex].sec).some(m => t[m] && after[m] > t[m].hi + 1.5));
      if (seconds(w.items) > budget || tooMuch) mates.forEach(i => i.sets--);
    }));
  }

  function buildPlan(profile, now = today(), rotate = []) {
    const eff = effective(profile);
    const split = chooseSplit(profile, eff.level);
    const notes = [], used = new Set();
    const workouts = split.list.map((key, wi) => {
      const items = [], here = new Set();
      T[key].slots.forEach(slot => {
        const strength = slot.pr === 1 && wantsStrength(profile, eff);
        const c = candidates(slot.pats, profile, eff.level, { strength, rotate }).filter(o => !here.has(o.ex.id));
        if (!c.length) {
          if (slot.pr === 1) notes.push('Sem exercício disponível para ' + PATTERN_NAMES[slot.pats[0]] + ' com o seu equipamento e restrições.');
          return;
        }
        const ex = (c.find(o => !used.has(o.ex.id)) || c[0]).ex;
        here.add(ex.id); used.add(ex.id);
        items.push(makeItem(profile, eff, ex, (profile.priority || []).includes(ex.m) ? 1 : slot.pr));
      });
      if (eff.superset) pairUp(items);
      fitTime(items, profile.minutes * 60, profile.priority || []);
      return { id: String.fromCharCode(65 + wi), name: T[key].name, items };
    });
    const plan = {
      v: 1, id: 'p' + Date.now().toString(36), createdAt: now, split: split.label,
      days: profile.days, minutes: profile.minutes, cardio: profile.cardio,
      level: eff.level, intensity: eff.intensity, cleared: eff.cleared, goal1: profile.goal1, goal2: profile.goal2 || '',
      workouts, notes, deloadUntil: null, ack: {}
    };
    balance(plan, profile, eff);
    if (eff.intensity !== 'leve') restoreMains(plan, profile, eff);
    if (eff.pyramid) plan.workouts.forEach(w => {
      const it = w.items.find(i => { const e = X.BY_ID[i.ex]; return e.comp && !i.ss && i.sets >= 3 && i.repMax <= 15 && e.eq !== 'peso' && e.eq !== 'elas'; });
      if (it) it.pyramid = true;
    });
    addNotes(plan, profile, eff);
    return plan;
  }

  const PATTERN_NAMES = {
    squat: 'agachar', lunge: 'avanço', hinge: 'quadril para trás', hip_ext: 'extensão de quadril', knee_flex: 'flexão de joelho',
    knee_ext: 'extensão de joelho', push_h: 'empurrar na horizontal', push_i: 'empurrar inclinado', push_v: 'empurrar para cima',
    pull_h: 'remar', pull_v: 'puxar de cima', fly: 'crucifixo', lat_raise: 'elevação lateral', rear_delt: 'ombro posterior',
    curl: 'bíceps', tri_ext: 'tríceps', calf: 'panturrilha', core_flex: 'abdominal', core_anti: 'estabilidade do tronco',
    abduction: 'abdução', adduction: 'adução'
  };

  function addNotes(plan, profile, eff) {
    const n = plan.notes;
    if (profile.exp === 'm18') n.push('Os níveis avançados (3 e 4) chegam na fase 2. Por enquanto a ficha é de nível 2.');
    if (eff.cleared) n.push('Como houve um alerta na triagem, a ficha fica em intensidade leve, com pelo menos 3 repetições de sobra e sem métodos avançados.');
    if (eff.level === 1 && (profile.goal1 === 'forca' || profile.goal2 === 'forca')) n.push('Séries pesadas de 3 a 6 repetições entram no nível 2. Antes disso, o foco é aprender os movimentos.');
    if (wantsStrength(profile, eff) && !plan.workouts.some(w => w.items.some(i => i.repMax <= 6))) n.push('Séries pesadas de 3 a 6 repetições pedem barra ou máquinas. Com o equipamento escolhido, os exercícios principais ficam de 8 a 12.');
    if (eff.level === 1 && profile.days >= 5) n.push('Para quem está começando ou voltando, 3 ou 4 dias costumam bastar. Com ' + profile.days + ' dias, respeite ao menos um dia de descanso.');
    if (profile.equip === 'casa') n.push('Sem pesos, as puxadas dependem de um elástico bem preso, e a progressão de carga é limitada.');
    const low = volumeReport(plan, profile).filter(r => r.status === 'abaixo');
    if (low.length) n.push('No tempo escolhido, ficam abaixo da faixa: ' + low.map(r => X.MUSCLES[r.m].toLowerCase()).join(', ') + '. Aumentar os minutos ou os dias resolve.');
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
    w.items[index] = fresh;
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
        out.push({ date: s.date, sets: it.sets, planned: it.planned, repMin: it.repMin, repMax: it.repMax, pain: !!it.pain, deload: !!s.deload, badDay: !!s.badDay, feel: s.feel || '' });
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
    if (ex.timed || !(set.w > 0) || !(step > 0) || set.rir === null || set.rir === undefined) return null;
    const at = list => list[Math.min(setIndex, list.length - 1)];
    const floor = at(floors(item)), ceil = at(ceilings(item)), kg = w => String(w).replace('.', ',') + ' kg';
    if (set.rir === 0) {
      if (set.r >= floor) return { w: set.w, dir: 0, note: 'Chegou ao limite dentro da faixa. Mantenha a carga e descanse 30 a 60 s a mais.' };
      const steps = floor - set.r >= 3 ? Math.max(1, Math.round(set.w * 0.1 / step)) : 1;
      const w = round2(set.w - steps * step);
      return w > 0 ? { w, dir: -1, note: 'Faltaram repetições. Baixe para ' + kg(w) + ' na próxima série.' } : null;
    }
    const easy = set.rir >= item.rir + 2 || (set.rir === 4 && item.rir >= 3);
    if (noRaise || !easy) return null;
    const w = round2(set.w + step);
    if (calibrating) return set.r >= floor ? { w, dir: 1, note: 'Ficou fácil. Suba para ' + kg(w) + ' até achar a sua carga.' } : null;
    if (!raised && set.r >= ceil && step / set.w <= 0.1 + 1e-9) return { w, dir: 1, note: 'Sobrou bastante no topo da faixa. Suba para ' + kg(w) + '.' };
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
      note: ex.timed ? 'Primeira vez: segure com boa postura e anote o tempo.' : 'Primeira vez: comece leve e ajuste até sobrar cerca de ' + item.rir + ' repetições. Essa carga vira o seu ponto de partida.'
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
    if (ctx.deload) return res('deload', weights, floor.slice(), 'Semana leve: mesma carga, menos séries e mais repetições de sobra.');
    if (last.repMin !== item.repMin || last.repMax !== item.repMax) return res('faixa', weights, floor.slice(), 'A faixa de ' + unit + ' mudou. Ajuste a carga para caber nela.');
    const latest = history[history.length - 1];
    if (latest.pain) return res('dor', weights, floor.slice(), 'Houve dor da última vez: não aumente a carga. Se incomodar de novo, troque o exercício.');
    const top = mixed ? base : topW(last.sets);
    const gap = diffDays(ctx.today || today(), last.date);
    // Cerca de 10% a menos, em degraus inteiros a partir da carga usada, para o peso existir no equipamento.
    const lighter = w => { const v = step > 0 ? w - Math.max(1, Math.round(w * 0.1 / step)) * step : w * 0.9; return v > 0 ? round2(v) : w; };
    if (gap >= 14) return res('retorno', weights.map(lighter), floor.slice(), 'Faz ' + gap + ' dias desde a última vez. Recomece um pouco mais leve.');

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
  function isStalled(item, history, ackDate, since) {
    let usable = history.filter(h => !h.pain && !h.deload && !h.badDay && h.sets.length).slice(1); // a primeira é calibração
    if (since) usable = usable.filter(h => h.date >= since);
    const run = [];
    for (let i = usable.length - 1; i >= 0; i--) {
      const h = usable[i], next = run[0];
      if (h.repMin !== item.repMin || h.repMax !== item.repMax || h.planned !== item.sets) break;
      if (next && (referenceWeight(h.sets, h.repMin) !== referenceWeight(next.sets, next.repMin) || diffDays(next.date, h.date) >= 14)) break;
      if (ackDate && h.date <= ackDate) break;
      run.unshift(h);
    }
    if (run.length < 4) return false;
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
    const lastThree = sessions.slice().sort((a, b) => a.date.localeCompare(b.date) || a.startedAt - b.startedAt).slice(-3);
    const heavy = lastThree.filter(s => s.feel === 'pesado').length >= 2 || (lastThree.length === 3 && lastThree.every(s => s.badDay));
    const sum = h => h.sets.reduce((a, s) => a + s.r, 0) / h.sets.length;
    const falling = recent.length === 3 && sum(recent[1]) <= sum(recent[0]) * 0.9 && sum(recent[2]) <= sum(recent[1]) * 0.9;
    if (heavy || falling) return { kind: 'fadiga', text: 'Há sinais de cansaço acumulado. Uma semana leve costuma destravar mais do que forçar.', actions: ['deload'] };
    if (!X.BY_ID[item.ex].timed && rirs.length && rirs.reduce((a, b) => a + b, 0) / rirs.length > item.rir + 1) return { kind: 'esforco', text: 'Ainda sobram muitas repetições. Chegue mais perto do alvo de ' + item.rir + ' de sobra.' };
    if (profile.deficit) return { kind: 'deficit', text: 'Em dieta para perder peso, manter a carga já é um bom resultado.' + (profile.exp === 'retorno' ? ' Como você está voltando, ainda dá para buscar uma repetição a mais.' : '') };
    if (!rirs.length) return { kind: 'perguntar', text: 'Para sugerir o próximo passo, marque quantas repetições sobram em cada série nos próximos treinos.' };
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
    actions.push('swap');
    return { kind: 'mudar', text: 'Três treinos sem melhora, com bom esforço. Vale mudar uma coisa de cada vez.', actions };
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
      const stalled = isStalled(item, history, plan.ack && plan.ack[item.ex], plan.createdAt);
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
    const complete = w => !!w && w.done >= w.goal;
    const plates = Object.values(weeks).filter(complete).length;
    const first = Object.keys(weeks).sort()[0];
    let streak = complete(cur) ? 1 : 0, sinceForgive = 8;
    if (first) for (let k = addDays(current, -7); k >= first; k = addDays(k, -7)) {
      if (complete(weeks[k])) { streak++; sinceForgive++; }
      else if (sinceForgive >= 8 && complete(weeks[addDays(k, -7)])) sinceForgive = 0;
      else break;
    }
    return { done: cur.done, goal: cur.goal, plates, streak };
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
      avoid: arr(p.avoid).filter(known), deficit: !!p.deficit, superset: !!p.superset,
      steps: { maq: num(p.steps && p.steps.maq, 0.5, 20, 5), cabo: num(p.steps && p.steps.cabo, 0.5, 20, 2.5), halter: num(p.steps && p.steps.halter, 0.5, 10, 2), barra: num(p.steps && p.steps.barra, 0.5, 20, 2.5) }
    };
  }
  function cleanItem(i) {
    if (!i || !known(i.ex)) return null;
    const repMin = Math.round(num(i.repMin, 1, 120, 8));
    return {
      ex: i.ex, pr: Math.round(num(i.pr, 1, 3, 2)), sets: Math.round(num(i.sets, 1, 6, 3)), repMin,
      repMax: Math.round(num(i.repMax, repMin, 120, Math.max(repMin, 12))), rest: Math.round(num(i.rest, 0, 600, 90)),
      rir: Math.round(num(i.rir, 0, 4, 3)), ss: i.ss && idOk(i.ss) ? i.ss : null, pyramid: !!i.pyramid
    };
  }
  function cleanPlan(p) {
    if (!p || !idOk(p.id) || !Array.isArray(p.workouts) || !p.workouts.length) return null;
    const ack = {};
    Object.keys(p.ack || {}).forEach(k => { if (known(k) && isDate(p.ack[k])) ack[k] = p.ack[k]; });
    return {
      v: 1, id: p.id, createdAt: isDate(p.createdAt) ? p.createdAt : today(), split: str(p.split, 60),
      days: Math.round(num(p.days, 2, 6, 3)), minutes: num(p.minutes, 30, 90, 50), cardio: num(p.cardio, 0, 60, 15),
      level: num(p.level, 1, 2, 1), intensity: oneOf(p.intensity, INTENSITY, 'leve'), cleared: !!p.cleared, goal1: oneOf(p.goal1, GOALS, 'saude'), goal2: oneOf(p.goal2, GOALS, ''),
      workouts: p.workouts.slice(0, 6).map((w, i) => ({ id: String.fromCharCode(65 + i), name: str(w && w.name, 60), items: arr(w && w.items).map(cleanItem).filter(Boolean) })),
      notes: arr(p.notes).slice(0, 12).map(n => str(n, 300)), deloadUntil: isDate(p.deloadUntil) ? p.deloadUntil : null, ack
    };
  }
  function cleanSession(s) {
    if (!s || !idOk(s.id) || !isDate(s.date)) return null;
    return {
      v: 1, id: s.id, date: s.date, planId: idOk(s.planId) ? s.planId : '', workoutId: str(s.workoutId, 2), workoutName: str(s.workoutName, 60),
      startedAt: num(s.startedAt, 0, 9e15, 0), endedAt: num(s.endedAt, 0, 9e15, 0), feel: ['leve', 'certo', 'pesado'].includes(s.feel) ? s.feel : '',
      badDay: !!s.badDay, deload: !!s.deload, plannedTotal: Math.round(num(s.plannedTotal, 0, 200, 0)), durationMin: Math.round(num(s.durationMin, 0, 600, 0)), partial: !!s.partial, goalDays: Math.round(num(s.goalDays, 2, 6, 3)), cardioMin: num(s.cardioMin, 0, 300, 0),
      items: arr(s.items).filter(i => i && known(i.ex)).slice(0, 20).map(i => ({
        ex: i.ex, name: X.BY_ID[i.ex].name, planned: Math.round(num(i.planned, 1, 6, 3)), repMin: num(i.repMin, 1, 120, 8), repMax: num(i.repMax, 1, 120, 12),
        rir: num(i.rir, 0, 4, 3), pain: !!i.pain, skipped: !!i.skipped,
        sets: arr(i.sets).slice(0, 12).map(cleanSet)
      }))
    };
  }
  function cleanSet(x) {
    const set = { w: num(x && x.w, 0, 1000, 0), r: Math.round(num(x && x.r, 0, 600, 0)), rir: x && x.rir !== null && x.rir !== undefined ? num(x.rir, 0, 4, null) : null };
    if (x && x.at) set.at = num(x.at, 0, 9e15, 0);
    if (x && (x.auto === 1 || x.auto === -1)) set.auto = x.auto;
    return set;
  }
  // Treino em andamento, inclusive os salvos pela versão anterior.
  function cleanActive(d) {
    if (!d || !idOk(d.id) || !isDate(d.date) || !Array.isArray(d.items) || !d.items.length) return null;
    const items = [];
    for (const i of d.items) {
      if (!i || !known(i.ex) || !Array.isArray(i.sets)) return null;
      const item = cleanItem(Object.assign({}, i, { sets: i.planned }));
      items.push(Object.assign(item, { planned: Math.round(num(i.planned, 1, 6, 3)), sets: i.sets.slice(0, 12).map(cleanSet), pain: !!i.pain, skipped: !!i.skipped, replaced: !!i.replaced }));
    }
    const startedAt = num(d.startedAt, 0, 9e15, Date.now());
    return {
      id: d.id, planId: idOk(d.planId) ? d.planId : '', workoutId: str(d.workoutId, 2), workoutName: str(d.workoutName, 60), date: d.date, startedAt, deload: !!d.deload, items,
      idx: Math.round(num(d.idx, 0, items.length - 1, 0)), restEndsAt: num(d.restEndsAt, 0, 9e15, 0), restTotal: num(d.restTotal, 0, 900, 0),
      finishing: !!d.finishing, feel: ['leve', 'certo', 'pesado'].includes(d.feel) ? d.feel : 'certo', badDay: !!d.badDay, cardioMin: num(d.cardioMin, 0, 300, 0),
      lastAt: num(d.lastAt || d.updatedAt, 0, 9e15, startedAt), updatedAt: num(d.updatedAt, 0, 9e15, 0), view: d.view === 'focus' ? 'focus' : 'all', minimized: !!d.minimized,
      pauses: arr(d.pauses).slice(0, 20).map(p => ({ from: num(p && p.from, 0, 9e15, 0), to: num(p && p.to, 0, 9e15, 0) }))
    };
  }

  const api = {
    GOALS, EXPERIENCE, INTENSITY, EQUIPMENT, STEPS, MAJOR, PATTERN_NAMES, CLEARANCE_DAYS,
    today, addDays, diffDays, weekKey, toDate, effective, canTrain, strictestScreening, clearanceExpired, chooseSplit, buildPlan, estimateMinutes,
    weeklyVolume, volumeReport, alternatives, allowed, replaceItem, addItem, removeItem,
    isDeload, sessionItem, ceilings, floors, exposures, suggest, nextSet, workingWeight, referenceWeight, isStale, elapsedMs, durationMin, progressOf, cleanActive, isStalled, diagnose, review,
    counts, weekStats, nextWorkoutIndex, records, e1rm, cleanProfile, cleanPlan, cleanSession
  };
  root.Engine = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
