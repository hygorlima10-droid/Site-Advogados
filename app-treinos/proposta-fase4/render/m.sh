cd /tmp/claude-0/s/439090493476/scratchpad/arte3d; export NODE_PATH=$(npm root -g); node src/medalhas.js | grep -v Driver && venv/bin/python src/grade.py out/m.png 4 out/med/{a,b,c,d,e,f,g}.png
venv/bin/python -c "
from PIL import Image
i=Image.open('out/m.png');w=i.width//4
j=Image.new('RGB',(w*3,w+360));j.paste(i.crop((0,0,3*w,w)),(0,0))
for k,(c,r) in enumerate([(3,0),(0,1),(1,1),(2,1)]): j.paste(i.crop((c*w+154,r*w+154,c*w+502,r*w+502)),(k*400+60,w))
j.save('out/m.png')"
