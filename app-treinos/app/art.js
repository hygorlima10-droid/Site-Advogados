/* Desenho da barra, das anilhas e das medalhas. Uma única luz: do alto, à esquerda. */
(function (root) {
  'use strict';

  const stops = list => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a !== undefined ? ` stop-opacity="${a}"` : ''}/>`).join('');
  const lin = (id, list, x1 = 0, y1 = 0, x2 = 1, y2 = 1) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(list)}</linearGradient>`;

  // Metais com faixas irregulares, para parecer metal polido e não degradê liso.
  const METALS = {
    bronze: ['#FFD9AE', '#C98752', '#7A4520', '#E7AC74', '#8E532A', '#C07F4C', '#4F2A11'],
    steel: ['#FFFFFF', '#C3CDDB', '#697488', '#E9EEF6', '#7F8A9E', '#B4BFD0', '#3C4556'],
    gold: ['#FFF5C9', '#EDC45A', '#94660F', '#FFE08A', '#A87716', '#DDB044', '#5E3F06']
  };
  const at = [0, .16, .38, .52, .68, .84, 1];

  // Grão fino de fundição, desenhado uma vez só.
  function grain() {
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const g = c.getContext('2d'), img = g.createImageData(96, 96);
    let seed = 7;
    for (let i = 0; i < img.data.length; i += 4) {
      seed = (seed * 16807) % 2147483647;
      const v = seed % 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v > 127 ? 255 : 0;
      img.data[i + 3] = Math.abs(v - 127) / 4;
    }
    g.putImageData(img, 0, 0);
    return c.toDataURL();
  }

  function defs() {
    const g = grain();
    let out = '';
    Object.entries(METALS).forEach(([k, c]) => {
      out += lin('m-' + k, c.map((col, i) => [at[i], col]));
      out += lin('mr-' + k, c.map((col, i) => [at[i], col]).map(([o, col]) => [1 - o, col]).reverse());
      out += lin('mf-' + k, [[0, c[0]], [.45, c[1]], [1, c[2]]], 0, 0, .6, 1);
    });
    const enamel = { red: ['#7A1B2B', '#3D0A16', '#1D040A'], blue: ['#1C4596', '#0C2153', '#050E28'], green: ['#14684A', '#083626', '#031A12'], iron: ['#2E374D', '#1F2638', '#141928'] };
    Object.entries(enamel).forEach(([k, c]) => { out += `<radialGradient id="en-${k}" cx=".34" cy=".28" r=".9">${stops([[0, c[0]], [.55, c[1]], [1, c[2]]])}</radialGradient>`; });
    out += lin('iron-rim', [[0, '#6B789A'], [.3, '#3B4663'], [.6, '#283048'], [1, '#161C2B']]);
    out += lin('gloss', [[0, '#fff', .34], [.42, '#fff', .07], [.5, '#fff', 0], [1, '#fff', 0]]);
    out += lin('sheen', [[0, '#fff', 0], [.5, '#fff', .55], [1, '#fff', 0]], 0, 0, 1, 0);
    // barra
    out += lin('steel-v', [[0, '#2B323F'], [.2, '#8F9AAC'], [.34, '#F4F7FB'], [.5, '#AEB8C8'], [.74, '#5A6476'], [.9, '#323A49'], [1, '#6A7486']], 0, 0, 0, 1);
    out += lin('cap', [[0, '#F7F9FD'], [.28, '#9AA5B7'], [.5, '#E4E9F2'], [.72, '#5D677A'], [1, '#B8C1D0']], 0, 0, 1, 1);
    out += `<radialGradient id="face-rubber" cx=".32" cy=".26" r=".9">${stops([[0, '#3A4152'], [.45, '#1A1E28'], [1, '#090A0F']])}</radialGradient>`;
    out += lin('lip', [[0, '#8C96AD'], [.4, '#2A2F3C'], [1, '#05060A']], 0, 0, 1, 1);
    Object.entries({ 25: ['#FF6B6F', '#8E2229'], 20: ['#6FA0FF', '#1D4396'], 15: ['#FFD25A', '#8F6C0C'], 10: ['#4FD79A', '#12704A'], 5: ['#EEF2FA', '#8A93A8'], 2.5: ['#FF8F93', '#8E2229'] }).forEach(([k, c]) => { out += lin('tone-' + String(k).replace('.', '_'), [[0, c[0]], [1, c[1]]], 0, 0, .7, 1); });
    out += lin('rubber', [[0, '#05060A'], [.14, '#353B49'], [.3, '#1B1F29'], [.62, '#10131A'], [.86, '#07080C'], [1, '#1D212B']], 0, 0, 0, 1);
    const band = { 25: ['#D9787C', '#A83A42', '#4E181D'], 20: ['#7E9CD6', '#3B5FA8', '#172A52'], 15: ['#DCC07A', '#B08E35', '#54410F'], 10: ['#7DBB9C', '#3A8262', '#153B2B'], 5: ['#E4E9F2', '#A9B2C4', '#545D70'], 2.5: ['#C77A7E', '#8C3138', '#401418'] };
    Object.entries(band).forEach(([k, c]) => { out += lin('band-' + String(k).replace('.', '_'), [[0, c[2]], [.17, c[0]], [.36, c[1]], [.78, c[2]], [1, c[1]]], 0, 0, 0, 1); });
    out += `<radialGradient id="shadow">${stops([[0, '#000', .6], [.6, '#000', .25], [1, '#000', 0]])}</radialGradient>`;
    out += `<pattern id="knurl" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 4L4 0M0 0L4 4" stroke="#1B212C" stroke-width=".6" opacity=".55"/></pattern>`;
    out += `<pattern id="grain" width="96" height="96" patternUnits="userSpaceOnUse"><image href="${g}" width="96" height="96"/></pattern>`;
    const holder = document.createElement('div');
    holder.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${out}</defs></svg>`;
    document.body.prepend(holder.firstChild);
  }

  // ---------- barra ----------
  // Ponta carregada da barra em três quartos: [kg, raio, espessura]. Uma anilha por semana.
  const PLATES = [[25, 76, 25], [20, 69, 23], [15, 61, 21], [10, 53, 19], [5, 43, 16], [2.5, 34, 14]];
  const CY = 82, K = .4, START = 128, END = 366;
  // Cilindro deitado no eixo x: a lateral e, por cima, a face voltada para quem olha.
  const side = (x, r, t, fill) => `<path d="M${x} ${CY - r}H${x + t}V${CY + r}H${x}A${r * K} ${r} 0 0 1 ${x} ${CY - r}Z" fill="${fill}"/>`;
  const disc = (x, r, attrs) => `<ellipse cx="${x}" cy="${CY}" rx="${r * K}" ry="${r}" ${attrs}/>`;
  const steel = (x, r, t) => side(x, r, t, 'url(#steel-v)') + disc(x + t, r, 'fill="url(#cap)"') + disc(x + t, r * .62, 'fill="none" stroke="#2B323F" stroke-width="1" opacity=".7"');
  function plate(i, x, front) {
    const [kg, r, t] = PLATES[i], id = String(kg).replace('.', '_'), f = x + t;
    const arc = (cx, rr) => `M${cx} ${CY - rr}A${rr * K} ${rr} 0 0 0 ${cx} ${CY + rr}`;
    return `<g class="plate" data-side="1" data-n="${i}">
      ${side(x, r, t, 'url(#rubber)')}
      <path d="M${x + t * .33} ${CY - r}A${r * K} ${r} 0 0 0 ${x + t * .33} ${CY + r}H${x + t * .67}A${r * K} ${r} 0 0 1 ${x + t * .67} ${CY - r}Z" fill="url(#tone-${id})"/>
      <path d="${arc(x + 1.2, r - .8)}" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="1"/>
      <path d="M${x} ${CY - r + .8}H${f}" stroke="#fff" stroke-opacity=".34" stroke-width="1.2"/>
      ${disc(f, r, 'fill="url(#face-rubber)"')}
      ${disc(f, r - 1, 'fill="none" stroke="url(#lip)" stroke-width="1.6"')}
      ${disc(f, r * .83, `fill="none" stroke="url(#tone-${id})" stroke-width="${r * .085}"`)}
      ${disc(f, r * .66, 'fill="#0A0C12" fill-opacity=".55" stroke="#000" stroke-opacity=".6" stroke-width="1.2"')}
      ${disc(f, r * .66 - 1.4, 'fill="none" stroke="url(#lip)" stroke-width=".8" opacity=".6"')}
      ${disc(f, Math.max(15, r * .36), 'fill="url(#cap)" stroke="#05060A" stroke-width="1.2"')}
      ${front && r > 40 ? `<g transform="translate(${f} ${CY}) scale(.62 1)" text-anchor="middle" class="kg"><text y="${-r * .42}" style="font-size:${r * .21}px">${String(kg).replace('.', ',')}</text><text y="${r * .55}" style="font-size:${r * .13}px">KG</text></g>` : ''}
    </g>`;
  }
  function barbell(count, label) {
    const n = Math.max(0, Math.min(PLATES.length, count));
    let plates = '', x = START;
    for (let i = 0; i < n; i++) { plates += plate(i, x, i === n - 1); x += PLATES[i][2] + 1.5; }
    const tip = n ? x - 1.5 : START;
    return `<svg class="bar-svg" viewBox="0 0 400 166" role="img" aria-label="${label}">
      <ellipse cx="${(START + tip) / 2}" cy="159" rx="${(tip - START) / 2 + 52}" ry="7" fill="url(#shadow)"/>
      <g transform="rotate(-3.5 200 ${CY})"><g class="bar-body">
        <rect x="-200" y="${CY - 7}" width="${START + 192}" height="14" fill="url(#steel-v)"/>
        <rect x="6" y="${CY - 7}" width="76" height="14" fill="url(#knurl)"/>
        ${steel(START - 14, 24, 9)}
        ${side(START, 13, END - START, 'url(#steel-v)')}
        ${disc(END, 13, 'fill="url(#cap)"')}${disc(END, 6, 'fill="none" stroke="#2B323F" stroke-width="1.2"')}
        ${plates}
        ${n ? side(tip, 13, END - tip, 'url(#steel-v)') + disc(END, 13, 'fill="url(#cap)"') + disc(END, 6, 'fill="none" stroke="#2B323F" stroke-width="1.2"') + `<g class="collar">${steel(tip + 1, 19, 11)}</g>` + side(tip + 12, 13, END - tip - 12, 'url(#steel-v)') + disc(END, 13, 'fill="url(#cap)"') + disc(END, 6, 'fill="none" stroke="#2B323F" stroke-width="1.2"') : ''}
      </g></g></svg>`;
  }
  // Anilhas entram uma de cada vez pela ponta, com um leve toque ao encostar.
  function loadBar(svg, onlyLast) {
    if (!svg || !svg.animate || root.Motion.reduced()) return;
    const plates = [...svg.querySelectorAll('.plate')];
    const last = Math.max(-1, ...plates.map(p => +p.dataset.n));
    plates.forEach(p => {
      const n = +p.dataset.n, side = +p.dataset.side;
      if (onlyLast && n !== last) return;
      const from = side * (70 + n * 4), delay = onlyLast ? 150 : 90 + n * 120;
      p.animate([
        { transform: `translateX(${from}px)`, opacity: 0, offset: 0 },
        { opacity: 1, offset: .25 },
        { transform: `translateX(${-side * 2.5}px)`, offset: .78 },
        { transform: 'translateX(0)', opacity: 1, offset: 1 }
      ], { duration: 460, delay, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'backwards' });
    });
    const collar = svg.querySelector('.collar');
    if (collar) collar.animate([{ transform: 'translateX(60px)', opacity: 0 }, { transform: 'translateX(0)', opacity: 1 }], { duration: 300, delay: (onlyLast ? 150 : 90 + last * 120) + 420, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'backwards' });
    const body = svg.querySelector('.bar-body');
    const hits = onlyLast ? 1 : last + 1;
    for (let i = 0; i < hits; i++) {
      body.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(2px)' }, { transform: 'translateY(0)' }], { duration: 170, delay: (onlyLast ? 150 : 90 + i * 120) + 340, easing: 'ease-out', composite: 'add' });
    }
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
      case 'week1': return { d: [-31, -9, 13].map(x => rr(x, -18, 18, 36, 6)).join(''), extra: '<path class="cut" d="M-27 1l4 4 7-9M-5 1l4 4 7-9M17 1l4 4 7-9"/>' };
      case 'evo': return { d: [0, 1, 2].map(c => Array.from({ length: c + 1 }, (_, i) => rr(-35 + c * 25, 20 - i * 13, 20, 10, 4)).join('')).join('') + 'M-36 -2L18 -36l-9 -1 1 -7 24 1 -6 23 -7 -2 3 -8L-30 7z' };
      case 'streak4': return { text: '4', size: 56, dy: 27, d: rr(-36, -2.5, 70, 5, 2) + rr(-31, -11, 5, 22, 1.5) + rr(-23, -14, 9, 28, 3) + rr(-12, -12, 9, 24, 3) + rr(-1, -10, 9, 20, 3) + rr(10, -8, 9, 16, 3) };
      case 'cycle': return { d: Array.from({ length: 6 }, (_, i) => arc(25, 40, i * 60 - 87, i * 60 - 33)).join('') + arc(7, 17, 0, 359.9) };
      case 'back': return { d: arc(29, 39, -55, 235) + 'M23 -41L25 -16L2 -26z' + dumbbell(.56) };
      default: { const t = id.slice(1); return { text: t, size: t.length > 2 ? 38 : 50, d: dumbbell(.5), dy: 25 }; }
    }
  }

  // Relevo: sombra embaixo à direita, brilho em cima à esquerda, metal por cima.
  function relief(e, metal, locked) {
    const shape = (cls, fill, dx, dy, op) => `<g transform="translate(${dx} ${dy})" opacity="${op}">
      ${e.text ? `<text y="3" text-anchor="middle" class="num" font-size="${e.size}" fill="${fill}">${e.text}</text><path transform="translate(0 ${e.dy})" d="${e.d}" fill="${fill}"/>` : `<path d="${e.d}" fill="${fill}" transform="rotate(${e.rot || 0})"/>`}</g>`;
    if (locked) return shape('', '#05070D', 1.4, 2, .9) + shape('', '#66728F', 0, 0, 1);
    const cut = e.extra ? e.extra.replace('class="cut"', 'fill="none" stroke="#0B1020" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" opacity=".8"') : '';
    return shape('', '#000', 1.8, 2.4, .6) + shape('', '#fff', -.9, -1.1, .75) + shape('', `url(#mf-${metal})`, 0, 0, 1) + cut;
  }

  // Cada letra é posicionada sozinha no arco (sem textPath nem espaçamento de letras, que o Safari corta).
  const GLYPH = { I: .55, Í: .55, ' ': .62, M: 1.3, W: 1.3 };
  function arcLetters(word, r, bottom, fill) {
    const adv = [...word].map(c => (GLYPH[c] || 1) * 8.8);
    let at = -adv.reduce((a, b) => a + b, 0) / 2;
    return [...word].map((c, i) => {
      const deg = (at + adv[i] / 2) / r * 180 / Math.PI;
      at += adv[i];
      return c === ' ' ? '' : `<text class="legend" text-anchor="middle" x="100" y="${bottom ? 100 + r : 100 - r}" transform="rotate(${(bottom ? -deg : deg).toFixed(2)} 100 100)" fill="${fill}">${c}</text>`;
    }).join('');
  }

  function face(id, { locked = false, detail = true } = {}) {
    const m = BY_ID[id], metal = m.metal;
    const rim = locked ? 'url(#iron-rim)' : `url(#m-${metal})`;
    const rimR = locked ? 'url(#iron-rim)' : `url(#mr-${metal})`;
    const legend = detail && !locked ? arcLetters('ANILHA TREINOS', 67, false, METALS[metal][0]) + arcLetters(m.family, 73, true, METALS[metal][0]) : '';
    return `<circle cx="100" cy="100" r="98" fill="${rim}"/>
      <circle cx="100" cy="100" r="92.5" fill="none" stroke="#000" stroke-opacity=".32" stroke-width="6" stroke-dasharray="1.6 3.2"/>
      <circle cx="100" cy="100" r="88" fill="${rimR}"/>
      <circle cx="100" cy="100" r="82" fill="${rim}"/>
      <circle cx="100" cy="100" r="78" fill="url(#en-${locked ? 'iron' : m.enamel})"/>
      <circle cx="100" cy="100" r="78" fill="url(#grain)" opacity=".5"/>
      <circle cx="100" cy="100" r="78" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="2.5"/>
      ${detail ? `<circle cx="100" cy="100" r="57" fill="none" stroke="${rim}" stroke-width="1.8" opacity="${locked ? .5 : .9}"/>` : ''}
      ${legend}
      <g transform="translate(100 100) scale(${detail ? .98 : 1.34})">${relief(emblem(id), metal, locked)}</g>
      ${locked ? '' : `<circle cx="100" cy="100" r="78" fill="url(#gloss)"/>
      <path d="M22 72A83 83 0 0 1 72 22" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="2.4" stroke-linecap="round"/>`}`;
  }
  const coin = (id, opts = {}) => `<svg class="coin-svg" viewBox="0 0 200 200" aria-hidden="true" focusable="false">${face(id, { detail: false, ...opts })}</svg>`;

  function back(id, date) {
    const m = BY_ID[id], metal = m.metal;
    const words = m.name.split(' '), lines = words.length > 2 ? [words.slice(0, -1).join(' '), words.slice(-1)[0]] : words.length === 2 && m.name.length > 11 ? words : [m.name];
    return `<circle cx="100" cy="100" r="98" fill="url(#m-${metal})"/>
      <circle cx="100" cy="100" r="92.5" fill="none" stroke="#000" stroke-opacity=".32" stroke-width="6" stroke-dasharray="1.6 3.2"/>
      <circle cx="100" cy="100" r="86" fill="url(#mr-${metal})"/><circle cx="100" cy="100" r="80" fill="url(#mf-${metal})"/>
      <circle cx="100" cy="100" r="80" fill="url(#grain)" opacity=".7"/>
      <circle cx="100" cy="100" r="70" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="1.4"/>
      ${lines.map((l, i) => `<text x="100" y="${(lines.length > 1 ? 82 : 92) + i * 22}" text-anchor="middle" class="engrave" font-size="${l.length > 13 ? 15 : 18}">${l}</text>`).join('')}
      <text x="100" y="134" text-anchor="middle" class="engrave small">${date || 'ainda por conquistar'}</text>
      <text x="100" y="62" text-anchor="middle" class="engrave small">Anilha Treinos</text>`;
  }

  // Medalha com espessura: duas faces e camadas de borda.
  function coin3d(id, date) {
    const metal = BY_ID[id].metal;
    const edges = Array.from({ length: 9 }, (_, i) => `<div class="c-edge" style="transform:translateZ(${(i - 4) * 1.5}px)"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="98" fill="url(#${i % 2 ? 'm' : 'mr'}-${metal})"/><circle cx="100" cy="100" r="98" fill="#000" opacity=".28"/></svg></div>`).join('');
    return `<div class="c3d" data-id="${id}"><div class="c-floor"></div><div class="c-fall"><div class="c-spin">
      ${edges}
      <div class="c-face front"><svg viewBox="0 0 200 200">${face(id)}</svg><span class="glare"><i class="sheen"></i></span></div>
      <div class="c-face backside"><svg viewBox="0 0 200 200">${back(id, date)}</svg><span class="glare"><i class="sheen"></i></span></div>
    </div></div></div>`;
  }

  root.Art = { defs, barbell, loadBar, coin, coin3d, MEDALS, BY_ID, PLATES };
})(window);
