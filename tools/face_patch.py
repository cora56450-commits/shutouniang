"""表情差分 → 脸部补丁（支持自动对齐微缩/偏移 + 脸部框连通域定位 + 外扩 20px 包围盒 + 边缘羽化）。
用法: python3 tools/face_patch.py 底图.png 差分.png 输出_face.png [阈值=28]
"""
import sys
from collections import deque
import numpy as np
from PIL import Image, ImageFilter

base_p, diff_p, out_p = sys.argv[1:4]
th = int(sys.argv[4]) if len(sys.argv) > 4 else 28


def on_white(im):
    bg = Image.new('RGBA', im.size, (255, 255, 255, 255))
    bg.alpha_composite(im)
    return np.asarray(bg.convert('L')).astype(np.float32)


def face_bbox(mask_bool):
    """在脸部核心区域找最大差异连通域并合并周边 170px 内的眉眼嘴块。"""
    h, w = mask_bool.shape
    y_min, y_max = int(h * 0.04), int(h * 0.34)
    x_min, x_max = int(w * 0.26), int(w * 0.68)
    vis = np.zeros_like(mask_bool, dtype=bool)
    clusters = []
    for y in range(y_min, y_max):
        xs_row = np.nonzero(mask_bool[y, x_min:x_max] & ~vis[y, x_min:x_max])[0] + x_min
        for x in xs_row:
            if vis[y, x]:
                continue
            q = deque([(y, x)])
            vis[y, x] = True
            pts = []
            while q:
                cy, cx = q.popleft()
                pts.append((cy, cx))
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)):
                    ny, nx = cy + dy, cx + dx
                    if y_min <= ny < y_max and x_min <= nx < x_max and mask_bool[ny, nx] and not vis[ny, nx]:
                        vis[ny, nx] = True
                        q.append((ny, nx))
            if len(pts) >= 12:
                clusters.append(pts)
    if not clusters:
        return None
    clusters.sort(key=len, reverse=True)
    main_pts = np.array(clusters[0])
    cy0, cx0 = main_pts[:, 0].mean(), main_pts[:, 1].mean()
    keep = [np.array(cl) for cl in clusters if np.hypot(np.array(cl)[:, 0].mean() - cy0, np.array(cl)[:, 1].mean() - cx0) <= 170]
    all_pts = np.vstack(keep)
    return int(all_pts[:, 1].min()), int(all_pts[:, 0].min()), int(all_pts[:, 1].max()), int(all_pts[:, 0].max())


base = Image.open(base_p).convert('RGBA')
diff = Image.open(diff_p).convert('RGBA')
if diff.height != base.height:
    diff = diff.resize((round(diff.width * base.height / diff.height), base.height), Image.LANCZOS)
B, D = on_white(base), on_white(diff)
H, W = B.shape
h, w = D.shape

best_scale, dx, dy = 1.0, 0, 0
if (w, h) != (W, H):
    # 先快速找微缩与偏移（兼容 1px 宽差/轻微重采样）
    best = None
    y0, y1 = int(H * 0.42), int(H * 0.92)
    x0, x1 = int(W * 0.14), int(W * 0.86)
    for sc in np.arange(0.990, 1.011, 0.002):
        nw, nh = round(w * sc), round(h * sc)
        Ds = on_white(diff.resize((nw, nh), Image.BILINEAR)) if abs(sc - 1.0) > 1e-4 else D
        for ddy in range(-12, 13):
            for ddx in range(-12, 13):
                gy0, gx0 = y0 - ddy, x0 - ddx
                if gy0 < 0 or gx0 < 0 or gy0 + (y1 - y0) > nh or gx0 + (x1 - x0) > nw:
                    continue
                err = np.abs(B[y0:y1:4, x0:x1:4] - Ds[gy0:gy0 + (y1 - y0):4, gx0:gx0 + (x1 - x0):4]).mean()
                if best is None or err < best[0]:
                    best = (err, float(sc), ddx, ddy)
    _, best_scale, dx, dy = best

if best_scale != 1.0:
    diff = diff.resize((round(w * best_scale), round(h * best_scale)), Image.LANCZOS)

canvas = Image.new('RGBA', base.size, (0, 0, 0, 0))
canvas.paste(diff, (dx, dy))
A = np.asarray(canvas).astype(np.int16)
Bs = np.asarray(base).astype(np.int16)

interior = (A[..., 3] > 235) & (Bs[..., 3] > 235)
chg = (np.abs(A[..., :3] - Bs[..., :3]).max(axis=2) > th) & interior
clean = np.asarray(Image.fromarray((chg * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3))) > 128
bbox = face_bbox(clean)
if bbox is None:
    bbox = face_bbox(chg)
if bbox is None:
    sys.exit('没有找到脸部变化区域')

pad = 20
bx0, by0, bx1, by1 = bbox
x0, y0 = max(0, bx0 - pad), max(0, by0 - pad)
x1, y1 = min(W - 1, bx1 + pad), min(H - 1, by1 + pad)
print(f'scale={best_scale:.3f} dx={dx} dy={dy} | 差异区 x {bx0}–{bx1} y {by0}–{by1} → 外扩20px x {x0}–{x1} y {y0}–{y1}')

rect = np.zeros((H, W), dtype=np.uint8)
rect[y0:y1 + 1, x0:x1 + 1] = 255
mask = np.asarray(Image.fromarray(rect).filter(ImageFilter.GaussianBlur(10))).astype(np.float32) / 255.0
hard = np.zeros((H, W), dtype=np.float32)
hard[max(0, y0 - 12):min(H, y1 + 13), max(0, x0 - 12):min(W, x1 + 13)] = 1.0
mask = np.clip(mask * hard, 0.0, 1.0)

out = A.copy()
out[..., 3] = (A[..., 3] * mask).astype(np.int16)
out[out[..., 3] == 0] = 0
Image.fromarray(out.astype(np.uint8)).save(out_p, optimize=True)
print('→', out_p)
