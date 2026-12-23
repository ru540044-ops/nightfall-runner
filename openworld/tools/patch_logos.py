# 服に描かれたロゴを、同じ服の布の模様で消す（make_people.mjs の後に 1 回だけ流す）
import sys
from PIL import Image, ImageDraw, ImageFilter
D = sys.argv[1]
# 名前: (消す範囲, 布を写してくる場所の左上)
JOBS = {'tee': ((376, 78, 518, 246), (64, 78)), 'casual': ((534, 108, 690, 312), (126, 108))}
for k, (box, src) in JOBS.items():
    p = f'{D}/{k}.webp'; im = Image.open(p).convert('RGBA'); w, h = box[2] - box[0], box[3] - box[1]
    m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).ellipse((5, 5, w - 5, h - 5), fill=255); m = m.filter(ImageFilter.GaussianBlur(3))
    im.paste(im.crop((src[0], src[1], src[0] + w, src[1] + h)), box[:2], m); im.save(p, 'WEBP', quality=88, method=6); print(k, box)
