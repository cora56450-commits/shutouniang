#!/usr/bin/env python3
"""去除立绘（assets/chars/*.png）与 UI 切片（assets/ui/parts/*.png）边缘的白边。
处理流程：
  1. 首次运行前分别备份到 assets/chars/_backup_pre_defringe/ 与 assets/ui/parts/_backup/（幂等源）。
  2. alpha 收缩 1px（仅对与外部透明背景相邻的边缘像素生效，保护细发丝）。
  3. 边缘 3px 带内做白底反混合：color = clamp((c - (1 - a) * 255) / a, 0, 255)。
  4. 边缘带内亮度 > 225 且低饱和度（非完全不透明主体的半透明边缘像素）alpha *= 0.3。
  5. 对 *_face.png 脸部补丁仅按对应底图去白边后的外轮廓做安全裁剪，不破坏内部皮肤羽化。
  6. 输出深色底 (28, 22, 30) 拼接检查图 03_游戏/tools/_fringe_check.png。
"""
import os
import shutil
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
CHARS_DIR = ROOT / 'assets' / 'chars'
CHARS_BAK = CHARS_DIR / '_backup_pre_defringe'
UI_DIR = ROOT / 'assets' / 'ui' / 'parts'
UI_BAK = UI_DIR / '_backup'
CHECK_OUT = ROOT / 'tools' / '_fringe_check.png'

# 白/宣纸主体 UI 部件：保留自身白/浅色主体，仅温和去半透明毛边，不做步骤③浅色衰减
LIGHT_UI_PARTS = {'star_white.png', 'choice.png', 'choice_hover.png', 'paper_strip.png', 'scroll_v.png'}

# 脸部差分与底图对应关系
FACE_TO_BASE = {
    'cuixuan_gentle_face.png': 'cuixuan_changfu_full.png',
    'cuixuan_cold_face.png': 'cuixuan_changfu_full.png',
    'cuixuan_shock_face.png': 'cuixuan_changfu_full.png',
    'yinzhao_empty_face.png': 'yinzhao_xiaofu.png',
    'yinzhao_tease_face.png': 'yinzhao_xiaofu.png',
    'yinzhao_serious_face.png': 'yinzhao_xiaofu.png',
    'yinzhao_sad_face.png': 'yinzhao_xiaofu.png',
}

CHECK_SPRITES = [
    'cuixuan_changfu_full.png',
    'cuixuan_guanfu.png',
    'yinzhao_xiaofu.png',
    'yinzhao_houqi.png',
    'shensishi.png',
    'zhengguifei.png',
    'lujiuniang.png',
    'lujiuniang_donggong.png',
    'hepo.png',
]


def ensure_backup(src_dir: Path, bak_dir: Path):
    if bak_dir.exists():
        return
    bak_dir.mkdir(parents=True, exist_ok=True)
    for p in src_dir.glob('*.png'):
        shutil.copy2(p, bak_dir / p.name)


def dilate_mask(mask: np.ndarray, radius: int) -> np.ndarray:
    im = Image.fromarray((mask.astype(np.uint8) * 255))
    return np.asarray(im.filter(ImageFilter.MaxFilter(radius * 2 + 1))) > 127


def defringe_rgba(arr: np.ndarray, light_body: bool = False, protect_white_subject: bool = False) -> np.ndarray:
    out = arr.astype(np.float32).copy()
    alpha = out[:, :, 3]

    # ① alpha 收缩 1px（使用 3x3 最小滤波收缩最外圈 1px 透明邻边）
    eroded = np.asarray(Image.fromarray(arr[:, :, 3]).filter(ImageFilter.MinFilter(3))).astype(np.float32)
    # 若本身极细（如白星细边），保护不把整块吞没
    if light_body:
        alpha = np.where(alpha < 180, eroded, alpha)
    else:
        alpha = eroded
    out[:, :, 3] = alpha

    # 计算距透明背景 3px 以内的边缘带
    trans = alpha <= 2
    band3 = dilate_mask(trans, 3) & (~trans)
    band1 = dilate_mask(trans, 1) & (~trans)

    # ② 边缘 3px 带内白底反混合：color = clamp((c - (1 - a) * 255) / a, 0, 255)
    a_norm = np.clip(alpha / 255.0, 1e-4, 1.0)
    unmix_mask = band3 & (alpha < 252)
    if np.any(unmix_mask):
        for c in range(3):
            ch = out[:, :, c]
            val = (ch[unmix_mask] - (1.0 - a_norm[unmix_mask]) * 255.0) / a_norm[unmix_mask]
            ch[unmix_mask] = np.clip(val, 0.0, 255.0)

    # ③ 边缘带内高亮度 (>225) 且低饱和度像素 alpha *= 0.3
    #    对何婆白发、崔璇白衣等浅色主体：只衰减半透明像素或最外 1px 浅边，保护主体轮廓不被吃掉
    if not light_body:
        rgb = out[:, :, :3]
        lum = 0.299 * rgb[:, :, 0] + 0.587 * rgb[:, :, 1] + 0.114 * rgb[:, :, 2]
        cmax = rgb.max(axis=2)
        cmin = rgb.min(axis=2)
        sat = np.where(cmax > 1, (cmax - cmin) / np.maximum(cmax, 1.0), 0.0)
        bright_low_sat = (lum > 225.0) & (sat < 0.14)
        if protect_white_subject:
            att = band3 & bright_low_sat & ((alpha < 235.0) | band1)
        else:
            att = band3 & bright_low_sat
        out[att, 3] *= 0.3

    out[out[:, :, 3] < 4, :] = 0
    return np.clip(np.round(out), 0, 255).astype(np.uint8)


def build_fringe_check():
    bg_col = (28, 22, 30, 255)
    scale = 0.45
    slot_w = 300
    spr_h = int(1400 * scale) + 60
    bun_h = 260
    total_w = slot_w * len(CHECK_SPRITES) + 40
    sheet = Image.new('RGBA', (total_w, spr_h + bun_h), bg_col)
    draw = ImageDraw.Draw(sheet)

    for idx, fname in enumerate(CHECK_SPRITES):
        p = CHARS_DIR / fname
        if not p.exists():
            continue
        im = Image.open(p).convert('RGBA')
        nw, nh = int(im.width * scale), int(im.height * scale)
        rim = im.resize((nw, nh), Image.LANCZOS)
        x0 = 20 + idx * slot_w + (slot_w - nw) // 2
        sheet.alpha_composite(rim, (x0, 44))
        draw.text((20 + idx * slot_w + 10, 14), fname.replace('.png', ''), fill=(235, 232, 238, 255))

    # 底部追加 1:1 放大细节检查：何婆白发 + 崔璇白衣 + 3 个发髻小图
    y_bot = spr_h + 10
    draw.line([(0, y_bot - 6), (total_w, y_bot - 6)], fill=(155, 27, 48, 200), width=2)
    crops = [
        ('hepo hair 1:1', CHARS_DIR / 'hepo.png', (160, 460, 620, 700)),
        ('cuixuan robe 1:1', CHARS_DIR / 'cuixuan_changfu_full.png', (150, 500, 610, 740)),
    ]
    cx = 24
    for label, path, box in crops:
        if path.exists():
            im = Image.open(path).convert('RGBA').crop(box)
            sheet.alpha_composite(im, (cx, y_bot + 24))
            draw.text((cx, y_bot + 4), label, fill=(240, 210, 216, 255))
            cx += im.width + 32

    for bname in ['bun_gaoji.png', 'bun_shuanghuan.png', 'bun_jinghu.png', 'round_window.png', 'sil_magpie.png', 'star_red.png']:
        bp = UI_DIR / bname
        if bp.exists():
            bim = Image.open(bp).convert('RGBA')
            s = min(210 / bim.width, 210 / bim.height, 1.0)
            bim = bim.resize((max(1, int(bim.width * s)), max(1, int(bim.height * s))), Image.LANCZOS)
            sheet.alpha_composite(bim, (cx, y_bot + 26))
            draw.text((cx, y_bot + 4), bname, fill=(235, 232, 238, 255))
            cx += max(bim.width, 160) + 32

    sheet.convert('RGB').save(CHECK_OUT)
    print('已生成白边检查图:', CHECK_OUT, sheet.size)


def main():
    ensure_backup(CHARS_DIR, CHARS_BAK)
    ensure_backup(UI_DIR, UI_BAK)

    # 1. 先处理非 _face 立绘
    processed_bases = {}
    for src in sorted(CHARS_BAK.glob('*.png')):
        if src.name.endswith('_face.png'):
            continue
        arr = np.asarray(Image.open(src).convert('RGBA'))
        # 何婆白发、崔璇白衣/官服、殷照孝服等都有大面积白色/浅色衣发，启用白色主体保护
        protect_white = any(k in src.name for k in ('hepo', 'cuixuan', 'yinzhao_xiaofu', 'yinzhao_empty', 'yinzhao_tease', 'yinzhao_serious', 'yinzhao_sad'))
        out = defringe_rgba(arr, light_body=False, protect_white_subject=protect_white)
        Image.fromarray(out).save(CHARS_DIR / src.name, optimize=True)
        processed_bases[src.name] = out
        print(f'defringe char: {src.name} (protect_white={protect_white})')

    # 2. 处理 _face 脸部补丁：按对应底图去白边后的 alpha 约束外沿，保持脸部内部羽化无缝
    for fname, bname in FACE_TO_BASE.items():
        fsrc = CHARS_BAK / fname
        if not fsrc.exists():
            continue
        farr = np.asarray(Image.open(fsrc).convert('RGBA')).copy()
        base_arr = processed_bases.get(bname)
        if base_arr is not None and base_arr.shape[:2] == farr.shape[:2]:
            farr[:, :, 3] = np.minimum(farr[:, :, 3], base_arr[:, :, 3])
        Image.fromarray(farr).save(CHARS_DIR / fname, optimize=True)
        print(f'defringe face: {fname} (clipped to {bname})')

    # 3. 处理 UI 切片（含刚切出的 3 个发髻图）
    for src in sorted(UI_DIR.glob('*.png')):
        # 若 _backup 中尚无新切出的文件（例如 bun_*.png），先补备份
        bpath = UI_BAK / src.name
        if not bpath.exists():
            shutil.copy2(src, bpath)
    for src in sorted(UI_BAK.glob('*.png')):
        arr = np.asarray(Image.open(src).convert('RGBA'))
        out = defringe_rgba(arr, light_body=(src.name in LIGHT_UI_PARTS), protect_white_subject=False)
        Image.fromarray(out).save(UI_DIR / src.name, optimize=True)
        print(f'defringe ui:   {src.name}')

    build_fringe_check()


if __name__ == '__main__':
    main()
