"""Draws the flat icons for combat skills, the Bank and the Shop (D30). Run: python3 tools/icons/make-icons.py
Style matches the other icons: soft flat fills, one lighter highlight, one darker shade, no outlines."""
import colorsys, math
from PIL import Image, ImageDraw, ImageFilter
S = 1024
OUT = 'src/assets/icons/'

def canvas(): 
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); return im, ImageDraw.Draw(im)
def save(im, name): im.resize((256, 256), Image.LANCZOS).save(OUT + name + '.png')
def shade(im, mask_im, col):
    """Paint col only where mask (L image) is set and the icon already has alpha."""
    layer = Image.new('RGBA', (S, S), col); out = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    out.paste(layer, (0, 0), mask_im); alpha = im.split()[3]
    out.putalpha(Image.composite(out.split()[3], Image.new('L', (S, S), 0), alpha))
    return Image.alpha_composite(im, out)
def half(poly_fn):
    m = Image.new('L', (S, S), 0); poly_fn(ImageDraw.Draw(m)); return m

# ---- heart
im, d = canvas()
R = (214, 52, 62, 255)
d.ellipse([110, 150, 530, 570], fill=R); d.ellipse([494, 150, 914, 570], fill=R)
d.polygon([(122, 440), (902, 440), (512, 920)], fill=R)
d.polygon([(150, 470), (874, 470), (512, 900)], fill=R)
im = shade(im, half(lambda m: m.polygon([(512, 120), (1000, 120), (1000, 1000), (512, 1000)], fill=(255,))), (160, 28, 48, 150))
hl = Image.new('RGBA', (S, S), (0, 0, 0, 0)); ImageDraw.Draw(hl).ellipse([190, 230, 330, 370], fill=(255, 190, 190, 210))
im = Image.alpha_composite(im, hl); save(im, 'heart')

# ---- flexing arm: one smooth skin-tone silhouette (a closed spline through hand-placed points) with two crease lines
OUTLINE = [(155,45),(170,22),(200,12),(225,25),(240,55),(246,88),(266,118),(280,160),(285,215),(280,250),(250,262),(205,268),(150,262),(95,250),(65,225),(58,190),(70,160),(100,148),(130,152),(160,165),(190,150),(205,110),(205,88),(185,82),(160,62)]
def fit(pt, sc=3.5, ox=-40, oy=40): return (pt[0] * sc + ox, pt[1] * sc + oy)
def spline(pts, n=14):
    out = []; N = len(pts)
    for i in range(N):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[(i + 1) % N], pts[(i + 2) % N]
        for k in range(n):
            t = k / n
            out.append(tuple(0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t ** 3) for j in (0, 1)))
    return out
im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
SKIN = (253, 187, 146, 255); LINE = (222, 112, 88, 255)
d.polygon(spline([fit(q) for q in OUTLINE]), fill=SKIN)
def stroke(pts, w=24):
    d.line(pts, fill=LINE, width=w, joint='curve')
    for q in (pts[0], pts[-1]): d.ellipse([q[0]-w//2, q[1]-w//2, q[0]+w//2, q[1]+w//2], fill=LINE)
stroke(spline([fit(q) for q in [(125,188),(150,178),(180,180),(208,198)]], 10)[:-10] if False else [fit((125 + t * 8.4, 190 - 16 * math.sin(t / 10 * math.pi) - 0.4 * t)) for t in range(0, 11)])   # bicep crease
stroke([fit((262 - 4 * math.sin(t / 10 * math.pi), 150 + t * 8)) for t in range(0, 11)])           # forearm crease
for k in (0, 1):  # finger lines on the fist
    stroke([fit((178 + k * 16 + 3 * math.sin(t / 4 * math.pi), 38 + k * 6 + t * 5)) for t in range(0, 5)], 16)
save(im, 'arm')

# ---- white shield
im, d = canvas()
rim = (176, 184, 198, 255); face = (248, 248, 250, 255)
def shield(inset, col):
    pts = [(512, 80 + inset), (900 - inset, 190 + inset), (880 - inset, 560), (512, 940 - inset), (144 + inset, 560), (124 + inset, 190 + inset)]
    d.polygon(pts, fill=col)
shield(0, rim); shield(60, face)
im = shade(im, half(lambda m: m.polygon([(512, 60), (1000, 60), (1000, 1000), (512, 1000)], fill=(255,))), (200, 206, 220, 150))
d = ImageDraw.Draw(im); d.rectangle([488, 250, 536, 780], fill=(176, 184, 198, 255)); d.rectangle([300, 400, 724, 448], fill=(176, 184, 198, 255))
save(im, 'shield')

# ---- silver sword: the bronze sword with its orange turned to silver (a colour change only)
sw = Image.open(OUT + 'sword.png').convert('RGBA'); px = sw.load()
for y in range(sw.height):
    for x in range(sw.width):
        r, g, b, a = px[x, y]
        if a == 0: continue
        h, s, v = colorsys.rgb_to_hsv(r/255, g/255, b/255)
        if s > 0.45 and v > 0.62 and 0.04 < h < 0.13:          # the orange metal
            g2 = 0.50 + (v - 0.62) * 1.6
            px[x, y] = (int(g2*225), int(g2*232), int(g2*245), a)
sw.save(OUT + 'sword_silver.png')

# ---- chest (brown with gold)
im, d = canvas()
W1 = (140, 84, 40, 255); W2 = (108, 62, 28, 255); G = (240, 190, 60, 255); G2 = (196, 142, 30, 255)
d.rounded_rectangle([110, 520, 914, 900], 40, fill=W1)                       # body
d.pieslice([110, 190, 914, 850], 180, 360, fill=W2)                          # lid (half-round)
d.rectangle([110, 520, 914, 560], fill=G2)                                     # seam band
for x in (190, 790): d.rectangle([x-30, 300, x+30, 900], fill=G)               # gold straps
d.rounded_rectangle([430, 470, 594, 650], 24, fill=G); d.ellipse([484, 520, 540, 576], fill=W2); d.rectangle([502, 560, 522, 620], fill=W2)
im = shade(im, half(lambda m: m.polygon([(512, 150), (1000, 150), (1000, 1000), (512, 1000)], fill=(255,))), (60, 30, 10, 70))
hl = Image.new('RGBA', (S, S), (0, 0, 0, 0)); ImageDraw.Draw(hl).rounded_rectangle([180, 600, 420, 640], 18, fill=(255, 215, 160, 120))
im = Image.alpha_composite(im, hl); save(im, 'chest')

# ---- coin
im, d = canvas()
d.ellipse([100, 100, 924, 924], fill=G2); d.ellipse([140, 140, 884, 884], fill=G); d.ellipse([230, 230, 794, 794], fill=G2); d.ellipse([260, 260, 764, 764], fill=(246, 204, 84, 255))
d.polygon([(512, 330), (690, 512), (512, 694), (334, 512)], fill=G2)
im = shade(im, half(lambda m: m.polygon([(512, 60), (1000, 60), (1000, 1000), (512, 1000)], fill=(255,))), (170, 120, 20, 90))
hl = Image.new('RGBA', (S, S), (0, 0, 0, 0)); ImageDraw.Draw(hl).ellipse([200, 190, 300, 250], fill=(255, 245, 200, 200))
im = Image.alpha_composite(im, hl); save(im, 'coin')
print('icons written')
