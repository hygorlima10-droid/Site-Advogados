/* Persistência. Na nuvem, cada pessoa só enxerga a própria pasta data/users/<id>/.
   Sem banco (arquivo aberto direto ou sem login), os dados ficam só neste navegador.
   Regra central: falha de leitura nunca é tratada como "não há dados". */
(function (root) {
  'use strict';
  let LS = 'anilha.v1.'; // na nuvem, ganha o id da pessoa para não misturar contas no mesmo aparelho
  const local = {
    get(k) { try { return JSON.parse(localStorage.getItem(LS + k)); } catch (e) { return null; } },
    set(k, v) { try { v === null ? localStorage.removeItem(LS + k) : localStorage.setItem(LS + k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };
  const timeout = (p, ms) => new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('timeout')), ms);
    p.then(v => { clearTimeout(t); res(v); }, e => { clearTimeout(t); rej(e); });
  });
  const clone = v => v === undefined || v === null ? null : JSON.parse(JSON.stringify(v));

  let db = null, base = '', downloads = null, onError = () => {};
  const queues = {};   // uma escrita por documento por vez; só o valor mais novo é enviado
  const failed = new Map();
  // Envio que falhou é refeito sozinho: depois de 5 s, 15 s, 45 s e a cada 2 min, e quando a rede ou a tela voltam.
  let again = 0, tries = 0;
  function later() {
    if (again || !failed.size) return;
    again = setTimeout(() => { again = 0; tries++; retry(); }, [5000, 15000, 45000, 120000][Math.min(tries, 3)]);
  }
  const soon = () => { if (!failed.size) return; clearTimeout(again); again = 0; tries = 0; retry(); };
  if (root.addEventListener) root.addEventListener('online', soon);
  if (root.document) root.document.addEventListener('visibilitychange', () => { if (!root.document.hidden) soon(); });

  let offline = false;
  const LAST = 'anilha.v1.lastUid';
  let turn = 0; // cada tentativa de abrir tem um número: a resposta atrasada de uma antiga não muda mais nada
  const stored = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  function mode() { return offline ? 'offline' : db ? 'cloud' : 'local'; }

  // Só consulta: diz se há um treino ou um cardio deste aparelho para continuar, sem mudar de modo.
  function copyHere() {
    let uid = null;
    try { uid = localStorage.getItem(LAST); } catch (e) { return null; }
    if (!uid) return null;
    const at = k => stored('anilha.v1.u.' + uid + '.' + k), cache = at('cache'), active = at('active'), cardio = at('cardioDraft');
    return cache && cache.profile && cache.plan && (active || cardio) ? { active: !!active } : null;
  }
  // Quem usou o modo "só neste navegador" tem dados fora da pasta da conta.
  const hasLocalOnly = () => !!(stored('anilha.v1.active') || (stored('anilha.v1.sessions') || []).length);

  // Sem conexão: segue com o que este aparelho guardou da última vez. null = não há o que continuar.
  function initOffline() {
    let uid = null;
    try { uid = localStorage.getItem(LAST); } catch (e) { return null; }
    if (!uid) return null;
    turn++;
    LS = 'anilha.v1.u.' + uid + '.'; db = null; offline = true;
    const cache = local.get('cache'), active = local.get('active');
    if (!cache || !cache.profile || !cache.plan || !(active || local.get('cardioDraft'))) { offline = false; return null; }
    const sessions = (cache.sessions || []).concat((local.get('pending') || []).filter(p => !(cache.sessions || []).some(s => s.id === p.id)));
    return { profile: cache.profile, plan: cache.plan, active, sessions, medals: cache.medals, cardio: cache.cardio && withPending(cache.cardio) };
  }
  // Registros de cardio que ainda não chegaram à conta.
  const withPending = c => ({ state: c.state, log: c.log.concat((local.get('pendingCardio') || []).filter(p => !c.log.some(x => x.id === p.id))) });

  // A cópia desta mesma pessoa, sem mudar nada: serve só para mostrar enquanto a conta não responde.
  function peek() {
    const cache = local.get('cache');
    if (!cache || !cache.profile || !cache.plan) return null;
    const sessions = (cache.sessions || []).concat((local.get('pending') || []).filter(p => !(cache.sessions || []).some(s => s.id === p.id)));
    return { profile: cache.profile, plan: cache.plan, sessions, active: local.get('active'), cardio: cache.cardio && withPending(cache.cardio) };
  }

  async function init(errorHandler, localOnly, early) {
    onError = errorHandler || onError;
    const mine = ++turn;
    const claude = root.claude;
    // Nada muda antes de a conta responder: quem estiver sem conexão continua gravando no mesmo lugar.
    if (!localOnly && claude && claude.use) {
      // use() é pedido uma vez por página: desistir por prazo faria perder a resposta. A tela avisa se demorar.
      Promise.resolve(claude.use('downloads')).then(dl => { downloads = dl; }, () => {});
      const [d, user] = await Promise.all([claude.use('db'), claude.use('user')]);
      const uid = user ? await Promise.resolve(user.id()) : null;
      if (mine !== turn) throw new Error('stale');
      // Banco indisponível não é conta nova: quem decide seguir só no navegador é a pessoa.
      if (!d || !uid) throw new Error('nodb');
      offline = false; db = d; base = 'data/users/' + uid; LS = 'anilha.v1.u.' + uid + '.';
      try { localStorage.setItem(LAST, uid); } catch (e) { /* sem armazenamento local */ }
    } else { offline = false; db = null; LS = 'anilha.v1.'; }
    const job = load();
    if (db && early) {
      // Só depois de saber quem é a pessoa, e só se a conta demorar.
      const t = setTimeout(() => { const copy = peek(); if (copy) early(copy); }, 1500);
      job.then(() => clearTimeout(t), () => clearTimeout(t));
    }
    return job;
  }

  async function readDoc(name) {
    const snap = await timeout(db.doc(base + '/' + name).get(), 12000);
    if (!snap.exists && snap.metadata && snap.metadata.fromCache) throw new Error('unconfirmed');
    return snap.exists ? clone(snap.data()) : null;
  }
  const sessionsRef = () => db.collection(base + '/log/sessions');
  const cardioRef = () => db.collection(base + '/log/cardio');
  // null = a conta não respondeu: o cardio fica indisponível e nada é gravado por cima.
  async function loadCardio() {
    try {
      const [state, snap] = await Promise.all([readDoc('cardio'), timeout(cardioRef().orderBy('date', 'desc').limit(1000).get(), 12000)]);
      if (snap.empty && snap.metadata && snap.metadata.fromCache) return null;
      return { state, log: snap.docs.map(d => clone(d.data())) };
    } catch (e) { return null; }
  }

  async function load() {
    const started = turn;
    if (!db) return { profile: local.get('profile'), plan: local.get('plan'), active: local.get('active'), sessions: local.get('sessions') || [], medals: local.get('medals'), cardio: { state: local.get('cardio'), log: local.get('cardioLog') || [] } };
    // Falha ao ler as medalhas não trava o app: ficam desconhecidas e nada é gravado por cima.
    const [profile, plan, active, snap, medals, cardio] = await Promise.all([
      readDoc('profile'), readDoc('plan'), readDoc('active'),
      timeout(sessionsRef().orderBy('date', 'desc').limit(1000).get(), 15000),
      readDoc('medals').catch(() => undefined),
      loadCardio()
    ]);
    if (started !== turn) throw new Error('stale'); // a pessoa seguiu sem conexão enquanto a conta era lida
    if (snap.empty && snap.metadata && snap.metadata.fromCache) throw new Error('unconfirmed');
    const sessions = snap.docs.map(d => clone(d.data()));

    // Treinos que não chegaram ao banco numa visita anterior.
    const pending = local.get('pending') || [];
    for (const s of pending) if (!sessions.some(x => x.id === s.id)) { sessions.push(s); saveSession(s); }

    // Rascunho: vale o mais novo entre este aparelho e o banco.
    const mine = local.get('active');
    let draft = active && active.draft ? active.draft : null;
    if (mine && (!active || (mine.updatedAt || 0) > (active.updatedAt || 0))) draft = mine;
    const cleared = local.get('cleared') || 0;
    if (draft && (sessions.some(s => s.id === draft.id) || (draft.updatedAt || 0) <= cleared)) draft = null;
    if (draft) local.set('active', draft); // o treino aberto em outro aparelho também fica guardado neste
    // O que só existe neste aparelho sobe agora, sem esperar a próxima série.
    if (draft && draft === mine) { const body = { updatedAt: mine.updatedAt, draft: clone(mine) }; write('active', () => db.doc(base + '/active').set(body)); }
    const kept = medals === undefined ? (local.get('cache') || {}).medals : medals;
    if (cardio) for (const c of local.get('pendingCardio') || []) { if (cardio.log.some(x => x.id === c.id)) dropPending(c.id); else { cardio.log.push(c); saveCardio(c); } }
    const keptCardio = cardio || (local.get('cache') || {}).cardio;
    local.set('cache', { profile, plan, medals: kept, cardio: keptCardio, sessions: sessions.slice().sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 60) });
    // Sem resposta da conta, vale a última cópia deste aparelho; sem cópia, o cardio fica indisponível.
    return { profile, plan, active: draft, sessions, medals, cardio: cardio || (keptCardio ? withPending(keptCardio) : null) };
  }

  function write(path, run) {
    const q = queues[path] || (queues[path] = { busy: null, next: null });
    q.next = run;
    failed.delete(path); // um valor mais novo substitui o que tinha falhado
    if (q.busy) return q.busy;
    q.busy = (async () => {
      while (q.next) {
        const job = q.next; q.next = null;
        try {
          try { await timeout(job(), 15000); }
          catch (e) {
            if (e && e.code === 'unavailable') { await new Promise(r => setTimeout(r, 900 + Math.random() * 600)); await timeout(job(), 15000); }
            else throw e;
          }
          failed.delete(path);
        } catch (e) { failed.set(path, q.next || job); q.next = null; onError(e); q.busy = null; later(); return false; }
      }
      q.busy = null;
      if (!failed.size) tries = 0;
      return true;
    })();
    return q.busy;
  }
  function retry() {
    const jobs = [...failed.entries()]; failed.clear();
    return Promise.all(jobs.map(([p, j]) => queues[p] && queues[p].busy ? queues[p].busy : write(p, j)));
  }

  // Cópia do que está na conta, para continuar um treino sem conexão. Atualizada antes de cada envio.
  function keep(change) {
    const c = local.get('cache') || { profile: null, plan: null, sessions: [] };
    change(c);
    c.sessions = (c.sessions || []).sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 60);
    local.set('cache', c);
  }

  function saveDoc(name, value) {
    const data = clone(value);
    if (offline) return Promise.resolve(false); // sem conexão, ficha e perfil não mudam
    if (db) keep(c => { c[name] = data; });
    if (!db) { local.set(name, data); return Promise.resolve(true); }
    return write(name, () => db.doc(base + '/' + name).set(data));
  }
  const saveProfile = p => saveDoc('profile', p);
  const savePlan = p => saveDoc('plan', p);
  const saveMedals = m => saveDoc('medals', m);
  // Leitura atual, para somar com o que outro aparelho gravou. Falha se não der para confirmar.
  async function readMedals() {
    if (offline) throw new Error('offline');
    return db ? readDoc('medals') : local.get('medals');
  }
  // O que já foi mostrado fica também neste aparelho: se a gravação falhar, não se comemora de novo.
  const seenMedals = () => local.get('seen') || {};
  const rememberSeen = seen => local.set('seen', Object.assign(seenMedals(), seen));
  function saveActive(draft) {
    const stamp = Date.now();
    if (draft) draft.updatedAt = stamp;
    local.set('active', clone(draft));
    if (!draft) local.set('cleared', stamp); // para um descarte sem conexão não "ressuscitar" o rascunho do banco
    if (!db) return Promise.resolve(true);
    const body = { updatedAt: stamp, draft: clone(draft) };
    return write('active', () => db.doc(base + '/active').set(body));
  }
  async function saveSession(session) {
    const data = clone(session);
    if (offline) return local.set('pending', (local.get('pending') || []).filter(s => s.id !== data.id).concat(data));
    if (!db) {
      const all = (local.get('sessions') || []).filter(s => s.id !== data.id);
      all.push(data);
      return local.set('sessions', all);
    }
    keep(c => { c.sessions = (c.sessions || []).filter(s => s.id !== data.id).concat(data); });
    const pending = (local.get('pending') || []).filter(s => s.id !== data.id);
    pending.push(data); local.set('pending', pending);
    const done = await write('s/' + data.id, () => sessionsRef().doc(data.id).set(data));
    if (done) local.set('pending', (local.get('pending') || []).filter(s => s.id !== data.id));
    return done;
  }
  async function deleteSession(id) {
    local.set('pending', (local.get('pending') || []).filter(s => s.id !== id));
    if (offline) return false;
    if (!db) return local.set('sessions', (local.get('sessions') || []).filter(s => s.id !== id));
    keep(c => { c.sessions = (c.sessions || []).filter(s => s.id !== id); });
    return write('s/' + id, () => sessionsRef().doc(id).delete());
  }
  // ---------- cardio ----------
  // Fila, cópia e documentos próprios: um registro de cardio nunca entra em log/sessions.
  const keepCardio = change => keep(c => { c.cardio = c.cardio || { state: null, log: [] }; change(c.cardio); });
  function saveCardioState(state) {
    const data = clone(state);
    if (offline) return Promise.resolve(false);
    if (!db) return Promise.resolve(local.set('cardio', data));
    keepCardio(c => { c.state = data; });
    return write('cardio', () => db.doc(base + '/cardio').set(data));
  }
  async function readCardioState() {
    if (offline) throw new Error('offline');
    return db ? readDoc('cardio') : local.get('cardio');
  }
  const dropPending = id => local.set('pendingCardio', (local.get('pendingCardio') || []).filter(c => c.id !== id));
  async function saveCardio(entry) {
    const data = clone(entry);
    if (!db && !offline) return local.set('cardioLog', (local.get('cardioLog') || []).filter(c => c.id !== data.id).concat(data));
    dropPending(data.id);
    const kept = local.set('pendingCardio', (local.get('pendingCardio') || []).concat(data));
    if (offline) return kept;
    keepCardio(c => { c.log = c.log.filter(x => x.id !== data.id).concat(data); });
    const done = await write('c/' + data.id, () => cardioRef().doc(data.id).set(data));
    if (done) dropPending(data.id);
    return done;
  }
  async function deleteCardio(id) {
    dropPending(id);
    if (offline) return false;
    if (!db) return local.set('cardioLog', (local.get('cardioLog') || []).filter(c => c.id !== id));
    keepCardio(c => { c.log = c.log.filter(x => x.id !== id); });
    return write('c/' + id, () => cardioRef().doc(id).delete());
  }
  // O cronômetro em andamento fica só neste aparelho: recarregar a página não perde tempo.
  const cardioDraft = () => local.get('cardioDraft');
  // Ajustes do cardio ainda não confirmados na conta.
  const cardioUnsaved = () => local.get('cardioUnsaved');
  const saveCardioUnsaved = s => local.set('cardioUnsaved', clone(s));
  const saveCardioDraft = d => local.set('cardioDraft', clone(d));

  async function deleteAll(sessions) {
    const unsent = (local.get('pendingCardio') || []).concat(((local.get('cache') || {}).cardio || {}).log || []).map(c => c.id);
    ['profile', 'plan', 'active', 'medals', 'seen', 'sessions', 'pending', 'cache', 'cleared', 'cardio', 'cardioLog', 'cardioDraft', 'pendingCardio', 'cardioUnsaved'].forEach(k => local.set(k, null));
    if (!db) return true;
    let ok = true;
    const snap = await timeout(sessionsRef().limit(1000).get(), 15000);
    const ids = new Set(snap.docs.map(d => d.id).concat(sessions.map(s => s.id)));
    for (const id of ids) ok = (await write('s/' + id, () => sessionsRef().doc(id).delete())) && ok;
    const cardio = await timeout(cardioRef().limit(1000).get(), 15000);
    for (const id of new Set(cardio.docs.map(d => d.id).concat(unsent))) ok = (await write('c/' + id, () => cardioRef().doc(id).delete())) && ok;
    // O perfil sai por último: se a conexão cair no meio, o app reabre no questionário ou na ficha, nunca pela metade.
    for (const name of ['cardio', 'medals', 'active', 'plan', 'profile']) ok = (await write(name, () => db.doc(base + '/' + name).delete())) && ok;
    return ok;
  }

  root.Store = { init, initOffline, copyHere, hasLocalOnly, retry, mode, saveProfile, savePlan, saveMedals, readMedals, seenMedals, rememberSeen, saveActive, saveSession, deleteSession, saveCardio, deleteCardio, saveCardioState, readCardioState, cardioDraft, saveCardioDraft, cardioUnsaved, saveCardioUnsaved, deleteAll, downloads: () => downloads };
})(window);
