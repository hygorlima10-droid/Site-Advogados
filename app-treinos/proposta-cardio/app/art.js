/* Desenho da barra, das anilhas e das medalhas.
   Barra: fotografias de estúdio pré-calculadas (Blender/Cycles), uma por quantidade de anilhas, e peças soltas para a animação.
   Medalhas: medal3d.js desenha em tempo real a que está em destaque; a grade usa imagens prontas do mesmo desenho. */
(function (root) {
  'use strict';
  const reduced = () => root.Motion.reduced();
  const BAR = 'img/bar/', MED = 'img/med/';
  function defs() {
    const f = document.fonts, font = '700 20px "Barlow Condensed"';
    if (f && f.load && !f.check(font)) f.load(font).then(() => { root.Medal3D.reset(); live.forEach(c => { c.key = ''; }); wake(); }).catch(() => {});
    new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
    ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach(t => addEventListener(t, wake, { passive: true, capture: true }));
    addEventListener('visibilitychange', wake); addEventListener('resize', wake);
    scan();
  }

  // ---------- barra ----------
  // [kg, raio, espessura], uma anilha por semana. As medidas saem da cena 3D (src/barra.py).
  const PLATES = [[25, 2.25, .60], [20, 2.03, .55], [15, 1.79, .49], [10, 1.55, .44], [5, 1.27, .38], [2.5, 1.0, .33]];
  const AXIS = [0.06427, 0.00678], ORIGIN = [0.50321, 0.47499], XS = [0, 0.622, 1.194, 1.706, 2.168, 2.57], TIPS = [0, 0.622, 1.194, 1.706, 2.168, 2.57, 2.922];   // em frações da largura
  const SLEEVE = 3.95;
  function barbell(count, label) {
    const n = Math.max(0, Math.min(PLATES.length, count));
    return `<div class="bar-svg" data-n="${n}" role="img" aria-label="${label}"><img class="bar-still" src="${BAR}s${n}.webp" width="1200" height="498" alt="" decoding="async"></div>`;
  }
  const ready = src => { const i = new Image(); i.src = src; return i.decode ? i.decode().then(() => i) : new Promise((ok, no) => { i.onload = () => ok(i); i.onerror = no; }); };
  // Recortes da animação: [x, y, l, a no atlas, x, y, l, a na foto de 1200 x 498]. Gerado por src/empacotar_barra.py.
  const CUTS = {kb:{bar:[0,0,920,135,0,157,920,135],floor:[0,137,400,166,0,0,1200,498]},k0:{p:[0,0,276,422,489,28,276,422],v:[278,0,294,76,626,216,294,76],c:[0,424,886,118,5,172,886,118],g:[0,544,400,166,0,0,1200,498],d:[402,544,400,166,0,0,1200,498]},k1:{p:[0,0,250,382,548,53,250,382],v:[252,0,249,72,671,220,249,72],c:[0,384,839,411,5,38,839,411],g:[0,797,400,164,0,5,1200,493],d:[402,797,280,119,361,142,839,356]},k2:{p:[0,0,220,337,605,80,220,337],v:[222,0,208,67,712,225,208,67],c:[0,339,563,403,283,40,563,403],g:[0,744,400,164,0,5,1200,493],d:[0,910,255,151,435,44,765,454]},k3:{p:[0,0,191,292,657,106,191,292],v:[193,0,171,63,749,229,171,63],c:[0,294,882,404,8,40,882,404],g:[0,700,388,136,37,90,1163,408],d:[390,700,249,94,452,217,748,281]},k4:{p:[0,0,157,240,707,136,157,240],v:[159,0,139,60,781,232,139,60],c:[0,242,605,404,282,40,605,404],g:[0,648,400,164,0,5,1200,493],d:[0,814,217,79,548,262,652,236]},k5:{p:[0,0,126,190,752,164,126,190],v:[128,0,111,57,809,235,111,57],c:[0,192,565,404,284,40,565,404],g:[0,598,268,161,397,15,803,483],d:[270,598,188,35,558,392,565,106]},c1:{p:[0,0,78,112,629,178,78,112],v:[80,0,252,72,668,220,252,72],c:[0,114,765,412,0,35,765,412],d:[0,528,172,28,361,415,516,83]},c2:{p:[0,0,78,112,673,183,78,112],v:[80,0,207,67,713,225,207,67],c:[0,114,797,402,0,35,797,402],d:[0,518,146,21,524,435,439,63]},c3:{p:[0,0,79,112,712,187,79,112],v:[81,0,168,63,752,229,168,63],c:[0,114,825,410,0,34,825,410],d:[0,526,118,15,558,436,353,45]},c4:{p:[0,0,78,112,748,191,78,112],v:[80,0,132,59,788,233,132,59],c:[0,114,848,410,0,34,848,410],d:[0,526,183,27,366,418,550,80]},c5:{p:[0,0,79,112,779,194,79,112],v:[81,0,101,56,819,236,101,56],c:[0,114,862,411,0,34,862,411],d:[0,527,135,26,558,421,404,77]},c6:{p:[0,0,79,112,806,197,79,112],v:[81,0,74,53,846,239,74,53],c:[0,114,874,411,0,34,874,411],d:[0,527,226,29,376,411,677,87]}};
  const clamp = t => Math.max(0, Math.min(1, t)), soft = t => { t = clamp(t); return t * t * (3 - 2 * t); };
  // Deslize: solta na ponta, ganha velocidade, bate na peça anterior e recua um nada. Devolve a distância que falta (1 a 0).
  const travel = u => u < .2 ? 1 - .14 * (1 - (1 - u / .2) ** 2) : u < .84 ? .86 * (1 - ((u - .2) / .64) ** 1.8) : u < 1 ? .012 * Math.sin((u - .84) / .16 * Math.PI) : 0;
  /* As peças entram pela ponta da manga levando a própria sombra. Cada uma tem: a foto da peça, a sombra dela sozinha no chão (g),
     a sombra que ela acrescenta quando encostada (d), a vizinha já com a sombra e o reflexo do contato (c) e a ponta da manga que passa à frente (v).
     Conforme a distância diminui, g dá lugar a d e c aparece: encostada, a soma é igual à foto final. */
  function loadBar(el, onlyLast) {
    const n = el ? +el.dataset.n : 0;
    if (!n || !el.animate || reduced() || el.querySelector('.bar-rig')) return;
    const still = el.querySelector('.bar-still'); still.style.opacity = 0;
    let done = false;
    const finish = () => { done = true; still.style.opacity = ''; const r = el.querySelector('.bar-rig'); if (r) r.remove(); };
    const late = setTimeout(finish, 2000);                    // rede lenta: mostra a foto pronta, sem animar
    const names = ['kb', ...PLATES.slice(0, n).map((_, i) => 'k' + i), 'c' + n];
    Promise.all([ready(still.src), ...names.map(k => ready(BAR + k + '.webp'))]).then(([, ...imgs]) => {
      clearTimeout(late);
      if (done || !el.isConnected) return finish();
      const cv = document.createElement('canvas'), W = Math.round(el.clientWidth * Math.min(3, devicePixelRatio || 1)), z = W / 1200;
      cv.className = 'bar-rig'; cv.width = W; cv.height = Math.round(498 * z);
      const g = cv.getContext('2d'), low = document.createElement('canvas'); low.width = 400; low.height = 166; const f = low.getContext('2d');
      const img = Object.fromEntries(names.map((k, i) => [k, imgs[i]])), ax = AXIS[0] * 1200, ay = AXIS[1] * 1200;
      const put = (c, name, key, a, dx = 0, dy = 0) => { const q = CUTS[name][key]; if (a > .003) { c.globalAlpha = a; c.drawImage(img[name], q[0], q[1], q[2], q[3], q[4] + dx, q[5] + dy, q[6], q[7]); } };
      // peças em ordem de entrada: face = onde a manga reaparece à frente da peça
      let at = onlyLast ? 200 : 60;
      const parts = PLATES.slice(0, n).map(([, r, t], i) => {
        const rest = onlyLast && i < n - 1, p = { name: 'k' + i, x: XS[i], face: XS[i] + t * .7 + .04, w: r / 2.25, t0: rest ? -1e4 : at, ms: 520 + i * 12 };
        if (!rest) at += 200; return p;
      });
      const prev = parts[n - 1]; parts.push({ name: 'c' + n, x: TIPS[n], face: TIPS[n] + .39, w: .25, t0: prev.t0 + prev.ms * .84 + 40, ms: 460 });
      const end = parts[n].t0 + parts[n].ms + 40, fade = [f.createLinearGradient(0, 166, 0, 149.4), f.createLinearGradient(400, 0, 360, 0)];
      fade.forEach(k => { k.addColorStop(0, 'rgba(0,0,0,0)'); k.addColorStop(1, '#000'); });
      const frame = t => {
        let jx = 0, jy = 0, rot = 0;
        parts.forEach(p => {
          const u = clamp((t - p.t0) / p.ms), run = SLEEVE - p.x + .5, away = travel(u) * run;
          p.dx = away * ax; p.dy = away * ay; p.a = soft(u / .12); p.near = soft(1 - away / 1.1); p.touch = soft(1 - away / .55); p.tilt = Math.sin(u * 9) * .012 * clamp(away);
          const h = (t - p.t0 - p.ms * .84) / 240;              // a barra acusa o golpe
          if (h > 0 && h < 1) { const k = Math.sin(h * Math.PI * 2) * (1 - h) * p.w; jx -= k * 3; jy += k * 5; rot += k * .0032; }
        });
        // chão
        f.setTransform(1, 0, 0, 1, 0, 0); f.globalCompositeOperation = 'source-over'; f.clearRect(0, 0, 400, 166); f.setTransform(1 / 3, 0, 0, 1 / 3, 0, 0);
        put(f, 'kb', 'floor', 1);
        parts.forEach(p => { if (CUTS[p.name].g) put(f, p.name, 'g', p.a * (1 - p.near), p.dx, p.dy); put(f, p.name, 'd', p.a * p.near, p.dx, p.dy); });
        f.setTransform(1, 0, 0, 1, 0, 0); f.globalAlpha = 1; f.globalCompositeOperation = 'destination-in'; fade.forEach(k => { f.fillStyle = k; f.fillRect(0, 0, 400, 166); });
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, cv.height); g.globalAlpha = 1; g.drawImage(low, 0, 0, W, cv.height);
        // barra e peças
        const px = 420, py = 200, c = Math.cos(rot), s = Math.sin(rot);
        g.setTransform(z * c, z * s, -z * s, z * c, z * (px - c * px + s * py + jx), z * (py - s * px - c * py + jy));
        put(g, 'kb', 'bar', 1);
        parts.forEach(p => {
          if (!p.a) return;
          put(g, p.name, 'c', p.a * p.touch);
          const cx = ORIGIN[0] * 1200 + ax * p.x + p.dx, cy = 200 + p.dy; g.save(); g.translate(cx, cy); g.rotate(p.tilt); g.translate(-cx, -cy); put(g, p.name, 'p', p.a, p.dx, p.dy); g.restore();
          // manga à frente da peça
          const x = ORIGIN[0] * 1200 + ax * p.face + p.dx, y = ORIGIN[1] * 498 + ay * p.face + p.dy;
          if (x < 1200) { g.save(); g.beginPath(); g.rect(x, 0, 1200, 498); g.ellipse(x, y, 13, 23.5, 0, 0, 7); g.clip(); put(g, 'kb', 'bar', 1); put(g, p.name, 'v', p.touch); g.restore(); }
        });
      };
      const t0 = performance.now(); frame(0); el.append(cv);
      const step = now => {
        if (done || !el.isConnected) return finish();
        const t = now - t0; frame(Math.min(t, end));
        if (t < end) return requestAnimationFrame(step);
        still.style.opacity = ''; done = true; cv.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }).onfinish = () => cv.remove();
      };
      requestAnimationFrame(step);
    }).catch(() => { clearTimeout(late); finish(); });
  }

  // ---------- medalhas ----------
  const MEDALS = [
    { id: 'first', name: 'Primeiro treino', metal: 'bronze', enamel: 'red', family: 'VOLUME', need: 1, unit: 'treino', text: 'Você começou. É o treino mais difícil de todos.' },
    { id: 'week1', name: 'Primeira semana', metal: 'bronze', enamel: 'blue', family: 'CONSTÂNCIA', need: 1, unit: 'semana', text: 'Todos os treinos de uma semana, feitos.' },
    { id: 'evo', name: 'Primeira evolução', metal: 'bronze', enamel: 'green', family: 'PROGRESSO', need: 1, unit: 'evolução', text: 'Mais carga ou mais repetições que a sua melhor marca, sem chegar ao limite e sem dor.' },
    { id: 't10', name: '10 treinos', metal: 'steel', enamel: 'red', family: 'VOLUME', need: 10, unit: 'treinos', text: 'Dez treinos registrados. Já é hábito começando.' },
    { id: 'streak4', name: '4 semanas seguidas', metal: 'steel', enamel: 'blue', family: 'CONSTÂNCIA', need: 4, unit: 'semanas', text: 'Um mês inteiro aparecendo.' },
    { id: 'cycle', name: '6 semanas de ficha', metal: 'gold', enamel: 'green', family: 'PROGRESSO', need: 6, unit: 'semanas', text: 'Seis semanas treinando com a mesma ficha.' },
    { id: 't50', name: '50 treinos', metal: 'gold', enamel: 'red', family: 'VOLUME', need: 50, unit: 'treinos', text: 'Cinquenta vezes você escolheu treinar.' },
    { id: 'back', name: 'De volta', metal: 'steel', enamel: 'green', family: 'PROGRESSO', need: 1, unit: 'retorno', text: 'Voltar depois de parar também é conquista.' },
    { id: 't100', name: '100 treinos', metal: 'gold', enamel: 'iron', family: 'VOLUME', need: 100, unit: 'treinos', text: 'Cem treinos. Pouca gente chega aqui.' }
  ];
  // Cardio: grupo à parte, para não mexer na contagem "x de 9".
  const CARDIO_MEDALS = [
    { id: 'cardio1', name: 'Primeiro cardio', metal: 'bronze', enamel: 'teal', family: 'CARDIO', need: 1, unit: 'cardio', text: 'Dez minutos ou mais. O fôlego também se treina.' },
    { id: 'lap1', name: 'Primeira volta', metal: 'steel', enamel: 'teal', family: 'CARDIO', need: 1, unit: 'semana', text: 'Primeira meta semanal de cardio cumprida: a esfera deu a volta inteira.' },
    { id: 'both', name: 'Semana completa', metal: 'gold', enamel: 'teal', family: 'CARDIO', need: 1, unit: 'semana', text: 'Musculação e cardio, as duas metas na mesma semana.' },
    { id: 'm1000', name: '1.000 minutos', metal: 'gold', enamel: 'iron', family: 'CARDIO', need: 1000, unit: 'minutos', text: 'Mil minutos de cardio somados, um de cada vez.' }
  ];
  const BY_ID = Object.fromEntries([...MEDALS, ...CARDIO_MEDALS].map(m => [m.id, m]));

  // Emblemas próprios, numa grade de -50 a 50.
  const rr = (x, y, w, h, r = 3) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`;
  const dumbbell = (s = 1) => [[-6.5 * 1, -4.5, 13, 9, 1], [-22, -19, 14, 38, 5], [8, -19, 14, 38, 5], [-32, -12, 8, 24, 3], [24, -12, 8, 24, 3]]
    .map(([x, y, w, h, r]) => rr(x * s, y * s, w * s, h * s, r * s)).join('');
  const arc = (r1, r2, a0, a1) => {
    const p = (r, a) => `${(r * Math.cos(a * Math.PI / 180)).toFixed(2)} ${(r * Math.sin(a * Math.PI / 180)).toFixed(2)}`;
    const big = a1 - a0 > 180 ? 1 : 0;
    return `M${p(r2, a0)}A${r2} ${r2} 0 ${big} 1 ${p(r2, a1)}L${p(r1, a1)}A${r1} ${r1} 0 ${big} 0 ${p(r1, a0)}z`;
  };

  const dot = (x, y, r) => `M${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}z`;
  const ring = (y, ro, ri) => dot(0, y, ro) + `M${ri} ${y}A${ri} ${ri} 0 1 0 ${-ri} ${y}A${ri} ${ri} 0 1 0 ${ri} ${y}z`;
  // Retângulo de b até t a partir de (0, y), girado de a graus: ponteiro e botões do cronômetro.
  const spoke = (y, a, w, b, t) => { const c = Math.cos(a * Math.PI / 180), n = Math.sin(a * Math.PI / 180), p = (u, v) => `${(u * c + v * n).toFixed(2)} ${(y + u * n - v * c).toFixed(2)}`; return `M${p(-w / 2, t)}L${p(w / 2, t)}L${p(w / 2, b)}L${p(-w / 2, b)}z`; };
  const watch = (y, ro, ri, k) => ring(y, ro, ri) + rr(-3.5 * k, y - ro - 4 * k, 7 * k, 5.5 * k, .5 * k) + rr(-7.5 * k, y - ro - 11 * k, 15 * k, 7.5 * k, 2 * k);

  function emblem(id) {
    switch (id) {
      case 'cardio1': return { d: watch(6, 35, 26, 1) + spoke(6, 45, 9, 36, 43) + spoke(6, -45, 9, 36, 43) + dot(0, 6, 5.5) + spoke(6, 48, 4.6, 3, 19) + [90, 180, 270, 0].map(a => spoke(6, a, 4, 17.5, 23)).join('') };
      case 'lap1': return { d: arc(26, 38, -66, 246) + dot(0, -32, 9.5) + 'M-16 1L-10.5 -4.5L-3.5 2.5L11 -13L16.5 -7.5L-3.5 13.5z' };
      case 'both': return { d: watch(5, 40, 31.5, 1) + dumbbell(.82).replace(/M(\S+) (\S+?)h/g, (_, x, y) => `M${x} ${+y + 5}h`) };
      case 'm1000': return { text: '1.000', size: 39, dy: 23, d: watch(3, 13, 8.6, .55) + spoke(3, 45, 2.6, 0, 6) };
      case 'first': return { d: dumbbell(1.18), rot: -35 };
      case 'week1': return { d: [-31, -9, 13].map(x => rr(x, -18, 18, 36, 6)).join(''), cut: 'M-27 1l4 4 7-9M-5 1l4 4 7-9M17 1l4 4 7-9' };
      case 'evo': return { d: [0, 1, 2].map(c => Array.from({ length: c + 1 }, (_, i) => rr(-35 + c * 25, 20 - i * 13, 20, 10, 4)).join('')).join('') + 'M-36 -2L18 -36l-9 -1 1 -7 24 1 -6 23 -7 -2 3 -8L-30 7z' };
      case 'streak4': return { text: '4', size: 56, dy: 27, d: rr(-36, -2.5, 70, 5, 2) + rr(-31, -11, 5, 22, 1.5) + rr(-23, -14, 9, 28, 3) + rr(-12, -12, 9, 24, 3) + rr(-1, -10, 9, 20, 3) + rr(10, -8, 9, 16, 3) };
      case 'cycle': return { d: Array.from({ length: 6 }, (_, i) => arc(25, 40, i * 60 - 87, i * 60 - 33)).join('') + 'M17 0A17 17 0 1 1 -17 0A17 17 0 1 1 17 0zM7 0A7 7 0 1 0 -7 0A7 7 0 1 0 7 0z' };
      case 'back': return { d: arc(29, 39, -55, 235) + 'M23 -41L25 -16L2 -26z' + dumbbell(.56) };
      default: { const t = id.slice(1); return { text: t, size: t.length > 2 ? 38 : 50, d: dumbbell(.5), dy: 25 }; }
    }
  }

  // Medalha da grade: imagem pronta (mesmo desenho e mesma luz da versão em tempo real).
  const pic = (id, locked) => `<img class="coin-svg" src="${MED}${locked ? 'b' : 'g'}-${id}.webp" width="304" height="304" alt="" decoding="async">`;
  const coin = (id, { locked = false, detail = false } = {}) => detail ? coin3d(id, '', true) : pic(id, locked);
  // Medalha viva. .c-spin guarda só o ângulo (CSS ou animação); o canvas acompanha.
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const coin3d = (id, date, locked) => `<div class="c3d" data-id="${id}" data-date="${esc(date || '')}"${locked ? ' data-locked="1"' : ''}><div class="c-floor"></div><div class="c-fall"><div class="c-spin"></div><img class="c-wait" src="${MED}${locked ? 'b' : 'g'}-${id}.webp" alt=""><canvas class="c-gl" aria-hidden="true"></canvas></div></div>`;

  // Sem WebGL2: as mesmas imagens, girando como cartão de duas faces.
  function flat(c) {
    const m = BY_ID[c.id];
    c.spin.innerHTML = `<div class="c-face front">${pic(c.id, c.locked)}</div><div class="c-face backside ${c.locked ? 'iron' : m.metal}"><b>${m.name}</b><small>${esc(c.date || 'ainda por conquistar')}</small></div>`;
    c.canvas.remove(); c.canvas = null;
    const wait = c.el.querySelector('.c-wait'); if (wait) wait.remove();
  }
  const live = new Set(); let raf = 0, awake = 0;
  function scan() {
    let fresh = false;
    document.querySelectorAll('.c3d:not([data-on])').forEach(el => {
      el.dataset.on = '1'; fresh = true;
      const c = { el, id: el.dataset.id, date: el.dataset.date, locked: !!el.dataset.locked, spin: el.querySelector('.c-spin'), canvas: el.querySelector('.c-gl'), floor: el.querySelector('.c-floor'), key: '', still: 0, last: 0, slow: 16, sharp: false, q: 3 };
      live.add(c); seen.observe(el); render(c, performance.now());
    });
    if (fresh) wake();
  }
  const seen = new IntersectionObserver(() => wake(), { threshold: [0, .99] });
  // Na tela de lado a lado: fora da moldura ou ainda entrando na horizontal, espera.
  function waiting(el) {
    if (el.closest('#layer')) return false;
    const r = el.getBoundingClientRect();
    return r.left < -2 || r.right > innerWidth + 2 || r.bottom <= 0 || r.top >= innerHeight;
  }
  function wake() { awake = performance.now() + 1500; if (!raf && live.size) raf = requestAnimationFrame(tick); }
  function tick(now) {
    raf = 0; let busy = false;
    live.forEach(c => { if (!c.el.isConnected) live.delete(c); else if (render(c, now)) busy = true; });
    if (live.size && (busy || now < awake)) raf = requestAnimationFrame(tick);
  }
  /* Girando ou parada, o mesmo desenho e a mesma resolução. Só se o aparelho não sustentar (média acima de 42 ms por quadro,
     fora do modo de pouca energia, que trava em 33) a resolução do giro cede um pouco, nunca abaixo de 2x. */
  function render(c, now) {
    if (!c.canvas || !c.el.clientWidth || (!c.drawn && waiting(c.el))) return false;
    const t = getComputedStyle(c.spin).transform, size = c.el.clientWidth, key = t + size, moving = key !== c.key;
    if (!moving && (c.sharp || now - c.still < 90)) return !c.sharp;
    const dpr = Math.min(3, devicePixelRatio || 1), k = moving ? Math.min(dpr, c.q) : dpr, px = Math.round(size * root.Medal3D.VIEW * k);
    if (c.canvas.width !== px) c.canvas.width = c.canvas.height = px;
    if (moving && c.moved) { const dt = now - c.last; if (dt < 200) c.slow = c.slow * .9 + dt * .1; if (c.slow > 42 && c.q > 2) { c.q = Math.max(2, Math.min(dpr, c.q) - .35); c.slow = 16; } }
    const m = t === 'none' ? root.Medal3D.pose(0, 0) : root.Medal3D.fromCss(t);
    if (!root.Medal3D.draw(c.canvas, { id: c.id, date: c.date, locked: c.locked, full: true, m })) { if (!root.Medal3D.ok) flat(c); return !!c.canvas && moving; }
    if (!c.drawn) { c.drawn = true; const wait = c.el.querySelector('.c-wait'); if (wait) wait.remove(); }
    c.floor.style.scale = (.25 + .75 * Math.hypot(m[0], m[2] * .2)).toFixed(3) + ' 1';
    c.last = now; c.moved = moving; c.sharp = k === dpr; c.key = key; if (moving) c.still = now;
    return true;
  }

  root.Art = { defs, prepare: scan, barbell, loadBar, coin, coin3d, emblem, wake, MEDALS, CARDIO_MEDALS, BY_ID, PLATES };
})(window);
