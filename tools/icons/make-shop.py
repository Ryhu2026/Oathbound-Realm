"""Draws the two Shop icons that no item already has (D88): a crescent moon for Longer Rest and a hero head for the Extra Character Slot.
Run: python3 tools/icons/make-shop.py   Same style as make-set.py: flat fills, a darker right half, one light spot, no outlines."""
from PIL import Image, ImageDraw
S = 1024
OUT = 'src/assets/icons/'
def canvas():
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); return im, ImageDraw.Draw(im)
def save(im, name): im.resize((256, 256), Image.LANCZOS).save(OUT + name + '.png')
def shade(im, strength=0.25):
    mask = Image.new('L', (S, S), 0); ImageDraw.Draw(mask).rectangle([512, 0, S, S], fill=255)
    m = Image.composite(mask, Image.new('L', (S, S), 0), im.split()[3])
    sh = Image.new('RGBA', (S, S), (0, 0, 0, int(255 * strength))); out = Image.new('RGBA', (S, S), (0, 0, 0, 0)); out.paste(sh, (0, 0), m)
    return Image.alpha_composite(im, out)
def spot(im, x, y, r):
    l = Image.new('RGBA', (S, S), (0, 0, 0, 0)); ImageDraw.Draw(l).ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, 120)); return Image.alpha_composite(im, l)

# Crescent moon with two small stars.
im, d = canvas()
moon = Image.new('L', (S, S), 0); md = ImageDraw.Draw(moon)
md.ellipse([200, 160, 820, 780], fill=255); md.ellipse([380, 100, 960, 680], fill=0)
body = Image.new('RGBA', (S, S), (238, 204, 96, 255)); im.paste(body, (0, 0), moon)
for x, y, r in ((780, 250, 46), (860, 520, 32)):
    ImageDraw.Draw(im).ellipse([x - r, y - r, x + r, y + r], fill=(238, 204, 96, 255))
im = spot(shade(im), 330, 430, 70)
save(im, 'shop_rest')

# Hero head and shoulders.
im, d = canvas()
d.ellipse([160, 640, 864, 1180], fill=(86, 112, 150, 255))
d.ellipse([312, 150, 712, 600], fill=(226, 184, 140, 255))
d.pieslice([292, 120, 732, 520], 180, 360, fill=(110, 70, 44, 255))
im = spot(shade(im), 440, 330, 60)
save(im, 'shop_character')
