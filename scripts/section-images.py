# MeatLookup section pictures: owner's scene paintings (1344x896 PNGs) -> static/img/sections/.
#   <name>-800.webp, <name>-1344.webp  section page hero (full bleed, object-fit cover), never upscaled
#   <name>-thumb.webp                  96x96 square for the 48px home browse-row thumbnail
# Crops leave out painted text: the ribbon sign (rows 612 to 685), the kitchen clipboard (from row 683) and torn
# paper flecks (10 px each side), the processing poster (rows up to 360) and box label (rows 660 to 705).
# Usage (from the repo root): python3 -I scripts/section-images.py <out-dir> <src-dir> [<src-dir> ...]
#   (each PNG is looked up in the src dirs; a .webp source is a repo path)
import sys, os
from PIL import Image
OUT, SRCS = sys.argv[1], sys.argv[2:]
# name: (source painting, hero box x0 y0 x1 y1, thumb square x0 y0 side)
SECTIONS = {
  'recalls': ('kitchen', (10, 141, 1334, 671), (250, 141, 530)),
  'changes': ('ribbon', (0, 70, 1344, 608), (540, 208, 400)),
  'cell-cultured': ('processing', (0, 365, 1344, 655), (500, 365, 290)),
  'help': ('porch', (0, 201, 1344, 739), (400, 200, 540)),
  'methodology': ('desk', (0, 331, 1344, 869), (480, 496, 400)),
  'states': ('static/img/hero-field-1600.webp', None, (250, 190, 240)),  # thumb only: the barn of the home field painting
}
def find(name):
    for d in SRCS:
        f = os.path.join(d, name + '.png')
        if os.path.exists(f): return f
    raise SystemExit(f'{name}.png not found in {SRCS}')
os.makedirs(OUT, exist_ok=True)
for name, (src, box, (tx, ty, ts)) in SECTIONS.items():
    im = Image.open(src if src.endswith('.webp') else find(src)).convert('RGB')
    im.crop((tx, ty, tx + ts, ty + ts)).resize((96, 96), Image.LANCZOS).save(os.path.join(OUT, f'{name}-thumb.webp'), 'WEBP', quality=80, method=6)
    if not box: continue
    hero = im.crop(box)
    W, H = hero.size
    for w, tag in ((800, '800'), (min(W, 1344), '1344')):
        hero.resize((w, round(H * w / W)), Image.LANCZOS).save(os.path.join(OUT, f'{name}-{tag}.webp'), 'WEBP', quality=72, method=6)
    print(name, hero.size)
