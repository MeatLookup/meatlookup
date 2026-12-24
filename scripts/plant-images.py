# MeatLookup "plant" paintings (owner, 2026-12-23): one per animal plus mixed and processing only.
# Owner's 1344x896 PNGs (kept outside the repo in ~/Pictures/MeatLookup/plants/<kind>.png) -> static/img/plants/
#   <kind>-800.webp, <kind>-1280.webp   3:1 strip (like the state paintings) cut around a centre y per painting, q74
# Only the paper edge or black bars a painting was delivered with are trimmed (TRIM: left, top, right, bottom px);
# nothing is retouched or recoloured. The page picks the visible band with object-position (art.mjs PLANT_ART).
# A kind whose PNG is not in <src-dir> is skipped. beef-2.png is the owner's second beef painting, unused.
# Usage: python3 -I plant-images.py <src-dir> <out-dir>   (needs Pillow with WebP)
import sys, os
from PIL import Image
SRC, OUT = sys.argv[1], sys.argv[2]
# kind: strip centre y in source px after the trim
PLANTS = {
  'beef': 620, 'pork': 470, 'chicken': 560, 'turkey': 580, 'lamb': 340, 'goat': 400,
  'bison': 420, 'duck': 480, 'rabbit': 385, 'mixed': 520, 'processing_only': 480,
}
TRIM = {'goat': (8, 28, 14, 36), 'bison': (18, 0, 0, 0), 'chicken': (0, 20, 0, 20), 'beef': (0, 0, 0, 2)}
os.makedirs(OUT, exist_ok=True)
for kind, cy in PLANTS.items():
    p = os.path.join(SRC, kind + '.png')
    if not os.path.exists(p):
        print('skip', kind, '(no source here)'); continue
    im = Image.open(p).convert('RGB')
    l, t, r, b = TRIM.get(kind, (0, 0, 0, 0))
    W, H = im.size
    im = im.crop((l, t, W - r, H - b))
    W, H = im.size
    h = round(W / 3)
    y0 = min(max(cy - h // 2, 0), H - h)
    st = im.crop((0, y0, W, y0 + h))
    name = kind.replace('_', '-')
    for w in (800, 1280):
        out = os.path.join(OUT, f'{name}-{w}.webp')
        st.resize((w, round(h * w / W)), Image.LANCZOS).save(out, 'WEBP', quality=74, method=6)
        print(out, os.path.getsize(out))
