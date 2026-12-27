"""Draws the sidebar icons of the nine skills that had none (D60). Run: python3 tools/icons/make-skills.py
Same flat style as the other icons: flat fills, a darker right half, one light spot, no outlines."""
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
def glow(im, cx, cy, r, col):
    l = Image.new('RGBA', (S, S), (0, 0, 0, 0)); dl = ImageDraw.Draw(l)
    for k in range(10, 0, -1): dl.ellipse([cx - r * k / 10, cy - r * k / 10, cx + r * k / 10, cy + r * k / 10], fill=col[:3] + (int(24 + 8 * (10 - k)),))
    return Image.alpha_composite(l, im)
METAL = (150, 156, 168); WOOD = (160, 110, 60); GOLD = (232, 190, 70); GREEN = (96, 160, 80)

# fishing: a reel with a handle, a line and a hook
im, d = canvas()
d.ellipse([180, 200, 780, 800], fill=rgba(METAL)); d.ellipse([260, 280, 700, 720], fill=rgba(darker(METAL, .25)))
for k in range(6):
    a = math.radians(k * 60); d.line([480, 500, 480 + 200 * math.cos(a), 500 + 200 * math.sin(a)], fill=rgba(lighter(METAL, .3)), width=34)
d.ellipse([410, 430, 550, 570], fill=rgba(lighter(METAL, .4)))
d.line([700, 330, 900, 150], fill=rgba(WOOD), width=60); d.ellipse([850, 80, 980, 210], fill=rgba(darker(WOOD, .1)))
d.rectangle([420, 780, 540, 900], fill=rgba(darker(METAL, .2)))
d.line([480, 900, 480, 960], fill=rgba((236, 232, 220)), width=14); d.arc([430, 930, 540, 1010], 0, 220, fill=rgba(lighter(METAL, .4)), width=16)
save(spot(shade(im), 300, 330, 60), 'skill_fishing')

# cooking: a pot with two handles, a lid line, and steam
im, d = canvas(); P = (88, 92, 104)
for x in (400, 560, 720):
    d.arc([x - 70, 40, x + 70, 260], 100, 300, fill=(236, 236, 240, 200), width=30)
d.rounded_rectangle([140, 480, 884, 960], 200, fill=rgba(P)); d.rectangle([140, 480, 884, 700], fill=rgba(P))
d.ellipse([140, 400, 884, 580], fill=rgba(darker(P, .35))); d.ellipse([190, 425, 834, 555], fill=rgba((190, 110, 56)))
d.rounded_rectangle([40, 500, 170, 570], 30, fill=rgba(darker(P, .2))); d.rounded_rectangle([854, 500, 984, 570], 30, fill=rgba(darker(P, .2)))
save(spot(shade(im), 300, 650, 60), 'skill_cooking')

# thieving: a sack of gold
im, d = canvas(); SACK = (176, 140, 96)
d.ellipse([130, 330, 894, 990], fill=rgba(SACK)); d.polygon([(380, 380), (644, 380), (720, 170), (304, 170)], fill=rgba(darker(SACK, .1)))
d.ellipse([290, 110, 734, 250], fill=rgba(darker(SACK, .25))); d.rounded_rectangle([340, 340, 684, 420], 36, fill=rgba((150, 60, 56)))
d.ellipse([440, 60, 590, 150], fill=rgba(GOLD)); d.ellipse([340, 80, 450, 160], fill=rgba(lighter(GOLD, .2)))
d.ellipse([400, 600, 620, 820], fill=rgba(GOLD)); d.ellipse([450, 650, 570, 770], fill=rgba(darker(GOLD, .12)))
d.rectangle([498, 690, 526, 740], fill=rgba(GOLD)); d.rectangle([478, 706, 546, 726], fill=rgba(GOLD))
save(spot(shade(im), 290, 520, 64), 'skill_thieving')

# archaeology: a brush with a wooden handle, a metal ferrule and pale bristles
im, d = canvas()
d.line([860, 140, 380, 620], fill=rgba(WOOD), width=110); d.ellipse([820, 80, 930, 190], fill=rgba(darker(WOOD, .1)))
d.line([420, 580, 320, 680], fill=rgba(METAL), width=130)
d.polygon([(250, 640), (410, 760), (330, 820), (260, 900), (180, 960), (120, 860), (150, 740)], fill=rgba((226, 200, 140)))
for k in range(5): d.line([200 + k * 38, 780 + k * 14, 150 + k * 28, 920 - k * 8], fill=rgba((190, 160, 100)), width=12)
d.ellipse([700, 820, 760, 870], fill=rgba((196, 170, 120))); d.ellipse([780, 880, 850, 930], fill=rgba((176, 150, 106))); d.ellipse([640, 900, 690, 940], fill=rgba((196, 170, 120)))
save(spot(shade(im, 560), 600, 330, 50), 'skill_archaeology')

# farming: a seedling with two leaves growing from a mound of soil
im, d = canvas(); SOIL = (120, 80, 48)
d.pieslice([60, 620, 964, 1100], 180, 360, fill=rgba(SOIL)); d.rectangle([60, 860, 964, 900], fill=rgba(SOIL)); d.ellipse([60, 800, 964, 960], fill=rgba(SOIL))
d.ellipse([60, 720, 964, 900], fill=rgba(lighter(SOIL, .12)))
d.line([512, 780, 512, 380], fill=rgba(GREEN), width=50)
d.polygon([(512, 520), (210, 420), (180, 250), (380, 280), (512, 420)], fill=rgba(lighter(GREEN, .1)))
d.polygon([(512, 440), (820, 340), (850, 160), (640, 190), (512, 330)], fill=rgba(GREEN))
for x, y in ((250, 880), (460, 920), (700, 880), (820, 920)): d.ellipse([x - 26, y - 20, x + 26, y + 20], fill=rgba(darker(SOIL, .25)))
save(spot(shade(im), 280, 330, 50), 'skill_farming')

# runecrafting: a magic circle with a glow and a rune star
im, d = canvas(); MG = (130, 110, 230)
im = glow(im, 512, 512, 500, MG); d = ImageDraw.Draw(im)
d.ellipse([110, 110, 914, 914], outline=rgba(MG), width=46); d.ellipse([230, 230, 794, 794], outline=rgba(lighter(MG, .25)), width=26)
pts = [(512 + 300 * math.cos(math.radians(-90 + k * 144)), 512 + 300 * math.sin(math.radians(-90 + k * 144))) for k in range(5)]
for k in range(5): d.line([pts[k], pts[(k + 1) % 5]], fill=rgba((236, 230, 255)), width=30)
for (x, y) in pts: d.ellipse([x - 40, y - 40, x + 40, y + 40], fill=rgba((250, 220, 110)))
d.ellipse([452, 452, 572, 572], fill=rgba((250, 220, 110)))
save(im, 'skill_runecrafting')

# ranged: a bow with an arrow nocked
im, d = canvas(); BW = (140, 96, 52)
d.arc([300, 60, 1000, 960], 110, 250, fill=rgba(BW), width=80)
p1 = (650 + 350 * math.cos(math.radians(110)), 510 + 450 * math.sin(math.radians(110))); p2 = (650 + 350 * math.cos(math.radians(250)), 510 + 450 * math.sin(math.radians(250)))
d.line([p1, (330, 510), p2], fill=rgba((236, 232, 220)), width=14)
d.line([330, 510, 900, 510], fill=rgba(WOOD), width=34); d.polygon([(990, 510), (880, 450), (880, 570)], fill=rgba(METAL))
d.polygon([(330, 510), (250, 440), (380, 480)], fill=rgba((196, 60, 56))); d.polygon([(330, 510), (250, 580), (380, 540)], fill=rgba((196, 60, 56)))
save(spot(shade(im), 520, 200, 50), 'skill_ranged')

# magic: a wand with a glowing orb and sparkles
im, d = canvas(); OB = (110, 150, 240)
im = glow(im, 640, 320, 330, OB); d = ImageDraw.Draw(im)
d.line([200, 900, 560, 400], fill=rgba((110, 78, 90)), width=76)
d.ellipse([480, 160, 800, 480], fill=rgba(OB)); d.ellipse([550, 220, 660, 330], fill=rgba(lighter(OB, .6)))
def star(cx, cy, r): d.polygon([(cx, cy - r), (cx + r * .28, cy - r * .28), (cx + r, cy), (cx + r * .28, cy + r * .28), (cx, cy + r), (cx - r * .28, cy + r * .28), (cx - r, cy), (cx - r * .28, cy - r * .28)], fill=rgba((250, 224, 120)))
star(900, 620, 90); star(300, 300, 70); star(840, 880, 56)
save(shade(im, 660, .15), 'skill_magic')

# prayer: two hands pressed together under a small halo
im, d = canvas(); SK = (232, 192, 150)
d.ellipse([360, 40, 664, 150], outline=rgba(GOLD), width=34)
d.polygon([(512, 200), (640, 420), (680, 800), (620, 960), (512, 960)], fill=rgba(darker(SK, .12)))
d.polygon([(512, 200), (384, 420), (344, 800), (404, 960), (512, 960)], fill=rgba(SK))
d.line([512, 220, 512, 950], fill=rgba(darker(SK, .35)), width=16)
for y in (500, 600, 700): d.line([380, y, 480, y - 20], fill=rgba(darker(SK, .25)), width=12); d.line([644, y, 544, y - 20], fill=rgba(darker(SK, .35)), width=12)
save(spot(shade(im, 512, .12), 420, 360, 50), 'skill_prayer')

# smithing: an anvil (D64; it was a sword)
im, d = canvas(); IRON = (92, 98, 112)
d.polygon([(110, 300), (760, 300), (900, 360), (760, 440), (640, 470), (640, 600), (760, 700), (760, 800), (264, 800), (264, 700), (384, 600), (384, 470), (330, 440), (110, 400)], fill=rgba(IRON))
d.polygon([(110, 300), (760, 300), (900, 360), (760, 440), (110, 400)], fill=rgba(lighter(IRON, .22)))   # the face
d.polygon([(110, 300), (40, 330), (110, 400)], fill=rgba(lighter(IRON, .22)))                              # the horn
d.rounded_rectangle([200, 800, 830, 930], 30, fill=rgba(darker(IRON, .3))); d.rectangle([330, 800, 700, 860], fill=rgba(darker(IRON, .15)))
d.ellipse([440, 330, 520, 370], fill=rgba(darker(IRON, .2)))
save(spot(shade(im, 560), 300, 340, 46), 'skill_smithing')

# crafting: a hammer over three nails
im, d = canvas()
d.line([300, 940, 640, 260], fill=rgba(WOOD), width=96)
d.rounded_rectangle([470, 90, 930, 290], 40, fill=rgba(METAL)); d.rounded_rectangle([470, 90, 700, 290], 40, fill=rgba(lighter(METAL, .25)))
d.polygon([(470, 120), (400, 190), (470, 260)], fill=rgba(darker(METAL, .15)))
for x, y, h in ((600, 760, 240), (770, 840, 200), (880, 650, 220)):
    d.polygon([(x - 8, y), (x + 8, y), (x, y + h)], fill=rgba((176, 182, 196))); d.ellipse([x - 44, y - 26, x + 44, y + 22], fill=rgba(lighter(METAL, .1)))
save(spot(shade(im, 640), 560, 160, 46), 'skill_crafting')
print('done')
