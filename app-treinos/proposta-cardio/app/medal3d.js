/* Medalhas em 3D de verdade: traçado de raios num shader (WebGL2), sem biblioteca e sem download.
   O relevo nasce dos mesmos desenhos dos emblemas; luz de estúdio, metal, esmalte e oclusão são calculados por pixel.
   Um único contexto WebGL serve o app inteiro; cada medalha na tela é um canvas 2D que recebe a cópia. */
(function (root) {
  'use strict';
  const N = 768, SPAN = 1.02, HMAX = .064;            // mapa de relevo; raio da medalha = 1
  const FONT = '"Barlow Condensed","Arial Narrow",sans-serif';
  const VIEW = 1.26;                                    // o canvas é 26% maior que a medalha
  const METAL = { bronze: [.76, .345, .155], steel: [.70, .725, .77], gold: [1.0, .665, .215], iron: [.115, .14, .185] };
  const ENAMEL = { red: [.30, .006, .022], blue: [.008, .045, .30], green: [.003, .125, .060], iron: [.030, .036, .050], teal: [.002, .115, .150] };

  // ---------- relevo ----------
  // Distância até a borda do desenho (em pixels), com correção pelo serrilhado: é dela que sai o chanfro.
  function edt(f, w, h) {
    const n = Math.max(w, h), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
    const pass = (off, step, len) => {
      for (let q = 0; q < len; q++) d[q] = f[off + q * step];
      let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
      for (let q = 1; q < len; q++) {
        let s;
        do { const r = v[k]; s = (d[q] - d[r] + q * q - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1);
        k++; v[k] = q; z[k] = s; z[k + 1] = 1e20;
      }
      for (let q = 0, i = 0; q < len; q++) { while (z[i + 1] < q) i++; const r = v[i]; f[off + q * step] = d[r] + (q - r) * (q - r); }
    };
    for (let x = 0; x < w; x++) pass(x, w, h);
    for (let y = 0; y < h; y++) pass(y * w, 1, w);
    return f;
  }
  function distance(alpha) {
    if (!alpha.some(a => a)) return new Float32Array(N * N);
    const f = new Float32Array(N * N);
    for (let i = 0; i < f.length; i++) { const a = alpha[i] / 255; f[i] = a >= 1 ? 1e10 : a <= 0 ? 0 : a > .5 ? (a - .5) * (a - .5) : 0; }
    edt(f, N, N);
    for (let i = 0; i < f.length; i++) f[i] = Math.sqrt(Math.min(f[i], 1e8));
    return f;
  }
  function blur(src, r) {
    const tmp = new Float32Array(src.length), out = new Float32Array(src.length), w = 2 * r + 1;
    const pass = (a, b, step, line) => {
      for (let l = 0; l < N; l++) {
        const o = l * line; let s = 0;
        for (let i = -r; i <= r; i++) s += a[o + Math.max(0, Math.min(N - 1, i)) * step];
        for (let i = 0; i < N; i++) { b[o + i * step] = s / w; s += a[o + Math.min(N - 1, i + r + 1) * step] - a[o + Math.max(0, i - r) * step]; }
      }
    };
    pass(src, tmp, 1, N); pass(tmp, out, N, 1); return out;
  }
  const board = () => {
    const c = document.createElement('canvas'); c.width = c.height = N;
    const g = c.getContext('2d', { willReadFrequently: true }), s = N / 2 / SPAN / 100;
    g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.textAlign = 'center'; g.setTransform(s, 0, 0, s, N / 2, N / 2);
    return g;
  };
  const read = g => { const d = g.getImageData(0, 0, N, N).data, a = new Uint8Array(N * N); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3]; return a; };
  function letters(g, word, r, bottom, size, track) {
    g.font = `700 ${size}px ${FONT}`;
    const adv = [...word].map(c => g.measureText(c).width + track);
    let at = -adv.reduce((a, b) => a + b, 0) / 2;
    [...word].forEach((c, i) => {
      const a = (at + adv[i] / 2) / r; at += adv[i];
      g.save(); g.rotate(bottom ? -a : a); g.fillText(c, 0, bottom ? r : -r); g.lineWidth = .5; g.strokeText(c, 0, bottom ? r : -r); g.restore();
    });
  }
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const dome = t => { t = Math.max(0, Math.min(1, t)); return Math.sqrt(1 - (1 - t) * (1 - t)); };
  // Perfil da borda, comum às nove: aro polido, coroa de dentes e filete interno.
  function rim(r, a) {
    if (r > .915) return .062 * Math.min(dome((1 - r) / .022), dome((r - .915) / .03));
    if (r > .84) return .026 + .016 * (.5 + .5 * Math.cos(a * 132)) * dome((r - .84) / .014) * dome((.915 - r) / .014);
    if (r > .80) return .044 * Math.min(dome((r - .80) / .018), dome((.84 - r) / .018));
    return -1;
  }
  function pack(h, metal, paint) {
    const px = N / 2 / SPAN, a = blur(h, 5), b = blur(h, 16), t0 = new Uint8Array(N * N * 4), t1 = new Uint8Array(N * N * 4);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, l = i - (x > 0), r = i + (x < N - 1), u = i - (y > 0 ? N : 0), d = i + (y < N - 1 ? N : 0);
      const gx = -(h[r] - h[l]) * px / 2, gy = (h[d] - h[u]) * px / 2, k = 1 / Math.sqrt(gx * gx + gy * gy + 1);
      t0[i * 4] = Math.round(gx * k * 127 + 128); t0[i * 4 + 1] = Math.round(gy * k * 127 + 128);
      t0[i * 4 + 2] = Math.round(Math.max(0, Math.min(1, h[i] / HMAX)) * 255);
      t0[i * 4 + 3] = Math.round(255 * Math.max(.12, Math.min(1, 1 - Math.max(0, a[i] - h[i]) * 26 - Math.max(0, b[i] - h[i]) * 16)));
      t1[i * 4] = metal[i]; t1[i * 4 + 1] = paint ? paint[i] : 0; t1[i * 4 + 3] = 255;
    }
    return [t0, t1];
  }
  const polar = (i) => { const x = (i % N - N / 2 + .5) / N * 2 * SPAN, y = ((i / N | 0) - N / 2 + .5) / N * 2 * SPAN; return [Math.hypot(x, y), Math.atan2(y, x)]; };

  function frontMaps(id, full) {
    const m = root.Art.BY_ID[id], e = root.Art.emblem(id), g = board(), px = N / 2 / SPAN;
    const k = full ? 1.0 : 1.42; g.save(); g.scale(k, k);
    if (e.rot) g.rotate(e.rot * Math.PI / 180);
    if (e.text) { g.font = `700 ${e.size}px ${FONT}`; g.fillText(e.text, 0, 3); g.translate(0, e.dy); }
    g.fill(new Path2D(e.d)); g.restore();
    const cutter = board();
    if (e.cut) { cutter.scale(k, k); cutter.lineWidth = 3.4; cutter.lineCap = cutter.lineJoin = 'round'; cutter.stroke(new Path2D(e.cut)); }
    const small = board();
    if (full) {
      small.lineWidth = 1.7; small.beginPath(); small.arc(0, 0, 57, 0, 7); small.stroke();
      letters(small, 'ANILHA TREINOS', 64.5, false, 12.6, 1.5); letters(small, m.family, 73.2, true, 12.6, 1.5);
    }
    const A = read(g), B = read(small), C = read(cutter), da = distance(A), db = distance(B), dc = distance(C);
    let h = new Float32Array(N * N); const metal = new Uint8Array(N * N);
    for (let i = 0; i < h.length; i++) {
      const [r, a] = polar(i), edge = rim(r, a);
      if (edge >= 0) { h[i] = edge; metal[i] = 255; continue; }
      const w1 = .036 * px, w2 = .016 * px;
      h[i] = Math.max(.054 * dome(da[i] / w1), .021 * dome(db[i] / w2)) - (C[i] ? .030 * dome(dc[i] / (.02 * px)) : 0);
      metal[i] = r > .797 ? 255 : Math.max(A[i], B[i]);
    }
    return pack(blur(h, 1), metal);
  }
  function backMaps(id, date) {
    const m = root.Art.BY_ID[id], g = board(), px = N / 2 / SPAN, words = m.name.split(' ');
    const lines = words.length > 3 ? [words.slice(0, 2).join(' '), words.slice(2).join(' ')] : words.length > 2 ? [words.slice(0, -1).join(' '), words.slice(-1)[0]] : words.length === 2 && m.name.length > 11 ? words : [m.name];
    const fit = (t, size, y, max) => { do g.font = `700 ${size}px ${FONT}`; while (g.measureText(t).width > max && (size -= 1) > 8); g.fillText(t, 0, y); };
    const two = lines.length > 1;
    lines.forEach((l, i) => fit(l, two ? 25 : 28, (two ? -9 : 4) + i * 25, 112));
    fit(date || 'ainda por conquistar', 14, two ? 40 : 30, 100);
    letters(g, 'ANILHA TREINOS', 62, false, 10, 2.6);
    g.lineWidth = 1.1; g.beginPath(); g.arc(0, 0, 73, 0, 7); g.stroke();
    g.lineWidth = 1; g.beginPath(); g.moveTo(-22, two ? 25 : 14); g.lineTo(22, two ? 25 : 14); g.stroke();
    // três anilhas gravadas embaixo, como assinatura
    g.lineWidth = 1.5; [0, 1, 2].forEach(i => { g.beginPath(); g.arc(-11 + i * 11, 55, 4.2, 0, 7); g.stroke(); });
    const A = read(g), da = distance(A), metal = new Uint8Array(N * N).fill(255); let h = new Float32Array(N * N);
    for (let i = 0; i < h.length; i++) {
      const [r, a] = polar(i), edge = rim(r, a);
      h[i] = edge >= 0 ? edge : .026 - .016 * dome(da[i] / (.011 * px));
    }
    return pack(blur(h, 1), metal, A);
  }

  // ---------- shader ----------
  const VS = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;
  const FS = `#version 300 es
precision highp float;
uniform sampler2D f0, f1, b0, b1;
uniform highp sampler3D sky; uniform sampler2D noise;
uniform mat3 M; uniform float res, lod, locked; uniform vec3 F0, EN;
out vec4 frag;
const float T = .082, H = ${HMAX.toFixed(4)}, D = 5.0, PI = 3.14159265;
float side, fineArea;
vec2 uv(vec2 p){ return vec2(p.x * side, -p.y) / ${(2 * SPAN).toFixed(3)} + .5; }
vec4 t0(vec2 p){ return side > 0. ? textureLod(f0, uv(p), lod) : textureLod(b0, uv(p), lod); }
vec4 t1(vec2 p){ return side > 0. ? textureLod(f1, uv(p), lod) : textureLod(b1, uv(p), lod); }
float ht(vec2 p){ return t0(p).b * H; }
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return textureLod(noise, (i + f + .5) / 256., 0.).r; }
//SKY
// Painel de luz retangular visto na direção d; r borra as bordas como faria um metal menos polido.
float panel(vec3 d, vec3 c, vec3 up, vec2 s, float r){
  c = normalize(c); float k = dot(d, c); if (k <= .02) return 0.;
  vec3 u = normalize(cross(up, c)), v = cross(c, u); vec2 q = abs(vec2(dot(d, u), dot(d, v)) / k);
  vec2 e = smoothstep(s + r, s - min(vec2(r), s), q);
  float area = min(1., (s.x * s.y) / ((s.x + r * .5) * (s.y + r * .5)));
  return e.x * e.y * mix(1., area, .6);
}
vec3 studio(vec3 d, float r){
  vec3 c = mix(vec3(.018, .028, .036), vec3(.16, .19, .22), smoothstep(-.7, .9, d.y));
float g = dot(d, vec3(-.548, .548, .632));
  c += vec3(1.02, 1., .97) * (.10 * smoothstep(-.1, .7, d.z) + 1.02 * pow(smoothstep(.70 - r * .6, 1.03, g), 1.8));   // difusor grande, do alto à esquerda
  c += vec3(1., .975, .94) * 3.6 * panel(d, vec3(-.62, .78, .62), vec3(0, 1, 0), vec2(.46, .30), .05 + r);
  c += vec3(.86, .93, 1.) * 2.4 * panel(d, vec3(1., .05, .42), vec3(0, 1, 0), vec2(.13, .95), .04 + r * .8);
  c += vec3(1., .97, .92) * 1.5 * panel(d, vec3(-1., -.25, .30), vec3(0, 1, 0), vec2(.09, .7), .04 + r * .8);
  c += vec3(.75, .87, 1.) * 1.9 * panel(d, vec3(.15, 1., -.25), vec3(0, 0, 1), vec2(1.1, .16), .05 + r);
  c += vec3(.30, .27, .24) * panel(d, vec3(.1, -1., .5), vec3(0, 0, 1), vec2(.9, .22), .2 + r);
  return c;
}
//ENDSKY
// O estúdio já vem calculado numa textura (direção em octaedro x aspereza): uma leitura em vez de cinco painéis.
vec3 env(vec3 d, float r){
  d /= abs(d.x) + abs(d.y) + abs(d.z);
  vec2 o = d.z >= 0. ? d.xy : (1. - abs(d.yx)) * vec2(d.x >= 0. ? 1. : -1., d.y >= 0. ? 1. : -1.);
  vec3 c = textureLod(sky, vec3(o * .5 + .5, (sqrt(r / .45) * 11. + .5) / 12.), 0.).rgb; return c * c * 6.;
}
// Raio rasante sobre o relevo: devolve quanto do caminho está livre.
float open(vec3 p, vec3 d, float jit){
  if (d.z <= 0.02) return .25;
  float o = 1., tm = min((H - p.z) / d.z, .30), n = clamp(ceil(tm * 45.), 2., 9.);
  for (int i = 0; i < int(n); i++) { float t = tm * (float(i) + jit) / n; vec3 q = p + d * t; o = min(o, 1. - smoothstep(.0, .012, ht(q.xy) - q.z)); }
  return o;
}
vec3 metalShade(vec3 p, vec3 n, vec3 v, vec3 br, float rough, float ao, float occ, vec3 base){
  // riscos finos de escovação: o reflexo se espalha atravessado a eles
  vec3 s = vec3(0.); float wsum = 0.;
  for (int i = -1; i <= 1; i++) {
    float k = float(i) * 1.5, w = i == 0 ? 1. : .72; vec3 nn = normalize(n + br * k * rough * .55);
    s += env(M * reflect(-v, nn), rough * .55) * w; wsum += w;
  }
  s /= wsum;
  float fr = pow(1. - max(dot(n, v), 0.), 5.);
  vec3 F = base + (1. - base) * fr * .7;
  vec3 bounce = base * base * .20;                         // luz que já bateu no metal vizinho
  vec3 c = mix(bounce, s, occ) * F;
  return c * mix(vec3(.30, .24, .20) * .5, vec3(1.), smoothstep(.15, .95, ao));
}
vec3 faceShade(vec3 p, vec3 v){
  vec4 a = t0(p.xy), b = t1(p.xy); vec2 nxy = (a.rg * 255. - 128.) / 127.; nxy.x *= side;
  float r = length(p.xy), th = atan(p.y, p.x), ao = a.a, metal = b.r, jit = hash(gl_FragCoord.xy);
  vec3 rad = vec3(p.xy / max(r, 1e-3), 0.), tan_ = vec3(-rad.y, rad.x, 0.);
  vec3 n = vec3(nxy, sqrt(max(.02, 1. - dot(nxy, nxy))));
  p.z = a.b * H;
  fineArea = max(max(step(.012, dot(nxy, nxy)), step(abs(metal - .5), .49)), float(r > .985 || side < 0. && b.g > .01 && b.g < .99));
  // metal
  float fine = vn(vec2(r * 190., th * 3.)) - .5, spot = vn(p.xy * 9.) - .5, grain = vn(p.xy * 170.) - .5;
  bool rimZone = r > .795; vec3 br; float rough;
  if (rimZone) { br = rad; rough = r > .915 || r < .84 ? .13 : .24; n = normalize(n + rad * fine * .035); }
  else if (side < 0.) { br = tan_; rough = .27; float ray = vn(vec2(th * 46., r * 2.)) - .5; n = normalize(n + tan_ * ray * .10 + vec3(nxy, 0.) * .0); }
  else { br = vec3(.42, .91, 0.); float ln = vn(vec2(dot(p.xy, vec2(.91, -.42)) * 6., dot(p.xy, vec2(.42, .91)) * 210.)) - .5; rough = .19; n = normalize(n + br * ln * .05); }
  n = normalize(n + vec3(spot, -spot, 0.) * .025 + vec3(grain, grain, 0.) * .018 * (1. - .6 * float(rimZone)));
  rough += spot * .05;
  n = normalize(n + vec3(p.xy * (r > .915 ? .0 : .13), 0.));   // face levemente abaulada, como toda peça cunhada
  vec3 base = F0;
  if (locked > .5) { rough = .42 + spot * .16; n = normalize(n + vec3(grain, -grain, 0.) * .08); base *= .85 + spot * .5; }
  vec3 rl = reflect(-v, n);
  vec3 cm = vec3(0.);
  if (metal > .25 || side < 0.) cm = metalShade(p, n, v, br, rough, ao, open(p, rl, jit), base);
  if (b.g > .01) cm *= mix(1., .34, b.g * smoothstep(.0, .5, 1. - (p.z / .026)) + b.g * .25);   // fundo escurecido da gravação
  if (metal > .995 || side < 0.) return cm;
  // esmalte: fundo guilhochado, camada de vidro colorido e brilho por cima
  float men = smoothstep(.55, .98, ao);
  vec3 ec;
  if (locked > .5) {
    vec3 nn = normalize(vec3(grain, vn(p.xy * 150. + 7.) - .5, 5.) + vec3(p.xy * .6, 0.));
    ec = metalShade(p, nn, v, br, .6, ao, open(p, reflect(-v, nn), jit), F0 * .42);
  } else {
    float w = th * 72. + 2.6 * sin(r * 30.), g1 = cos(w), g2 = g1;
    float fade = smoothstep(.05, .35, r);
    vec3 gn = normalize(vec3(tan_.xy * (g1 + g2) * .5 * .13 * fade + rad.xy * g1 * .05 * fade + p.xy * .15, 1.));
    vec3 vr = refract(-v, vec3(0, 0, 1), .66);
    vec3 under = env(M * reflect(vr, gn), .30) * vec3(.9, .9, .92);
    vec3 L = normalize(vec3(-.62, .78, .62)) * M;            // luz principal no espaço da medalha
    float sh = mix(.35, 1., open(p, normalize(vec3(L.xy, max(L.z, .15))), jit));
    vec3 tint = EN * EN * 2.4 + EN * .55;
    vec3 dif = EN * (.10 + .75 * max(L.z, 0.) * sh) * .42;
    ec = (tint * under * .74 * mix(.55, 1., sh) + dif * .8) * mix(.30, 1., men);
    vec3 cn = normalize(vec3(nxy * .0 + (vec2(vn(p.xy * 5.), vn(p.xy * 5. + 9.)) - .5) * .020 + p.xy * .20, 1.));
    vec3 cr = reflect(-v, cn); float co = open(p, cr, jit), fr = .045 + .955 * pow(1. - max(dot(cn, v), 0.), 5.);
    ec = ec * (1. - fr) + fr * mix(F0 * .12, env(M * cr, .02) * .8, co);
  }
  return mix(ec, cm, smoothstep(.25, .85, metal));
}
vec3 edgeShade(vec3 p, vec3 v){
  fineArea = 1.;
  float th = atan(p.y, p.x), z = p.z / T; vec3 rad = vec3(normalize(p.xy), 0.), tan_ = vec3(-rad.y, rad.x, 0.);
  float band = smoothstep(.98, .86, abs(z)), c = cos(th * 150.), s = sin(th * 150.);
  vec3 n = normalize(rad + tan_ * s * .75 * band + vec3(0, 0, sign(z)) * (1. - band) * .5);
  float ao = mix(1., .45 + .55 * smoothstep(-1., .4, c), band);
  return metalShade(p, n, v, vec3(0, 0, 1), locked > .5 ? .45 : .22, ao, mix(1., .55 + .45 * c, band * .6), F0);
}
vec4 trace(vec2 px){
  vec2 q = (px / res * 2. - 1.) * ${VIEW.toFixed(3)};
  vec3 ro = vec3(0, 0, D) * M, rd = normalize(vec3(q, -D)) * M;     // câmera no espaço da medalha
  side = ro.z > 0. ? 1. : -1.; ro.z *= side; rd.z *= side;
  float top = T + H, t = (top - ro.z) / rd.z; vec3 p = ro + rd * t; vec3 v = vec3(-rd.x, -rd.y, -rd.z);
  bool hit = false;
  // lateral do cilindro
  float A = dot(rd.xy, rd.xy), B = dot(ro.xy, rd.xy), C = dot(ro.xy, ro.xy) - 1., disc = B * B - A * C, tc = 1e9;
  if (A > 1e-7 && disc > 0.) tc = (-B - sqrt(disc)) / A;
  vec3 pc = ro + rd * tc;
  if (dot(p.xy, p.xy) > 1.) { if (tc > 1e8 || disc <= 0. || tc < t) return vec4(0.); if (abs(pc.z) <= T) { pc.z *= 1.; vec3 vv = v; return vec4(edgeSafe(pc, vv), 1.); } if (pc.z < -T) return vec4(0.); p = pc; }
  // relevo: desce o raio até tocar a superfície
  float dz = -rd.z; float len = (p.z - T) / dz, n = clamp(ceil(len * length(rd.xy) * 190.) + 2., 3., 22.); vec3 st = rd * len / n; vec3 prev = p;
  for (int i = 0; i <= int(n); i++) { if (p.z - T <= ht(p.xy)) { hit = true; break; } prev = p; p += st; }
  if (!hit) { p -= st; if (dot(p.xy, p.xy) > .99) return vec4(0.); prev = p; }
  for (int i = 0; i < 6; i++) { vec3 m = (prev + p) * .5; if (m.z - T <= ht(m.xy)) p = m; else prev = m; }
  if (dot(p.xy, p.xy) > 1.0) return vec4(0.);
  return vec4(faceSafe(p, v), 1.);
}
vec3 tone(vec3 c){ c *= 1.12; c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14); return pow(clamp(c, 0., 1.), vec3(1. / 2.2)); }
vec4 one(vec2 o){ vec4 c = trace(gl_FragCoord.xy + o); return vec4(tone(c.rgb) * c.a, c.a); }
// Uma amostra no esmalte liso; quatro em metal, contornos e borda. É o mesmo cálculo parada ou girando.
void main(){
  fineArea = 1.; vec4 s = one(vec2(-.25));
  if (fineArea > .5 || s.a < .5) s = (s + one(vec2(.25, -.25)) + one(vec2(-.25, .25)) + one(vec2(.25))) * .25;
  frag = s;
}`;
  // No verso, o espaço local é espelhado em z para usar a mesma conta; a matriz acompanha.
  const FSX = FS.replace(/M \* /g, 'Ms * ').replace('* M;            // luz', '* Ms;            // luz').replace('float side,', 'mat3 Ms; float side,')
    .replace("ro.z *= side; rd.z *= side;", "ro.z *= side; rd.z *= side; Ms = M; Ms[2] *= side;").replace('edgeSafe', 'edgeShade').replace('faceSafe', 'faceShade');

  const cut = (a, b) => FS.slice(FS.indexOf(a) + a.length, FS.indexOf(b));
  const SKY = `#version 300 es
precision highp float; uniform float r; out vec4 frag;
${cut('//SKY', '//ENDSKY')}
void main(){ vec2 o = gl_FragCoord.xy / 128. - 1.; vec3 d = vec3(o, 1. - abs(o.x) - abs(o.y));
  if (d.z < 0.) d.xy = (1. - abs(d.yx)) * vec2(d.x >= 0. ? 1. : -1., d.y >= 0. ? 1. : -1.);
  frag = vec4(sqrt(clamp(studio(normalize(d), r) / 6., 0., 1.)), 1.); }`;

  // ---------- contexto único ----------
  let gl = null, prog, U, cv, dead = false; const maps = new Map();
  function start() {
    if (gl || dead) return !!gl;
    try {
      cv = document.createElement('canvas');
      gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'default' });
      if (!gl) throw 0;
      const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
      const link = src => {
        const q = gl.createProgram(), f = sh(gl.FRAGMENT_SHADER, src); gl.attachShader(q, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(q, f);
        gl.bindAttribLocation(q, 0, 'a'); gl.linkProgram(q);
        if (!gl.getProgramParameter(q, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(f) || gl.getProgramInfoLog(q));
        return q;
      };
      prog = link(FSX);
      const u = {}; ['M', 'res', 'lod', 'locked', 'F0', 'EN', 'sky', 'noise', 'f0', 'f1', 'b0', 'b1'].forEach(n => { u[n] = gl.getUniformLocation(prog, n); }); U = u;
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      bake(link(SKY)); gl.useProgram(prog); gl.uniform1i(U.sky, 4); gl.uniform1i(U.noise, 5);
      cv.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; maps.clear(); });
      return true;
    } catch (err) { if (err && err.message && root.console) console.warn('medalha 3D indisponível:', err.message); gl = null; dead = true; return false; }
  }
  // Estúdio de luz e grão, calculados uma vez por contexto.
  function bake(q) {
    const par = (t, w) => { [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(k => gl.texParameteri(t, k, gl.LINEAR)); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(t, k, w)); };
    gl.activeTexture(gl.TEXTURE4); const sky = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, sky);
    gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGB10_A2, 256, 256, 12); par(gl.TEXTURE_3D, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer(), r = gl.getUniformLocation(q, 'r'); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.useProgram(q); gl.viewport(0, 0, 256, 256);
    for (let i = 0; i < 12; i++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, sky, 0, i); gl.uniform1f(r, .45 * (i / 11) * (i / 11)); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.deleteProgram(q);
    const px = new Uint8Array(65536); let seed = 7; for (let i = 0; i < px.length; i++) { seed = seed * 16807 % 2147483647; px[i] = seed >> 8; }
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, px); par(gl.TEXTURE_2D, gl.REPEAT);
    gl.activeTexture(gl.TEXTURE0);
  }
  function texture(data) {
    gl.activeTexture(gl.TEXTURE0);
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  // Guarda no máximo quatro relevos na memória de vídeo.
  function getMaps(key, make) {
    let v = maps.get(key); if (v) { maps.delete(key); maps.set(key, v); return v; }
    v = make().map(texture); maps.set(key, v);
    if (maps.size > 4) { const [k, old] = maps.entries().next().value; old.forEach(t => gl.deleteTexture(t)); maps.delete(k); }
    return v;
  }
  const queued = new Set();
  function later(key, make) {
    if (queued.has(key)) return;
    queued.add(key);
    setTimeout(() => { queued.delete(key); if (gl && !gl.isContextLost()) getMaps(key, make); }, 1600);
  }
  // Calcula com antecedência o que a medalha vai precisar (both: frente e verso já).
  function warm(id, date = '', both = false) {
    if (!start()) return;
    getMaps(`f|${id}|true`, () => frontMaps(id, true));
    if (both) getMaps(`b|${id}|${date}`, () => backMaps(id, date)); else later(`b|${id}|${date}`, () => backMaps(id, date));
  }
  /* desenha no canvas 2D `out`: m = matriz 3x3 por colunas (medalha -> mundo) */
  function draw(out, { id, date = '', locked = false, full = true, m }) {
    if (!start()) return false;
    const def = root.Art.BY_ID[id], size = out.width;
    const f = getMaps(`f|${id}|${full}`, () => frontMaps(id, full));
    // O verso só é calculado na hora se estiver à vista; de frente, fica para logo depois.
    const bk = `b|${id}|${date}`, make = () => backMaps(id, date);
    let b = maps.get(bk);
    if (!b && m[8] < .2) b = getMaps(bk, make);
    if (b) getMaps(bk, make); else { b = f; later(bk, make); }
    if (cv.width !== size) cv.width = cv.height = size;
    gl.viewport(0, 0, size, size);
    // calcula só o retângulo que a medalha ocupa nesta pose
    const lean = Math.sqrt(Math.max(0, 1 - m[8] * m[8])), near = 5 / (5 - lean - .16);
    const half = k => Math.min(size / 2, Math.ceil((Math.sqrt(Math.max(0, 1 - k * k)) + .15 * Math.abs(k)) * near / VIEW * size / 2) + 2), hx = half(m[6]), hy = half(m[7]), mid = size / 2;
    gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(mid - hx), Math.floor(mid - hy), Math.ceil(hx * 2), Math.ceil(hy * 2));
    [f[0], f[1], b[0], b[1]].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
    gl.uniform1i(U.f0, 0); gl.uniform1i(U.f1, 1); gl.uniform1i(U.b0, 2); gl.uniform1i(U.b1, 3);
    gl.uniformMatrix3fv(U.M, false, m); gl.uniform1f(U.res, size); gl.uniform1f(U.locked, locked ? 1 : 0);
    gl.uniform1f(U.lod, Math.max(0, Math.log2(N / SPAN / (size / VIEW) / 2)));
    gl.uniform3fv(U.F0, METAL[locked ? 'iron' : def.metal]); gl.uniform3fv(U.EN, ENAMEL[def.enamel]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!gl || gl.isContextLost()) return false;
    const g = out.getContext('2d'); g.clearRect(0, 0, size, size); g.drawImage(cv, 0, 0); return true;
  }
  // Giro do CSS (y para baixo) convertido para o mundo do shader, com uma leve inclinação fixa que deixa ver a espessura.
  const mul = (a, b) => { const o = []; for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o[c * 3 + r] = a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2]; return o; };
  const rx = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, s, 0, -s, c]; };
  const ry = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 1, 0, s, 0, c]; };
  const TILT = mul(rx(-.13), ry(-.22));
  const pose = (xDeg, yDeg) => mul(TILT, mul(rx(-xDeg * -Math.PI / 180), ry(yDeg * Math.PI / 180)));
  const fromCss = t => { const k = new DOMMatrix(t); return mul(TILT, [k.m11, -k.m12, k.m13, -k.m21, k.m22, -k.m23, k.m31, -k.m32, k.m33]); };

  // Relevos dependem da fonte do app: se ela chegar depois, refaz.
  const reset = () => { if (gl) maps.forEach(v => v.forEach(t => gl.deleteTexture(t))); maps.clear(); };
  root.Medal3D = { start, reset, draw, warm, pose, fromCss, VIEW, get ok() { return !dead; } };
})(window);
