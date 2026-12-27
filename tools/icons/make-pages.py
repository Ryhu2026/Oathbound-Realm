"""Draws the sidebar icons of the pages that are not skills (D61): Settings, Goals, Statistics, Equipment and Adventure.
Run: python3 tools/icons/make-pages.py   Same flat style as the other icons."""
from PIL import Image, ImageDraw
import math
S = 1024
OUT = 'src/assets/icons/'
def canvas():
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); return im, ImageDraw.Draw(im)
def save(im, name): im.resize((256, 256), Image.LANCZOS).save(OUT + name + '.png')
def rgba(c): return tuple(c[:3]) + (255,)
def lighter(c, k=0.35): return tuple(int(v + (255 - v) * k) for v in c[:3]) + (255,)
def darker(c, k=0.3): return tuple(int(v * (1 - k)) for v in c[:3]) + (255,)
def shade(im, x0=540, strength=0.22):
    mask = Image.new('L', (S, S), 0); ImageDraw.Draw(mask).rectangle([x0, 0, S, S], fill=255)
    m = Image.composite(mask, Image.new('L', (S, S), 0), im.split()[3])
    sh = Image.new('RGBA', (S, S), (0, 0, 0, int(255 * strength))); out = Image.new('RGBA', (S, S), (0, 0, 0, 0)); out.paste(sh, (0, 0), m)
    return Image.alpha_composite(im, out)
def spot(im, x, y, r, col=(255, 255, 255, 120)):
    l = Image.new('RGBA', (S, S), (0, 0, 0, 0)); ImageDraw.Draw(l).ellipse([x - r, y - r, x + r, y + r], fill=col); return Image.alpha_composite(im, l)
METAL = (150, 156, 168); BLADE = (206, 214, 228); WOOD = (160, 110, 60)

# settings: two interlocking cogs (teeth of one sit in the gaps of the other)
def cog(d, cx, cy, r, teeth, col, hole, phase=0.0):
    for k in range(teeth):
        a = phase + k * 2 * math.pi / teeth; w = math.pi / teeth * 0.52
        pts = [(cx + (r - 20) * math.cos(a - w), cy + (r - 20) * math.sin(a - w)), (cx + (r + 70) * math.cos(a - w * .7), cy + (r + 70) * math.sin(a - w * .7)),
               (cx + (r + 70) * math.cos(a + w * .7), cy + (r + 70) * math.sin(a + w * .7)), (cx + (r - 20) * math.cos(a + w), cy + (r - 20) * math.sin(a + w))]
        d.polygon(pts, fill=rgba(col))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=rgba(col)); d.ellipse([cx - hole, cy - hole, cx + hole, cy + hole], fill=(0, 0, 0, 0))
im, d = canvas()
# the big cog has 10 teeth and the small one 8; the small is turned half a tooth so teeth meet gaps on the line between the centres
TH = math.atan2(310, 360)   # direction from the big cog to the small one
cog(d, 400, 430, 250, 10, METAL, 90, TH + math.pi / 10)   # a gap of the big cog faces the small one
cog(d, 760, 740, 160, 8, (112, 120, 134), 60, TH + math.pi)   # a tooth of the small cog faces the big one
save(spot(shade(im), 280, 300, 56), 'page_settings')

# goals: a black and white checkered flag on a pole
im, d = canvas()
d.rectangle([160, 80, 220, 980], fill=rgba((110, 78, 50))); d.ellipse([140, 40, 240, 130], fill=rgba((232, 190, 70)))
cols, rows, x0, y0, cw, ch = 6, 4, 220, 140, 120, 110
for r in range(rows):
    for c in range(cols):
        wave = int(26 * math.sin(c * 0.9)); col = (30, 30, 34) if (r + c) % 2 == 0 else (246, 246, 246)
        d.rectangle([x0 + c * cw, y0 + r * ch + wave, x0 + (c + 1) * cw, y0 + (r + 1) * ch + wave], fill=rgba(col))
save(spot(shade(im, 700, .12), 300, 220, 40, (255, 255, 255, 90)), 'page_goals')

# statistics: three bars, blue, green and red, on a baseline
im, d = canvas()
d.rectangle([110, 880, 914, 920], fill=rgba((90, 90, 100)))
for x, h, col in ((170, 380, (66, 120, 220)), (400, 600, (70, 170, 90)), (630, 800, (218, 70, 66))):
    d.rounded_rectangle([x, 880 - h, x + 200, 890], 28, fill=rgba(col)); d.rectangle([x, 850, x + 200, 880], fill=rgba(col))
    d.rectangle([x + 100, 880 - h + 28, x + 200, 880], fill=rgba(darker(col, .2)))
save(im, 'page_stats')

# equipment: a sword laid over a shield, point down
im, d = canvas()
SH = (74, 110, 190)
d.polygon([(130, 150), (894, 150), (894, 520), (512, 980), (130, 520)], fill=rgba(darker(SH, .1)))
d.polygon([(190, 205), (834, 205), (834, 500), (512, 900), (190, 500)], fill=rgba(SH))
d.polygon([(512, 205), (834, 205), (834, 500), (512, 900)], fill=rgba(darker(SH, .22)))
d.line([512, 205, 512, 900], fill=rgba(lighter(SH, .3)), width=20); d.line([190, 440, 834, 440], fill=rgba(lighter(SH, .3)), width=20)
d.polygon([(512, 20), (576, 120), (576, 640), (448, 640), (448, 120)], fill=rgba(BLADE)); d.polygon([(512, 20), (576, 120), (576, 640), (512, 640)], fill=rgba(darker(BLADE, .18)))
d.rounded_rectangle([340, 640, 684, 720], 30, fill=rgba((196, 150, 60))); d.rounded_rectangle([482, 720, 542, 880], 20, fill=rgba(WOOD)); d.ellipse([462, 860, 562, 960], fill=rgba((196, 150, 60)))
save(spot(im, 380, 330, 50), 'page_equipment')

# adventure: two crossed swords
im, d = canvas()
for sgn in (1, -1):
    x0, x1 = (140, 800) if sgn > 0 else (884, 224)
    ang = math.atan2(820 - 140, x1 - x0); ux, uy = math.cos(ang), math.sin(ang); nx, ny = -uy, ux
    tip = (x1 + ux * 140, 140 - uy * 0 + 0)
def sword(d, x_tip, y_tip, x_hilt, y_hilt, blade=BLADE):
    ang = math.atan2(y_tip - y_hilt, x_tip - x_hilt); ux, uy = math.cos(ang), math.sin(ang); nx, ny = -uy, ux
    gx, gy = x_hilt + ux * 120, y_hilt + uy * 120
    d.polygon([(gx + nx * 46, gy + ny * 46), (x_tip, y_tip), (gx - nx * 46, gy - ny * 46)], fill=rgba(blade))
    d.polygon([(gx, gy), (x_tip, y_tip), (gx - nx * 46, gy - ny * 46)], fill=rgba(darker(blade, .18)))
    d.line([gx + nx * 120, gy + ny * 120, gx - nx * 120, gy - ny * 120], fill=rgba((196, 150, 60)), width=44)
    d.line([gx, gy, x_hilt, y_hilt], fill=rgba(WOOD), width=44); d.ellipse([x_hilt - 38, y_hilt - 38, x_hilt + 38, y_hilt + 38], fill=rgba((196, 150, 60)))
sword(d, 900, 100, 140, 900); sword(d, 124, 100, 884, 900)
save(spot(shade(im), 330, 300, 46), 'page_adventure')
print('done')
