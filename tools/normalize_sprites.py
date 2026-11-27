"""立绘身高与头身比例重做脚本（基于 1400 高画布实测眼线 y 与眼-下巴距离精确标定）。
功能：
1. 首次运行前将当前 1400px 画布立绘备份到 assets/chars/_backup_v1/（不破坏原始 _backup/），保证重复运行幂等。
2. 按实测表对每张立绘执行精确缩放（scale = target_eye_chin / cur_eye_chin）与纵向平移（paste_y = target_eye_y - cur_eye_y * scale），不拉伸底部衣摆。
3. 同步对伴随脸部差分（*_face.png）施加完全一致的变换，保证叠层像素级对齐。
4. 生成全员并排对比图 03_游戏/tools/_height_check.png（含眼线刻度线与身高标注）。

用法: cd 03_游戏 && python3 tools/normalize_sprites.py
"""
import os
import shutil
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHARS_DIR = os.path.join(ROOT, 'assets', 'chars')
SRC_DIR = os.path.join(CHARS_DIR, '_backup_v1')
CHECK_OUT = os.path.join(ROOT, 'tools', '_height_check.png')

CANVAS_H = 1400

# (文件名, 身高cm, 当前眼线y, 当前眼-下巴, 目标眼-下巴, 目标眼线y, 伴随差分文件列表)
SPECS = [
    ('cuixuan_changfu_full.png', 185, 235, 120, 118, 318, ['cuixuan_gentle_face.png', 'cuixuan_cold_face.png', 'cuixuan_shock_face.png']),
    ('cuixuan_guanfu.png',       185, 235, 120, 118, 318, []),
    ('yinzhao_xiaofu.png',       180, 395, 130, 118, 370, ['yinzhao_empty_face.png', 'yinzhao_tease_face.png', 'yinzhao_serious_face.png', 'yinzhao_sad_face.png']),
    ('yinzhao_houqi.png',        180, 381, 120, 118, 370, []),
    ('shensishi.png',            168, 427, 100, 102, 493, []),
    ('zhengguifei.png',          165, 491,  95, 102, 524, []),
    ('lujiuniang.png',           160, 393, 138, 100, 576, []),
    ('lujiuniang_donggong.png',  160, 431,  90, 100, 576, []),
    ('hepo.png',                 150, 533,  90,  96, 679, []),
]


def ensure_source_backup():
    if os.path.exists(SRC_DIR):
        return
    os.makedirs(SRC_DIR, exist_ok=True)
    for f in os.listdir(CHARS_DIR):
        if f.endswith('.png'):
            shutil.copy2(os.path.join(CHARS_DIR, f), os.path.join(SRC_DIR, f))


def transform_sprite(im: Image.Image, scale: float, paste_y: int) -> Image.Image:
    nw = max(1, round(im.width * scale))
    nh = max(1, round(im.height * scale))
    rim = im.resize((nw, nh), Image.LANCZOS) if abs(scale - 1.0) > 1e-4 else im.copy()
    canvas = Image.new('RGBA', (nw, CANVAS_H), (0, 0, 0, 0))
    src_y0 = max(0, -paste_y)
    dst_y0 = max(0, paste_y)
    src_y1 = min(nh, CANVAS_H - paste_y)
    if src_y1 > src_y0:
        crop = rim.crop((0, src_y0, nw, src_y1))
        canvas.paste(crop, (0, dst_y0))
    return canvas


def build_height_check(rendered):
    """生成全员并排身高/眼线对比图 03_游戏/tools/_height_check.png。"""
    scale_vis = 0.5  # 1400 -> 700px 高
    ch = int(CANVAS_H * scale_vis) + 80
    slot_w = 340
    total_w = slot_w * len(rendered) + 60
    sheet = Image.new('RGBA', (total_w, ch), (242, 240, 236, 255))
    draw = ImageDraw.Draw(sheet)

    # 画水平参考眼线（按身高去重）
    seen_y = {}
    for _, cm, target_y, _ in rendered:
        seen_y[cm] = target_y
    for cm, ty in seen_y.items():
        yy = 50 + int(ty * scale_vis)
        draw.line([(0, yy), (total_w, yy)], fill=(155, 27, 48, 120), width=1)
        draw.text((8, yy - 14), f'{cm}cm (y={ty})', fill=(155, 27, 48, 255))

    # 画底部对话框遮挡参考线（1080p 底部约 296px -> 1400 画布约 384px -> y=1016）
    dlg_y = 50 + int(1016 * scale_vis)
    draw.line([(0, dlg_y), (total_w, dlg_y)], fill=(60, 60, 70, 140), width=2)
    draw.text((8, dlg_y + 4), 'dialogue top', fill=(60, 60, 70, 220))

    for idx, (fname, cm, target_y, im) in enumerate(rendered):
        nw, nh = int(im.width * scale_vis), int(im.height * scale_vis)
        rim = im.resize((nw, nh), Image.LANCZOS)
        x0 = 40 + idx * slot_w + (slot_w - nw) // 2
        sheet.alpha_composite(rim, (x0, 50))
        short = fname.replace('.png', '')
        draw.text((40 + idx * slot_w + 16, 14), f'{short}\n{cm}cm | eye={target_y}', fill=(27, 26, 28, 255))
        yy = 50 + int(target_y * scale_vis)
        draw.line([(40 + idx * slot_w + 20, yy), (40 + (idx + 1) * slot_w - 20, yy)], fill=(155, 27, 48, 220), width=2)

    sheet.convert('RGB').save(CHECK_OUT)
    print('已生成身高对比图:', CHECK_OUT, sheet.size)


def main():
    ensure_source_backup()
    rendered = []
    for fname, cm, cur_ey, cur_ec, tgt_ec, tgt_ey, faces in SPECS:
        src = os.path.join(SRC_DIR, fname)
        if not os.path.exists(src):
            print('跳过（未找到源图）:', fname)
            continue
        im = Image.open(src).convert('RGBA')
        scale = tgt_ec / float(cur_ec)
        paste_y = round(tgt_ey - cur_ey * scale)
        if abs(scale - 1.0) < 1e-4 and paste_y == 0:
            out = im.copy()
        else:
            out = transform_sprite(im, scale, paste_y)
        out.save(os.path.join(CHARS_DIR, fname), optimize=True)
        print(f'{fname:26s} {cm}cm  scale={scale:.4f}  dy={paste_y:+4d}  -> {out.size}')
        rendered.append((fname, cm, tgt_ey, out))

        for ff in faces:
            fsrc = os.path.join(SRC_DIR, ff)
            if not os.path.exists(fsrc):
                continue
            fim = Image.open(fsrc).convert('RGBA')
            fout = fim.copy() if (abs(scale - 1.0) < 1e-4 and paste_y == 0) else transform_sprite(fim, scale, paste_y)
            fout.save(os.path.join(CHARS_DIR, ff), optimize=True)
            print(f'  └─ 同步脸部差分 {ff} -> {fout.size}')

    build_height_check(rendered)


if __name__ == '__main__':
    main()
