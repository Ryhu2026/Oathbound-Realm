"""Mithril icons (D66): the steel set and the iron ore tinted light blue.
Run: python3 tools/icons/make-mithril.py   Same recolour as the tiers in make-backlog.py: the metal changes, leather grips and outlines stay."""
from PIL import Image
import colorsys
OUT = 'src/assets/icons/'
HUE, SAT, BRIGHT = 0.53, 0.85, 1.12   # light blue, clearly bluer than the tier 5 placeholder
def tint(src, name, keep_brown=True):
    im = Image.open(OUT + src + '.png').convert('RGBA'); px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a == 0: continue
            h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
            if keep_brown and s > 0.45 and 0.0 < h < 0.12: continue
            r2, g2, b2 = colorsys.hls_to_rgb(HUE, min(1, l * BRIGHT), SAT); px[x, y] = (int(r2 * 255), int(g2 * 255), int(b2 * 255), a)
    im.save(OUT + name + '.png')
for piece in ('sword', 'dagger', 'mace', 'helmet', 'boots', 'gloves', 'shield', 'legs', 'body', 'bar'):
    tint('steel_' + piece, 'mithril_' + piece)
tint('iron', 'mithril_ore', keep_brown=False)   # the ore's nuggets are brown in the iron icon, so they are recoloured too

# Silver (D67): whitish, brighter than the pale grey of tin and the steel bar
def recolour(src, name, hue, sat, bright, keep_brown=False):
    global HUE, SAT, BRIGHT
    HUE, SAT, BRIGHT = hue, sat, bright; tint(src, name, keep_brown)
recolour('iron', 'silver_ore', 0.6, 0.08, 1.45)
recolour('steel_bar', 'silver_bar', 0.1, 0.05, 0.98)
# Gold (D69): golden yellow
recolour('iron', 'gold_ore', 0.12, 0.9, 1.1)
recolour('steel_bar', 'gold_bar', 0.105, 1.5, 0.92)
# Adamantite (#005c33, dark green) and Oricalcum (#af3711, rust orange) (D70): the steel set and the iron ore, tinted
for metal, hue, sat, bright in (('adamantite', 0.4257, 1.0, 0.36), ('oricalcum', 0.040, 0.82, 0.68)):
    for piece in ('sword', 'dagger', 'mace', 'helmet', 'boots', 'gloves', 'shield', 'legs', 'body', 'bar'):
        recolour('steel_' + piece, metal + '_' + piece, hue, sat, bright, keep_brown=True)
    recolour('iron', metal + '_ore', hue, sat, bright)
# Titanite (violet) and Cinderite (ash grey) (D81): the steel set and the iron ore, tinted
for metal, hue, sat, bright in (('titanite', 0.76, 0.55, 0.85), ('cinderite', 0.02, 0.12, 0.5)):
    for piece in ('sword', 'dagger', 'mace', 'helmet', 'boots', 'gloves', 'shield', 'legs', 'body', 'bar'):
        recolour('steel_' + piece, metal + '_' + piece, hue, sat, bright, keep_brown=True)
    recolour('iron', metal + '_ore', hue, sat, bright)
print('done')
