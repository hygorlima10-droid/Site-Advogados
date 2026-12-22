// compara antes/depois: custo por quadro e diferença de imagem
const { chromium } = require('playwright'), fs = require('fs'), R = __dirname + '/../', ttf = fs.readFileSync(R + 'fonts/bc700.ttf').toString('base64');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const open = async f => { const p = await b.newPage(); p.on('console', m => { if (!/Driver|readback/.test(m.text())) console.log(m.text()); }); p.on('pageerror', e => console.log('ERRO', e.message));
    await p.setContent(`<style>@font-face{font-family:"Barlow Condensed";font-weight:700;src:url(data:font/ttf;base64,${ttf})}</style><p style="font:700 20px 'Barlow Condensed'">x</p>`);
    for (const x of ['app/motion.js', 'app/art.js', f]) await p.addScriptTag({ path: R + x }); await p.evaluate(() => document.fonts.load('700 20px "Barlow Condensed"')); return p; };
  const old = await open('src/medal3d_antes.js'), now = await open('app/medal3d.js');
  const run = (p, size, aa, y, id, n = 5) => p.evaluate(([size, aa, y, id, n]) => { const c = document.createElement('canvas'); c.width = c.height = size; const o = { id, date: '21 de dezembro', m: Medal3D.pose(0, y), aa }; const px = () => c.getContext('2d').getImageData(0, 0, 1, 1); Medal3D.draw(c, o); px(); const t = []; for (let i = 0; i < n; i++) { const a = performance.now(); Medal3D.draw(c, o); px(); t.push(performance.now() - a); } t.sort((a, b) => a - b); return [t[n >> 1], c.toDataURL()]; }, [size, aa, y, id, n]);
  const V = 983, save = (n, u) => fs.writeFileSync(R + 'out/custo/' + n + '.png', Buffer.from(u.split(',')[1], 'base64')); fs.mkdirSync(R + 'out/custo', { recursive: true });
  for (const [y, id] of [[0, 'cycle'], [35, 'cycle'], [60, 't10'], [180, 'cycle'], [102.6, 'cycle']]) {
    const a = await run(old, 655, 1, y, id), s = await run(old, V, 2, y, id), n = await run(now, V, 1, y, id);
    console.log(id, y + '°', 'antes girando', a[0].toFixed(0), '| antes parada', s[0].toFixed(0), '| agora (sempre)', n[0].toFixed(0), 'ms');
    save(`${y}-antes-girando`, a[1]); save(`${y}-antes-parada`, s[1]); save(`${y}-agora`, n[1]);
  }
  await b.close();
})();
