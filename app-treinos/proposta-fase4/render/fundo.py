import sys
from PIL import Image
o=sys.argv[1]; ims=[Image.open(f).convert('RGBA') for f in sys.argv[2:]]
w=max(i.width for i in ims); h=sum(i.height for i in ims); c=Image.new('RGBA',(w,h)); y=0
for i in ims:
    for yy in range(0,i.height): c.paste((18+int(20*yy/i.height),58+int(16*yy/i.height),84+int(20*yy/i.height),255),(0,y+yy,w,y+yy+1))
    c.alpha_composite(i,(0,y)); y+=i.height
c.convert('RGB').save(o)
