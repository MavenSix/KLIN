import sys, os, glob
from PIL import Image
q = int(sys.argv[1]); src = '/mnt/user-data/uploads/kiln-blender/frames'; dst = '/home/claude/exp/site2/frames'
tot = 0; n = 0
for p in sorted(glob.glob(src + '/f*.png')):
    name = os.path.basename(p)[:-4]; out = f'{dst}/{name}.webp'
    if os.path.exists(out) and os.path.getmtime(out) > os.path.getmtime(p) and '--force' not in sys.argv: tot += os.path.getsize(out); n += 1; continue
    im = Image.open(p).convert('RGB'); im.save(out, 'WEBP', quality=q, method=6)
    tot += os.path.getsize(out); n += 1
print(n, 'files', round(tot/1e6, 2), 'MB', round(tot/max(n,1)/1e3), 'KB avg')
