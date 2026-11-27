#!/usr/bin/env python3
"""从 02_美术/UI素材/ 的 GPT 透明素材表按 alpha 连通区域切分独立 PNG 至 assets/ui/parts/ 与 assets/ui/heads/。
处理流程：
  1. 首次切换 GPT 版前自动备份旧版 assets/ui/parts/ 与 assets/ui/heads/ 至各自 _backup_pre_gpt/。
  2. 直接按 alpha > 16 连通域定位各部件（不再用白底抠图），保护内部浅色填充（如撕纸、白星、朱印等）。
  3. 对发髻（bun_*）、三张头顶（head_{a,b,c}.png）及深色部件做柔和边缘去白毛边 defringe，消除深底灰边。
"""
import shutil
from collections import deque
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = ROOT.parent / '02_美术' / 'UI素材'
OUT_DIR = ROOT / 'assets' / 'ui' / 'parts'
HEADS_DIR = ROOT / 'assets' / 'ui' / 'heads'
OUT_DIR.mkdir(parents=True, exist_ok=True)
HEADS_DIR.mkdir(parents=True, exist_ok=True)

SHEET1 = SRC_DIR / '素材表1_GPT透明.png'
SHEET2 = SRC_DIR / '素材表2_GPT透明.png'
SHEET3 = SRC_DIR / '素材表3_发髻_GPT透明.png'

HEAD_FILES = [
    ('head_a.png', SRC_DIR / 'head_a_GPT透明.png'),
    ('head_b.png', SRC_DIR / 'head_b_GPT透明.png'),
    ('head_c.png', SRC_DIR / 'head_c_GPT透明.png'),
]

# 需要保留浅色主体仅做温和外圈去毛边的部件
LIGHT_PARTS = {'paper_strip.png', 'scroll_v.png', 'choice.png', 'choice_hover.png', 'star_white.png', 'seal.png', 'sil_magpie.png'}


def backup_once(src_dir: Path, bak_name: str = '_backup_pre_gpt'):
    bak = src_dir / bak_name
    if bak.exists():
        return
    bak.mkdir(parents=True, exist_ok=True)
    for p in src_dir.glob('*.png'):
        shutil.copy2(p, bak / p.name)


def label_alpha_components(alpha_mask: np.ndarray, min_area: int = 20):
    h, w = alpha_mask.shape
    lmap = np.zeros((h, w), dtype=np.int32)
    comps = []
    cur_id = 0
    for y in range(h):
        xs = np.nonzero(alpha_mask[y] & (lmap[y] == 0))[0]
        for x in xs:
            if lmap[y, x] != 0:
                continue
            cur_id += 1
            q = deque([(y, x)])
            lmap[y, x] = cur_id
            x0 = x1 = x
            y0 = y1 = y
            cnt = 0
            while q:
                cy, cx = q.popleft()
                cnt += 1
                if cx < x0: x0 = cx
                if cx > x1: x1 = cx
                if cy < y0: y0 = cy
                if cy > y1: y1 = cy
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        ny, nx = cy + dy, cx + dx
                        if 0 <= ny < h and 0 <= nx < w and alpha_mask[ny, nx] and lmap[ny, nx] == 0:
                            lmap[ny, nx] = cur_id
                            q.append((ny, nx))
            if cnt >= min_area:
                comps.append((cur_id, cnt, x0, y0, x1 + 1, y1 + 1))
    return lmap, comps


def select_components(comps, cx_range, cy_range, min_area: int = 20):
    hits = [
        c for c in comps
        if c[1] >= min_area and cx_range[0] <= (c[2] + c[4]) / 2 <= cx_range[1] and cy_range[0] <= (c[3] + c[5]) / 2 <= cy_range[1]
    ]
    assert hits, f'No alpha component in x={cx_range}, y={cy_range}'
    return hits


def defringe_cutout(rgba: np.ndarray, light_subject: bool = False, is_hair: bool = False) -> np.ndarray:
    """对 GPT 透明边缘执行轻微外圈防白边反混合与半透明毛边收敛（不破坏内部细节）。"""
    out = rgba.astype(np.float32).copy()
    alpha = out[:, :, 3]
    trans = alpha <= 6
    band3 = (np.asarray(Image.fromarray((trans.astype(np.uint8) * 255)).filter(ImageFilter.MaxFilter(7))) > 127) & (~trans)
    band2 = (np.asarray(Image.fromarray((trans.astype(np.uint8) * 255)).filter(ImageFilter.MaxFilter(5))) > 127) & (~trans)
    band1 = (np.asarray(Image.fromarray((trans.astype(np.uint8) * 255)).filter(ImageFilter.MaxFilter(3))) > 127) & (~trans)

    if is_hair:
        a_norm = np.clip(alpha / 255.0, 0.14, 1.0)
        unmix = band3 & (alpha < 252)
        if np.any(unmix):
            for c in range(3):
                ch = out[:, :, c]
                ch[unmix] = np.clip((ch[unmix] - (1.0 - a_norm[unmix]) * 255.0) / a_norm[unmix], 0.0, 255.0)
        lum = 0.299 * out[:, :, 0] + 0.587 * out[:, :, 1] + 0.114 * out[:, :, 2]
        # 发梢在深色底的浅灰毛边：压暗最外 2px 浅灰像素并柔化极稀薄白点
        outer_hair = band2 & (lum > 105)
        for c in range(3):
            out[:, :, c] = np.where(outer_hair, np.minimum(out[:, :, c], 62.0), out[:, :, c])
        out[band2 & (alpha < 130) & (lum > 160), 3] *= 0.25
        out[band1 & (alpha < 80), 3] = 0.0
    elif not light_subject:
        a_norm = np.clip(alpha / 255.0, 0.08, 1.0)
        unmix = band2 & (alpha < 248)
        if np.any(unmix):
            for c in range(3):
                ch = out[:, :, c]
                ch[unmix] = np.clip((ch[unmix] - (1.0 - a_norm[unmix]) * 255.0) / a_norm[unmix], 0.0, 255.0)
        lum = 0.299 * out[:, :, 0] + 0.587 * out[:, :, 1] + 0.114 * out[:, :, 2]
        sat = out[:, :, :3].max(axis=2) - out[:, :, :3].min(axis=2)
        halo = band1 & (alpha < 210) & (lum > 185) & (sat < 30)
        out[halo, 3] *= 0.28
        outer_pale = band1 & (alpha < 95) & (lum > 190)
        out[outer_pale, 3] = 0.0
    else:
        a_norm = np.clip(alpha / 255.0, 0.12, 1.0)
        unmix = band1 & (alpha < 200)
        if np.any(unmix):
            for c in range(3):
                ch = out[:, :, c]
                ch[unmix] = np.clip((ch[unmix] - (1.0 - a_norm[unmix]) * 255.0) / a_norm[unmix], 0.0, 255.0)
    out[out[:, :, 3] <= 3] = 0
    return np.clip(out, 0, 255).astype(np.uint8)


def save_alpha_crop(rgba: np.ndarray, lmap: np.ndarray, hits, out_name: str, pad: int = 2):
    h, w = rgba.shape[:2]
    x0 = max(0, min(c[2] for c in hits) - pad)
    y0 = max(0, min(c[3] for c in hits) - pad)
    x1 = min(w, max(c[4] for c in hits) + pad)
    y1 = min(h, max(c[5] for c in hits) + pad)
    sub = rgba[y0:y1, x0:x1].copy()
    sub_l = lmap[y0:y1, x0:x1]
    keep_ids = np.array([c[0] for c in hits], dtype=np.int32)
    other_fg = (sub_l > 0) & (~np.isin(sub_l, keep_ids))
    sub[other_fg] = [0, 0, 0, 0]

    cut = defringe_cutout(sub, light_subject=(out_name in LIGHT_PARTS))
    nz = cut[:, :, 3] > 0
    if np.any(nz):
        ys, xs = np.where(nz)
        cut = cut[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    Image.fromarray(cut).save(OUT_DIR / out_name, optimize=True)
    print(f'saved parts/{out_name}: {cut.shape[1]}x{cut.shape[0]}')


def main():
    backup_once(OUT_DIR)
    backup_once(HEADS_DIR)

    im1 = np.array(Image.open(SHEET1).convert('RGBA'))
    l1, c1 = label_alpha_components(im1[:, :, 3] > 16, min_area=40)
    save_alpha_crop(im1, l1, select_components(c1, (0, 350), (0, 768)), 'scroll_v.png')
    save_alpha_crop(im1, l1, select_components(c1, (340, 1060), (0, 270)), 'banner_h.png')
    save_alpha_crop(im1, l1, select_components(c1, (1050, 1376), (0, 320)), 'round_window.png')
    save_alpha_crop(im1, l1, select_components(c1, (340, 1260), (280, 500)), 'ink_block.png')
    save_alpha_crop(im1, l1, select_components(c1, (340, 1060), (500, 768)), 'paper_strip.png')
    save_alpha_crop(im1, l1, select_components(c1, (1060, 1376), (470, 768)), 'seal.png')

    im2 = np.array(Image.open(SHEET2).convert('RGBA'))
    l2, c2 = label_alpha_components(im2[:, :, 3] > 16, min_area=18)
    save_alpha_crop(im2, l2, select_components(c2, (150, 1230), (20, 250)), 'dialog_panel.png')
    save_alpha_crop(im2, l2, select_components(c2, (270, 750), (245, 315)), 'choice.png')
    save_alpha_crop(im2, l2, select_components(c2, (270, 750), (375, 460)), 'choice_hover.png')
    save_alpha_crop(im2, l2, select_components(c2, (20, 280), (340, 440)), 'nameplate.png')
    save_alpha_crop(im2, l2, select_components(c2, (30, 740), (475, 600)), 'news_strip.png')
    save_alpha_crop(im2, l2, select_components(c2, (35, 740), (615, 750)), 'hexband.png')
    save_alpha_crop(im2, l2, select_components(c2, (820, 990), (275, 435), min_area=500), 'star_red.png')
    save_alpha_crop(im2, l2, select_components(c2, (730, 870), (430, 565), min_area=500), 'star_black.png')
    save_alpha_crop(im2, l2, select_components(c2, (820, 915), (500, 585), min_area=200), 'star_white.png')
    save_alpha_crop(im2, l2, select_components(c2, (990, 1200), (330, 560), min_area=500), 'sil_magpie.png')
    save_alpha_crop(im2, l2, select_components(c2, (780, 1060), (565, 725), min_area=500), 'sil_hairpin.png')
    save_alpha_crop(im2, l2, select_components(c2, (1020, 1180), (585, 725), min_area=500), 'sil_comb.png')
    save_alpha_crop(im2, l2, select_components(c2, (1190, 1350), (395, 735), min_area=500), 'sil_hair.png')

    if SHEET3.exists():
        im3 = np.array(Image.open(SHEET3).convert('RGBA'))
        l3, c3 = label_alpha_components(im3[:, :, 3] > 16, min_area=200)
        bun_specs = [
            ('bun_gaoji.png', (60, 700), (60, 1080)),
            ('bun_shuanghuan.png', (700, 1360), (60, 1080)),
            ('bun_jinghu.png', (1360, 2040), (40, 1080)),
        ]
        for out_name, xr, yr in bun_specs:
            hits = select_components(c3, xr, yr, min_area=1000)
            save_alpha_crop(im3, l3, hits, out_name)
            pil = Image.open(OUT_DIR / out_name)
            if pil.width > 520:
                pil = pil.resize((520, round(pil.height * 520 / pil.width)), Image.LANCZOS)
                pil.save(OUT_DIR / out_name, optimize=True)
                print(f'  resized parts/{out_name} -> {pil.width}x{pil.height}')

    for out_name, src_p in HEAD_FILES:
        if not src_p.exists():
            continue
        arr = np.array(Image.open(src_p).convert('RGBA'))
        # 强化发梢去浅色毛边：针对发梢在深色底上的浅色残影做两轮温和反混合 + 外圈亮灰剔除
        cut = defringe_cutout(arr, is_hair=True)
        Image.fromarray(cut).save(HEADS_DIR / out_name, optimize=True)
        print(f'saved heads/{out_name}: {cut.shape[1]}x{cut.shape[0]}')


if __name__ == '__main__':
    main()
