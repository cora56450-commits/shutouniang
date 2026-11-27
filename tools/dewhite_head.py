"""白底头顶图去背：只去掉与画布边缘连通的白底（发丝内部高光、发旋头皮点不受影响），边缘做反混合。

用法：python3 tools/dewhite_head.py 输入 输出.png [宽 高]
"""
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter


def main():
    src, dst = sys.argv[1], sys.argv[2]
    im = Image.open(src).convert('RGB')
    if len(sys.argv) >= 5:
        im = im.resize((int(sys.argv[3]), int(sys.argv[4])), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32)
    L = a.min(axis=2)  # 最暗通道：白底≈255，发丝远低
    near_white = L > 228
    m = Image.fromarray(np.where(near_white, 255, 0).astype(np.uint8)).convert('L').copy()
    h, w = L.shape
    edge = [(x, 0) for x in range(w)] + [(x, h - 1) for x in range(w)] + [(0, y) for y in range(h)] + [(w - 1, y) for y in range(h)]
    for xy in edge:  # 从画布四边把连通的白底填成 128
        if m.getpixel(xy) == 255:
            ImageDraw.floodfill(m, xy, 128)
    # 发丝之间被围住的纯白空隙（≥30px 且最暗通道 >245）也算白底；发旋头皮点偏米黄，不会被选中
    pure = L > 245
    arr = np.asarray(m)
    for y, x in np.argwhere((arr == 255) & pure):
        if m.getpixel((int(x), int(y))) != 255:
            continue
        ImageDraw.floodfill(m, (int(x), int(y)), 64)
        cur = np.asarray(m)
        comp = cur == 64
        fill = 128 if (comp & pure).sum() >= 30 else 32
        ImageDraw.floodfill(m, (int(x), int(y)), fill)
    bg = np.asarray(m) == 128
    # 边缘带：背景向内 3px
    grown = np.asarray(Image.fromarray(bg.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(7))) > 0
    band = grown & ~bg
    alpha = np.ones(L.shape, np.float32)
    alpha[bg] = 0
    soft = np.clip((255 - L) / (255 - 150), 0, 1)
    alpha[band] = soft[band]
    # 反混合白底
    al = np.maximum(alpha[..., None], 1e-3)
    rgb = np.clip((a - (1 - al) * 255) / al, 0, 255)
    out = np.dstack([rgb, alpha * 255]).astype(np.uint8)
    Image.fromarray(out).save(dst, optimize=True)
    print(dst, out.shape)


if __name__ == '__main__':
    main()
