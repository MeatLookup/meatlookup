# MeatLookup scene paintings: owner's 1344x896 PNGs -> static/img/scenes/<name>-<w>.webp
# (5:2 strips cropped around the subject, widths 480/960/1344, like the animal banners).
# Sources: farm.png, processing.png, butcher.png, family.png, port.png, porch.png, desk.png, ribbon.png, kitchen.png (kept outside the repo, e.g. ~/Pictures/MeatLookup/scenes).
# A name whose PNG is not in <src-dir> is skipped, so one new painting can be run from its own folder.
# Usage: python3 -I scene-images.py <src-dir> <out-dir>   (needs Pillow with WebP)
import sys, os
from PIL import Image
SRC, OUT = sys.argv[1], sys.argv[2]
# name: strip centre y in source px (896 tall)
SCENES = {'farm': 470, 'processing': 470, 'butcher': 560, 'family': 400, 'port': 450, 'porch': 470, 'desk': 600, 'ribbon': 339, 'kitchen': (406, 10)}
# A (centre y, side px) pair first trims side px off the left and right (kitchen: torn paper flecks on both edges).
os.makedirs(OUT, exist_ok=True)
for name, cy in SCENES.items():
    if not os.path.exists(os.path.join(SRC, name + '.png')):
        print('skip', name, '(no source here)'); continue
    cy, side = cy if isinstance(cy, tuple) else (cy, 0)
    im = Image.open(os.path.join(SRC, name + '.png')).convert('RGB')
    W, H = im.size
    im = im.crop((side, 0, W - side, H))
    W, H = im.size
    h = round(W / 2.5)
    y0 = min(max(cy - h // 2, 0), H - h)
    st = im.crop((0, y0, W, y0 + h))
    for w in (480, 960, 1344):
        st.resize((w, round(h * w / W)), Image.LANCZOS).save(os.path.join(OUT, f'{name}-{w}.webp'), 'WEBP', quality=72, method=6)
