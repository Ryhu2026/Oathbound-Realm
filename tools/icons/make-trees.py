"""Tree icons (D83): one tree per wood, made from the Normal Tree (src/assets/icons/tree.png, drawn without an outline).
Run: python3 tools/icons/make-trees.py   The leaves and the trunk are recoloured separately; the flat shading of the Normal Tree is kept.
The log stacks of every wood are drawn in make-set.py."""
from PIL import Image
import colorsys, numpy as np
OUT = 'src/assets/icons/'
base = Image.open(OUT + 'tree.png').convert('RGBA'); W, H = base.size
# wood: (leaf hue, saturation, lightness factor), (trunk hue, saturation, lightness factor)
TREES = {
    'oak': ((0.27, 0.55, 0.62), (0.07, 0.50, 0.75)),
    'willow': ((0.22, 0.50, 1.15), (0.14, 0.30, 1.0)),
    'amberwood': ((0.055, 0.9, 0.98), (0.02, 0.55, 0.80)),
    'duskwood': ((0.64, 0.45, 0.30), (0.65, 0.30, 0.30)),
    'elderwood': ((0.45, 0.55, 0.55), (0.50, 0.30, 0.55)),
    'prismwood': ((0.54, 0.75, 1.28), (0.55, 0.35, 1.15)),
    'aetherbark': ((0.76, 0.52, 1.0), (0.74, 0.35, 0.85)),
}
def recolour(canopy, trunk):
    a = np.array(base).astype(float); out = a.copy()
    for y in range(H):
        for x in range(W):
            r, g, b, al = a[y, x]
            if al == 0: continue
            h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
            th, ts, k = canopy if (0.15 < h < 0.45 and s > 0.18) else trunk
            rr, gg, bb = colorsys.hls_to_rgb(th, max(0, min(1, l * k)), ts); out[y, x, :3] = (rr * 255, gg * 255, bb * 255)
    return Image.fromarray(out.astype(np.uint8))
for wood, (canopy, trunk) in TREES.items():
    recolour(canopy, trunk).save(OUT + 'tree_' + wood + '.png')
print('done')
