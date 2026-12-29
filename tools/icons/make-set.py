"""Draws the rest of the flat icons (D38): logs, bones, bars, swords and armor by metal, foods, monsters and equipment slots.
Run: python3 tools/icons/make-set.py   Same style as make-icons.py: flat fills, one highlight, one shade, no outlines."""
from PIL import Image, ImageDraw
import math
S = 1024
OUT = 'src/assets/icons/'
def canvas():
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); return im, ImageDraw.Draw(im)
def save(im, name): im.resize((256, 256), Image.LANCZOS).save(OUT + name + '.png')
def lighter(c, k=0.35): return tuple(int(v + (255 - v) * k) for v in c[:3]) + (255,)
def darker(c, k=0.3): return tuple(int(v * (1 - k)) for v in c[:3]) + (255,)
def rgba(c): return tuple(c[:3]) + (255,)
METALS = {'bronze': (205, 127, 50), 'iron': (120, 126, 138), 'steel': (186, 198, 214)}
LEATHER = (150, 98, 52); WOOD = (160, 110, 60); BONE = (226, 214, 186); SKIN_G = (110, 160, 80); RED = (190, 60, 56)
def two_tone(d, poly, col):
    """Fill a polygon with col, then its right half darker, then a small light spot."""
    d.polygon(poly, fill=rgba(col))
def right_shade(im, col, x0=512, strength=0.28):
    """Darken the right half of what is already drawn."""
    mask = Image.new('L', (S, S), 0); ImageDraw.Draw(mask).rectangle([x0, 0, S, S], fill=255)
    a = im.split()[3]; m = Image.composite(mask, Image.new('L', (S, S), 0), a)
    sh = Image.new('RGBA', (S, S), (0, 0, 0, int(255 * strength))); out = Image.new('RGBA', (S, S), (0, 0, 0, 0)); out.paste(sh, (0, 0), m)
    return Image.alpha_composite(im, out)
def spot(im, x, y, r, col=(255, 255, 255, 120)):
    l = Image.new('RGBA', (S, S), (0, 0, 0, 0)); ImageDraw.Draw(l).ellipse([x - r, y - r, x + r, y + r], fill=col); return Image.alpha_composite(im, l)

# ---- items without a metal
for name, k in (('logs', 0), ('logs_oak', 1), ('logs_willow', 2)):
    base = {0: WOOD, 1: (120, 78, 40), 2: (150, 150, 90)}[k]
    im, d = canvas()
    for (x, y) in [(300, 700), (730, 700), (515, 440)]:
        d.rounded_rectangle([x - 270, y - 135, x + 270, y + 135], 120, fill=rgba(base))
        d.ellipse([x - 270, y - 135, x - 20, y + 135], fill=rgba(lighter(base, .4))); d.ellipse([x - 200, y - 70, x - 90, y + 70], fill=rgba(base))
    save(right_shade(im, base, 600, .2), name)
# Woodcutting trees of Tier 3 to 7 (D82): the same logs in the wood's own colour
for name, base in (('logs_amberwood', (150, 95, 25)), ('logs_duskwood', (88, 58, 92)), ('logs_elderwood', (112, 124, 96)), ('logs_prismwood', (70, 176, 190)), ('logs_aetherbark', (176, 192, 232))):
    im, d = canvas()
    for (x, y) in [(300, 700), (730, 700), (515, 440)]:
        d.rounded_rectangle([x - 270, y - 135, x + 270, y + 135], 120, fill=rgba(base))
        d.ellipse([x - 270, y - 135, x - 20, y + 135], fill=rgba(lighter(base, .4))); d.ellipse([x - 200, y - 70, x - 90, y + 70], fill=rgba(base))
    save(right_shade(im, base, 600, .2), name)
im, d = canvas()   # bones: two crossed bones
for sgn in (1, -1):
    x0, y0, x1, y1 = (200, 200 if sgn > 0 else 820, 820, 820 if sgn > 0 else 200)
    d.line([x0, y0, x1, y1], fill=rgba(BONE), width=110)
    for (x, y) in ((x0, y0), (x1, y1)):
        for dx, dy in ((-50, -50), (50, 50), (-50, 50), (50, -50)):
            d.ellipse([x + dx - 70, y + dy - 70, x + dx + 70, y + dy + 70], fill=rgba(BONE))
im = right_shade(im, BONE, 560, .15); save(im, 'bones')

# ---- foods
im, d = canvas()   # rat meat: a small drumstick
d.ellipse([200, 260, 700, 760], fill=rgba((196, 120, 96))); d.polygon([(620, 640), (900, 880), (860, 920), (560, 700)], fill=rgba(BONE))
d.ellipse([850, 820, 960, 930], fill=rgba(BONE)); im = spot(right_shade(im, (196, 120, 96), 520, .2), 330, 380, 70); save(im, 'rat_meat')
im, d = canvas()   # bread: a loaf with slashes
d.rounded_rectangle([120, 330, 904, 780], 220, fill=rgba((214, 160, 84)))
for x in (330, 500, 670): d.line([x - 40, 420, x + 40, 690], fill=rgba((176, 118, 52)), width=36)
im = spot(right_shade(im, (214, 160, 84), 560, .2), 260, 440, 60); save(im, 'bread')
im, d = canvas()   # wolf meat: a steak with a fat edge
d.polygon([(160, 520), (260, 280), (560, 190), (840, 300), (900, 580), (700, 830), (360, 830)], fill=rgba((168, 58, 60)))
d.polygon([(260, 300), (560, 210), (820, 310), (740, 360), (560, 300), (330, 380)], fill=rgba((244, 226, 214)))
d.ellipse([430, 520, 600, 690], fill=rgba((236, 200, 190))); im = right_shade(im, (168, 58, 60), 540, .2); save(im, 'wolf_meat')
im, d = canvas()   # roast boar: a roast on a bone
d.rectangle([700, 640, 960, 700], fill=rgba(BONE)); d.ellipse([930, 590, 1010, 670], fill=rgba(BONE)); d.ellipse([930, 670, 1010, 750], fill=rgba(BONE))
d.ellipse([100, 260, 800, 800], fill=rgba((176, 104, 52)))
d.ellipse([220, 340, 560, 560], fill=rgba((206, 134, 74)))
for x in (330, 480, 630): d.line([x, 420, x - 60, 700], fill=rgba((128, 70, 34)), width=26)
im = right_shade(im, (176, 104, 52), 520, .22); save(im, 'roast_boar')

# ---- bars (ingot), swords and armor by metal
for m, col in METALS.items():
    im, d = canvas()
    d.polygon([(150, 700), (330, 380), (900, 380), (830, 700)], fill=rgba(lighter(col, .3)))
    d.polygon([(150, 700), (830, 700), (830, 840), (150, 840)], fill=rgba(col)); d.polygon([(830, 700), (900, 380), (900, 520), (830, 840)], fill=rgba(darker(col, .3)))
    im = spot(im, 420, 480, 55); save(im, f'{m}_bar')
    im, d = canvas()   # sword, diagonal blade
    d.polygon([(780, 100), (900, 220), (400, 720), (300, 620)], fill=rgba(lighter(col, .25))); d.polygon([(900, 220), (400, 720), (350, 670), (850, 170)], fill=rgba(col))
    d.polygon([(230, 560), (460, 790), (410, 840), (180, 610)], fill=rgba((90, 70, 50))); d.line([300, 620, 400, 720], fill=rgba(darker(col, .4)), width=40)
    d.polygon([(190, 700), (330, 840), (250, 920), (110, 780)], fill=rgba(LEATHER)); d.ellipse([60, 800, 180, 920], fill=rgba(darker(col, .2)))
    if m != 'bronze': save(im, f'{m}_sword')
    # dagger (D72): a short, broad blade with a small guard
    im, d = canvas()
    d.polygon([(800, 120), (910, 230), (540, 640), (430, 530)], fill=rgba(lighter(col, .25))); d.polygon([(910, 230), (540, 640), (490, 590), (860, 180)], fill=rgba(col))
    d.polygon([(300, 560), (520, 780), (470, 830), (250, 610)], fill=rgba((90, 70, 50))); d.line([380, 640, 450, 710], fill=rgba(darker(col, .4)), width=36)
    d.polygon([(210, 690), (340, 820), (260, 900), (130, 770)], fill=rgba(LEATHER)); d.ellipse([90, 780, 200, 890], fill=rgba(darker(col, .2)))
    save(im, f'{m}_dagger')
    # mace (D72): a wooden haft and a flanged round head
    im, d = canvas()
    d.polygon([(150, 800), (230, 880), (690, 430), (610, 350)], fill=rgba(WOOD)); d.ellipse([110, 770, 230, 890], fill=rgba(darker(col, .2)))
    cx, cy = 700, 330
    for i in range(8):
        a = i * math.pi / 4; b = a + math.pi / 8
        d.polygon([(cx + 150 * math.cos(a - .28), cy + 150 * math.sin(a - .28)), (cx + 260 * math.cos(a), cy + 260 * math.sin(a)), (cx + 150 * math.cos(a + .28), cy + 150 * math.sin(a + .28))], fill=rgba(darker(col, .15)))
    d.ellipse([cx - 190, cy - 190, cx + 190, cy + 190], fill=rgba(col)); d.ellipse([cx - 90, cy - 90, cx + 90, cy + 90], fill=rgba(lighter(col, .25)))
    im = right_shade(im, col, 560, .2); save(im, f'{m}_mace')
    # helmet
    im, d = canvas()
    d.pieslice([200, 180, 824, 800], 180, 360, fill=rgba(col)); d.rectangle([200, 490, 824, 780], fill=rgba(col)); d.rectangle([470, 490, 554, 780], fill=rgba((40, 30, 24)))
    d.rectangle([260, 540, 764, 600], fill=rgba(darker(col, .35))); d.polygon([(200, 780), (824, 780), (780, 860), (244, 860)], fill=rgba(darker(col, .15)))
    im = spot(right_shade(im, col, 512, .22), 340, 330, 60); save(im, f'{m}_helmet')
    # boots
    im, d = canvas()
    d.polygon([(260, 150), (560, 150), (580, 620), (900, 700), (900, 880), (200, 880), (200, 600)], fill=rgba(col))
    d.rectangle([200, 800, 900, 880], fill=rgba(darker(col, .35))); d.rectangle([260, 150, 560, 250], fill=rgba(lighter(col, .3)))
    im = spot(right_shade(im, col, 480, .2), 340, 300, 55); save(im, f'{m}_boots')
    # gloves
    im, d = canvas()
    d.rounded_rectangle([260, 480, 780, 860], 90, fill=rgba(col))
    for i in range(4): d.rounded_rectangle([270 + i * 130, 170 + (i % 2 == 1) * -40 + 40, 370 + i * 130, 520], 50, fill=rgba(col))
    d.rounded_rectangle([700, 500, 900, 640], 60, fill=rgba(col)); d.rectangle([240, 820, 800, 930], fill=rgba(darker(col, .35)))
    im = spot(right_shade(im, col, 560, .2), 330, 560, 55); save(im, f'{m}_gloves')
    # shield
    im, d = canvas()
    pts = [(512, 80), (900, 190), (880, 560), (512, 940), (144, 560), (124, 190)]; d.polygon(pts, fill=rgba(darker(col, .2)))
    d.polygon([(512, 150), (830, 240), (810, 540), (512, 860), (214, 540), (194, 240)], fill=rgba(col)); d.rectangle([482, 150, 542, 860], fill=rgba(lighter(col, .3)))
    im = right_shade(im, col, 512, .22); save(im, f'{m}_shield')
    # legs
    im, d = canvas()
    d.polygon([(220, 120), (804, 120), (850, 330), (580, 900), (470, 900), (512, 420), (440, 900), (200, 900)], fill=rgba(col)); d.rectangle([220, 120, 804, 260], fill=rgba(darker(col, .3)))
    d.rectangle([220, 220, 804, 250], fill=rgba(lighter(col, .3))); im = spot(right_shade(im, col, 512, .2), 320, 420, 55); save(im, f'{m}_legs')
    # body
    im, d = canvas()
    d.polygon([(280, 130), (440, 130), (512, 230), (584, 130), (744, 130), (940, 300), (820, 440), (760, 380), (760, 880), (264, 880), (264, 380), (204, 440), (84, 300)], fill=rgba(col))
    d.rectangle([264, 740, 760, 800], fill=rgba(darker(col, .35))); d.rectangle([490, 230, 534, 740], fill=rgba(lighter(col, .3)))
    im = spot(right_shade(im, col, 512, .2), 360, 420, 60); save(im, f'{m}_body')

# ---- monsters: flat heads, one colour each, two eyes
def head(name, col, draw, eye=(255, 230, 120)):
    im, d = canvas(); draw(d, col); im = right_shade(im, col, 540, .2); save(im, name)
def eyes(d, y=470, gap=130, r=38, col=(255, 230, 120)):
    for x in (512 - gap, 512 + gap): d.ellipse([x - r, y - r, x + r, y + r], fill=rgba(col)); d.ellipse([x - r // 3, y - r // 3, x + r // 3, y + r // 3], fill=rgba((30, 20, 20)))
def rat(d, c):
    d.ellipse([240, 330, 790, 840], fill=rgba(c)); d.ellipse([200, 200, 420, 420], fill=rgba(c)); d.ellipse([610, 200, 830, 420], fill=rgba(c))
    d.ellipse([245, 245, 375, 375], fill=rgba((230, 170, 170))); d.ellipse([655, 245, 785, 375], fill=rgba((230, 170, 170)))
    d.ellipse([460, 700, 560, 790], fill=rgba((230, 140, 150))); eyes(d, 520, 120, 32, (30, 20, 20))
    d.line([300, 700, 120, 660], fill=rgba(darker(c, .4)), width=14); d.line([724, 700, 904, 660], fill=rgba(darker(c, .4)), width=14)
head('rat', (140, 128, 120), rat)
def goblin(d, c):
    d.ellipse([260, 250, 764, 830], fill=rgba(c)); d.polygon([(280, 420), (60, 300), (270, 560)], fill=rgba(c)); d.polygon([(744, 420), (964, 300), (754, 560)], fill=rgba(c))
    eyes(d, 470, 130, 44, (255, 220, 60)); d.polygon([(380, 680), (644, 680), (590, 770), (434, 770)], fill=rgba((60, 30, 30)))
    for x in (440, 560): d.polygon([(x, 680), (x + 26, 680), (x + 13, 740)], fill=rgba((240, 240, 230)))
head('goblin', SKIN_G, goblin)
def wolf(d, c):
    d.polygon([(220, 150), (400, 330), (230, 480)], fill=rgba(c)); d.polygon([(804, 150), (624, 330), (794, 480)], fill=rgba(c))
    d.polygon([(250, 330), (774, 330), (850, 600), (600, 900), (424, 900), (174, 600)], fill=rgba(c)); d.polygon([(400, 620), (624, 620), (560, 900), (464, 900)], fill=rgba(lighter(c, .5)))
    eyes(d, 480, 150, 34, (250, 200, 60)); d.ellipse([462, 780, 562, 870], fill=rgba((30, 24, 24)))
head('wolf', (120, 120, 134), wolf)
def bandit(d, c):
    d.ellipse([280, 230, 744, 780], fill=rgba((226, 180, 140))); d.polygon([(250, 360), (774, 360), (744, 250), (512, 150), (280, 250)], fill=rgba(c))
    d.rectangle([260, 540, 764, 780], fill=rgba(c)); d.polygon([(250, 360), (774, 360), (774, 420), (250, 420)], fill=rgba(darker(c, .3)))
    eyes(d, 480, 120, 32, (30, 20, 20))
head('bandit', (120, 60, 56), bandit)
def orc(d, c):
    d.rounded_rectangle([230, 230, 794, 830], 190, fill=rgba(c)); eyes(d, 460, 140, 40, (255, 90, 60))
    d.rectangle([330, 600, 694, 740], fill=rgba(darker(c, .45))); d.polygon([(350, 600), (410, 600), (380, 440 + 20)], fill=rgba(darker(c, .45)))
    for x in (360, 650): d.polygon([(x - 28, 600), (x + 28, 600), (x, 470)], fill=rgba((244, 240, 224)))
    d.rectangle([260, 340, 764, 380], fill=rgba(darker(c, .35)))
head('orc', (96, 130, 70), orc)
def skeleton(d, c):
    d.ellipse([260, 150, 764, 660], fill=rgba(c)); d.rectangle([380, 560, 644, 820], fill=rgba(c))
    for x in (400, 624): d.ellipse([x - 70, 330, x + 70, 480], fill=rgba((40, 34, 38)))
    d.polygon([(512, 510), (470, 590), (554, 590)], fill=rgba((60, 50, 54)))
    for x in range(420, 640, 55): d.rectangle([x, 690, x + 32, 820], fill=rgba((60, 50, 54)))
head('skeleton', BONE, skeleton)
def spider(d, c):
    for sgn in (1, -1):
        for k, (dx, dy) in enumerate([(300, -120), (380, 20), (380, 160), (300, 300)]):
            x0, y0 = 512, 520 + k * 25 - 60; mx, my = 512 + sgn * (dx + 60), 520 + dy - 220; ex, ey = 512 + sgn * (dx + 120), 520 + dy + 40
            d.line([x0, y0, mx, my, ex, ey], fill=rgba(c), width=44, joint='curve')
    d.ellipse([300, 380, 724, 880], fill=rgba(c)); d.ellipse([360, 250, 664, 520], fill=rgba(darker(c, .15)))
    for x in (440, 584): d.ellipse([x - 28, 340, x + 28, 396], fill=rgba((230, 60, 60)))
    d.ellipse([480, 420, 544, 484], fill=rgba((230, 60, 60)))
head('spider', (70, 50, 80), spider)
def troll(d, c):
    d.rounded_rectangle([200, 200, 824, 860], 240, fill=rgba(c)); d.ellipse([140, 340, 280, 520], fill=rgba(c)); d.ellipse([744, 340, 884, 520], fill=rgba(c))
    eyes(d, 450, 150, 46, (255, 240, 120)); d.ellipse([440, 520, 584, 640], fill=rgba(darker(c, .25))); d.rectangle([310, 700, 714, 770], fill=rgba(darker(c, .5)))
    for x in (380, 640): d.polygon([(x - 34, 700), (x + 34, 700), (x, 600)], fill=rgba((240, 236, 220)))
head('troll', (110, 120, 96), troll)
def ogre(d, c):
    d.rounded_rectangle([180, 180, 844, 880], 280, fill=rgba(c)); d.polygon([(210, 260), (130, 80), (330, 220)], fill=rgba(BONE)); d.polygon([(814, 260), (894, 80), (694, 220)], fill=rgba(BONE))
    d.rectangle([260, 380, 764, 430], fill=rgba(darker(c, .4))); eyes(d, 500, 150, 40, (255, 120, 60))
    d.rectangle([300, 680, 724, 790], fill=rgba(darker(c, .5)))
    for x in (380, 640): d.polygon([(x - 40, 790), (x + 40, 790), (x, 690)], fill=rgba((240, 236, 220)))
head('ogre', (170, 120, 80), ogre)

# ---- equipment slots: a silhouette of what goes there, mid grey (the page greys empty ones)
G = (96, 88, 80)
def slot(name, fn):
    im, d = canvas(); fn(d); save(im, 'slot_' + name)
slot('weapon', lambda d: (d.polygon([(780, 100), (900, 220), (400, 720), (300, 620)], fill=rgba(G)), d.polygon([(230, 560), (460, 790), (410, 840), (180, 610)], fill=rgba(G)), d.polygon([(190, 700), (330, 840), (250, 920), (110, 780)], fill=rgba(G))))
slot('shield', lambda d: d.polygon([(512, 80), (900, 190), (880, 560), (512, 940), (144, 560), (124, 190)], fill=rgba(G)))
slot('helmet', lambda d: (d.pieslice([200, 180, 824, 800], 180, 360, fill=rgba(G)), d.rectangle([200, 490, 824, 860], fill=rgba(G))))
slot('body', lambda d: d.polygon([(280, 130), (440, 130), (512, 230), (584, 130), (744, 130), (940, 300), (820, 440), (760, 380), (760, 880), (264, 880), (264, 380), (204, 440), (84, 300)], fill=rgba(G)))
slot('legs', lambda d: d.polygon([(220, 120), (804, 120), (850, 330), (580, 900), (470, 900), (512, 420), (440, 900), (200, 900)], fill=rgba(G)))
slot('boots', lambda d: d.polygon([(260, 150), (560, 150), (580, 620), (900, 700), (900, 880), (200, 880), (200, 600)], fill=rgba(G)))
slot('gloves', lambda d: (d.rounded_rectangle([260, 480, 780, 860], 90, fill=rgba(G)), [d.rounded_rectangle([270 + i * 130, 210 - (i % 2) * 40, 370 + i * 130, 520], 50, fill=rgba(G)) for i in range(4)], d.rounded_rectangle([700, 500, 900, 640], 60, fill=rgba(G))))
slot('cape', lambda d: d.polygon([(300, 120), (724, 120), (900, 880), (512, 780), (124, 880)], fill=rgba(G)))
slot('amulet', lambda d: (d.line([200, 120, 512, 640, 824, 120], fill=rgba(G), width=40), d.ellipse([382, 600, 642, 860], fill=rgba(G))))
slot('ring', lambda d: (d.ellipse([200, 300, 824, 900], fill=rgba(G)), d.ellipse([320, 420, 704, 780], fill=(0, 0, 0, 0)), d.polygon([(412, 120), (612, 120), (680, 300), (344, 300)], fill=rgba(G))))
