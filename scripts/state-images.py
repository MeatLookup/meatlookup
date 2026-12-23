# MeatLookup per-state banners: owner's state watercolours (PNG, 1344x896) -> static/img/states/.
#   <slug>-<w>.webp   3:1 strip (shown 3:1 on phones, 4:1 from 900px by object-fit cover), widths 800/1280 (no upscaling)
# Every source first loses EDGE px on each side (thin white paper borders), then the strip is cut around its centre y,
# chosen so painted words and signatures in the bottom of the painting stay out of every size.
# Usage: python3 -I state-images.py <src-dir> <out-dir>   (needs Pillow with WebP). Not used: alaska-cabin.png, alaska-old.png, florida-old.png, massachusetts-spare.png (spares).
import sys, os
from PIL import Image
SRC, OUT = sys.argv[1], sys.argv[2]
Q = 74
EDGE = 16
# slug: strip centre y in source px (of 1344x896). Lowest painted text/signature is at about y 820
# (Kansas name, Hawaii, Illinois, Maine, Maryland, Massachusetts signatures: all below y 820).
STATES = {
  'alabama': 480, 'alaska': 560, 'arizona': 540, 'arkansas': 500, 'california': 450,
  'colorado': 475, 'connecticut': 420, 'delaware': 500, 'florida': 560, 'georgia': 460,
  'hawaii': 500, 'idaho': 560, 'illinois': 500, 'indiana': 520, 'iowa': 500,
  'kansas': 520, 'kentucky': 510, 'louisiana': 450, 'maine': 455, 'maryland': 450,
  'massachusetts': 495, 'michigan': 520, 'minnesota': 500, 'mississippi': 530, 'missouri': 560,
  'montana': 540, 'nebraska': 490, 'nevada': 550, 'new-hampshire': 470, 'new-jersey': 450,
  'new-mexico': 500, 'new-york': 500, 'north-carolina': 520, 'ohio': 580,
  'oklahoma': 455, 'oregon': 540, 'pennsylvania': 510, 'rhode-island': 560, 'south-carolina': 490,
  'south-dakota': 540, 'tennessee': 490, 'texas': 420, 'utah': (500, 8), 'vermont': 450, 'virginia': 480,
  'washington': 530, 'west-virginia': 520, 'wisconsin': 430, 'wyoming': 470,
}
# A (centre y, side px) pair also trims side px more from the left and right, so the strip is shorter. Held back:
# 'north-dakota': (880, 40) would start the strip at row 469, below the faint ghost letters in its clouds (rows about
# 420 to 463), but a pale signature-like scribble sits in the sunflowers (x about 240 to 280, y about 740 to 765) that
# no strip keeping the house can avoid, so North Dakota keeps the farm banner until the owner decides.
os.makedirs(OUT, exist_ok=True)
for slug, cy in STATES.items():
    cy, side = cy if isinstance(cy, tuple) else (cy, 0)
    im = Image.open(os.path.join(SRC, slug + '.png')).convert('RGB')
    W, H = im.size
    im = im.crop((EDGE + side, EDGE, W - EDGE - side, H - EDGE))
    W, H = im.size
    h = round(W / 3)
    y0 = min(max(cy - EDGE - h // 2, 0), H - h)
    st = im.crop((0, y0, W, y0 + h))
    for w in (800, 1280):
        st.resize((w, round(h * w / W)), Image.LANCZOS).save(os.path.join(OUT, f'{slug}-{w}.webp'), 'WEBP', quality=Q, method=6)
    print(slug, 'source rows', y0 + EDGE, 'to', y0 + EDGE + h)
