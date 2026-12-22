from PIL import Image
import numpy as np, glob
for s in('30','60','41','10'):
    a,b=[np.asarray(Image.open(f'out/filme/{s}-{k}.png').convert('RGB'),float) for k in('fim-animacao','foto')]; d=np.abs(a-b); print(s,'salto final: média %.2f, p99 %.1f'%(d.mean(),np.percentile(d,99)))
def strip(s):
    f=sorted(glob.glob(f'out/filme/{s}-??.png'))+[f'out/filme/{s}-foto.png']; i=[Image.open(x).convert('RGB') for x in f]; w,h=i[0].size; o=Image.new('RGB',(w*3,h*4)); [o.paste(x,((k%3)*w,(k//3)*h)) for k,x in enumerate(i)]; return o
strip('30').save('filme_carga_completa.png'); strip('41').save('filme_anilha_nova.png'); strip('60').save('out/f6.png')
