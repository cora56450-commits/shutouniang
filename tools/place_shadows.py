"""灰影 NPC 立绘入库：按 normalize_sprites.py 的画布规则（1400 高、底对齐、眼线标定）缩放。

用法：python3 tools/place_shadows.py <源图目录>
源图：npc_shadow_{stranger,maid,eunuch,wangcairen}.png（941×1672 透明底）
输出：assets/chars/shadow_*.png，并在 tools/_shadow_check.png 输出与现有立绘的眼线对照图。

身高 → 目标眼线 y 按现有立绘线性插值（185cm→318、150cm→679，约 10.3px/cm）；
目标眼-下巴距离按身高取 96~118。源图眼线 / 下巴 y 为人工实测。
"""
import os
import sys

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
CHARS = os.path.join(HERE, '..', 'assets', 'chars')
sys.path.insert(0, HERE)
from normalize_sprites import transform_sprite, CANVAS_H  # noqa: E402

# (名, 身高cm, 源眼线y, 源下巴y, 头身修正)
# 灰影看不清五官，眼-下巴只能估；修正系数按「头顶→下巴」高度与崔璇/沈司饰/何婆对照图目测校准。
SPECS = [
    ('stranger',   182, 250, 330, 0.75),
    ('maid',       152, 390, 470, 0.95),
    ('eunuch',     168, 320, 405, 0.85),
    ('wangcairen', 163, 300, 365, 0.75),
]


def eye_y_for(cm):
    return round(318 + (185 - cm) * (679 - 318) / 35)


def eye_chin_for(cm):
    return round(96 + (cm - 150) * (118 - 96) / 35)


def main():
    src = sys.argv[1]
    rendered = []
    for name, cm, ey, cy, adj in SPECS:
        im = Image.open(os.path.join(src, f'npc_shadow_{name}.png')).convert('RGBA')
        scale = eye_chin_for(cm) / float(cy - ey) * adj
        paste_y = round(eye_y_for(cm) - ey * scale)
        out = transform_sprite(im, scale, paste_y)
        bbox = out.getchannel('A').getbbox()
        if bbox:  # 裁掉左右透明边
            out = out.crop((bbox[0], 0, bbox[2], CANVAS_H))
        out.save(os.path.join(CHARS, f'shadow_{name}.png'), optimize=True)
        print(f'shadow_{name}.png {cm}cm scale={scale:.3f} dy={paste_y:+d} -> {out.size}')
        rendered.append((out, eye_y_for(cm)))

    # 对照图：现有立绘 + 灰影，同一 1400 画布缩 0.4
    refs = ['cuixuan_changfu.png', 'shensishi.png', 'hepo.png']
    ims = [(Image.open(os.path.join(CHARS, r)).convert('RGBA'), None) for r in refs] + rendered
    s = 0.4
    W = sum(int(i.width * s) + 10 for i, _ in ims)
    H = int(CANVAS_H * s)
    sheet = Image.new('RGBA', (W, H), (40, 34, 44, 255))
    d = ImageDraw.Draw(sheet)
    x = 0
    for im, _ in ims:
        r = im.resize((int(im.width * s), int(im.height * s)), Image.LANCZOS)
        sheet.alpha_composite(r, (x, 0))
        x += r.width + 10
    for cm in (185, 168, 150):
        y = int(eye_y_for(cm) * s)
        d.line((0, y, W, y), fill=(155, 27, 48, 255))
    sheet.save(os.path.join(HERE, '_shadow_check.png'))


if __name__ == '__main__':
    main()
