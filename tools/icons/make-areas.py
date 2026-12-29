"""Draws the four combat area icons (D89). Run: python3 tools/icons/make-areas.py
Same style as make-set.py: flat fills, a darker right half, one light spot, no outlines."""
from PIL import Image, ImageDraw
S = 1024
OUT = 'src/assets/icons/'
def canvas():
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); return im, ImageDraw.Draw(im)
def save(im, name): im.resize((256, 256), Image.LANCZOS).save(OUT + name + '.png')
def shade(im, strength=0.22):
    mask = Image.new('L', (S, S), 0); ImageDraw.Draw(mask).rectangle([512, 0, S, S], fill=255)
    m = Image.composite(mask, Image.new('L', (S, S), 0), im.split()[3])
    sh = Image.new('RGBA', (S, S), (0, 0, 0, int(255 * strength))); out = Image.new('RGBA', (S, S), (0, 0, 0, 0)); out.paste(sh, (0, 0), m)
    return Image.alpha_composite(im, out)
def spot(im, x, y, r):
    l = Image.new('RGBA', (S, S), (0, 0, 0, 0)); ImageDraw.Draw(l).ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, 110)); return Image.alpha_composite(im, l)

# Sunlit Commons: a sun over a green hill.
im, d = canvas()
d.ellipse([560, 140, 860, 440], fill=(240, 196, 70, 255))
d.pieslice([120, 520, 960, 1400], 180, 360, fill=(118, 168, 84, 255)); d.pieslice([60, 660, 640, 1260], 180, 360, fill=(96, 148, 70, 255)); d.rectangle([60, 950, 960, 960], fill=(96, 148, 70, 255))
im = spot(shade(im), 300, 720, 70); save(im, 'area_sunlit_commons')
# Weeping Barrows: a grey burial mound with a standing stone.
im, d = canvas()
d.pieslice([100, 470, 924, 1290], 180, 360, fill=(120, 128, 112, 255))
d.rounded_rectangle([450, 230, 580, 700], 40, fill=(150, 150, 156, 255))
d.rectangle([60, 870, 964, 900], fill=(86, 94, 80, 255))
im = spot(shade(im), 300, 760, 60); save(im, 'area_weeping_barrows')
# Soot-Choked Grotto: a rock face with a dark cave mouth.
im, d = canvas()
d.polygon([(80, 900), (260, 280), (520, 140), (780, 300), (950, 900)], fill=(112, 96, 86, 255))
d.pieslice([300, 480, 724, 1180], 180, 360, fill=(36, 30, 32, 255)); d.rectangle([300, 830, 724, 900], fill=(36, 30, 32, 255))
im = spot(shade(im), 380, 360, 60); save(im, 'area_soot_choked_grotto')
# Harrowfen Reedlands: reeds standing in dark water.
im, d = canvas()
d.ellipse([60, 700, 964, 960], fill=(64, 104, 108, 255))
for x, h in ((300, 260), (420, 170), (540, 230), (660, 300), (760, 200)):
    d.rounded_rectangle([x - 18, h, x + 18, 830], 18, fill=(120, 140, 70, 255))
    d.rounded_rectangle([x - 36, h - 10, x + 36, h + 150], 36, fill=(140, 96, 56, 255))
im = spot(shade(im), 340, 300, 50); save(im, 'area_harrowfen_reedlands')
