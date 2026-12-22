from PIL import Image
import numpy as np
bg=(20,62,92,255); rows=[]
def L(f):
    i=Image.open(f).convert('RGBA').resize((983,983),Image.BICUBIC); c=Image.new('RGBA',i.size,bg); c.alpha_composite(i); return c.convert('RGB')
for y in (0,35,60,180,102.6):
    a,s,n=[L(f'out/custo/{y}-{k}.png') for k in('antes-girando','antes-parada','agora')]
    d=lambda p,q:np.abs(np.asarray(p,float)-np.asarray(q,float)).mean()
    print(y,'antes girando x parada %.2f'%d(a,s),'| agora x antes parada %.2f'%d(n,s)); rows.append([x.crop((250,120,750,620)) for x in(a,s,n)])
o=Image.new('RGB',(1500,2500)); [o.paste(x,(i*500,j*500)) for j,r in enumerate(rows) for i,x in enumerate(r)]; o.save('out/custo.png')
