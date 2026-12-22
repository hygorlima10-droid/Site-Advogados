// tira de quadros da animação + medida do salto na troca final
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), R = __dirname + '/../';
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 393, height: 400 }, deviceScaleFactor: 2 }); p.on('pageerror', e => console.log('ERRO', e.message));
  await p.route('http://app.test/**', r => { const f = path.join(R, 'app', new URL(r.request().url()).pathname); fs.existsSync(f) && fs.statSync(f).isFile() ? r.fulfill({ body: fs.readFileSync(f), contentType: f.endsWith('webp') ? 'image/webp' : f.endsWith('css') ? 'text/css' : 'text/javascript' }) : r.fulfill({ contentType: 'text/html', body: '<link rel=stylesheet href=/app.css><body style="margin:0;background:#1d4a68"><div id=x style="padding:16px;width:361px;box-sizing:border-box;overflow:hidden"></div><script src=/motion.js></script><script src=/art.js></script>' }); });
  await p.goto('http://app.test/'); fs.mkdirSync(R + 'out/filme', { recursive: true });
  await p.evaluate(() => { let T = 0, q = []; performance.now = () => T; window.requestAnimationFrame = f => q.push(f); window.go = t => { T = t; const k = q; q = []; k.forEach(f => f(t)); }; });
  for (const [n, last] of [[3, 0], [6, 0], [4, 1], [1, 0]]) {
    await p.evaluate(async ([n, last]) => { go(0); x.innerHTML = Art.barbell(n, 'x'); Art.loadBar(x.firstChild, !!last); }, [n, last]);
    await p.waitForSelector('.bar-rig', { timeout: 5000 });
    const T = last ? [250, 330, 420, 500, 570, 620, 680, 760, 860, 960, 1010] : Array.from({ length: 11 }, (_, i) => 100 + i * (n * 200 + 700) / 11);
    let k = 0; for (const t of T) { await p.evaluate(t => go(t), t); await p.locator('#x').screenshot({ path: R + `out/filme/${n}${last}-${String(k++).padStart(2, 0)}.png` }); }
    await p.evaluate(() => { const o = Element.prototype.animate; Element.prototype.animate = () => ({}); go(9e4); Element.prototype.animate = o; document.querySelector('.bar-still').style.opacity = 0; }); await p.locator('#x').screenshot({ path: R + `out/filme/${n}${last}-fim-animacao.png` });
    await p.evaluate(() => { document.querySelector('.bar-rig').remove(); document.querySelector('.bar-still').style.opacity = ''; }); await p.locator('#x').screenshot({ path: R + `out/filme/${n}${last}-foto.png` });
  }
  await b.close();
})().catch(e => { console.log(e.message); process.exit(1); });
