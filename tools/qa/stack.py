"""stack.py out.png label1=img1 label2=img2 ... : side by side at equal height, labelled."""
import sys
from PIL import Image, ImageDraw, ImageFont
out = sys.argv[1]
items = [a.split('=', 1) for a in sys.argv[2:]]
H = 760
ims = []
for label, path in items:
    im = Image.open(path)
    if im.mode == 'RGBA':
        bg = Image.new('RGB', im.size, (255, 255, 255)); bg.paste(im, mask=im.split()[3]); im = bg
    im = im.convert('RGB')
    w = round(im.width * H / im.height)
    ims.append((label, im.resize((w, H), Image.LANCZOS)))
W = sum(i.width for _, i in ims) + 8 * (len(ims) - 1)
sheet = Image.new('RGB', (W, H + 34), (24, 24, 24))
d = ImageDraw.Draw(sheet)
try:
    f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf', 18)
except Exception:
    f = ImageFont.load_default()
x = 0
for label, im in ims:
    sheet.paste(im, (x, 34)); d.text((x + 8, 8), label, fill=(240, 240, 240), font=f); x += im.width + 8
sheet.save(out)
print(out, sheet.size)
