/* Animações. Tudo respeita "reduzir movimento" do aparelho. */
(function (root) {
  'use strict';
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r) => r.querySelector(s), $$ = (s, r) => [...r.querySelectorAll(s)];
  const OUT = 'cubic-bezier(.23,1,.32,1)';
  const anim = (el, frames, opts) => el.animate(frames, { easing: OUT, fill: 'backwards', ...opts });

  function introCoin(coin) {
    if (!coin || reduced() || !coin.animate) return;
    root.Art.wake();
    anim($('.c-spin', coin), [{ transform: 'rotateY(-70deg)' }, { transform: 'rotateY(0deg)' }], { duration: 1000, delay: 120, easing: 'cubic-bezier(.16,.8,.22,1)' });
  }

  // Girar a medalha com o dedo, com inércia; parar o dedo antes de soltar não dá impulso.
  function spinner(coin) {
    let y = 0, x = 0, vy = 0, last = null, raf = 0, movedAt = 0;
    const spin = $('.c-spin', coin);
    const apply = () => {
      spin.style.transform = `rotateX(${x}deg) rotateY(${y}deg)`;
    };
    // Passos de 1/60 s conforme o tempo real: o giro dura o mesmo em qualquer taxa de quadros.
    let clock = 0;
    const beats = now => { const n = clock ? Math.max(1, Math.min(30, Math.round((now - clock) / 16.7))) : 1; clock = now; return n; };
    // Sempre para com uma das faces de frente.
    const rest = () => {
      const target = Math.round(y / 180) * 180;
      const step = now => {
        for (let i = beats(now); i > 0; i--) { vy = (vy + (target - y) * .06) * .82; y += vy; x *= .85; }
        apply();
        if (Math.abs(target - y) > .3 || Math.abs(vy) > .3) raf = requestAnimationFrame(step); else { y = target; x = 0; apply(); }
      };
      raf = requestAnimationFrame(step);
    };
    const glide = now => { for (let i = beats(now); i > 0 && Math.abs(vy) > 3; i--) { vy *= .955; y += vy; } apply(); if (Math.abs(vy) > 3) raf = requestAnimationFrame(glide); else rest(); };
    coin.addEventListener('pointerdown', e => { if (last) return; cancelAnimationFrame(raf); spin.getAnimations().forEach(a => a.cancel()); last = e; vy = 0; movedAt = 0; coin.setPointerCapture(e.pointerId); });
    coin.addEventListener('pointermove', e => {
      if (!last || e.pointerId !== last.pointerId) return;
      vy = (e.clientX - last.clientX) * .8; y += vy; movedAt = e.timeStamp; x = Math.max(-28, Math.min(28, x - (e.clientY - last.clientY) * .3)); last = e; apply();
    });
    const up = e => { if (!last || e.pointerId !== last.pointerId) return; last = null; if (e.timeStamp - movedAt > 80) vy = 0; clock = 0; glide(performance.now()); };
    coin.addEventListener('pointerup', up); coin.addEventListener('pointercancel', up);
    return { stop: () => cancelAnimationFrame(raf) };
  }
  // `turned`: a medalha está crescendo da grade (View Transition); só gira depois de chegar.
  function detail(el, turned) {
    const coin = $('.c3d', el);
    if (!reduced() && !turned) anim(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
    if (!coin || coin.dataset.locked) return null;   // bloqueada não gira
    if (!reduced() && !turned) anim($('.drag', el), [{ transform: 'scale(.86)' }, { transform: 'scale(1)' }], { duration: 420 });
    if (turned) turned.then(() => { if (coin.isConnected) introCoin(coin); }); else introCoin(coin);
    return spinner(coin);
  }

  // Pó de magnésio no impacto.
  function chalk(canvas, x, y) {
    const dpr = Math.min(2, devicePixelRatio || 1), W = canvas.clientWidth, H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    const g = canvas.getContext('2d'); g.scale(dpr, dpr);
    const dust = Array.from({ length: 170 }, (_, i) => {
      const side = i % 2 ? 1 : -1, sp = 1.5 + Math.random() * 7;
      return { x: x + side * Math.random() * 95, y: y - 6 + Math.random() * 22, vx: side * sp * (.6 + Math.random() * 1.4), vy: -Math.random() * 6 + 1, r: .5 + Math.random() * Math.random() * 2.4, life: 450 + Math.random() * 800 };
    });
    const puffs = Array.from({ length: 10 }, (_, i) => ({ x: x + (i - 4.5) * 22, y: y + Math.random() * 14, r: 22 + Math.random() * 26, vx: (i - 4.5) * .7, life: 650 + Math.random() * 350 }));
    const t0 = performance.now();
    const frame = t => {
      const age = t - t0;
      g.clearRect(0, 0, W, H);
      puffs.forEach(p => {
        const k = age / p.life; if (k >= 1 || k < 0) return;
        const r = p.r * (1 + k * 2.2), px = p.x + p.vx * age / 16;
        const grad = g.createRadialGradient(px, p.y, 0, px, p.y, r);
        grad.addColorStop(0, `rgba(235,240,250,${.22 * (1 - k)})`); grad.addColorStop(1, 'rgba(235,240,250,0)');
        g.fillStyle = grad; g.beginPath(); g.arc(px, p.y, r, 0, 7); g.fill();
      });
      dust.forEach(p => {
        const k = age / p.life; if (k >= 1 || k < 0) return;
        p.vx *= .93; p.vy = p.vy * .95 + .12; p.x += p.vx; p.y += p.vy;
        g.fillStyle = `rgba(245,248,255,${.85 * (1 - k)})`; g.beginPath(); g.arc(p.x, p.y, p.r * (1 - k * .5), 0, 7); g.fill();
      });
      if (age < 1300 && canvas.isConnected) requestAnimationFrame(frame); else g.clearRect(0, 0, W, H);
    };
    requestAnimationFrame(frame);
  }

  // Comemoração: a medalha cai girando, bate, levanta pó. Um toque pula a animação.
  function celebrate(el) {
    const coin = $('.c3d', el);
    root.Art.wake();
    root.Art.prepare(); // o relevo leva um instante: antes da animação, não no meio dela
    if (coin.dataset.id && root.Medal3D) root.Medal3D.warm(coin.dataset.id, coin.dataset.date, true); // a queda mostra o verso
    if (reduced() || !el.animate) return spinner(coin);
    const running = [];
    const run = (target, frames, opts) => running.push(anim(target, frames, { fill: 'both', ...opts }));
    const fall = $('.c-fall', coin), IMPACT = 640;
    run(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
    run(fall, [{ transform: 'translateY(-75vh)' }, { transform: 'translateY(0)' }], { duration: 480, delay: 160, easing: 'cubic-bezier(.5,0,.85,.5)' });
    running.push(fall.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-20px)' }, { transform: 'translateY(0)' }, { transform: 'translateY(-5px)' }, { transform: 'translateY(0)' }], { duration: 420, delay: IMPACT, easing: 'ease-in-out' }));
    run($('.c-spin', coin), [{ transform: 'rotateY(-900deg)' }, { transform: 'rotateY(0deg)' }], { duration: 1500, delay: 160, easing: 'cubic-bezier(.12,.72,.18,1)' });
    run($('.c-floor', coin), [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 480, delay: 160 });
    $$('.kicker,h2,.line,.others,.btn', el).forEach((node, i) => run(node, [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 400, delay: 760 + i * 140 }));
    running.push($('.beam', el).animate([{ transform: 'translateX(-160%) rotate(14deg)' }, { transform: 'translateX(340%) rotate(14deg)' }], { duration: 1100, delay: 900, easing: 'cubic-bezier(.45,.05,.3,1)' }));
    let hit = false;
    const impact = () => {
      if (hit || !el.isConnected) return;
      hit = true;
      const r = coin.getBoundingClientRect();
      chalk($('.chalk', el), r.left + r.width / 2, r.bottom - 14);
      el.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(6px)' }, { transform: 'translateY(-3px)' }, { transform: 'translateY(0)' }], { duration: 240, composite: 'add' });
      if (navigator.vibrate) navigator.vibrate(30);
    };
    const timer = setTimeout(impact, IMPACT);
    el.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; clearTimeout(timer); hit = true; running.forEach(a => { try { if (a.playState !== 'idle') a.finish(); } catch (err) { /* já terminou */ } }); }, { once: true });
    const drag = spinner(coin);
    return { stop() { clearTimeout(timer); drag.stop(); } };
  }

  function countUp(el) {
    const end = Number(el.textContent.replace(/\./g, ''));
    if (!Number.isInteger(end) || end <= 0) return;
    const t0 = performance.now(), final = el.textContent;
    const step = t => {
      const k = Math.min(1, (t - t0) / 650);
      el.textContent = k < 1 ? Math.round(end * (1 - Math.pow(1 - k, 3))).toLocaleString('pt-BR') : final;
      if (k < 1 && el.isConnected) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  const grow = (el, delay) => anim(el, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 600, delay });

  // Entrada de uma aba: só na primeira visita.
  function enter(page) {
    if (reduced() || !page || !page.animate) return;
    $$('.page>*:not(.hero-medal)', page).slice(0, 6).forEach((el, i) => anim(el, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: i * 55 }));
    $$('.big', page).forEach(countUp);
    $$('.vol .bar', page).forEach((el, i) => grow(el, 150 + i * 45));
    const line = $('.chart .line', page);
    if (line) {
      const len = line.getTotalLength();
      anim(line, [{ strokeDasharray: len, strokeDashoffset: len }, { strokeDasharray: len, strokeDashoffset: 0 }], { duration: 800, delay: 250, easing: 'cubic-bezier(.77,0,.175,1)' });
      $$('.chart .dot', page).forEach((el, i) => anim(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 300 + i * 60 }));
    }
    $$('[data-ring]', page).forEach(el => anim(el, [{ strokeDashoffset: el.getAttribute('stroke-dasharray') }, { strokeDashoffset: el.getAttribute('stroke-dashoffset') }], { duration: 900, delay: 250 }));
    $$('[data-pop]', page).slice(0, 9).forEach((el, i) => anim(el, [{ opacity: 0, transform: 'perspective(400px) rotateY(-70deg) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: 180 + i * 60 }));
    loadBar($('.bar-svg', page));
    // Cardio: a esfera parte do zero depois que as anilhas entram; as barras da semana sobem do chão.
    $$('.cw-stand .cw', page).forEach(el => { const p = Number(el.dataset.p); root.Watch.set(el, 0); setTimeout(() => { if (el.isConnected) root.Watch.to(el, p); }, 700); });
    $$('.bars-chart .b', page).forEach((el, i) => anim(el, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 520, delay: 200 + i * 50 }));
    introCoin($('.hero-medal .c3d', page));
  }
  const loadBar = (svg, onlyLast) => root.Art.loadBar(svg, onlyLast);

  const go = (el, frames, duration, more) => { if (reduced() || !el || !el.animate) return; el.animate(frames, { duration, easing: OUT, ...more }); };
  // Série concluída: a linha desce do botão e assenta no registro.
  function setDone(row) {
    go(row, [{ opacity: 0, transform: 'translateY(-24px)' }, { opacity: 1, transform: 'none' }], 260);
    go(row, [{ backgroundColor: 'rgba(123,224,168,.34)' }, { backgroundColor: 'rgba(123,224,168,0)' }], 800);
  }
  // Traços do topo: enchem a partir do valor anterior; o exercício que fecha dá um pulso.
  function dashes(list, before) {
    list.forEach((s, i) => {
      const now = Number(s.dataset.p), was = before[i];
      if (before.length !== list.length || now === was) return;
      go(s, [{ transform: `scaleX(${was})` }, { transform: `scaleX(${now})` }], 300);
      if (now === 1) go(s.parentNode, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(1.8)' }, { transform: 'scaleY(1)' }], 280, { delay: 220 });
    });
  }
  function nextExercise(card, dir = 1) { go(card, [{ opacity: 0, transform: `translateX(${28 * dir}px)` }, { opacity: 1, transform: 'none' }], 280); }
  // − e +: o número acompanha o sentido do toque.
  function nudge(field, dir) {
    if (field.getAnimations) field.getAnimations().forEach(a => a.cancel());
    go(field, [{ opacity: .5, transform: `translateY(${dir > 0 ? 6 : -6}px)` }, { opacity: 1, transform: 'none' }], 120);
  }
  // O app mudou a carga: o aviso aparece e o número chama o olhar.
  function loadChanged(box) {
    if (!box) return;
    go($('.active-card .note.ok', box), [{ opacity: 0 }, { opacity: 1 }], 200);
    go($('input[name="w"]', box), [{ transform: 'scale(.9)' }, { transform: 'scale(1)' }], 200);
  }
  const stagger = list => list.forEach((el, i) => go(el, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], 160, { delay: 120 + i * 30, fill: 'backwards' }));
  const tap = el => go(el, [{ transform: 'scale(.94)' }, { transform: 'scale(1)' }], 160);
  const rise = sheet => go(sheet, [{ transform: 'translateY(100%)' }, { transform: 'none' }], 320, { easing: 'cubic-bezier(.32,.72,0,1)' });

  root.Motion = { reduced, introCoin, detail, celebrate, enter, countUp, setDone, nextExercise, dashes, nudge, loadChanged, stagger, tap, rise };
})(window);
