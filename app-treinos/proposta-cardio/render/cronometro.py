# Cronômetro de aço com canaleta: mesma luz, mesma câmera e mesmos materiais da barra (barra.py).
import sys, os, json, math
B='/tmp/claude-0/s/439090493476/scratchpad/arte3d/src/barra.py'; src=open(B).read()
OUT,W,SPP,JOBS=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4].split(',')
argv=sys.argv; sys.argv=['x',OUT,str(W),str(SPP),'S0']; __file__=B
exec(src[:src.index('font = bpy.data.fonts.load')])
OUT,W,SPP,JOBS=argv[1],int(argv[2]),int(argv[3]),argv[4].split(',')
stage=src[src.index('# estúdio\n'):src.index("bpy.context.view_layer.update()\nfrom bpy_extras")]
FLOOR=-2.02
bpy.ops.mesh.primitive_plane_add(size=60,location=(0,0,FLOOR)); floor=bpy.context.object; floor.is_shadow_catcher=True
floor.data.materials.append(mat('fl',(.3,.32,.35),0,.8)[0])
exec(stage)
YAW=math.radians(-56+15)
root=bpy.data.objects.new('root',None); col.objects.link(root); root.rotation_euler=(0,0,YAW)
def put(*o):
    for q in o: q.parent=root
    return list(o)
def brushed(name,base,rough,amp=.25,scale=60,metal=1):   # escovado circular: anéis em volta do eixo
    m,n,l,b=mat(name,base,metal,rough); tc=n.new('ShaderNodeTexCoord'); sp=n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'],sp.inputs[0])
    v=n.new('ShaderNodeVectorMath'); v.operation='LENGTH'; c=n.new('ShaderNodeCombineXYZ'); l.new(sp.outputs[1],c.inputs[1]); l.new(sp.outputs[2],c.inputs[2]); l.new(c.outputs[0],v.inputs[0])
    t=n.new('ShaderNodeTexNoise'); t.noise_dimensions='1D'; t.inputs['Scale'].default_value=scale; t.inputs['Detail'].default_value=3; l.new(v.outputs['Value'],t.inputs['W']); bump(n,l,b,t.outputs[0],amp,.006)
    return m
def sunray(name,base,rough):   # mostrador: escovado em raios
    m,n,l,b=mat(name,base,1,rough); tc=n.new('ShaderNodeTexCoord'); sp=n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'],sp.inputs[0])
    a=n.new('ShaderNodeMath'); a.operation='ARCTAN2'; l.new(sp.outputs[1],a.inputs[0]); l.new(sp.outputs[2],a.inputs[1])
    t=n.new('ShaderNodeTexNoise'); t.noise_dimensions='1D'; t.inputs['Scale'].default_value=70; t.inputs['Detail'].default_value=4; l.new(a.outputs[0],t.inputs['W']); bump(n,l,b,t.outputs[0],.22,.02); return m
CASE=brushed('case',(.60,.61,.63),.24,.18,40); POL=steel('pol',(.72,.73,.75),.09,False); RING=brushed('ring',(.50,.515,.54),.30,.3,90)
GROOVE=mat('groove',(.045,.05,.058),1,.34)[0]; DIAL=sunray('dial',(.030,.052,.066),.36)
INK=mat('ink2',(.012,.014,.016),0,.5)[0]
def enamel():
    m,n,l,b=mat('fill',(.005,.27,.080),0,.28,Specular_IOR_Level=.5,Coat_Weight=.9,Coat_Roughness=.04)
    b.inputs['Emission Color'].default_value=(.02,.62,.24,1); b.inputs['Emission Strength'].default_value=.075; return m
FILL=enamel(); BALL=steel('ball',(.80,.81,.83),.035,False)
body=put(revolve('back',[(0,0),(0,1.70,.02),(.10,1.90,.06),(.20,1.93,.02)],CASE),
  revolve('band',[(.20,1.93),(.24,2.0,.03),(.62,2.0,.03),(.66,1.95,.015)],CASE),
  revolve('bezel',[(.66,1.95),(.68,1.99,.02),(.78,1.985,.05),(.90,1.88,.05),(.90,1.80,.03),(.80,1.745,.02),(.775,1.735)],POL),
  revolve('ring',[(.775,1.735),(.775,1.545)],RING),
  revolve('lip',[(.775,1.545),(.79,1.54,.006),(.775,1.525,.006),(.70,1.52)],POL),
  revolve('groove',[(.70,1.52)]+[(.70-.10*math.sin(math.pi*k/12),1.38+.14*math.cos(math.pi*k/12)) for k in range(1,12)]+[(.70,1.24)],GROOVE,fil=False),
  revolve('lip2',[(.70,1.24),(.775,1.235,.006),(.80,1.22,.012),(.80,1.17,.02),(.70,1.12,.01),(.66,1.115)],POL),
  revolve('dial',[(.66,1.115),(.665,.6,.1),(.67,0)],DIAL))
for i in range(60):
    big=i%5==0; bpy.ops.mesh.primitive_cube_add(size=1); t=bpy.context.object; a=2*math.pi*i/60; h=.135 if big else .075
    t.matrix_world=Matrix.Rotation(-a,4,'X')@Matrix.Translation((.7755,0,1.705-h/2))@Matrix.Diagonal((.004,.034 if big else .014,h,1)); t.data.materials.append(INK); body+=put(t)
def lathe_up(name,pts,material,ang,flutes=0):   # peça que sai da caixa na direção radial
    o=revolve(name,pts,material,seg=240)
    if flutes:
        for v in o.data.vertices:
            r=math.hypot(v.co.y,v.co.z)
            if r>.27: k=1-.05*(.5+.5*math.cos(math.atan2(v.co.y,v.co.z)*flutes)); v.co.y*=k; v.co.z*=k
    # eixo X da revolução -> eixo Z (cima), depois gira no plano da face
    o.matrix_world=Matrix.Translation((.44,0,0))@Matrix.Rotation(-ang,4,'X')@Matrix.Rotation(-math.pi/2,4,'Y'); return o
crown=put(lathe_up('stem',[(1.90,0),(1.90,.15),(2.2,.15)],POL,0),lathe_up('crown',[(2.14,0),(2.14,.26,.02),(2.18,.31,.03),(2.44,.31,.04),(2.50,.24,.05),(2.52,0)],POL,0,26))
body+=put(lathe_up('neck',[(1.9,0),(1.9,.25,.02),(2.05,.23,.03),(2.08,.19,.02),(2.08,.10)],POL,0))
for s in (-1,1): body+=put(lathe_up('pn',[(1.9,.11),(2.10,.11)],POL,s*.66),lathe_up('pb',[(2.06,0),(2.06,.17,.02),(2.22,.17,.04),(2.24,0)],POL,s*.66))
fill=put(revolve('fill',[(.66,1.515),(.735,1.515,.03),(.80,1.38,.09),(.735,1.245,.03),(.66,1.245)],FILL))
bpy.ops.mesh.primitive_uv_sphere_add(radius=.18,segments=96,ring_count=48); ball=bpy.context.object; ball.data.shade_smooth(); ball.data.materials.append(BALL); put(ball)
def ballat(f): a=2*math.pi*f; ball.location=(.80,1.38*math.sin(a),1.38*math.cos(a))
ballat(0)
H=round(W*1.12)
S.render.resolution_y=H; cam.ortho_scale=5.05*1.12; cam.sensor_fit='AUTO'
tgt=Vector((0,0,.17)); co.location=tgt+d*30
bpy.context.view_layer.update()
from bpy_extras.object_utils import world_to_camera_view as wc
def P(y,z,x=.79): v=wc(S,co,root.matrix_world@Vector((x,y,z))); return [v.x*W,(1-v.y)*H]
o,a,b=P(0,0),P(1,0),P(0,1); u=[a[0]-o[0],a[1]-o[1]]; v=[b[0]-o[0],b[1]-o[1]]
json.dump({'w':W,'h':H,'o':o,'y':u,'z':v,'trilho':1.38,'mostrador':1.1},open(OUT+'/geo.json','w'))
allo=body+crown+fill+[ball]
for j in JOBS:
    for q in allo: q.visible_camera=True; q.hide_render=True; q.is_holdout=False
    fl=j[0] in 'XEF'; floor.is_shadow_catcher=fl; floor.visible_camera=fl
    def on(l,cam_=True):
        for q in l: q.hide_render=False; q.visible_camera=cam_
    if j=='E': on(body); on(crown)            # vazio, com chão
    if j=='F': on(body); on(crown); on(fill)  # cheio, com chão
    if j=='En': on(body); on(crown,False)     # vazio, sem coroa
    if j=='Fn': on(body); on(crown,False); on(fill)
    if j=='C': on(crown); on(body,False); floor.is_shadow_catcher=False; floor.visible_camera=False
    if j=='B': on([ball]); on(body,False); on(fill,False); floor.is_shadow_catcher=False; floor.visible_camera=False; ballat(0)
    if j=='N': on([ball]); on(body,False); floor.is_shadow_catcher=False; floor.visible_camera=False; ballat(0)   # esfera sem esmalte em volta
    if j[0]=='X': on(body); on(crown); on([ball]); ballat(int(j[1:])/100); on(fill) if j=='X100' else None
    S.render.filepath=f'{OUT}/{j}.png'; bpy.ops.render.render(write_still=True)
