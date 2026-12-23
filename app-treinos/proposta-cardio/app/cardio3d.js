/* Cronômetro do cardio. A esfera de aço corre pela canaleta e deixa o esmalte verde atrás dela: 0 a 1 = meta da semana.
   Peças fotografadas na mesma cena da barra (Blender/Cycles); aqui só se compõe num canvas, então qualquer porcentagem existe. */
(function (root) {
  'use strict';
  const DIR = 'img/cardio/';
  // Gerado por src/empacotar.py: moldura, centro e eixos do plano do mostrador (em px da foto) e recortes [x,y,l,a no atlas, x,y,l,a na foto].
  const GEO = {t:[501.6391468515407,191.58524263208213],w:960,h:1075,o:[518.8615608215332,592.101825773716],y:[183.5874366760254,-7.695342600345612],z:[0.0,-187.7236470580101],g:{v:[0,0,949,1072,6,0,949,1072],f:[951,0,662,677,192,256,662,677],c:[1615,0,121,126,441,105,121,126],b:[1615,128,70,70,484,298,70,70],n:[1615,200,71,70,484,298,71,70]},p:{v:[0,0,380,429,6,0,949,1072],f:[382,0,265,271,192,256,662,677],c:[649,0,48,50,441,105,121,126],b:[649,52,28,28,484,298,70,70],n:[649,82,28,28,484,298,71,70]}};
  const R = 1.38, HALF = .15;                             // raio e meia largura da canaleta (raio do mostrador: 1,1)
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = t => Math.max(0, Math.min(1, t)), ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const cache = {}, state = new WeakMap();
  const load = k => cache[k] || (cache[k] = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = e => { delete cache[k]; no(e); }; i.src = DIR + k + '.webp'; }));

  // inner: HTML opcional no centro do mostrador (tempo, porcentagem). A largura vem da variável --w.
  function html(p, label, inner = '') {
    return `<div class="cw" data-p="${clamp(p).toFixed(4)}" role="img" aria-label="${label}"><canvas aria-hidden="true"></canvas><div class="cw-in">${inner}</div></div>`;
  }
  function paint(s) {
    const { cv, img, k } = s, g = cv.getContext('2d'), z = cv.width / GEO.w, c = GEO[k], a = s.p * 2 * Math.PI, [ox, oy] = GEO.o, [yx, yy] = GEO.y, [zx, zy] = GEO.z;
    const base = () => g.setTransform(z, 0, 0, z, 0, 0), plane = () => g.transform(yx, yy, -zx, -zy, ox, oy);   // y do canvas aponta para baixo
    const put = (n, dx = 0, dy = 0) => g.drawImage(img, ...c[n].slice(0, 4), c[n][4] + dx, c[n][5] + dy, c[n][6], c[n][7]);
    const T = -Math.PI / 2, cut = (r0, r1, from, to, cap) => {
      g.save(); plane(); g.beginPath(); g.arc(0, 0, r1, T + from, T + to); g.arc(0, 0, r0, T + to, T + from, true); g.closePath();
      if (cap) { g.moveTo(HALF, -R); g.arc(0, -R, HALF, 0, 7); }
      g.restore(); g.save(); g.clip(); put('f'); g.restore();
    };
    base(); g.clearRect(0, 0, GEO.w, GEO.h);
    const cx = -zx * .09 * s.press, cy = -zy * .09 * s.press;
    put('c', cx, cy); put('v');
    // haste da coroa entrando no colar: por cima da caixa até a boca do colar
    g.save(); g.beginPath(); g.rect(GEO.t[0] - 90, 0, 180, GEO.t[1]); g.ellipse(GEO.t[0], GEO.t[1], yx * .155, yx * .03, 0, 0, 7); g.clip(); put('c', cx, cy); g.restore();
    if (a > .001) {
      const soft = Math.min(a, .16);                     // o reflexo verde nos aros morre aos poucos junto da esfera
      [[1.0, R - HALF], [R + HALF, 2.05]].forEach(([r0, r1]) => {
        if (s.p >= 1) return cut(r0, r1, 0, 2 * Math.PI);
        cut(r0, r1, 0, a - soft); for (let i = 0; i < 6; i++) { g.globalAlpha = 1 - (i + .5) / 6; cut(r0, r1, a - soft + soft * i / 6, a - soft + soft * (i + 1) / 6); } g.globalAlpha = 1;
      });
      cut(R - HALF, R + HALF, 0, a, s.p < 1);
      if (s.p < 1) {                                     // ponta arredondada do esmalte, na sombra
        g.save(); plane(); const e = g.createRadialGradient(.035, -R, .05, .035, -R, HALF + .04); e.addColorStop(0, 'rgba(0,26,14,0)'); e.addColorStop(.55, 'rgba(0,26,14,.22)'); e.addColorStop(1, 'rgba(0,18,10,.85)');
        g.fillStyle = e; g.beginPath(); g.arc(0, -R, HALF, Math.PI / 2, -Math.PI / 2); g.fill(); g.restore();
      }
    }
    if (s.glint > 0 && s.glint < 1) {                    // volta fechada: um reflexo percorre o anel
      g.save(); plane(); g.globalCompositeOperation = 'lighter'; const h = s.glint * 2.35 * Math.PI;
      for (let i = 0; i < 66; i++) { const q = h - i * .015; if (q < 0 || q > 2 * Math.PI) continue; g.globalAlpha = .075 * (1 - i / 66) * Math.min(1, (1 - s.glint) * 4); g.strokeStyle = '#eafff2'; g.lineWidth = .06 + .1 * (1 - i / 66); g.beginPath(); g.arc(0, 0, R, T + q - .09, T + q); g.stroke(); }
      g.restore();
    }
    const u = Math.sin(a) * R, w = Math.cos(a) * R, bx = yx * u + zx * (w - R), by = yy * u + zy * (w - R);
    g.save(); g.translate(ox + yx * (u + .03) + zx * w, oy + yy * u + zy * (w - .045)); const sh = g.createRadialGradient(0, 0, 0, 0, 0, yx * .25);
    sh.addColorStop(0, 'rgba(0,8,8,.75)'); sh.addColorStop(.62, 'rgba(0,8,8,.5)'); sh.addColorStop(1, 'rgba(0,8,8,0)'); g.fillStyle = sh; g.fillRect(-60, -60, 120, 120); g.restore();
    put('n', bx, by); if (s.p > .02) { g.globalAlpha = s.p < 1 ? .5 : 1; put('b', bx, by); g.globalAlpha = 1; }
  }
  function mount(el) {
    let s = state.get(el); if (s) return s;
    s = { el, cv: el.querySelector('canvas'), p: +el.dataset.p, press: 0, glint: 0, raf: 0, img: null }; state.set(el, s);
    s.fit = () => {
      const px = Math.round(el.clientWidth * Math.min(3, devicePixelRatio || 1)); if (!px) return Promise.resolve();
      const k = px <= 400 ? 'p' : 'g';
      return load(k).then(img => { s.img = img; s.k = k; if (s.cv.width !== px) { s.cv.width = px; s.cv.height = Math.round(px * GEO.h / GEO.w); } paint(s); }).catch(() => {});
    };
    s.ready = s.fit(); if (root.ResizeObserver) new ResizeObserver(() => { s.ready = s.fit(); }).observe(el);
    return s;
  }
  function run(s, ms, step) {
    cancelAnimationFrame(s.raf);
    return new Promise(done => { let t0 = 0; const f = now => { t0 = t0 || now; const t = Math.min(1, (now - t0) / ms); step(t); if (s.img) paint(s); if (t < 1 && s.el.isConnected) s.raf = requestAnimationFrame(f); else done(); }; s.raf = requestAnimationFrame(f); });
  }
  // Leva a esfera até p. Fechou a volta: o reflexo corre o anel. Devolve uma Promise.
  async function to(el, p, ms) {
    const s = mount(el), from = s.p; p = clamp(p); el.dataset.p = p.toFixed(4); await s.ready;
    if (reduced() || p === from) { s.p = p; if (s.img) paint(s); return; }
    await run(s, ms || 500 + 1100 * Math.abs(p - from), t => { s.p = from + (p - from) * ease(t); }); s.p = p;
    if (p >= 1 && from < 1) await run(s, 900, t => { s.glint = t; });
  }
  // Sem animação (uso a cada segundo no cronômetro).
  function set(el, p) { const s = mount(el); s.p = clamp(p); el.dataset.p = s.p.toFixed(4); if (s.img) paint(s); }
  // Clique da coroa: começar, pausar, encerrar.
  function press(el) { const s = mount(el); return reduced() ? Promise.resolve() : run(s, 260, t => { s.press = t < .3 ? t / .3 : 1 - (t - .3) / .7; }); }
  const scan = () => document.querySelectorAll('.cw').forEach(mount);
  function start() { new MutationObserver(scan).observe(document.body, { childList: true, subtree: true }); scan(); }
  if (document.body) start(); else addEventListener('DOMContentLoaded', start);
  root.Watch = { html, to, set, press, mount, geo: GEO };
})(window);
