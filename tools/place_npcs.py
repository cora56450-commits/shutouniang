"""NPC 立绘入库脚本：将已有透明底立绘按 normalize_sprites.py 规则（1400 高、底对齐、按设定身高标定眼线与头身比）缩放到 assets/chars/。
不做任何抠图操作，仅对已由 PixAI 导出透明底的原图执行等比缩放与画布对齐。

用法: cd 03_游戏 && python3 tools/place_npcs.py
"""
import os
import sys
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC_DIR = os.path.join(os.path.dirname(ROOT), '02_美术', '立绘', '透明底')
CHARS_DIR = os.path.join(ROOT, 'assets', 'chars')
sys.path.insert(0, HERE)
from normalize_sprites import transform_sprite, CANVAS_H  # noqa: E402
from place_shadows import eye_y_for, eye_chin_for  # noqa: E402

# (文件名, 身高cm, 源图眼线y, 目标画布缩放[以崔璇/沈司饰头肩宽为准])
SPECS = [
    ('npc_chengneishi.png', 168, 342, 0.92),  # 程内侍（对照 168cm 沈司饰）
    ('npc_zhangjian.png',   172, 302, 0.88),  # 张监（年长司天监）
    ('npc_lucheng.png',     174, 402, 0.86),  # 灵台郎陆澄（青年官吏）
    ('npc_lufuren.png',     162, 392, 0.93),  # 卢夫人（诰命夫人，略高于卢九娘 160cm）
]


def main():
    rendered = []
    for fname, cm, cur_ey, scale in SPECS:
        src = os.path.join(SRC_DIR, fname)
        im = Image.open(src).convert('RGBA')
        tgt_ey = eye_y_for(cm)
        paste_y = round(tgt_ey - cur_ey * scale)
        out = transform_sprite(im, scale, paste_y)
        bbox = out.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
        if bbox:
            out = out.crop((bbox[0], 0, bbox[2], CANVAS_H))
        out.save(os.path.join(CHARS_DIR, fname), optimize=True)
        print(f'{fname}: {cm}cm scale={scale:.3f} dy={paste_y:+d} tgt_eye={tgt_ey} -> {out.size}')
        rendered.append((fname, cm, tgt_ey, out))

    # 并排核对图（对照既有主力立绘）
    refs = [
        ('cuixuan_changfu_full.png', 185, 318),
        ('shensishi.png', 168, 493),
        ('lujiuniang.png', 160, 576),
        ('hepo.png', 150, 679),
    ]
    items = [(f, cm, ey, Image.open(os.path.join(CHARS_DIR, f)).convert('RGBA')) for f, cm, ey in refs] + rendered
    s = 0.45
    pad = 16
    W = sum(int(i.width * s) + pad for _, _, _, i in items) + 40
    H = int(CANVAS_H * s) + 70
    sheet = Image.new('RGBA', (W, H), (44, 38, 46, 255))
    d = ImageDraw.Draw(sheet)
    x = 20
    for fname, cm, ey, im in items:
        rw, rh = int(im.width * s), int(im.height * s)
        rim = im.resize((rw, rh), Image.LANCZOS)
        sheet.alpha_composite(rim, (x, 50))
        yy = 50 + int(ey * s)
        d.line((x, yy, x + rw, yy), fill=(235, 80, 100, 230), width=2)
        d.text((x + 4, 12), f"{fname.replace('.png','')}\n{cm}cm y={ey}", fill=(245, 242, 238, 255))
        x += rw + pad
    check_path = os.path.join(HERE, '_npc_height_check.png')
    sheet.convert('RGB').save(check_path)
    print('已生成对照图:', check_path, sheet.size)


if __name__ == '__main__':
    main()
