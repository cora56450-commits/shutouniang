# 下巴液化：把下巴向下拉长一点（反向映射 + 各向异性高斯衰减）
import sys, numpy as np
from PIL import Image
def liquify(im, cx, cy, dx, dy, sx, sy):
    a=np.asarray(im).astype(np.float32); H,W=a.shape[:2]
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
    # 中心放在 下巴 与 目标位置的中点，避免只鼓一个包
    mx,my=cx+dx*0.5, cy+dy*0.5
    w=np.exp(-(((xx-mx)/sx)**2+((yy-my)/sy)**2)/2)
    srcx=np.clip(xx-dx*w,0,W-1); srcy=np.clip(yy-dy*w,0,H-1)
    x0=np.floor(srcx).astype(int); y0=np.floor(srcy).astype(int)
    x1=np.minimum(x0+1,W-1); y1=np.minimum(y0+1,H-1)
    fx=(srcx-x0)[...,None]; fy=(srcy-y0)[...,None]
    o=(a[y0,x0]*(1-fx)*(1-fy)+a[y0,x1]*fx*(1-fy)+a[y1,x0]*(1-fx)*fy+a[y1,x1]*fx*fy)
    return Image.fromarray(np.clip(o,0,255).astype(np.uint8))
