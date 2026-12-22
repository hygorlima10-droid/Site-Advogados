from PIL import Image
import numpy as np, glob, os
os.makedirs('app/img/bar',exist_ok=True); os.makedirs('app/img/med',exist_ok=True)
for f in glob.glob('out/med/[gb]-*.png'):
    i=Image.open(f); c=(i.width-304)//2; i.crop((c,c,c+304,c+304)).save('app/img/med/'+os.path.basename(f)[:-3]+'webp',quality=82,method=6,alpha_quality=90)
def fade(i):
    a=np.array(i).astype(float); h,w=a.shape[:2]; y=np.linspace(0,1,h)[:,None]; x=np.linspace(0,1,w)[None]
    a[...,3]*=np.clip((1-y)/.10,0,1)**.8*np.clip((1-x)/.10,0,1); return Image.fromarray(a.round().astype('uint8'),'RGBA')
for f in glob.glob('out/bar/*.png'):
    n=os.path.basename(f)[:-4]; out='s0' if n=='N0' else n.lower(); i=Image.open(f).convert('RGBA')
    if out[0]=='s': fade(i).save(f'app/img/bar/{out}.webp',quality=84,method=6,alpha_quality=88)
    else: i.resize((800,332),Image.LANCZOS).save(f'app/img/bar/{out}.webp',quality=80,method=6,alpha_quality=88)
