const { chromium } = require('playwright'); const path = require('path'), fs = require('fs'); const S = '/tmp/claude-0/s/439090493476/scratchpad/';
const seed = require(S + 'fase3/seed.js'), mock = require(S + 'oficial/nuvem.js'), ROOT = S + 'arte3d/app', OUT = S + 'arte3d/out/tela/';
const F = S + 'arte3d/fonts/'; fs.mkdirSync(OUT, { recursive: true });
const css = [['Barlow Condensed', 700], ['Barlow Condensed', 600], ['Barlow', 600], ['Barlow', 500], ['Barlow', 400]].map(([f, w]) => { const s = f.toLowerCase().replace(' ', '-'); const d = fs.readdirSync(F).find(x => x.startsWith('fontsource-' + s + '-') && (s !== 'barlow' || /barlow-\d/.test(x)) && !x.endsWith('.tgz')); return `@font-face{font-family:"${f}";font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(`${F}${d}/package/files/${s}-latin-${w}-normal.woff2`).toString('base64')})}`; }).join('');
const T = { js: 'text/javascript; charset=utf-8', css: 'text/css', html: 'text/html; charset=utf-8', webp: 'image/webp' };
(async () => {
  const nogl = process.argv.includes('nogl'), calm = process.argv.includes('calmo');
  const b = await chromium.launch({ args: nogl ? ['--disable-gpu', '--disable-3d-apis'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await b.newContext({ viewport: { width: 393, height: 760 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, reducedMotion: calm ? 'reduce' : 'no-preference' }), p = await c.newPage();
  const bad = []; p.on('pageerror', e => bad.push(e.message)); p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/Driver/.test(m.text())) bad.push(m.text()); });
  await p.addInitScript(mock);
  await p.route('https://fonts.googleapis.com/**', r => r.fulfill({ contentType: 'text/css', body: css }));
  await p.route('http://app.test/**', r => { const n = new URL(r.request().url()).pathname.slice(1) || 'index.html', f = path.join(ROOT, n); if (!fs.existsSync(f)) { bad.push('404 ' + n); return r.fulfill({ status: 404, body: '' }); } r.fulfill({ body: fs.readFileSync(f), contentType: T[n.split('.').pop()] }); });
  await p.goto('http://app.test/'); const d = seed();
  await p.evaluate(d => { const db = {}, base = 'data/users/u1'; db[base + '/profile'] = d.profile; db[base + '/plan'] = d.plan; d.sessions.forEach(s => db[base + '/log/sessions/' + s.id] = s); localStorage.clear(); localStorage.setItem('mock.db', JSON.stringify(db)); }, d);
  const pre = nogl ? 'nogl-' : calm ? 'calmo-' : ''; const shot = n => p.screenshot({ path: OUT + pre + n + '.png' });
  await p.reload(); await p.waitForSelector('.tabpage h1'); await p.waitForTimeout(5000);
  if (await p.locator('.cele').count()) { await shot('comemoracao'); await p.click('.cele .btn'); }
  await p.waitForTimeout(500); await shot('hoje');
  await p.evaluate(() => { const e = document.querySelector('.bar-svg'); e.outerHTML = Art.barbell(3, 'x'); });
  if (!nogl) { await p.evaluate(() => { Art.loadBar(document.querySelector('.bar-svg')); }); for (let i = 0; i < 9; i++) { await p.waitForTimeout(i ? 60 : 200); await p.locator('.week-panel').screenshot({ path: OUT + pre + 'carga' + i + '.png' }); } await p.waitForTimeout(1500); console.log('rig restante', await p.locator('.bar-rig').count()); }
  await p.click('.tabs a[href="#medalhas"]'); await p.waitForTimeout(4500); await shot('aba');
  await p.evaluate(() => { document.querySelector('[data-tab="medalhas"]').scrollTop = 9999; window.scrollTo(0, 9999); }); await p.waitForTimeout(300); await shot('aba-fim');
  await p.evaluate(() => { document.querySelector('[data-tab="medalhas"]').scrollTop = 0; window.scrollTo(0, 0); });
  await p.click('.hero-medal button'); await p.waitForTimeout(4500); await shot('detalhe');
  const r = await p.locator('.detail .c3d').boundingBox(), cdp = await c.newCDPSession(p), y = r.y + r.height / 2; const tr = () => p.evaluate(() => document.querySelector('.detail .c-spin').style.transform);
  const T0 = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x === null ? [] : [{ x, y }] });
  await T0('touchStart', r.x + 40); for (let i = 1; i <= 8; i++) { await T0('touchMove', r.x + 40 + i * 9); await p.waitForTimeout(30); }
  await p.waitForTimeout(700); console.log('arrastando', await tr()); await shot('arrasto'); for (let i = 9; i <= 14; i++) { await T0('touchMove', r.x + 40 + i * 16); await p.waitForTimeout(16); } await T0('touchEnd', null); await p.waitForTimeout(6000); console.log('parou', await tr()); await shot('parou');
  await p.keyboard.press('Escape'); await p.click('[data-tab="medalhas"] .medal[data-id="t100"]'); await p.waitForTimeout(2500); await shot('bloqueada');
  console.log('erros', bad); await b.close();
})().catch(e => { console.error('FALHOU', e.message.slice(0, 600)); process.exit(1); });
