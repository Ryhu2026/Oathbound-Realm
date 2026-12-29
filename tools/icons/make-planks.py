"""Plank icons (D84): a stack of three boards in the colour of each wood (the colours of the log stacks in make-set.py).
Run: python3 tools/icons/make-planks.py   Same flat style: one fill, a lighter end, a darker right half, a few grain lines."""
from PIL import Image, ImageDraw
S = 1024
OUT = 'src/assets/icons/'
WOODS = {'plank': (160, 110, 60), 'oak_plank': (98, 62, 32), 'willow_plank': (112, 158, 84), 'amberwood_plank': (214, 92, 30),
         'duskwood_plank': (30, 36, 66), 'elderwood_plank': (28, 88, 74), 'prismwood_plank': (140, 204, 238), 'aetherbark_plank': (144, 104, 204)}
def lighter(c, k): return tuple(int(v + (255 - v) * k) for v in c[:3]) + (255,)
def darker(c, k): return tuple(int(v * (1 - k)) for v in c[:3]) + (255,)
def rgba(c): return tuple(c[:3]) + (255,)
for name, base in WOODS.items():
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    # three boards, the middle one pushed out to the right so the stack looks stacked, not drawn as a block
    for (x0, y0, x1) in ((150, 600, 830), (210, 430, 890), (150, 260, 830)):
        d.rounded_rectangle([x0, y0, x1, y0 + 150], 30, fill=rgba(base))
        d.rounded_rectangle([x0, y0, x0 + 110, y0 + 150], 30, fill=lighter(base, .38))   # the cut end
        for gx in (x0 + 260, x0 + 440):
            d.line([gx, y0 + 40, gx + 150, y0 + 40], fill=darker(base, .22), width=10)
            d.line([gx + 40, y0 + 100, gx + 190, y0 + 100], fill=darker(base, .22), width=10)
    mask = Image.new('L', (S, S), 0); ImageDraw.Draw(mask).rectangle([600, 0, S, S], fill=255)
    m = Image.composite(mask, Image.new('L', (S, S), 0), im.split()[3])
    sh = Image.new('RGBA', (S, S), (0, 0, 0, 51)); shade = Image.new('RGBA', (S, S), (0, 0, 0, 0)); shade.paste(sh, (0, 0), m)
    Image.alpha_composite(im, shade).resize((256, 256), Image.LANCZOS).save(OUT + name + '.png')
print('done')
