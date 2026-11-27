# 把 PixAI 局部重绘结果（1632x896，上下各裁 8px）贴回 1920x1080 游戏 CG，只替换指定区域，边缘羽化
import sys
from PIL import Image, ImageDraw, ImageFilter
res, base_path, out_path = sys.argv[1], sys.argv[2], sys.argv[3]
boxes = [tuple(int(v) for v in b.split(',')) for b in sys.argv[4:]]  # 1632x912 坐标 x0,y0,x1,y1
r = Image.open(res).convert('RGB')
base = Image.open(base_path).convert('RGB')
pad = (912 - r.height) // 2
canvas = Image.new('RGB', (1632, 912)); canvas.paste(r, (0, pad))
for y in range(pad): canvas.paste(r.crop((0, 0, 1632, 1)), (0, y)); canvas.paste(r.crop((0, r.height-1, 1632, r.height)), (0, 912-1-y))
up = canvas.resize(base.size, Image.LANCZOS)
sx = base.width / 1632; sy = base.height / 912
m = Image.new('L', base.size, 0); d = ImageDraw.Draw(m)
for x0, y0, x1, y1 in boxes: d.rectangle([x0*sx, y0*sy, x1*sx, y1*sy], fill=255)
m = m.filter(ImageFilter.GaussianBlur(14))
Image.composite(up, base, m).save(out_path, quality=92) if out_path.endswith('.jpg') else Image.composite(up, base, m).save(out_path)
