# MeatLookup paintings and farm land banner: owner's PNGs -> static/img/animals/.
#   <name>-<w>.webp     animal banner, a 5:2 strip cropped on the animals, widths 480/960/1344
#   <name>-thumb.webp   96x96 square crop on the animals (every painting)
#   <name>-card.webp    320x240 (4:3) crop on the animals for the home animal cards (every painting)
#   <name>-card-128.webp  the same crop at 128x96, the 1x/2x source of the 48px animal row tiles
#   farmland-<w>.webp   4:1 landscape strip, widths 800/1600
#   pasture-<w>.webp    2:1 strip of the portrait pasture (sky and grass), widths 480/800
#   ../hero-field-<w>.webp  home hero and the state-page fallback, the whole 1680x720 field watercolour, widths 800/1200/1600
# Usage: python3 -I animal-images.py <src-dir> <out-dir> [name ...]   (needs Pillow with WebP)
#   With names (e.g. rabbits) only those paintings are made, and the landscapes are skipped.
import sys, os
from PIL import Image
SRC, OUT = sys.argv[1], sys.argv[2]
Q = 72
# name: (banner centre y or None, thumb centre x, thumb centre y, thumb side), source px of 1344x896
ART = {
  'cattle': (380, 672, 448, 896), 'pigs': (500, 640, 520, 820), 'sheep': (600, 650, 770, 400),
  'goats': (470, 650, 470, 600), 'bison': (540, 660, 580, 440), 'chickens': (470, 640, 450, 620),
  'turkeys': (460, 700, 470, 700), 'geese': (430, 660, 430, 560),
  'hen-eggs': (None, 660, 470, 820), 'catfish': (None, 700, 480, 700),
  'rabbits': (450, 680, 450, 720),
}
# Output name -> source PNG name, where the owner's file is named differently.
SRC_NAME = {'rabbits': 'rabbit'}
ONLY = sys.argv[3:]
def strip(im, ratio, cy):
    W, H = im.size
    h = round(W / ratio)
    y0 = min(max(cy - h // 2, 0), H - h)
    return im.crop((0, y0, W, y0 + h))
def save(im, w, path, q=Q):
    im.resize((w, round(im.size[1] * w / im.size[0])), Image.LANCZOS).save(path, 'WEBP', quality=q, method=6)
os.makedirs(OUT, exist_ok=True)
for name, (by, cx, cy, s) in ART.items():
    if ONLY and name not in ONLY:
        continue
    im = Image.open(os.path.join(SRC, SRC_NAME.get(name, name) + '.png')).convert('RGB')
    W, H = im.size
    if by is not None:
        st = strip(im, 2.5, by)
        for w in (480, 960, 1344):
            save(st, w, os.path.join(OUT, f'{name}-{w}.webp'))
    x0 = min(max(cx - s // 2, 0), W - s); y0 = min(max(cy - s // 2, 0), H - s)
    save(im.crop((x0, y0, x0 + s, y0 + s)), 96, os.path.join(OUT, f'{name}-thumb.webp'), 80)
    ch = s; cw = min(W, round(ch * 4 / 3)); ch = round(cw * 3 / 4)
    x0 = min(max(cx - cw // 2, 0), W - cw); y0 = min(max(cy - ch // 2, 0), H - ch)
    card = im.crop((x0, y0, x0 + cw, y0 + ch))
    save(card, 320, os.path.join(OUT, f'{name}-card.webp'), 76)
    save(card, 128, os.path.join(OUT, f'{name}-card-128.webp'), 78)
if ONLY:
    sys.exit(0)
farm = Image.open(os.path.join(SRC, 'farmland.png')).convert('RGB')
st = strip(farm, 4, 560)
for w in (800, 1600):
    save(st, w, os.path.join(OUT, f'farmland-{w}.webp'), 74)
pas = Image.open(os.path.join(SRC, 'pasture.png')).convert('RGB')
st = strip(pas, 2, 800)
for w in (480, 800):
    save(st, w, os.path.join(OUT, f'pasture-{w}.webp'), 74)
field = Image.open(os.path.join(SRC, 'field.png')).convert('RGB')
for w in (800, 1200, 1600):
    save(field, w, os.path.join(os.path.dirname(os.path.abspath(OUT)), f'hero-field-{w}.webp'), 76)
