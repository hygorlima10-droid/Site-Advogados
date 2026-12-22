# Monta os atlas da animação da barra (img/bar/k*.webp) e a tabela de recortes usada por art.js.
from PIL import Image
import numpy as np, json, re, glob, os
from scipy.ndimage import gaussian_filter
W,H=1200,498; D='out/bar2/'
L=lambda f:np.asarray(Image.open(f).convert('RGBA').resize((W,H),Image.BICUBIC),float)/255
g=json.load(open(D+'geo.json')); T=[.60,.55,.49,.44,.38,.33]
ex=lambda x:(g['origin'][0]+g['axis'][0]*x)*W
over=lambda a,b:np.dstack([(b[...,:3]*b[...,3:]+a[...,:3]*a[...,3:]*(1-b[...,3:]))/np.maximum(b[...,3:]+a[...,3:]*(1-b[...,3:]),1e-6),b[...,3]+a[...,3]*(1-b[...,3])])
blk=lambda a:np.dstack([np.zeros((H,W,3)),a])
def clipx(im,u):   # manga à frente da face u: elipse da boca + tudo à direita
    im=im.copy(); x,y=ex(u),(g['origin'][1]*H+g['axis'][1]*W*u); X,Y=np.meshgrid(np.arange(W)+.5,np.arange(H)+.5)
    im[...,3]*=np.maximum(np.clip(X-x+.5,0,1),np.clip((1-np.hypot((X-x)/13,(Y-y)/23.5))*13+.5,0,1)); return im
def rel(f1,f0): a=1-(1-f1[...,3])/np.maximum(1-f0[...,3],.02); a=gaussian_filter(np.clip(a,0,1),1.2); a[a<.006]=0; return blk(a)
def contact(comp,target,new):   # cor exata da vizinha com a peça encostada (sombra e reflexo de cor), só onde muda
    dif=np.abs(target[...,:3]-comp[...,:3]).max(2)*(comp[...,3]>.98)*(target[...,3]>.98); dif=gaussian_filter(dif,1.5)
    a=np.clip((dif-.012)*28,0,1)*(comp[...,3]>.9)*(1-new[...,3]); return np.dstack([target[...,:3],a])
boxes={}
def atlas(name,items):
    cut=[]
    for key,im,sc in items:
        ys,xs=np.where(im[...,3]>.004); x0,y0,x1,y1=(xs.min(),ys.min(),xs.max()+1,ys.max()+1) if len(xs) else (0,0,1,1)
        k=Image.fromarray((im[y0:y1,x0:x1]*255).round().astype('uint8'),'RGBA'); w,h=max(1,round(k.width*sc)),max(1,round(k.height*sc))
        if sc!=1: k=k.resize((w,h),Image.LANCZOS)
        cut.append((key,k,[int(x0),int(y0),int(x1-x0),int(y1-y0)]))
    aw=max(k.width for _,k,_ in cut); x=y=row=0; pos=[]
    for key,k,b in cut:
        if x+k.width>aw: x=0; y+=row+2; row=0
        pos.append((x,y)); x+=k.width+2; row=max(row,k.height)
    A=Image.new('RGBA',(aw,y+row))
    for (key,k,b),(px,py) in zip(cut,pos): A.paste(k,(px,py)); boxes.setdefault(name,{})[key]=[px,py,k.width,k.height,*b]
    A.save(f'app/img/bar/{name}.webp',quality=84,method=6,alpha_quality=92)
for f in glob.glob('app/img/bar/[bpck]*.webp'): os.remove(f)
F=[L(D+f'F{i}.png') for i in range(7)]; bar=L(D+'B0.png'); atlas('kb',[('bar',bar,1),('floor',F[0],1/3)])
comp=bar; comps=[bar]
for i in range(6):
    p=L(D+f'P{i}.png'); v=clipx(L(D+f'V{i+1}.png'),g['xs'][i]+T[i]*.7+.04); t=L(D+f'O{i+1}.png')
    c=contact(comp,t,over(p,v)); comp=over(over(over(comp,c),p),v); comps.append(comp)
    print('anilha',i+1,'resíduo na peça %.4f'%np.abs(comp[...,:3]-t[...,:3])[t[...,3]>.98].mean())
    atlas(f'k{i}',[('p',p,1),('v',v,1),('c',c,1),('g',rel(L(D+f'G{i}.png'),F[0]),1/3),('d',rel(F[i+1],F[i]),1/3)])
for n in range(1,7):
    s=L(f'out/bar/S{n}.png'); col=L(D+f'C{n}.png'); x=g['tips'][n]+.39; v=clipx(L(D+f'V{n}.png'),x); vs=clipx(s,x); vs[...,3]*=v[...,3]
    c=contact(comps[n],s,over(col,v)); q=over(over(over(comps[n],c),col),vs); print('presilha',n,'resíduo %.4f'%np.abs(q[...,:3]-s[...,:3])[q[...,3]>.98].mean())
    atlas(f'c{n}',[('p',col,1),('v',vs,1),('c',c,1),('d',rel(L(D+f'K{n}.png'),F[n]),1/3)])
s=open('app/art.js').read(); s=re.sub(r"const CUTS = .*;\n","const CUTS = "+json.dumps(boxes,separators=(',',':')).replace('"','')+";\n",s); open('app/art.js','w').write(s)
