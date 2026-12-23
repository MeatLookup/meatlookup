# Animal page textures: tiling SVGs into static/img/tex/, each colour lightened until --text2 and --accent keep 4.5:1.
# Usage: python3 -I scripts/textures.py static/img/tex
import sys, math, random
OUT = sys.argv[1]
def lum(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    c = [x/12.92 if x <= 0.03928 else ((x+0.055)/1.055)**2.4 for x in c]
    return 0.2126*c[0] + 0.7152*c[1] + 0.0722*c[2]
def cr(a, b):
    la, lb = sorted([lum(a), lum(b)], reverse=True); return (la+0.05)/(lb+0.05)
TEXT2, ACCENT = '#636366', '#b5452b'
MIN = 0.835
def lighten(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) for i in (0, 2, 4)]
    t = 0
    while lum('#%02x%02x%02x' % tuple(round(x + (255 - x) * t) for x in c)) < MIN: t += 0.01
    return '#%02x%02x%02x' % tuple(round(x + (255 - x) * t) for x in c)
def svg(w, h, body, bg='#f7f6f4'):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><rect width="{w}" height="{h}" fill="{bg}"/>{body}</svg>'
R = random.Random(7)
T = {}
# beef: soft cow-hide patches
c = '#e7e3e0'
T['beef'] = (svg(220, 220, f'<g fill="{c}"><path d="M20 30c18-14 52-8 58 10s-6 34-26 36-44-8-42-24 0-12 10-22z"/><path d="M130 10c22-6 46 6 48 24s-18 28-36 24-28-14-26-28 4-16 14-20z"/><path d="M150 120c24-10 58 4 60 28s-24 40-48 36-36-20-30-38 6-20 18-26z"/><path d="M40 150c16-8 40 0 42 16s-12 26-28 24-28-10-26-22 4-14 12-18z"/><path d="M-10 200c10-6 26 0 26 12s-10 16-20 14z"/><path d="M210 200c10-6 26 0 26 12s-10 16-20 14z"/></g>'), [c])
# pork: pink wash with bristle flecks
bg = '#f6eff1'; c = '#e6cfd6'
fl = ''.join(f'<path d="M{x} {y}l{d} -7"/>' for x, y, d in [(R.randint(4, 116), R.randint(8, 116), R.choice([2, 3, -2, -3])) for _ in range(34)])
T['pork'] = (svg(120, 120, f'<g stroke="{c}" stroke-width="2" stroke-linecap="round">{fl}</g>', bg), [c, bg])
# lamb: wool curls
c = '#e2e1dc'
cur = ''.join(f'<path d="M{x} {y}a6 6 0 1 1 6 6a3 3 0 1 1 -3 -3"/>' for x in range(10, 140, 26) for y in range(10 + (x // 26 % 2) * 13, 140, 26))
T['lamb'] = (svg(130, 130, f'<g fill="none" stroke="{c}" stroke-width="2" stroke-linecap="round">{cur}</g>'), [c])
# goat: fine hair strokes
c = '#e2dfd9'
hs = ''.join(f'<path d="M{x} {y}q4 10 1 22"/>' for x, y in [(R.randint(0, 110), R.randint(-10, 100)) for _ in range(40)])
T['goat'] = (svg(110, 110, f'<g fill="none" stroke="{c}" stroke-width="1.6" stroke-linecap="round">{hs}</g>'), [c])
# bison: shaggy dark fur strokes (still light)
c = '#dfdbd5'
hs = ''.join(f'<path d="M{x} {y}c3 6 -2 10 2 16"/>' for x, y in [(R.randint(0, 120), R.randint(-6, 116)) for _ in range(46)])
T['bison'] = (svg(120, 120, f'<g fill="none" stroke="{c}" stroke-width="2.2" stroke-linecap="round">{hs}</g>'), [c])
# chicken: feather scallops
c = '#ebe2cf'
sc = ''.join(f'<path d="M{x} {y}a12 12 0 0 0 24 0"/>' for y in range(12, 60, 12) for x in range(-12 + (y // 12 % 2) * 12, 60, 24))
T['chicken'] = (svg(48, 48, f'<g fill="none" stroke="{c}" stroke-width="1.4">{sc}</g>'), [c])
# turkey: barred feather fans
c = '#e8ddd2'
def fan(cx, cy):
    s = ''
    for a in range(-80, 81, 20):
        r = math.radians(a - 90); s += f'<path d="M{cx} {cy}L{cx + 40*math.cos(r):.1f} {cy + 40*math.sin(r):.1f}"/>'
    for rr in (16, 26, 36):
        s += f'<path d="M{cx - rr*0.98:.1f} {cy - rr*0.17:.1f}A{rr} {rr} 0 0 1 {cx + rr*0.98:.1f} {cy - rr*0.17:.1f}"/>'
    return s
T['turkey'] = (svg(140, 120, f'<g fill="none" stroke="{c}" stroke-width="1.3">{fan(35, 55)}{fan(105, 115)}{fan(105, -5)}</g>'), [c])
# duck & goose: water ripples
c = '#dde6ec'
rp = ''.join(f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{r*0.35:.1f}"/>' for x, y in [(40, 40), (120, 110)] for r in (8, 18, 30))
T['duck'] = (svg(160, 150, f'<g fill="none" stroke="{c}" stroke-width="1.3">{rp}</g>'), [c])
for k, (s, cols) in T.items():
    for x in set(cols):
        s = s.replace(x, lighten(x)); cols = [lighten(y) for y in cols]
    open(f'{OUT}/{k}.svg', 'w').write(s)
    worst = min(min(cr(TEXT2, x), cr(ACCENT, x)) for x in cols + ['#f7f6f4'])
    print(k, len(s), 'B', 'worst', round(worst, 2), [round(lum(x), 3) for x in cols])
