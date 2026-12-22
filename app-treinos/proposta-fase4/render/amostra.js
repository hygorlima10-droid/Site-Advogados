const { chromium } = require('playwright'), fs = require('fs'), R = __dirname + '/../'; const b64 = f => fs.readFileSync(R + f).toString('base64');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1180, height: 900 }, deviceScaleFactor: 2 });
  const css = fs.readFileSync(R + 'app/app.css', 'utf8');
  const bar = n => `<div class="p" id="bar${n}" style="width:361px;overflow:hidden;padding:16px;box-sizing:border-box;border-radius:22px;background:rgba(255,255,255,.10);border:1px solid rgba(255,255,255,.18)"><div class="bar-svg"><img src="data:image/webp;base64,${b64(`app/img/bar/s${n}.webp`)}"></div></div>`;
  const ids = ['first', 'week1', 'evo', 't10', 'streak4', 'cycle', 't50', 'back', 't100'];
  const med = (f, id, w = 200) => `<div id="${id}" style="width:${w}px;height:${w}px;overflow:hidden"><img style="width:126%;margin:-13%;display:block;transform:scale(.86)" src="data:image/png;base64,${b64(`out/med/${f}.png`)}"></div>`;
  await p.setContent(`<style>${css} body{margin:0;overflow:visible} .r{display:flex;gap:20px;padding:20px;flex-wrap:wrap;justify-content:center}</style><div id="all" style="width:1180px;background:linear-gradient(165deg,#0B2B36,#143F66 55%,#12505A)"><div class="r">${[1, 3, 6].map(bar).join('')}</div><div class="r">${ids.map(i => med('full-' + i, 'm-' + i)).join('')}</div><div class="r">${med('giro', 'giro')}${med('verso', 'verso')}${med('fb-t100', 'bloqueada')}</div></div>`);
  await p.waitForTimeout(500); fs.mkdirSync(R + 'renders', { recursive: true });
  for (const n of [1, 3, 6]) await p.locator('#bar' + n).screenshot({ path: R + `renders/barra-${n}.png` });
  for (const i of [...ids.map(i => 'm-' + i), 'giro', 'verso', 'bloqueada']) await p.locator('#' + i).screenshot({ path: R + `renders/${i.replace('m-', 'medalha-')}.png` });
  await p.locator('#all').screenshot({ path: R + 'amostra.png' }); await b.close();
})();
