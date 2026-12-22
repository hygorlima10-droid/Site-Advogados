import sys
from PIL import Image
o,cols=sys.argv[1],int(sys.argv[2]); ims=[Image.open(f).convert('RGBA') for f in sys.argv[3:]]
w=max(i.width for i in ims); rows=-(-len(ims)//cols); c=Image.new('RGBA',(w*cols,w*rows),(20,62,92,255))
for k,i in enumerate(ims): c.alpha_composite(i,((k%cols)*w+(w-i.width)//2,(k//cols)*w+(w-i.height)//2))
c.convert('RGB').save(o)
