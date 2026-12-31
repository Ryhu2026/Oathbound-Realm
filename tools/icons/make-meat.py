"""Draws the three cooked meats added with the meat recipes (D109): cooked beef, cooked rat meat and cooked crab meat.
The raw ones keep the pictures they already had. Run: python3 tools/icons/make-meat.py
Same style as make-backlog.py: flat fills, a darker right half, one light spot, no outlines."""
from PIL import Image, ImageDraw
S = 1024
OUT = 'src/assets/icons/'

def canvas():
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); return im, ImageDraw.Draw(im)

def rgba(c): return tuple(c[:3]) + (255,)

def shade(im, x0=540, strength=0.22):
    px = im.load()
    for x in range(x0, S):
        k = 1 - strength * min(1, (x - x0) / (S - x0) * 1.6)
        for y in range(S):
            r, g, b, a = px[x, y]
            if a: px[x, y] = (int(r * k), int(g * k), int(b * k), a)
    return im

def spot(im, x, y, r, col=(255, 255, 255, 120)):
    glow = Image.new('RGBA', (S, S), (0, 0, 0, 0)); ImageDraw.Draw(glow).ellipse([x - r, y - r, x + r, y + r], fill=col)
    return Image.alpha_composite(im, glow)

def save(im, name): im.resize((256, 256), Image.LANCZOS).save(OUT + name + '.png')

SEAR = (96, 56, 36)

def sear_lines(d, pts, width=26):
    for x0, y0, x1, y1 in pts: d.line([x0, y0, x1, y1], fill=rgba(SEAR), width=width)

def cooked_beef(d):
    d.polygon([(150, 480), (320, 210), (690, 170), (900, 420), (840, 760), (520, 880), (220, 780)], fill=rgba((150, 82, 54)))
    d.polygon([(300, 460), (420, 300), (660, 280), (800, 440), (760, 680), (520, 760), (330, 660)], fill=rgba((186, 110, 72)))
    sear_lines(d, [(300, 620, 700, 420), (330, 700, 740, 500)])
    d.ellipse([120, 420, 260, 600], fill=rgba((236, 226, 206)))  # the fat edge

def cooked_rat_meat(d):
    d.line([200, 880, 520, 560], fill=rgba((238, 232, 212)), width=76)  # the bone, sticking out below the meat
    d.ellipse([130, 810, 290, 950], fill=rgba((238, 232, 212)))
    d.polygon([(330, 660), (420, 330), (700, 200), (890, 400), (830, 690), (540, 810)], fill=rgba((158, 92, 58)))
    d.polygon([(430, 610), (500, 400), (690, 310), (810, 440), (760, 630), (560, 710)], fill=rgba((196, 124, 78)))
    sear_lines(d, [(420, 600, 770, 420)], 20)

def cooked_crab_meat(d):
    d.polygon([(140, 700), (300, 300), (700, 260), (900, 560), (780, 800), (320, 860)], fill=rgba((246, 232, 206)))
    d.polygon([(300, 300), (700, 260), (900, 560), (780, 520), (600, 420), (360, 440)], fill=rgba((214, 96, 62)))
    sear_lines(d, [(260, 620, 700, 560), (300, 740, 720, 680)], 18)

for name, fn in (('cooked_beef', cooked_beef), ('cooked_rat_meat', cooked_rat_meat), ('cooked_crab_meat', cooked_crab_meat)):
    im, d = canvas(); fn(d); save(spot(shade(im), 330, 380, 56), name)
print('meat icons written')
