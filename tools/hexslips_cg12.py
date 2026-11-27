import cv2, numpy as np, random, sys
src,dst=sys.argv[1],sys.argv[2]
S=[(190,307,52,-8),(314,252,47,-10),(454,219,52,-8),(645,174,49,-5),(846,128,50,-5),(975,72,45,-3),(1184,32,47,0),(420,370,50,-15),(630,372,47,15),(781,396,49,8),(903,333,49,0),(1029,249,47,3),(1201,254,45,2),(1325,467,43,-25),(1558,408,47,3),(211,581,45,-20)]
im=cv2.imread(src); H,W=im.shape[:2]
hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV)
red=(((hsv[...,0]<12)|(hsv[...,0]>165))&(hsv[...,1]>70)).astype(np.uint8)*255
mask=np.zeros((H,W),np.uint8)
for x,y,r,t in S:
    disk=np.zeros((H,W),np.uint8); cv2.circle(disk,(x,y),int(r*1.4),255,-1)
    mask|=cv2.bitwise_and(red,disk)
for x,y,r in [(545,410,48)]:
    disk=np.zeros((H,W),np.uint8); cv2.circle(disk,(x,y),r,255,-1); mask|=cv2.bitwise_and(red,disk)
mask=cv2.dilate(mask,np.ones((5,5),np.uint8),2)
clean=cv2.inpaint(im,mask,9,cv2.INPAINT_TELEA)
ink=np.zeros((H,W),np.float32)
rng=random.Random(12)
for x,y,r,t in S:
    L=np.zeros((H,W),np.uint8)
    bl=1.25*r; th=max(5,0.13*r); sp=1.55*r/5; gap=0.28*r
    lines=[rng.random()<0.5 for _ in range(6)]
    a=np.deg2rad(t); ca,sa=np.cos(a),np.sin(a)
    def P(u,v): return (x+u*ca-v*sa, y+u*sa+v*ca)
    for k,yang in enumerate(lines):
        v=-0.78*r+k*sp
        segs=[(-bl/2,bl/2)] if yang else [(-bl/2,-gap/2),(gap/2,bl/2)]
        for u0,u1 in segs:
            j=lambda: rng.uniform(-1.2,1.2)
            pts=[P(u0+j(),v-th/2+j()),P(u1+j(),v-th/2*0.8+j()),P(u1+j()*0.5,v+th/2*0.9+j()),P(u0+j(),v+th/2+j())]
            cv2.fillPoly(L,[np.array(pts,np.int32)],255,lineType=cv2.LINE_AA)
    ink=np.maximum(ink,L.astype(np.float32)/255)
ink=cv2.GaussianBlur(ink,(0,0),0.8)*0.92
col=np.array([38,36,178],np.float32)  # BGR cinnabar
out=clean.astype(np.float32)*(1-ink[...,None])+ (clean.astype(np.float32)*col/255)*ink[...,None]
cv2.imwrite(dst,out.clip(0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,92])
