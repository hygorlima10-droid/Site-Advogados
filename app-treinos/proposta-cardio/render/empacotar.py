# Atlas do cronômetro (img/cardio/g.webp grande, p.webp pequeno), estados prontos e medalhas da grade.
from PIL import Image
import numpy as np, json, re, os, glob
from scipy.ndimage import gaussian_filter
D='out/hd/'; os.makedirs('app/img/cardio',exist_ok=True); g=json.load(open(D+'geo.json')); L=lambda n:np.asarray(Image.open(D+n+'.png').convert('RGBA'),float)/255
v,f,c,b,n=[L(n) for n in('En','Fn','C','B','N')]; H,W=v.shape[:2]
x=np.linspace(0,1,W)[None]; y=np.linspace(0,1,H)[:,None]
v[...,3]*=np.clip((1-y)/.045,0,1)*np.sin(np.pi/2*np.clip((1-x)/.17,0,1))*np.sin(np.pi/2*np.clip(x/.13,0,1))       # a sombra do chão termina antes da moldura
d=gaussian_filter(np.abs(f[...,:3]-v[...,:3]).max(2)*(f[...,3]>.98),1.2); f[...,3]=np.clip((d-.012)*30,0,1)
e=-g['z'][1]/.9877
geo={'t':[g['o'][0]+2.08*g['z'][0]-.35*.2589*e,g['o'][1]+2.08*g['z'][1]-.35*.1511*e],'w':W,'h':H,'o':g['o'],'y':g['y'],'z':g['z']}
def atlas(name,s):
    out=[];Y=X=0
    for k,im in(('v',v),('f',f),('c',c),('b',b),('n',n)):
        ys,xs=np.where(im[...,3]>.01); q=[int(xs.min()),int(ys.min()),int(xs.max())+1,int(ys.max())+1]; p=Image.fromarray((im[q[1]:q[3],q[0]:q[2]]*255).round().astype('uint8'),'RGBA')
        p=p.resize((round(p.width*s),round(p.height*s)),Image.LANCZOS) if s<1 else p; out.append((k,p,q))
    h=max(p.height for _,p,_ in out); A=Image.new('RGBA',(sum(p.width+2 for _,p,_ in out[:2])+max(p.width for _,p,_ in out[2:]),h)); cut={}; yy=0
    for i,(k,p,q) in enumerate(out):
        if i>1: at=(X,yy); yy+=p.height+2
        else: at=(X,0); X+=p.width+2
        A.paste(p,at); cut[k]=[*at,p.width,p.height,q[0],q[1],q[2]-q[0],q[3]-q[1]]
    A.save(f'app/img/cardio/{name}.webp',quality=86,method=6,alpha_quality=92); geo[name]=cut
atlas('g',1); atlas('p',.40)
s=open('app/cardio3d.js').read(); s=re.sub(r'const GEO = .*;\n','const GEO = '+json.dumps(geo,separators=(',',':')).replace('"','')+';\n',s); open('app/cardio3d.js','w').write(s)
for q in glob.glob('out/med/[gb]-*.png'):
    i=Image.open(q); k=(i.width-304)//2; i.crop((k,k,k+304,k+304)).save('app/img/med/'+os.path.basename(q)[:-3]+'webp',quality=82,method=6,alpha_quality=90)
s=open('app/app.css').read(); s=re.sub(r'aspect-ratio:960/\d+;flex',f'aspect-ratio:{W}/{H};flex',s); s=re.sub(r'left:[\d.]+%;top:[\d.]+%;width:41%',f"left:{g['o'][0]/W*100:.2f}%;top:{g['o'][1]/H*100:.2f}%;width:41%",s); open('app/app.css','w').write(s)
