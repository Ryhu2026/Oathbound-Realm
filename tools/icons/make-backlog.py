"""Draws every icon that was on the backlog (D59, P55): monsters as heads, foods and fish, runes, relics, bows, staves, arrows and the
small drop items. Also tints the steel set into the placeholder tiers 4 to 8. Run: python3 tools/icons/make-backlog.py
Same style as make-set.py: flat fills, a darker right half, one light spot, no outlines."""
from PIL import Image, ImageDraw, ImageEnhance
import colorsys, math
S = 1024
OUT = 'src/assets/icons/'
def canvas():
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); return im, ImageDraw.Draw(im)
def save(im, name): im.resize((256, 256), Image.LANCZOS).save(OUT + name + '.png')
def rgba(c): return tuple(c[:3]) + (255,)
def lighter(c, k=0.35): return tuple(int(v + (255 - v) * k) for v in c[:3]) + (255,)
def darker(c, k=0.3): return tuple(int(v * (1 - k)) for v in c[:3]) + (255,)
def shade(im, x0=512, strength=0.25):
    mask = Image.new('L', (S, S), 0); ImageDraw.Draw(mask).rectangle([x0, 0, S, S], fill=255)
    m = Image.composite(mask, Image.new('L', (S, S), 0), im.split()[3])
    sh = Image.new('RGBA', (S, S), (0, 0, 0, int(255 * strength))); out = Image.new('RGBA', (S, S), (0, 0, 0, 0)); out.paste(sh, (0, 0), m)
    return Image.alpha_composite(im, out)
def spot(im, x, y, r, col=(255, 255, 255, 120)):
    l = Image.new('RGBA', (S, S), (0, 0, 0, 0)); ImageDraw.Draw(l).ellipse([x - r, y - r, x + r, y + r], fill=col); return Image.alpha_composite(im, l)
def eyes(d, y=420, gap=130, r=38, col=(30, 24, 28)):
    for s in (-1, 1): d.ellipse([512 + s * gap - r, y - r, 512 + s * gap + r, y + r], fill=rgba(col))
def mouth(d, y=650, w=170, col=(60, 30, 34)): d.polygon([(512 - w, y), (512 + w, y), (512 + w - 40, y + 110), (512 - w + 40, y + 110)], fill=rgba(col))
def head(name, col, extra=None, ear=None, shape='round', eye=(30, 24, 28)):
    im, d = canvas()
    if ear: ear(d, col)
    if shape == 'round': d.ellipse([200, 150, 824, 850], fill=rgba(col))
    elif shape == 'wide': d.rounded_rectangle([160, 250, 864, 830], 230, fill=rgba(col))
    elif shape == 'tall': d.rounded_rectangle([250, 110, 774, 900], 250, fill=rgba(col))
    eyes(d, 450, col=eye)
    if extra: extra(d, col)
    im = spot(shade(im), 330, 330, 60); save(im, name)

# ---- monsters (heads, like rat/goblin/skeleton)
def chicken(d, c):
    d.polygon([(470, 560), (554, 560), (512, 690)], fill=rgba((236, 160, 40)))
    d.ellipse([440, 60, 520, 190], fill=rgba(RED)); d.ellipse([500, 40, 590, 190], fill=rgba(RED)); d.ellipse([440, 700, 520, 800], fill=rgba(RED))
RED = (200, 56, 56)
head('chicken', (240, 236, 228), chicken)
def duck(d, c): d.rounded_rectangle([340, 560, 684, 720], 70, fill=rgba((238, 152, 40))); d.rectangle([300, 560, 724, 600], fill=rgba((238, 152, 40)))
head('duck', (96, 130, 84), duck)
def cow(d, c):
    d.ellipse([260, 560, 764, 880], fill=rgba((232, 170, 160))); d.ellipse([380, 650, 450, 720], fill=rgba((120, 70, 70))); d.ellipse([574, 650, 644, 720], fill=rgba((120, 70, 70)))
    d.ellipse([240, 200, 420, 340], fill=rgba((50, 44, 44)))
def cow_ear(d, c):
    d.polygon([(260, 220), (80, 120), (210, 330)], fill=rgba((236, 226, 200))); d.polygon([(764, 220), (944, 120), (814, 330)], fill=rgba((236, 226, 200)))
    d.ellipse([60, 330, 260, 440], fill=rgba((236, 232, 224))); d.ellipse([764, 330, 964, 440], fill=rgba((236, 232, 224)))
head('cow', (240, 236, 228), cow, cow_ear, 'wide')
def farmer(hat, shirt):
    def f(d, c):
        d.ellipse([110, 160, 914, 330], fill=rgba(hat)); d.ellipse([290, 60, 734, 300], fill=rgba(hat)); d.rectangle([290, 240, 734, 290], fill=rgba(darker(hat, .35)))
        d.polygon([(470, 560), (554, 560), (512, 600)], fill=rgba((190, 120, 100))); d.arc([400, 640, 624, 760], 20, 160, fill=rgba((90, 50, 40)), width=22)
        d.rectangle([200, 850, 824, 1000], fill=rgba(shirt))
    return f
head('farm_hand', (226, 176, 130), farmer((218, 184, 90), (90, 120, 170)))
head('master_farmer', (206, 150, 108), farmer((150, 98, 52), (86, 130, 70)))
def zombie(d, c):
    mouth(d, 650, 130, (60, 40, 40)); d.line([300, 300, 440, 380], fill=rgba((90, 130, 70)), width=26); d.line([620, 560, 740, 640], fill=rgba((90, 130, 70)), width=22)
    for x in (430, 520, 610): d.rectangle([x, 650, x + 30, 700], fill=rgba((220, 210, 180)))
head('zombie', (126, 160, 106), zombie, shape='wide', eye=(220, 210, 120))
def ghost_shape(name, col, a=255, eye=(40, 40, 60)):
    im, d = canvas(); f = col + (a,)
    d.ellipse([220, 100, 804, 680], fill=f); d.rectangle([220, 400, 804, 860], fill=f)
    for i in range(4): d.ellipse([220 + i * 146, 770, 366 + i * 146, 950], fill=f)
    d.ellipse([310, 330, 430, 500], fill=rgba(eye)); d.ellipse([594, 330, 714, 500], fill=rgba(eye)); d.ellipse([440, 560, 584, 700], fill=rgba(eye))
    save(spot(shade(im), 340, 260, 60), name)
ghost_shape('ghost', (232, 236, 244)); ghost_shape('spectre', (110, 150, 210), 235, (20, 20, 50))
def necro(d, c):
    d.polygon([(512, 60), (880, 560), (144, 560)], fill=rgba((84, 56, 120))); d.ellipse([280, 360, 744, 800], fill=rgba((210, 200, 170)))
    d.ellipse([360, 470, 470, 580], fill=rgba((120, 255, 150))); d.ellipse([554, 470, 664, 580], fill=rgba((120, 255, 150)))
    d.polygon([(512, 600), (480, 660), (544, 660)], fill=rgba((60, 50, 50)))
    for x in (440, 500, 560): d.rectangle([x, 700, x + 30, 780], fill=rgba((60, 50, 50)))
    d.polygon([(144, 560), (880, 560), (940, 960), (84, 960)], fill=rgba((84, 56, 120)))
im, d = canvas(); necro(d, None); d.ellipse([330, 500, 400, 570], fill=(0, 0, 0, 0)); save(spot(shade(im), 380, 380, 50), 'necromancer')
def tunnel(d, c):
    d.ellipse([60, 80, 330, 340], fill=rgba((90, 76, 70))); d.ellipse([694, 80, 964, 340], fill=rgba((90, 76, 70)))
    d.ellipse([120, 140, 270, 290], fill=rgba((170, 120, 120))); d.ellipse([754, 140, 904, 290], fill=rgba((170, 120, 120)))
    d.ellipse([440, 600, 584, 720], fill=rgba((200, 110, 120))); d.polygon([(480, 740), (544, 740), (530, 830), (494, 830)], fill=rgba((240, 236, 220)))
    d.line([40, 600, 300, 660], fill=rgba((60, 50, 50)), width=14); d.line([984, 600, 724, 660], fill=rgba((60, 50, 50)), width=14)
head('tunnel_rat', (100, 86, 80), tunnel, shape='wide')
def hob(d, c):
    d.polygon([(220, 340), (30, 200), (190, 520)], fill=rgba(c)); d.polygon([(804, 340), (994, 200), (834, 520)], fill=rgba(c))
    d.rectangle([260, 330, 764, 380], fill=rgba(darker(c, .45))); mouth(d, 660, 190, (70, 30, 30)); d.polygon([(380, 660), (420, 660), (400, 720)], fill=rgba((240, 236, 220)))
head('hobgoblin', (196, 126, 64), hob, shape='tall', eye=(250, 220, 60))
def wyrm(d, c):
    d.pieslice([200, 560, 824, 1000], 190, 350, fill=rgba(darker(c, .15))); mouth(d, 600, 210, (150, 40, 50))
    for x in (360, 624): d.polygon([(x - 30, 600), (x + 30, 600), (x, 720)], fill=rgba((244, 240, 226)))
    for x in (300, 724): d.ellipse([x - 40, 260, x + 40, 340], fill=rgba(lighter(c, .3)))
head('cavern_wyrm', (122, 90, 150), wyrm, shape='wide', eye=(255, 200, 40))
def crab(d, c):
    for s in (-1, 1):
        d.line([512 + s * 150, 200, 512 + s * 170, 90], fill=rgba(c), width=30); d.ellipse([512 + s * 170 - 40, 50, 512 + s * 170 + 40, 130], fill=rgba((30, 24, 28)))
        d.ellipse([512 + s * 400 - 160, 330 - 140, 512 + s * 400 + 160, 330 + 140], fill=rgba(lighter(c, .12)))
        d.polygon([(512 + s * 380, 280), (512 + s * 540, 160), (512 + s * 470, 340)], fill=rgba(darker(c, .35)))
        for k in range(3): d.line([512 + s * 300, 700 + k * 70, 512 + s * 460, 780 + k * 70], fill=rgba(darker(c, .3)), width=24)
    d.ellipse([260, 360, 764, 800], fill=rgba(c)); d.ellipse([400, 440, 460, 500], fill=rgba((30, 24, 28))); d.ellipse([564, 440, 624, 500], fill=rgba((30, 24, 28)))
im, d = canvas(); crab(d, (176, 120, 96)); save(spot(shade(im), 380, 480, 50), 'mire_crab')
def toad(d, c):
    for s in (-1, 1): d.ellipse([512 + s * 200 - 100, 90, 512 + s * 200 + 100, 290], fill=rgba(c)); d.ellipse([512 + s * 200 - 52, 140, 512 + s * 200 + 52, 244], fill=rgba((250, 210, 60))); d.ellipse([512 + s * 200 - 18, 150, 512 + s * 200 + 18, 234], fill=rgba((30, 24, 28)))
    d.arc([160, 460, 864, 840], 15, 165, fill=rgba((50, 60, 30)), width=36)
    for x, y in ((380, 600), (640, 640), (520, 560), (300, 520)): d.ellipse([x - 24, y - 24, x + 24, y + 24], fill=rgba(darker(c, .3)))
im, d = canvas(); d.ellipse([140, 250, 884, 900], fill=rgba((112, 126, 64))); toad(d, (112, 126, 64)); save(spot(shade(im), 330, 400, 60), 'bog_toad')
im, d = canvas()   # reed stalker: three reeds, one with eyes
for i, x in enumerate((250, 512, 774)):
    d.polygon([(x - 50, 980), (x + 50, 980), (x + 20 + (i - 1) * 40, 80)], fill=rgba((126, 150, 76))); d.ellipse([x - 55 + (i - 1) * 24, 70, x + 55 + (i - 1) * 24, 380], fill=rgba((120, 82, 46)))
d.ellipse([430, 520, 500, 600], fill=rgba((250, 220, 70))); d.ellipse([530, 520, 600, 600], fill=rgba((250, 220, 70))); d.ellipse([456, 540, 480, 580], fill=rgba((30, 24, 28))); d.ellipse([554, 540, 578, 580], fill=rgba((30, 24, 28)))
save(shade(im), 'reed_stalker')
def pike(d, c):
    d.line([880, 80, 880, 1000], fill=rgba((120, 88, 52)), width=36); d.polygon([(850, 90), (910, 90), (880, 10)], fill=rgba((196, 204, 214)))
    d.ellipse([170, 660, 330, 760], fill=rgba((90, 150, 160))); d.ellipse([520, 140, 690, 240], fill=rgba((70, 120, 90)))
    d.polygon([(250, 150), (150, 330), (350, 330)], fill=rgba((60, 80, 90)))
head('drowned_pikeman', (120, 170, 176), pike, eye=(240, 250, 255))
def hag(d, c):
    d.polygon([(512, 10), (850, 330), (174, 330)], fill=rgba((52, 40, 66))); d.ellipse([90, 270, 934, 380], fill=rgba((52, 40, 66)))
    d.polygon([(470, 560), (554, 560), (590, 760), (440, 760)], fill=rgba(darker(c, .1))); d.polygon([(420, 800), (604, 800), (512, 900)], fill=rgba((240, 236, 220)))
    d.ellipse([280, 600, 360, 680], fill=rgba(darker(c, .3))); d.ellipse([664, 600, 744, 680], fill=rgba(darker(c, .3)))
head('fen_hag', (128, 160, 106), hag, shape='tall', eye=(250, 230, 70))
im, d = canvas()   # swamp hydra: three heads on one neck pool
G = (62, 138, 102)
d.ellipse([200, 700, 824, 1000], fill=rgba(darker(G, .2)))
for x, tilt in ((250, -70), (512, 0), (774, 70)):
    d.line([512, 780, x, 380], fill=rgba(G), width=110); d.ellipse([x - 150, 140 if x == 512 else 250, x + 150, 440 if x == 512 else 550], fill=rgba(lighter(G, .1)))
    ey = 250 if x == 512 else 360
    d.ellipse([x - 70, ey, x - 20, ey + 50], fill=rgba((250, 210, 50))); d.ellipse([x + 20, ey, x + 70, ey + 50], fill=rgba((250, 210, 50)))
    d.polygon([(x - 40, ey + 130), (x + 40, ey + 130), (x, ey + 200)], fill=rgba((240, 236, 220)))
save(spot(shade(im), 330, 220, 50), 'swamp_hydra')

# ---- small drop items
def item(name, fn): im, d = canvas(); fn(d); save(spot(shade(im, 540, .22), 330, 380, 56), name)
item('egg', lambda d: (d.ellipse([260, 160, 764, 900], fill=rgba((238, 226, 196)))))
def mush(d):
    d.rounded_rectangle([420, 520, 604, 900], 70, fill=rgba((226, 214, 186))); d.pieslice([140, 150, 884, 800], 180, 360, fill=rgba((156, 120, 92)))
    for x, y in ((360, 400), (560, 300), (700, 440)): d.ellipse([x - 40, y - 30, x + 40, y + 30], fill=rgba((226, 206, 170)))
item('cave_mushroom', mush)
def crabmeat(d):
    d.polygon([(140, 700), (300, 300), (700, 260), (900, 560), (780, 800), (320, 860)], fill=rgba((244, 226, 214))); d.polygon([(300, 300), (700, 260), (900, 560), (780, 520), (600, 420), (360, 440)], fill=rgba((226, 110, 80)))
item('crab_meat', crabmeat)
def feather(d):
    d.polygon([(200, 880), (320, 240), (700, 80), (860, 320), (620, 700)], fill=rgba((232, 232, 238))); d.line([180, 920, 760, 190], fill=rgba((170, 170, 180)), width=34)
    for i in range(5): d.line([300 + i * 80, 720 - i * 100, 470 + i * 60, 760 - i * 90], fill=rgba((200, 200, 212)), width=18)
item('feather', feather)
item('cowhide', lambda d: (d.polygon([(160, 300), (360, 160), (660, 200), (880, 140), (940, 480), (800, 640), (880, 880), (560, 820), (300, 900), (120, 620)], fill=rgba((176, 120, 80))), d.ellipse([320, 340, 540, 520], fill=rgba((60, 50, 46))), d.ellipse([600, 560, 760, 700], fill=rgba((236, 226, 200)))))
item('leather', lambda d: (d.rounded_rectangle([140, 170, 890, 860], radius=330, fill=rgba((206, 160, 112))), d.rounded_rectangle([250, 280, 780, 750], radius=240, outline=rgba((176, 130, 86)), width=22)))
def grain(d):
    for dx, ang in ((-170, -12), (0, 0), (170, 12)):
        d.line([512 + dx, 960, 512 + dx + ang * 3, 200], fill=rgba((196, 164, 80)), width=26)
        for k in range(5):
            y = 220 + k * 90; d.ellipse([512 + dx - 80, y - 36, 512 + dx - 6, y + 36], fill=rgba((232, 196, 90))); d.ellipse([512 + dx + 6, y - 36, 512 + dx + 80, y + 36], fill=rgba((232, 196, 90)))
item('grain', grain)
def pouch(d):
    d.ellipse([160, 300, 864, 960], fill=rgba((150, 98, 52))); d.polygon([(360, 330), (664, 330), (720, 160), (304, 160)], fill=rgba((126, 80, 40))); d.rectangle([340, 300, 684, 360], fill=rgba((90, 60, 36)))
    for x, y in ((420, 600), (560, 520), (640, 690), (480, 760)): d.ellipse([x - 22, y - 16, x + 22, y + 16], fill=rgba((90, 140, 70)))
item('seed_pouch', pouch)
item('tattered_cloth', lambda d: d.polygon([(150, 200), (860, 160), (900, 420), (820, 560), (900, 780), (700, 760), (620, 940), (500, 760), (340, 900), (260, 700), (120, 640), (200, 420)], fill=rgba((176, 164, 140))))
item('ectoplasm', lambda d: (d.ellipse([200, 360, 824, 940], fill=(120, 230, 190, 235)), d.ellipse([320, 140, 520, 340], fill=(120, 230, 190, 235)), d.ellipse([560, 220, 700, 360], fill=(120, 230, 190, 235))))
def key(d):
    d.ellipse([130, 130, 530, 530], fill=rgba((212, 176, 70))); d.ellipse([240, 240, 420, 420], fill=(0, 0, 0, 0)); d.rectangle([420, 290, 920, 370], fill=rgba((212, 176, 70)))
    d.rectangle([760, 370, 830, 520], fill=rgba((212, 176, 70))); d.rectangle([860, 370, 920, 480], fill=rgba((212, 176, 70)))
im, d = canvas(); key(d); save(spot(shade(im, 540, .22), 260, 260, 50), 'tomb_key')
item('ore_nugget', lambda d: (d.polygon([(180, 700), (300, 300), (620, 180), (860, 420), (780, 800), (400, 880)], fill=rgba((170, 120, 90))), d.polygon([(300, 300), (620, 180), (560, 460)], fill=rgba((206, 156, 120)))))
def club(d):
    d.line([240, 900, 640, 280], fill=rgba((126, 84, 46)), width=120); d.ellipse([500, 60, 900, 460], fill=rgba((140, 94, 52)))
    for x, y in ((650, 180), (760, 300), (590, 330)): d.polygon([(x, y - 40), (x + 40, y), (x, y + 40), (x - 40, y)], fill=rgba((90, 60, 36)))
item('crude_club', club)
def chitin(d):
    d.pieslice([100, 200, 924, 1000], 180, 360, fill=rgba((84, 90, 110)))
    for i in range(4): d.line([160 + i * 60, 600 - i * 70, 864 - i * 60, 600 - i * 70], fill=rgba((54, 58, 76)), width=24)
    d.rectangle([100, 600, 924, 640], fill=rgba((54, 58, 76)))
item('chitin', chitin)
def herb(d):
    d.line([512, 980, 512, 340], fill=rgba((86, 130, 70)), width=40)
    for i, y in enumerate((860, 700, 540, 400)):
        for s in (-1, 1): d.polygon([(512, y), (512 + s * 300, y - 130), (512 + s * 120, y + 40)], fill=rgba((110, 170, 90) if i % 2 else (84, 140, 76)))
    d.ellipse([440, 150, 584, 400], fill=rgba((110, 170, 90)))
item('swamp_herb', herb)
item('poison_sac', lambda d: (d.ellipse([180, 280, 844, 960], fill=rgba((126, 160, 70))), d.polygon([(400, 330), (624, 330), (580, 130), (444, 130)], fill=rgba((96, 120, 56))), d.ellipse([360, 520, 480, 640], fill=rgba((190, 230, 110))), d.ellipse([560, 640, 660, 740], fill=rgba((190, 230, 110)))))
def charm(d):
    d.arc([200, 20, 824, 560], 200, 340, fill=rgba((150, 110, 60)), width=36)
    d.polygon([(512, 360), (800, 600), (660, 920), (364, 920), (224, 600)], fill=rgba((90, 150, 140))); d.polygon([(512, 450), (680, 600), (600, 800), (424, 800), (344, 600)], fill=rgba((150, 210, 190)))
item('fen_charm', charm)

# ---- runes and essence
def rune(name, col, glyph):
    im, d = canvas(); d.rounded_rectangle([160, 160, 864, 864], 180, fill=rgba((150, 150, 160)))
    d.rounded_rectangle([230, 230, 794, 794], 130, fill=rgba((196, 196, 206))); glyph(d, col); save(spot(shade(im, 540, .22), 300, 300, 50), name)
def g_air(d, c):
    for y, w in ((420, 260), (520, 320), (620, 260)): d.arc([512 - w, y - 90, 512 + w - 40, y + 90], 200, 340, fill=rgba(c), width=40)
def g_water(d, c): d.polygon([(512, 260), (690, 560), (334, 560)], fill=rgba(c)); d.ellipse([334, 440, 690, 760], fill=rgba(c))
def g_earth(d, c): d.polygon([(512, 270), (730, 512), (512, 754), (294, 512)], fill=rgba(c)); d.polygon([(512, 360), (640, 512), (512, 664), (384, 512)], fill=rgba((196, 196, 206)))
def g_fire(d, c): d.polygon([(512, 250), (700, 540), (640, 740), (384, 740), (324, 540), (440, 420)], fill=rgba(c)); d.polygon([(512, 500), (590, 640), (512, 740), (434, 640)], fill=rgba((250, 210, 70)))
rune('air_rune', (130, 170, 230), g_air); rune('water_rune', (60, 110, 210), g_water); rune('earth_rune', (110, 150, 70), g_earth); rune('fire_rune', (226, 90, 50), g_fire)
im, d = canvas()
d.polygon([(200, 640), (300, 300), (560, 140), (820, 340), (840, 700), (520, 900)], fill=rgba((226, 226, 236))); d.polygon([(560, 140), (820, 340), (840, 700), (560, 520)], fill=rgba((176, 176, 196)))
d.polygon([(300, 300), (560, 140), (560, 520), (200, 640)], fill=rgba((244, 244, 250))); save(spot(shade(im, 700, .1), 380, 330, 50), 'rune_essence')

# ---- relics: site colour x shape (vase, idol, medallion)
SITES = [(196, 150, 90), (110, 150, 170), (150, 110, 160), (190, 90, 70)]
for a, col in enumerate(SITES, 1):
    for b in (1, 2, 3):
        im, d = canvas()
        if b == 1:
            d.polygon([(380, 160), (644, 160), (610, 300), (830, 520), (700, 900), (324, 900), (194, 520), (414, 300)], fill=rgba(col)); d.rectangle([340, 130, 684, 190], fill=rgba(lighter(col, .3)))
            d.rectangle([220, 520, 804, 580], fill=rgba(darker(col, .3))); d.rectangle([240, 700, 784, 750], fill=rgba(darker(col, .3)))
        elif b == 2:
            d.ellipse([340, 80, 684, 400], fill=rgba(col)); d.polygon([(300, 380), (724, 380), (800, 900), (224, 900)], fill=rgba(col)); d.rectangle([180, 880, 844, 960], fill=rgba(darker(col, .25)))
            d.ellipse([410, 200, 470, 260], fill=rgba(darker(col, .5))); d.ellipse([554, 200, 614, 260], fill=rgba(darker(col, .5))); d.rectangle([440, 300, 584, 330], fill=rgba(darker(col, .5)))
        else:
            d.arc([300, 20, 724, 460], 200, 340, fill=rgba(darker(col, .2)), width=34); d.ellipse([180, 300, 844, 964], fill=rgba(lighter(col, .1))); d.ellipse([290, 410, 734, 854], fill=rgba(col))
            d.polygon([(512, 480), (600, 632), (512, 784), (424, 632)], fill=rgba(lighter(col, .45)))
        save(spot(shade(im), 330, 330, 56), f'relic_{a}_{b}')

# ---- bows, staves, arrows
def bow(name, wood, string=(236, 232, 220), size=1.0, rig=False):
    im, d = canvas(); w = int(60 * size) + 20
    d.arc([180, 60, 1000, 960], 105, 255, fill=rgba(wood), width=w)
    if rig: d.arc([300, 120, 900, 900], 105, 255, fill=rgba(darker(wood, .3)), width=24)
    import math as m
    r = 410; cx, cy = 590, 510
    p1 = (cx + r * m.cos(m.radians(105)) * 1.0, cy + 450 * m.sin(m.radians(105))); p2 = (cx + r * m.cos(m.radians(255)), cy + 450 * m.sin(m.radians(255)))
    d.line([p1, p2], fill=rgba(string), width=14); d.rectangle([185, 470, 245, 560], fill=rgba((90, 60, 36)))
    save(shade(im, 620, .2), name)
bow('shortbow', (160, 110, 60), size=.8); bow('longbow', (126, 84, 46), size=1.1); bow('composite_bow', (190, 150, 70), size=1.0, rig=True)
def staff(name, orb, shaft, ornate):
    im, d = canvas(); d.line([220, 960, 700, 280], fill=rgba(shaft), width=70)
    if ornate:
        for ang in (0, 120, 240): d.line([760, 230, 760 + 160 * math.cos(math.radians(ang + 60)), 230 + 160 * math.sin(math.radians(ang + 60))], fill=rgba(darker(shaft, .2)), width=34)
        d.polygon([(760, 40), (900, 230), (760, 420), (620, 230)], fill=rgba(orb)); d.polygon([(760, 90), (860, 230), (760, 370), (680, 230)], fill=rgba(lighter(orb, .45)))
    else:
        d.ellipse([610, 140, 890, 420], fill=rgba(orb)); d.ellipse([660, 190, 760, 290], fill=rgba(lighter(orb, .5)))
    save(shade(im, 640, .2), name)
staff('apprentice_staff', (110, 170, 230), (160, 110, 60), False); staff('mage_staff', (170, 100, 220), (110, 78, 90), False); staff('battle_staff', (230, 90, 70), (70, 60, 70), True)
for name, tip in (('bronze_arrow', (205, 127, 50)), ('iron_arrow', (120, 126, 138)), ('steel_arrow', (186, 198, 214))):
    im, d = canvas(); d.line([160, 880, 800, 240], fill=rgba((160, 110, 60)), width=40)
    d.polygon([(880, 160), (800, 320), (720, 240)], fill=rgba(tip)); d.polygon([(920, 120), (840, 280), (760, 200)], fill=rgba(tip))
    for k in range(3): d.polygon([(170 + k * 70, 870 - k * 70), (60 + k * 70, 860 - k * 70), (180 + k * 70, 740 - k * 70)], fill=rgba(RED if k == 0 else (236, 226, 200)))
    save(shade(im, 620, .2), name)

# ---- fish and shellfish
def fish(d, col, belly, long=False, bill=False, fin=False, dark=False):
    cx, cy = 560, 520; L = 340 if not long else 400; H = 190 if not long else 80
    d.polygon([(cx - L + 40, cy), (cx - L - 120, cy - 170 if not long else cy - 90), (cx - L - 120, cy + 170 if not long else cy + 90)], fill=rgba(darker(col, .12)))
    d.ellipse([cx - L, cy - H, cx + L - 60, cy + H], fill=rgba(col)); d.pieslice([cx - L, cy - H + 60, cx + L - 60, cy + H], 0, 180, fill=rgba(belly))
    if fin: d.polygon([(cx - 80, cy - H + 20), (cx + 120, cy - H - 150), (cx + 190, cy - H + 30)], fill=rgba(darker(col, .2)))
    elif not long: d.polygon([(cx - 120, cy - H + 14), (cx, cy - H - 80), (cx + 140, cy - H + 14)], fill=rgba(darker(col, .2)))
    if bill: d.polygon([(cx + L - 70, cy - 24), (cx + L + 120, cy), (cx + L - 70, cy + 24)], fill=rgba((170, 180, 196)))
    d.ellipse([cx + L - 230, cy - 50, cx + L - 170, cy + 10], fill=rgba((24, 20, 24)))
def raw_cooked(species, col, cooked_col, belly=(232, 226, 210), **kw):
    for cooked in (False, True):
        im, d = canvas(); fish(d, cooked_col if cooked else col, (222, 190, 120) if cooked else belly, **kw)
        if cooked:
            for k in range(3): d.line([380 + k * 130, 390, 330 + k * 130, 640], fill=rgba((110, 66, 34)), width=26)
        save(spot(shade(im, 560, .2), 360, 430, 46), f"{'cooked' if cooked else 'raw'}_{species}")
for sp, col, kw in (('carp', (150, 150, 90), {}), ('tench', (96, 130, 90), {}), ('eel', (84, 96, 80), {'long': True}), ('trout', (150, 140, 120), {}),
                    ('salmon', (226, 130, 110), {}), ('pike', (100, 134, 70), {'long': True}), ('sardine', (150, 170, 190), {}), ('herring', (130, 156, 180), {}),
                    ('tuna', (70, 96, 150), {}), ('swordfish', (86, 110, 150), {'bill': True}), ('shark', (120, 130, 146), {'fin': True})):
    raw_cooked(sp, col, (196, 140, 80), **kw)
def shrimp(cooked):
    im, d = canvas(); c = (230, 100, 70) if cooked else (176, 150, 150)
    d.arc([180, 160, 900, 880], 170, 400, fill=rgba(c), width=190)
    for k in range(5): d.line([300 + k * 110, 760 - k * 8, 280 + k * 110, 880], fill=rgba(darker(c, .2)), width=18)
    d.polygon([(800, 700), (960, 640), (940, 820)], fill=rgba(darker(c, .15))); d.ellipse([340, 190, 420, 270], fill=rgba((30, 24, 28)))
    save(spot(shade(im, 560, .2), 400, 280, 40), 'cooked_shrimp' if cooked else 'raw_shrimp')
shrimp(False); shrimp(True)
def crabby(name, c, size=1.0, spikes=False):
    im, d = canvas()
    for s in (-1, 1):
        for k in range(3): d.line([512 + s * 200, 600 + k * 60, 512 + s * (420 + k * 20), 760 + k * 70], fill=rgba(darker(c, .25)), width=30)
        d.ellipse([512 + s * 330 - 150, 250 - 120, 512 + s * 330 + 150, 250 + 120], fill=rgba(lighter(c, .08))); d.polygon([(512 + s * 300, 190), (512 + s * 460, 90), (512 + s * 410, 270)], fill=rgba(darker(c, .35)))
    r = int(330 * size); d.ellipse([512 - r, 600 - int(r * .7), 512 + r, 600 + int(r * .7)], fill=rgba(c))
    if spikes:
        for x in range(-4, 5): d.polygon([(512 + x * 70 - 24, 600 - int(r * .66)), (512 + x * 70 + 24, 600 - int(r * .66)), (512 + x * 70, 600 - int(r * .66) - 70)], fill=rgba(darker(c, .2)))
    d.ellipse([410, 520, 460, 570], fill=rgba((30, 24, 28))); d.ellipse([564, 520, 614, 570], fill=rgba((30, 24, 28)))
    save(spot(shade(im), 380, 540, 50), name)
crabby('raw_crab', (176, 130, 110)); crabby('cooked_crab', (226, 104, 70)); crabby('raw_king_crab', (150, 96, 80), 1.15, True); crabby('cooked_king_crab', (216, 88, 60), 1.15, True)
def lobster(cooked):
    im, d = canvas(); c = (226, 96, 66) if cooked else (70, 90, 130)
    for s in (-1, 1):
        d.line([512, 380, 512 + s * 270, 200], fill=rgba(c), width=60); d.ellipse([512 + s * 270 - 130, 80, 512 + s * 270 + 130, 280], fill=rgba(lighter(c, .08))); d.polygon([(512 + s * 300, 140), (512 + s * 430, 40), (512 + s * 400, 200)], fill=rgba(darker(c, .35)))
        for k in range(3): d.line([512 + s * 90, 500 + k * 70, 512 + s * 250, 560 + k * 80], fill=rgba(darker(c, .25)), width=24)
    d.ellipse([360, 300, 664, 640], fill=rgba(c))
    for k in range(4): d.rounded_rectangle([390 + k * 6, 620 + k * 80, 634 - k * 6, 690 + k * 80], 30, fill=rgba(darker(c, .12 * k)))
    d.polygon([(400, 980), (624, 980), (700, 900), (324, 900)], fill=rgba(darker(c, .3)))
    save(spot(shade(im), 400, 400, 46), 'cooked_lobster' if cooked else 'raw_lobster')
lobster(False); lobster(True)

# ---- tinted tiers 4 to 8 from the steel set (logs from oak logs)
TIER_HUES = {4: (0.38, 0.55), 5: (0.55, 0.6), 6: (0.75, 0.55), 7: (0.0, 0.62), 8: (0.12, 0.7)}   # hue, saturation
def tint(src, name, hue, sat, bright=1.0):
    im = Image.open(OUT + src + '.png').convert('RGBA'); px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a == 0: continue
            h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
            # keep the dark outlines and leather grips as they are; recolour the metal and the wood
            if s > 0.45 and 0.0 < h < 0.12: continue
            r2, g2, b2 = colorsys.hls_to_rgb(hue, min(1, l * bright), sat); px[x, y] = (int(r2 * 255), int(g2 * 255), int(b2 * 255), a)
    im.save(OUT + name + '.png')
for n, (hue, sat) in TIER_HUES.items():
    for piece in ('sword', 'helmet', 'boots', 'gloves', 'shield', 'legs', 'body'):
        tint('steel_' + piece, f'tier{n}_{piece}', hue, sat)
    if n >= 6:
        for piece in ('dagger', 'mace'): tint('steel_' + piece, f'tier{n}_{piece}', hue, sat)
    tint('steel_bar', f'tier{n}_bar', hue, sat); tint('logs_oak', f'tier{n}_logs', hue, sat * .8)
    tint('iron', f'tier{n}_ore', hue, sat * .9)
# ---- silver jewellery base items (D76): a thin ring, a necklace ring with a smaller radius, and a small silver key with two teeth
SILVER = (213, 212, 209)
def ring_icon(outer, inner):
    return lambda d: (d.ellipse([512 - outer, 512 - outer, 512 + outer, 512 + outer], fill=rgba(SILVER)), d.ellipse([512 - inner, 512 - inner, 512 + inner, 512 + inner], fill=(0, 0, 0, 0)))
def ring_item(name, outer, inner):
    im, d = canvas(); d.ellipse([512 - outer, 512 - outer, 512 + outer, 512 + outer], fill=rgba(SILVER))
    hole = Image.new('L', (S, S), 255); ImageDraw.Draw(hole).ellipse([512 - inner, 512 - inner, 512 + inner, 512 + inner], fill=0)
    a = im.split()[3]; a = Image.composite(a, Image.new('L', (S, S), 0), hole); im.putalpha(a)
    save(spot(shade(im, 540, .22), 330, 330, 56), name)
ring_item('silver_ring', 330, 235)
ring_item('silver_necklace', 270, 190)
def key(d):
    d.ellipse([110, 340, 440, 670], fill=rgba(SILVER)); d.ellipse([190, 420, 360, 590], fill=(0, 0, 0, 0))
    d.rounded_rectangle([420, 470, 900, 540], 30, fill=rgba(SILVER))
    d.rectangle([700, 520, 770, 700], fill=rgba(SILVER)); d.rectangle([820, 520, 890, 660], fill=rgba(SILVER))
im, d = canvas(); key(d); save(spot(shade(im, 540, .22), 250, 380, 50), 'silver_key')
print('done')
