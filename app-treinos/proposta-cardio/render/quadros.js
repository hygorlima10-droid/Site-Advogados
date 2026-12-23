const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), A = path.join(__dirname, '../app');
const T = { js: 'text/javascript', css: 'text/css', html: 'text/html', webp: 'image/webp', woff2: 'font/woff2' };
(async () => {
  const sv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = A + (u === '/' ? '/index.html' : u); if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', T[f.split('.').pop()] || 'application/octet-stream'); r.end(fs.readFileSync(f)); }).listen(0);
  const b = await chromium.launch();
  for (const calm of [false, true]) {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: calm ? 'reduce' : 'no-preference' })).newPage(); const er = [];
    p.on('pageerror', e => er.push(e.message)); await p.goto('http://localhost:' + sv.address().port); await p.waitForTimeout(1200);
    const r = await p.evaluate(async () => {
      const old = Art.MEDALS.length, d = document.createElement('div'); d.style.cssText = '--w:300px;position:fixed;left:0;top:0;z-index:99'; d.innerHTML = Watch.html(.7, 'x'); document.body.append(d);
      const e = d.firstChild, s = Watch.mount(e); await s.ready; const cv = s.cv, shots = {}, grab = k => { shots[k] = cv.toDataURL(); };
      const w = async (pr, c, k) => { let done = 0; pr.then(() => done = 1); while (!done) { if (!shots[k] && c()) grab(k); await new Promise(requestAnimationFrame); } };
      await w(Watch.press(e), () => s.press > .7, 'press'); const t = performance.now(); await w(Watch.to(e, 1), () => s.glint > .4 && s.glint < .75, 'glint');
      return { old, novas: Art.CARDIO_MEDALS.length, ms: Math.round(performance.now() - t), p: s.p, tela: document.body.innerText.length, shots };
    });
    for (const k in r.shots) fs.writeFileSync(path.join(__dirname, '../out/q-' + k + '.png'), Buffer.from(r.shots[k].split(',')[1], 'base64'));
    r.shots = Object.keys(r.shots); console.log(calm ? 'calmo' : 'normal', JSON.stringify(r), 'erros:', er);
  }
  await b.close(); sv.close();
})().catch(e => { console.log(e.message); process.exit(1); });
