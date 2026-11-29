#!/usr/bin/env python3
"""v18: three small corrections to the sprite sheets, so the art stops contradicting the setting (985, before
the settlers' conversion). Run once; kept for the record of what was changed and how.

  folio 5      the "rune stone" was drawn as a gravestone with a Latin cross: the letter and cross are painted
               out with the stone's own grey and three runes (f, u, th) are cut in their place
  workshops 10 the hof carried a cross on its gable: removed
  landmarks 8  the great hof carried a cross on its spire: removed, the spire given a plain point

Applied to both art styles (Carta and Painted share the same boxes). Not changed: the Painted hof's yard still
shows cross-shaped markers.

    node tools/sprite-rects.mjs > /tmp/rects.json && python3 tools/art-edits.py /tmp/rects.json
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

root = Path(__file__).resolve().parent.parent
rects = json.load(open(sys.argv[1]))

def sprite(im, atlas, i):
    r = rects[atlas][i]; k = im.size[0] / r['iw']
    return int(round(r['x'] * k)), int(round(r['y'] * k)), k

def rune_stone(im):
    ox, oy, k = sprite(im, 'folio', 5)
    s = k / 0.75  # the boxes below were measured on the Carta sheet, where k is 0.75
    a = np.array(im).astype(np.int32)
    x0, x1, y0, y1 = [int(round(v * s)) for v in (41, 63, 39, 100)]
    reg = a[oy + y0:oy + y1, ox + x0:ox + x1]
    lum = reg[:, :, :3].sum(axis=2) / 3
    base = np.median(lum)
    ink = lum < base - 22  # the carved letter and cross
    # paint each ink pixel with the median of the stone around it
    h, w = ink.shape
    grown = ink.copy()
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            grown |= np.roll(np.roll(ink, dy, 0), dx, 1)
    out = reg.copy()
    for y, x in zip(*np.where(grown)):
        ya, yb, xa, xb = max(0, y - 5), min(h, y + 6), max(0, x - 5), min(w, x + 6)
        patch = reg[ya:yb, xa:xb][~grown[ya:yb, xa:xb]]
        if len(patch): out[y, x, :3] = np.median(patch[:, :3], axis=0)
    a[oy + y0:oy + y1, ox + x0:ox + x1] = out
    im2 = Image.fromarray(a.astype(np.uint8), 'RGBA')
    # three runes, cut at four times the size and scaled down so the strokes are soft like the rest of the ink
    S = 4
    W, H = int((x1 - x0) * S), int((y1 - y0) * S)
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(layer)
    inkc = (74, 66, 60, 215)
    u = s * S  # one sheet pixel
    def strokes(top, lines):
        for (xa, ya), (xb, yb) in lines:
            d.line(((6 + xa) * u, (top + ya) * u, (6 + xb) * u, (top + yb) * u), fill=inkc, width=max(2, int(round(1.5 * u))))
    strokes(5, [((2, 0), (2, 14)), ((2, 6), (8, 1)), ((2, 10), (8, 5))])            # f
    strokes(23, [((2, 0), (2, 14)), ((2, 0), (8, 6)), ((8, 6), (8, 14))])           # u
    strokes(41, [((3, 0), (3, 14)), ((3, 3), (8, 7)), ((8, 7), (3, 11))])           # th
    layer = layer.resize((x1 - x0, y1 - y0), Image.LANCZOS)
    im2.alpha_composite(layer, (ox + x0, oy + y0))
    return im2

def hof(im):
    ox, oy, k = sprite(im, 'workshops', 10)
    a = np.array(im)
    for y in range(57, 90):
        for x in range(182, 206):
            if y < 80.8 + 0.8 * (x - 185) + 0.5:  # above the roof's edge
                a[oy + int(y * k):oy + int((y + 1) * k) + 1, ox + int(x * k):ox + int((x + 1) * k) + 1, 3] = 0
    return Image.fromarray(a, 'RGBA')

def great_hof(im):
    ox, oy, k = sprite(im, 'landmarks', 8)
    a = np.array(im)
    dark = a[oy + int(93 * k), ox + int(160 * k)].copy()
    a[oy + int(66 * k):oy + int(91 * k), ox + int(150 * k):ox + int(176 * k), 3] = 0
    im2 = Image.fromarray(a, 'RGBA'); d = ImageDraw.Draw(im2)
    d.polygon([(ox + 158.5 * k, oy + 91 * k), (ox + 167 * k, oy + 91 * k), (ox + 162.7 * k, oy + 83 * k)], fill=(int(dark[0]), int(dark[1]), int(dark[2]), 255))
    return im2

for style in ('carta', 'classic'):
    for name, fn in (('folio', rune_stone), ('workshops', hof), ('landmarks', great_hof)):
        p = root / 'public/art' / style / f'{name}.webp'
        im = fn(Image.open(p).convert('RGBA'))
        im.save(p, 'WEBP', quality=92, alpha_quality=100, method=6, exact=True)
        print(style, name, p.stat().st_size)
