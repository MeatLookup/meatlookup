# MeatLookup home v2 pictures: the owner's scene paintings -> static/img/home/.
#   card-<name>-320/-480.webp   4:3 polaroid crops for the "Start here" cards
#   arch-<name>-200/-300.webp   5:8 portrait crops for the arched paintings beside the three columns
# Crops keep painted text out where they can (the processing poster above row 300, the butcher chalkboard above
# row 340). Sources: the 1344x896 PNGs (~/Pictures/MeatLookup/scenes) or, for the kitchen and ribbon paintings,
# the repo's section heroes. Usage (repo root): python3 -I scripts/home-images.py <png-dir>
import sys, os
from PIL import Image
SRC = sys.argv[1]
OUT = 'static/img/home'
SEC = 'static/img/sections'
# name: (source, box x0 y0 x1 y1, kind)
CROPS = {
  'card-label': ('butcher.png', (280, 340, 1021, 896), 'card'),
  'card-book': ('farm.png', (360, 200, 1100, 755), 'card'),
  'card-recalls': (f'{SEC}/recalls-1344.webp', (0, 0, 707, 530), 'card'),
  'card-weekly': (f'{SEC}/changes-1344.webp', (500, 0, 1217, 538), 'card'),
  'arch-finder': ('processing.png', (640, 300, 1012, 896), 'arch'),
  'arch-recalls': (f'{SEC}/recalls-1344.webp', (60, 0, 391, 530), 'arch'),
  'arch-dir': (f'{SEC}/changes-1344.webp', (700, 0, 1036, 538), 'arch'),
}
SIZES = {'card': ((320, 240), (480, 360)), 'arch': ((200, 320), (300, 480))}
os.makedirs(OUT, exist_ok=True)
for name, (src, box, kind) in CROPS.items():
    path = src if src.startswith('static/') else os.path.join(SRC, src)
    im = Image.open(path).convert('RGB').crop(box)
    for w, h in SIZES[kind]:
        im.resize((w, h), Image.LANCZOS).save(os.path.join(OUT, f'{name}-{w}.webp'), 'WEBP', quality=76, method=6)
    print(name, im.size)
