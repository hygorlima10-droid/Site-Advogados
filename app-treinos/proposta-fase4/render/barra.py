import bpy, math, sys, os, json
from mathutils import Matrix, Vector
OUT, W, SPP, JOBS = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4].split(',')
FONT = os.path.join(os.path.dirname(__file__), '../fonts/bc700.ttf')
# kg, raio, espessura (unidade: 10 cm), cor
PL = [(25, 2.25, .60, (.30, .006, .010)), (20, 2.03, .55, (.006, .036, .24)), (15, 1.79, .49, (.60, .25, .004)),
      (10, 1.55, .44, (.004, .115, .034)), (5, 1.27, .38, (.56, .555, .53)), (2.5, 1.0, .33, (.30, .006, .010))]
GAP = .022
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; col = S.collection

def mat(name, base, metal=0, rough=.4, **k):
    m = bpy.data.materials.new(name); m.use_nodes = True
    n = m.node_tree.nodes; l = m.node_tree.links; b = next(x for x in n if x.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*base, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    for a, v in k.items(): b.inputs[a.replace('_', ' ')].default_value = v
    return m, n, l, b
def noise(n, l, scale, detail=3, coord='Object', stretch=None):
    tc = n.new('ShaderNodeTexCoord'); t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = detail
    src = tc.outputs[coord]
    if stretch:
        mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; l.new(src, mp.inputs['Vector']); src = mp.outputs['Vector']
    l.new(src, t.inputs['Vector']); return t.outputs['Fac'] if 'Fac' in t.outputs else t.outputs[0]
def remap(n, l, src, a, b, lo=.3, hi=.7):
    r = n.new('ShaderNodeMapRange'); l.new(src, r.inputs['Value'])
    for i, v in zip(('From Min', 'From Max', 'To Min', 'To Max'), (lo, hi, a, b)): r.inputs[i].default_value = v
    return r.outputs['Result']
def bump(n, l, b, src, strength, dist):
    q = n.new('ShaderNodeBump'); q.inputs['Strength'].default_value = strength; q.inputs['Distance'].default_value = dist
    l.new(src, q.inputs['Height']); l.new(q.outputs['Normal'], b.inputs['Normal'])
def rubber(name, c):
    m, n, l, b = mat(name, c, 0, .36, Specular_IOR_Level=.5, Coat_Weight=.12, Coat_Roughness=.22)
    l.new(remap(n, l, noise(n, l, 1.7, 6),   .29, .46), b.inputs['Roughness'])
    mix = n.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'
    mix.inputs[0].default_value = 1
    ra = n.new('ShaderNodeCombineColor'); v = remap(n, l, noise(n, l, 3.1, 7), .86, 1.06)
    for i in range(3): l.new(v, ra.inputs[i])
    mix.inputs[6].default_value = (*c, 1); l.new(ra.outputs[0], mix.inputs[7]); l.new(mix.outputs[2], b.inputs['Base Color'])
    bump(n, l, b, noise(n, l, 48, 3), .22, .012); return m
def steel(name, base=(.60, .61, .63), rough=.2, lines=True):
    m, n, l, b = mat(name, base, 1, rough)
    l.new(remap(n, l, noise(n, l, 2.2, 6), rough * .8, rough * 1.35), b.inputs['Roughness'])
    if lines:  # marcas de torno: anéis em volta do eixo
        bump(n, l, b, noise(n, l, 26, 2, 'Object', (1, .02, .02)), .10, .01)
    return m
def knurl():
    m, n, l, b = mat('knurl', (.52, .53, .55), 1, .30)
    tc = n.new('ShaderNodeTexCoord'); sp = n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'], sp.inputs[0])
    def M(op, a, bb=None):
        q = n.new('ShaderNodeMath'); q.operation = op
        for i, v in enumerate((a, bb)):
            if v is None: continue
            if isinstance(v, (int, float)): q.inputs[i].default_value = v
            else: l.new(v, q.inputs[i])
        return q.outputs[0]
    an = M('MULTIPLY', M('ARCTAN2', sp.outputs[1], sp.outputs[2]), 14 / math.pi)
    xx = M('MULTIPLY', sp.outputs[0], 14 / math.pi / .15 * .8)
    p, q = M('PINGPONG', M('ADD', xx, an), .5), M('PINGPONG', M('SUBTRACT', xx, an), .5)
    h = M('MINIMUM', p, q); bump(n, l, b, h, 1, .035)
    l.new(remap(n, l, h, .55, .24, 0, .3), b.inputs['Roughness'])
    return m
STEEL, CHROME, KN = steel('steel'), steel('chrome', (.74, .75, .77), .10, False), knurl()
HUB = steel('hub', (.56, .57, .59), .26)
DARK = mat('dark', (.02, .02, .022), 0, .5)[0]
WHITE, BLACK = mat('ink', (.78, .78, .76), 0, .45)[0], mat('inkb', (.018, .018, .02), 0, .42)[0]

def fillet(pts, seg=5):
    out = []
    for i, p in enumerate(pts):
        x, r, f = (*p, 0)[:3]
        if not f or i in (0, len(pts) - 1): out.append((x, r)); continue
        P = Vector((x, r)); A = Vector(pts[i - 1][:2]) - P; B = Vector(pts[i + 1][:2]) - P
        d = min(f, A.length * .49, B.length * .49); a = P + A.normalized() * d; b = P + B.normalized() * d
        for k in range(seg + 1):
            t = k / seg; q = a * (1 - t) ** 2 + P * 2 * t * (1 - t) + b * t * t; out.append((q.x, q.y))
    return out
def revolve(name, pts, material, x0=0, seg=200, fil=True):
    pr = fillet(pts) if fil else pts; v, f = [], []; m = len(pr)
    for s in range(seg):
        a = 2 * math.pi * s / seg; v += [(x, r * math.cos(a), r * math.sin(a)) for x, r in pr]
    for s in range(seg):
        for j in range(m - 1): f.append((s * m + j, s * m + j + 1, ((s + 1) % seg) * m + j + 1, ((s + 1) % seg) * m + j))
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.validate(); me.shade_smooth()
    import bmesh; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); o.location.x = x0; me.materials.append(material); col.objects.link(o); return o
font = bpy.data.fonts.load(FONT)
def ring_text(word, x, r, size, material, bottom, track=1.0):
    """letras em relevo, viradas para +X, num arco de raio r"""
    objs = []
    for ch in word:
        c = bpy.data.curves.new('t', 'FONT'); c.body = ch if ch != ' ' else 'n'; c.font = font; c.size = size; c.align_x = 'CENTER'; c.extrude = .014; c.bevel_depth = .006; c.offset = -.011; c.bevel_resolution = 2; c.materials.append(material)
        o = bpy.data.objects.new('t', c); col.objects.link(o); objs.append((ch, o))
    bpy.context.view_layer.update(); adv = [(o.dimensions.x + size * .10) * track * (1 if ch != ' ' else .6) for ch, o in objs]
    at = -sum(adv) / 2; res = []
    base = Matrix(((0, 0, 1), (1, 0, 0), (0, 1, 0))).to_4x4()  # texto XY -> plano YZ
    for (ch, o), a in zip(objs, adv):
        th = (at + a / 2) / r; at += a
        if ch == ' ': bpy.data.objects.remove(o); continue
        rot = -th if not bottom else th
        off = r - size * .36 if not bottom else -(r + size * .36)
        o.matrix_world = Matrix.Translation((x, 0, 0)) @ Matrix.Rotation(rot, 4, 'X') @ Matrix.Translation((0, 0, off)) @ base
        res.append(o)
    return res

def plate(i, x0):
    kg, R, t, c = PL[i]; h = .74 if R > 1.4 else .64 if R > 1.1 else .56
    lip, web = .85 * R, .30 * t
    f = t; e = .055
    pts = [(web, h), (web, lip - .10, .05), (0, lip, .05), (0, R - e, .05), (e, R, .045), (t * .30, R, .015), (t * .30 + .018, R - .018, .012), (t * .36, R - .018, .012), (t * .36 + .018, R, .015),
           (t * .64 - .018, R, .015), (t * .64, R - .018, .012), (t * .70 - .018, R - .018, .012), (t * .70, R, .015), (t - e, R, .045), (t, R - e, .05), (t, lip, .05), (t - web, lip - .10, .05), (t - web, h + .10, .04), (t - web + .05, h + .04, .03), (t - web + .05, h)]
    k = str(kg).replace('.', '_')
    o = [revolve('p' + k, pts, rubber('r' + k, c), x0)]
    fx = t - web + .07
    o.append(revolve('h' + k, [(.03, .262), (.03, h), (fx, h, .03), (fx, h - .11, .012), (fx - .02, h - .13, .012), (fx - .02, .30, .012), (fx - .04, .262)], HUB, x0))
    ink = BLACK if kg in (5, 15) else WHITE
    mid = (lip - .10 + h + .10) / 2; room = lip - .10 - h - .10
    if room > .35:
        s = min(.56, room * .86)
        o += ring_text(str(kg).replace('.', ',') + ' KG', x0 + t - web, mid, s, ink, True, 1.05)
        o += ring_text('ANILHA', x0 + t - web, mid, s * .8, ink, False, 1.15)
    elif room > .2:
        o += ring_text(str(kg).replace('.', ',') + ' KG', x0 + t - web, mid, room * .95, ink, True, 1.05)
        o += ring_text('ANILHA', x0 + t - web, mid, room * .8, ink, False, 1.1)
    return o
XS = []; x = 0
for p in PL: XS.append(x); x += p[2] + GAP
tips = [0] + [XS[i] + PL[i][2] + GAP for i in range(6)]
SL = 3.95
plates = [plate(i, XS[i]) for i in range(6)]
bar = [revolve('shaft', [(-14, .0), (-14, .15), (-9.2, .15), (-3.6, .15)], STEEL), revolve('kn', [(-9.2, .152), (-9.19, .156), (-3.6, .156), (-3.59, .152)], KN, fil=False), revolve('sh2', [(-3.6, .15), (-.4, .15)], STEEL, fil=False),
       revolve('mark', [(-7.3, .157), (-7.3, .158), (-7.18, .158), (-7.18, .157)], STEEL, fil=False),
       revolve('flange', [(-.42, .15), (-.42, .24, .02), (-.30, .26, .02), (-.27, .36, .03), (-.03, .38, .035), (-.012, .33, .02), (-.012, .24)], CHROME),
       revolve('sleeve', [(-.02, .25), (SL - .05, .25, .03), (SL, .205, .02), (SL, .17, .01), (SL - .045, .16, .01), (SL - .045, .085, .01), (SL - .02, .075, .01), (SL - .02, 0)], STEEL)]
# ranhuras da manga
for g in range(18): bar.append(revolve('gr', [(0, .2505), (.006, .2525), (.012, .2505)], STEEL, .35 + g * .19, fil=False))
def collar(x0):
    w = .42
    o = [revolve('col', [(0, .262), (0, .43, .03), (.05, .47, .03), (w - .05, .47, .03), (w, .43, .03), (w, .33, .015), (w - .03, .31, .015), (w - .03, .262)], CHROME, x0),
         revolve('colr', [(w * .33, .468), (w * .33, .487, .012), (w * .67, .487, .012), (w * .67, .468)], DARK, x0)]
    a = math.radians(38)  # parafuso com manípulo
    bpy.ops.mesh.primitive_cylinder_add(radius=.055, depth=.34, vertices=48, location=(0, 0, .60)); s = bpy.context.object
    bpy.ops.mesh.primitive_cylinder_add(radius=.12, depth=.16, vertices=64, location=(0, 0, .80)); k = bpy.context.object
    for q, mt in ((s, CHROME), (k, DARK)):
        b = q.modifiers.new('b', 'BEVEL'); b.width = .022; b.segments = 4; q.data.shade_smooth(); q.data.materials.append(mt)
        q.matrix_world = Matrix.Translation((x0 + w / 2, 0, 0)) @ Matrix.Rotation(a, 4, 'X') @ q.matrix_world; o.append(q)
    return o
cols = collar(0)
base = [o.location.x for o in cols]
def put_collar(x0):
    for o, b in zip(cols, base): o.location.x = b + x0
# chão que só recebe sombra
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, -2.25)); floor = bpy.context.object; floor.is_shadow_catcher = True
floor.data.materials.append(mat('fl', (.3, .32, .35), 0, .8)[0])
# estúdio
def area(name, loc, target, sx, sy, power, color=(1, 1, 1), spread=180):
    l = bpy.data.lights.new(name, 'AREA'); l.shape = 'RECTANGLE'; l.size = sx; l.size_y = sy; l.energy = power; l.color = color; l.spread = math.radians(spread)
    o = bpy.data.objects.new(name, l); o.location = loc; o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); col.objects.link(o); return o
area('top', (.5, -1.5, 9), (.8, 0, 0), 13, 1.9, 1250, (1, .985, .96))
area('key', (9.5, -7, 5), (1, 0, 0), 2.6, 5.5, 620, (1, .97, .93))
area('strip', (6, -12, .5), (0, 0, 0), 1.2, 7, 240, (.86, .93, 1))
area('rim', (-3, 9, 4.5), (0, 0, 0), 9, 2.0, 1000, (.72, .85, 1))
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True
wn, wl = w.node_tree.nodes, w.node_tree.links; bg = next(x for x in wn if x.type == 'BACKGROUND')
tc = wn.new('ShaderNodeTexCoord'); sp = wn.new('ShaderNodeSeparateXYZ'); rp = wn.new('ShaderNodeValToRGB'); mr = wn.new('ShaderNodeMapRange')
wl.new(tc.outputs['Generated'], sp.inputs[0]); mr.inputs['From Min'].default_value = -1; wl.new(sp.outputs[2], mr.inputs['Value']); wl.new(mr.outputs[0], rp.inputs[0]); wl.new(rp.outputs[0], bg.inputs[0])
rp.color_ramp.elements[0].color = (.012, .02, .026, 1); rp.color_ramp.elements[1].color = (.16, .20, .24, 1); q = rp.color_ramp.elements.new(.5); q.color = (.03, .045, .055, 1)
bg.inputs[1].default_value = 1
# câmera: tele (ortográfica), três quartos
az, el = math.radians(56), math.radians(9)
d = Vector((math.cos(az) * math.cos(el), -math.sin(az) * math.cos(el), math.sin(el)))
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 12.9; co = bpy.data.objects.new('c', cam); S.camera = co; col.objects.link(co)
tgt = Vector((-.05, 0, -.14)); co.location = tgt + d * 30; co.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); cam.clip_end = 100
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = SPP; S.cycles.use_denoising = True; S.cycles.denoiser = 'OPENIMAGEDENOISE'
S.cycles.max_bounces = 8; S.cycles.sample_clamp_indirect = 6; S.cycles.adaptive_threshold = .02; S.cycles.caustics_reflective = False
S.render.film_transparent = True; S.render.resolution_x = W; S.render.resolution_y = round(W * 166 / 400); S.render.image_settings.color_mode = 'RGBA'; S.render.image_settings.color_depth = '16'
S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - High Contrast'; S.view_settings.exposure = .55
bpy.context.view_layer.update()
from bpy_extras.object_utils import world_to_camera_view as wc
a, b = wc(S, co, Vector((0, 0, 0))), wc(S, co, Vector((1, 0, 0)))
json.dump({'axis': [(b.x - a.x), -(b.y - a.y) * 166 / 400], 'origin': [a.x, 1 - a.y], 'tips': tips, 'xs': XS}, open(OUT + '/geo.json', 'w'))
def show(objs, on, hold=False):
    for o in objs: o.hide_render = not on; o.is_holdout = hold
def ghost(objs, on=True):   # fora da câmera, mas ainda faz sombra e reflexo
    for o in objs: o.hide_render = False; o.is_holdout = False; o.visible_camera = not on
every = bar + cols + [o for p in plates for o in p]
for j in JOBS:
    k, n = j[0], int(j[1:])
    for o in every: o.visible_camera = True; o.hide_render = True; o.is_holdout = False
    S.render.resolution_percentage = 50 if k in 'FGK' else 100
    fl = k in 'SNFGK'; floor.is_shadow_catcher = fl; floor.visible_camera = fl; floor.hide_render = False
    loaded = [o for i in range(min(n, 6)) for o in (plates[i] if i == n - 1 or k == 'O' else plates[i][:2])]
    if k in 'SN': show(bar + loaded, True)                              # foto completa (S com presilha)
    if k == 'O': show(bar + loaded, True)                                # n anilhas, sem chão
    if k == 'B': show(bar, True)
    if k == 'P': ghost(bar + [o for i in range(n) for o in plates[i]]); show(plates[n], True)   # só a anilha n, iluminada na cena
    if k == 'V': ghost(loaded); show(bar, True)                          # só a barra, com o reflexo das n anilhas
    if k == 'C': ghost(bar + loaded); put_collar(tips[n]); show(cols, True)
    if k == 'F': ghost(bar + loaded)                                     # só a sombra no chão, n anilhas
    if k == 'G': ghost(bar + plates[n])                                  # só a sombra no chão, anilha n sozinha
    if k == 'K': ghost(bar + loaded + cols); put_collar(tips[n])
    if k == 'S' and n: put_collar(tips[n]); show(cols, True)
    S.render.filepath = f'{OUT}/{j}.png'; bpy.ops.render.render(write_still=True)
