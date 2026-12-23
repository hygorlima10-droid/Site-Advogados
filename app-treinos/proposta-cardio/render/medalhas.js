// uso: node medalhas.js lista|tudo
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), A = R + '/../arte3d', ttf = fs.readFileSync(A + '/fonts/bc700.ttf').toString('base64');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage();
  p.on('console', m => console.log(m.text())); p.on('pageerror', e => console.log('ERRO', e.message));
  await p.setContent(`<style>@font-face{font-family:"Barlow Condensed";font-weight:700;src:url(data:font/ttf;base64,${ttf})}</style><p style="font:700 20px 'Barlow Condensed'">x</p>`);
  for (const f of ['motion.js', 'art.js', 'medal3d.js']) await p.addScriptTag({ path: R + '/app/' + f });
  await p.evaluate(() => document.fonts.load('700 20px "Barlow Condensed"'));
  const shot = async (name, o, size, x = 0, y = 0) => {
    const u = await p.evaluate(([o, size, x, y]) => { const c = document.createElement('canvas'); c.width = c.height = size; const t = performance.now(); if (!Medal3D.draw(c, { ...o, m: Medal3D.pose(x, y) })) return null; const u = c.toDataURL(); return [u, performance.now() - t]; }, [o, size, x, y]);
    if (!u) return console.log('falhou', name); console.log(name, Math.round(u[1]) + 'ms'); fs.writeFileSync(R + '/out/med/' + name + '.png', Buffer.from(u[0].split(',')[1], 'base64'));
  };
  fs.mkdirSync(R + '/out/med', { recursive: true });
  const D = '21 de dezembro de 2026', ids = await p.evaluate(() => Art.CARDIO_MEDALS.map(m => m.id));
  if (process.argv[2] === 'tudo') {
    for (const id of ids) { await shot('full-' + id, { id, date: D, aa: 3 }, 656); await shot('g-' + id, { id, full: false, aa: 4 }, 348); await shot('b-' + id, { id, full: false, locked: true, aa: 4 }, 348); await shot('fb-' + id, { id, full: true, locked: true, aa: 3 }, 656); }
    for (const id of ids) await shot('verso-' + id, { id, date: D }, 656, 0, 180); await shot('giro', { id: 'lap1', date: D }, 656, 0, 52); for (const id of ['cycle', 'streak4']) await shot('full-' + id, { id, date: D }, 656);
  } else {
    await shot('a', { id: 'cycle', date: D, aa: 3 }, 656); await shot('b', { id: 'first', date: D, aa: 3 }, 656, 0, 52); await shot('c', { id: 't10', date: D, aa: 3 }, 656, 0, 180);
    await shot('d', { id: 'streak4', full: false, aa: 3 }, 348); await shot('e', { id: 'evo', full: false, aa: 3 }, 348); await shot('f', { id: 't50', full: false, locked: true, aa: 3 }, 348); await shot('g', { id: 'week1', full: false, aa: 3 }, 348);
  }
  await b.close();
})();
