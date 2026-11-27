"""毛笔字裁剪：按游戏里实际用到的字，把两款 OFL 字体裁成 woff2。

用法（在 03_游戏 目录）：python3 tools/subset_fonts.py
依赖：pip3 install --user fonttools brotli

- 马善政楷书 MaShanZheng → assets/fonts/MaShanZheng-sub.woff2
  章节挂轴主标题（data/*.js 的 card:）、各页大标题（<h2>、地图标题）、人物名（人物页 / 自由对话页大字）
- 志莽行书 ZhiMangXing → assets/fonts/ZhiMangXing-sub.woff2
  标题页大字（.title-name）与结局卦名（星盘 ENDINGS）

改了章节名、页面标题、人物名或游戏名之后，重新跑一次本脚本再提交。
字体里缺的字（例如「·」）浏览器会自动回退到正文字体。
"""
import glob
import os
import re

from fontTools import subset

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
FONTS = os.path.join(ROOT, 'assets', 'fonts')


def read(p):
    with open(os.path.join(ROOT, p), encoding='utf-8') as f:
        return f.read()


def data_files():
    return [p for p in sorted(glob.glob(os.path.join(ROOT, 'data', '*.js'))) if '_old' not in p]


def kaishu_text():
    parts = []
    for p in data_files():
        s = open(p, encoding='utf-8').read()
        parts += re.findall(r"card:\s*'([^']*)'", s)
        parts += re.findall(r"mapTitle:\s*'([^']*)'", s)
    chars = read('data/characters.js')
    parts += re.findall(r"\bname:\s*'([^']*)'", chars)
    for p in glob.glob(os.path.join(ROOT, 'js', '*.js')):
        s = open(p, encoding='utf-8').read()
        parts += re.findall(r'<h2[^>]*>(.*?)</h2>', s)
        parts += re.findall(r"mapTitle \|\| '([^']*)'", s)
    # 动态拼出来的大标题
    parts += ['存档', '读档', '解结', '结发', '梳头', '起卦', '命格', '手札', '星盘', '画卷', '记录', '设置']
    return ''.join(parts)


def xingshu_text():
    s = read('js/screens.js')
    parts = re.findall(r'class="title-name">([^<]*)<', s)
    m = re.search(r"const ENDINGS = \[([^\]]*)\]", s)
    if m:
        parts += re.findall(r"'([^']*)'", m.group(1))
    return ''.join(parts)


def cjk(text):
    text = re.sub(r'\$\{[^}]*\}|<[^>]+>|\{\w+\}', '', text)
    return ''.join(sorted({ch for ch in text if ord(ch) > 0x2E80 and ch not in '·　'}))


def build(src, dst, text):
    opts = subset.Options()
    opts.flavor = 'woff2'
    opts.layout_features = ['*']
    opts.name_IDs = ['*']
    opts.name_legacy = True
    opts.notdef_outline = True
    font = subset.load_font(os.path.join(FONTS, src), opts)
    sub = subset.Subsetter(opts)
    sub.populate(text=text)
    sub.subset(font)
    subset.save_font(font, os.path.join(FONTS, dst), opts)
    size = os.path.getsize(os.path.join(FONTS, dst))
    print(f'{dst}: {len(text)} 字, {size / 1024:.1f} KB')
    print('  ' + text)


def main():
    build('MaShanZheng-Regular.ttf', 'MaShanZheng-sub.woff2', cjk(kaishu_text()))
    build('ZhiMangXing-Regular.ttf', 'ZhiMangXing-sub.woff2', cjk(xingshu_text()))


if __name__ == '__main__':
    main()
