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
  /* Anilhas entram pela ponta da manga, deslizam e param contra a anterior; a barra acusa o golpe.
     Quando tudo assenta, a foto final (com as sombras entre as peças) entra por cima. */
  function loadBar(el, onlyLast) {
    const n = el ? +el.dataset.n : 0;
    if (!n || !el.animate || reduced() || el.querySelector('.bar-rig')) return;
    const still = el.querySelector('.bar-still'), names = ['s0', 'b0', 'c0', ...PLATES.slice(0, n).map((_, i) => 'p' + i)];
    still.style.opacity = 0;
    let done = false;
    const finish = () => { if (done) return; done = true; still.style.opacity = ''; const rig = el.querySelector('.bar-rig'); if (rig) rig.remove(); };
    const late = setTimeout(finish, 1500);                    // rede lenta: mostra a foto pronta, sem animar
    Promise.all(names.map(k => ready(BAR + k + '.webp'))).then(imgs => {
      if (done || !el.isConnected) return finish();
      clearTimeout(late);
      const W = el.clientWidth, H = W * .415, ux = AXIS[0] * W, uy = AXIS[1] * W;
      const at = (img, cls) => { img.className = cls || ''; img.alt = ''; return img; };
      const rig = document.createElement('div'), body = document.createElement('div'); rig.className = 'bar-rig'; body.className = 'bar-body'; rig.append(body);
      const [base, sleeve, collar, ...plates] = imgs; body.append(at(base));
      const opts = (delay, duration, easing) => ({ duration, delay, easing, fill: 'both' });
      // ponta da manga redesenhada por cima, só da face da peça para fora
      const cover = x => { const c = sleeve.cloneNode(); const px = ORIGIN[0] * W + ux * x; at(c).style.clipPath = clip(px); return c; };
      const clip = px => `inset(0 0 0 ${Math.max(0, px).toFixed(1)}px)`;
      const slide = (img, x, face, delay, i) => {
        const run = SLEEVE - x + .5, far = [run * ux, run * uy], ms = 430 + i * 14, front = cover(x + face);
        body.append(at(img), front);
        const tip = 1.2;                                      // balanço de quem desliza com folga
        img.animate([
          { transform: `translate(${far[0]}px,${far[1] - 5}px) rotate(${tip}deg)`, opacity: 0, offset: 0, easing: 'cubic-bezier(0,.8,.3,1)' },
          { transform: `translate(${far[0] * .80}px,${far[1] * .80}px) rotate(${-tip * .5}deg)`, opacity: 1, offset: .26, easing: 'cubic-bezier(.45,.05,.9,.7)' },
          { transform: 'translate(0,0) rotate(0deg)', opacity: 1, offset: .86, easing: 'ease-out' },
          { transform: `translate(${ux * .035}px,${uy * .035}px)`, offset: .92, easing: 'ease-in' },
          { transform: 'translate(0,0)', opacity: 1, offset: 1 }
        ], opts(delay, ms));
        const p0 = ORIGIN[0] * W + ux * (x + face);
        front.animate([
          { clipPath: clip(p0 + far[0]), offset: 0, easing: 'cubic-bezier(0,.8,.3,1)' },
          { clipPath: clip(p0 + far[0] * .80), offset: .26, easing: 'cubic-bezier(.45,.05,.9,.7)' },
          { clipPath: clip(p0), offset: .86 }, { clipPath: clip(p0), offset: 1 }], opts(delay, ms));
        return delay + ms * .86;
      };
      let end = 0;
      plates.forEach((img, i) => {
        const x = XS[i], face = PLATES[i][2] * .74;
        if (onlyLast && i < n - 1) { body.append(at(img), cover(x + face)); return; }
        const hit = slide(img, x, face, onlyLast ? 220 : 80 + i * 175, i); end = hit;
        const w = PLATES[i][1] / 2.25;                          // anilha maior, golpe maior
        body.animate([{ transform: 'none' }, { transform: `translate(${-ux * .05 * w}px,${2.4 * w}px) rotate(${.22 * w}deg)`, offset: .3 }, { transform: `translate(0,${-.8 * w}px)`, offset: .65 }, { transform: 'none' }], { duration: 230, delay: hit, easing: 'ease-out', composite: 'add' });
      });
      const click = slide(collar, TIPS[n], .40, end + 90, 0);
      // a peça de fixação foi fotografada na sexta posição: desloca até a atual
      const dx = (TIPS[n] - TIPS[6]) * ux, dy = (TIPS[n] - TIPS[6]) * uy; collar.style.translate = `${dx}px ${dy}px`;
      el.append(rig);
      setTimeout(() => {
        if (done || !el.isConnected) return finish();
        still.style.opacity = ''; el.append(still);
        still.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-in-out' }).onfinish = () => { rig.remove(); done = true; };
      }, click + 60);
    }).catch(() => { clearTimeout(late); finish(); });
  }

  // ---------- medalhas ----------
  const MEDALS = [
    { id: 'first', name: 'Primeiro treino', metal: 'bronze', enamel: 'red', family: 'VOLUME', need: 1, unit: 'treino', text: 'Você começou. É o treino mais difícil de todos.' },
    { id: 'week1', name: 'Primeira semana', metal: 'bronze', enamel: 'blue', family: 'CONSTÂNCIA', need: 1, unit: 'semana', text: 'Todos os treinos de uma semana, feitos.' },
    { id: 'evo', name: 'Primeira evolução', metal: 'bronze', enamel: 'green', family: 'PROGRESSO', need: 1, unit: 'evolução', text: 'Mais carga ou mais repetições que a sua melhor marca, sem chegar ao limite e sem dor.' },
    { id: 't10', name: '10 treinos', metal: 'steel', enamel: 'red', family: 'VOLUME', need: 10, unit: 'treinos', text: 'Dez treinos registrados. Já é hábito começando.' },
    { id: 'streak4', name: '4 semanas seguidas', metal: 'steel', enamel: 'blue', family: 'CONSTÂNCIA', need: 4, unit: 'semanas', text: 'Um mês inteiro aparecendo.' },
    { id: 'cycle', name: 'Ciclo completo', metal: 'gold', enamel: 'green', family: 'PROGRESSO', need: 6, unit: 'semanas', text: 'Treino em seis semanas diferentes com a mesma ficha.' },
    { id: 't50', name: '50 treinos', metal: 'gold', enamel: 'red', family: 'VOLUME', need: 50, unit: 'treinos', text: 'Cinquenta vezes você escolheu treinar.' },
    { id: 'back', name: 'De volta', metal: 'steel', enamel: 'green', family: 'PROGRESSO', need: 1, unit: 'retorno', text: 'Voltar depois de parar também é conquista.' },
    { id: 't100', name: '100 treinos', metal: 'gold', enamel: 'iron', family: 'VOLUME', need: 100, unit: 'treinos', text: 'Cem treinos. Pouca gente chega aqui.' }
  ];
  const BY_ID = Object.fromEntries(MEDALS.map(m => [m.id, m]));

  // Emblemas próprios, numa grade de -50 a 50.
  const rr = (x, y, w, h, r = 3) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`;
  const dumbbell = (s = 1) => [[-6.5 * 1, -4.5, 13, 9, 1], [-22, -19, 14, 38, 5], [8, -19, 14, 38, 5], [-32, -12, 8, 24, 3], [24, -12, 8, 24, 3]]
    .map(([x, y, w, h, r]) => rr(x * s, y * s, w * s, h * s, r * s)).join('');
  const arc = (r1, r2, a0, a1) => {
    const p = (r, a) => `${(r * Math.cos(a * Math.PI / 180)).toFixed(2)} ${(r * Math.sin(a * Math.PI / 180)).toFixed(2)}`;
    const big = a1 - a0 > 180 ? 1 : 0;
    return `M${p(r2, a0)}A${r2} ${r2} 0 ${big} 1 ${p(r2, a1)}L${p(r1, a1)}A${r1} ${r1} 0 ${big} 0 ${p(r1, a0)}z`;
  };

  function emblem(id) {
    switch (id) {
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
  const coin3d = (id, date, locked) => `<div class="c3d" data-id="${id}" data-date="${esc(date || '')}"${locked ? ' data-locked="1"' : ''}><div class="c-floor"></div><div class="c-fall"><div class="c-spin"></div><canvas class="c-gl" aria-hidden="true"></canvas></div></div>`;

  // Sem WebGL2: as mesmas imagens, girando como cartão de duas faces.
  function flat(c) {
    const m = BY_ID[c.id];
    c.spin.innerHTML = `<div class="c-face front">${pic(c.id, c.locked)}</div><div class="c-face backside ${c.locked ? 'iron' : m.metal}"><b>${m.name}</b><small>${esc(c.date || 'ainda por conquistar')}</small></div>`;
    c.canvas.remove(); c.canvas = null;
  }
  const live = new Set(); let raf = 0, awake = 0;
  function scan() {
    let fresh = false;
    document.querySelectorAll('.c3d:not([data-on])').forEach(el => {
      el.dataset.on = '1'; fresh = true;
      const c = { el, id: el.dataset.id, date: el.dataset.date, locked: !!el.dataset.locked, spin: el.querySelector('.c-spin'), canvas: el.querySelector('.c-gl'), floor: el.querySelector('.c-floor'), key: '', still: 0, sharp: false, q: 2 };
      live.add(c); render(c, performance.now());
    });
    if (fresh) wake();
  }
  function wake() { awake = performance.now() + 1500; if (!raf && live.size) raf = requestAnimationFrame(tick); }
  function tick(now) {
    raf = 0; let busy = false;
    live.forEach(c => { if (!c.el.isConnected) live.delete(c); else if (render(c, now)) busy = true; });
    if (live.size && (busy || now < awake)) raf = requestAnimationFrame(tick);
  }
  /* Em movimento, resolução contida e adaptada ao aparelho; parada, um quadro final em resolução cheia. */
  function render(c, now) {
    if (!c.canvas || !c.el.clientWidth) return false;
    const t = getComputedStyle(c.spin).transform, size = c.el.clientWidth, key = t + size, moving = key !== c.key;
    if (!moving && (c.sharp || now - c.still < 90)) return !c.sharp;
    const dpr = Math.min(3, devicePixelRatio || 1), px = Math.round(size * root.Medal3D.VIEW * (moving ? Math.min(dpr, c.q) : dpr));
    if (c.canvas.width !== px) c.canvas.width = c.canvas.height = px;
    if (moving && c.last && c.moved) { const dt = now - c.last; c.slow = (c.slow || 16) * .8 + Math.min(80, dt) * .2; if (c.slow > 24 && c.q > 1.1) { c.q -= .3; c.slow = 16; } }
    const m = t === 'none' ? root.Medal3D.pose(0, 0) : root.Medal3D.fromCss(t);
    if (!root.Medal3D.draw(c.canvas, { id: c.id, date: c.date, locked: c.locked, full: true, m, aa: moving ? 1 : 2 })) { if (!root.Medal3D.ok) flat(c); return !!c.canvas && moving; }
    c.floor.style.scale = (.25 + .75 * Math.hypot(m[0], m[2] * .2)).toFixed(3) + ' 1';
    c.last = now; c.moved = moving; c.sharp = !moving; if (moving) { c.key = key; c.still = now; }
    return true;
  }

  root.Art = { defs, barbell, loadBar, coin, coin3d, emblem, wake, MEDALS, BY_ID, PLATES };
})(window);
