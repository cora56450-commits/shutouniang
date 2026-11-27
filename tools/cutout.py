"""白底立绘抠图：从画面边缘做泛洪，近白色且与边缘连通的像素设为透明，再羽化边缘。
用法: python3 cutout.py 输入 输出.png [阈值=232]"""
import sys
import numpy as np
from PIL import Image, ImageFilter
from collections import deque
src, dst = sys.argv[1], sys.argv[2]
th = int(sys.argv[3]) if len(sys.argv) > 3 else 232
im = Image.open(src).convert('RGB')
if im.height > 1400:
    im = im.resize((int(im.width * 1400 / im.height), 1400), Image.LANCZOS)
a = np.asarray(im).astype(np.int16)
h, w, _ = a.shape
white = (a.min(axis=2) >= th) & ((a.max(axis=2) - a.min(axis=2)) < 18)
bg = np.zeros((h, w), bool)
q = deque()
for x in range(w):
    for y in (0, h - 1):
        if white[y, x] and not bg[y, x]: bg[y, x] = True; q.append((y, x))
for y in range(h):
    for x in (0, w - 1):
        if white[y, x] and not bg[y, x]: bg[y, x] = True; q.append((y, x))
while q:
    y, x = q.popleft()
    for dy, dx in ((1,0),(-1,0),(0,1),(0,-1)):
        ny, nx = y+dy, x+dx
        if 0 <= ny < h and 0 <= nx < w and white[ny, nx] and not bg[ny, nx]:
            bg[ny, nx] = True; q.append((ny, nx))
alpha = Image.fromarray(np.where(bg, 0, 255).astype(np.uint8))
alpha = alpha.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
out = im.convert('RGBA'); out.putalpha(alpha)
out.save(dst, optimize=True)
print(dst, out.size)
