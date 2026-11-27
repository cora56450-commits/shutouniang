from PIL import Image, ImageFilter, ImageDraw
import numpy as np, sys
src,dst=sys.argv[1],sys.argv[2]
im=Image.open(src).convert('RGB'); a=np.asarray(im).astype(float)
W,H=im.size
polys=[[(510,220),(690,220),(710,310),(700,375),(680,390),(645,535),(545,385),(490,310)],
 [(430,1005),(480,977),(540,985),(565,1010),(610,1045),(640,1080),(440,1080),(415,1030)],
 [(885,975),(860,995),(830,1045),(810,1080),(940,1080),(945,1030),(960,980),(990,940),(890,935)]]
pm=Image.new('L',(W,H),0); d=ImageDraw.Draw(pm)
for p in polys: d.polygon(p,fill=255)
pm=pm.filter(ImageFilter.GaussianBlur(3))
r,g,b=a[...,0],a[...,1],a[...,2]; mx=a.max(-1); mn=a.min(-1); sat=(mx-mn)/np.maximum(mx,1)
w=np.asarray(pm)/255.
w=w*np.clip((mx-70)/60,0,1)
w=w*(1-((sat<0.05)&(mx>200)))
w=w*(1-(sat>0.42))
w=np.asarray(Image.fromarray((w*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)))/255.
w=w[...,None]
f=np.array([0.98,0.89,0.79])
o=a*(1-w)+a*f*w
Image.fromarray(np.clip(o,0,255).astype(np.uint8)).save(dst)
