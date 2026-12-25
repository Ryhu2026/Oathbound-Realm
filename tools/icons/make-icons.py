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

# ---- flexing arm (skin tone): upper arm, forearm, biceps bump, fist
im, d = canvas()
K = (236, 170, 110, 255); K2 = (200, 120, 70, 255)
def limb(a, b, w, col):
    d.line([a, b], fill=col, width=w); 
    for p in (a, b): d.ellipse([p[0]-w//2, p[1]-w//2, p[0]+w//2, p[1]+w//2], fill=col)
limb((150, 790), (560, 800), 190, K)        # upper arm, shoulder side to elbow
limb((560, 800), (700, 330), 180, K)        # forearm rising
d.ellipse([210, 420, 640, 760], fill=K)     # big biceps bulge on top of the upper arm
d.ellipse([560, 110, 880, 430], fill=K)     # fist
d.rounded_rectangle([600, 200, 840, 250], 25, fill=K2)  # finger lines
d.rounded_rectangle([600, 290, 840, 340], 25, fill=K2)
sh = Image.new('RGBA', (S, S), (0, 0, 0, 0)); ImageDraw.Draw(sh).polygon([(60, 860), (900, 860), (900, 800), (60, 800)], fill=(150, 80, 40, 120))
im = shade(im, half(lambda m: m.polygon([(60, 810), (900, 810), (900, 1000), (60, 1000)], fill=(255,))), (180, 100, 55, 255))
hl = Image.new('RGBA', (S, S), (0, 0, 0, 0)); ImageDraw.Draw(hl).ellipse([300, 500, 440, 610], fill=(255, 225, 190, 200))
im = Image.alpha_composite(im, hl); save(im, 'arm')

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
