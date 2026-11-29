#!/usr/bin/env python3
"""v19: replace the three sprites that still contradicted the setting (985, before the settlers' conversion),
using art already in the game's own style:

  workshops 10  Harbor hof        was a tiled chapel with grave markers. Now the timber hall of the Guard hall
                                  (norse 2) under a turf roof, its shields and banner painted out, with carved
                                  crossed gable boards.
  landmarks 8   Great hof         was a stone church with a steeple. Now the same hall, larger, under dark tarred
                                  shingles, with carved gable boards and a ring of standing stones.
  landmarks 1   Threshing floor   was a windmill (windmills reached Scandinavia some two centuries after 985).
                                  Now a paved threshing floor with haystacks and quern stones (folio 1 and 14).

Applied to both art styles; each uses its own sheets. Run once from a clean checkout of the v18 sheets:
    node tools/sprite-rects.mjs > /tmp/rects.json && python3 tools/art-edits-v19.py /tmp/rects.json [outdir]
With outdir the edited sheets are written there instead of over public/art (for a look first).
"""
import json, sys, colorsys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

root = Path(__file__).resolve().parent.parent
rects = json.load(open(sys.argv[1]))
outdir = Path(sys.argv[2]) if len(sys.argv) > 2 else None


def box(im, atlas, i):
    r = rects[atlas][i]
    k = im.size[0] / r['iw']
    return [int(round(v * k)) for v in (r['x'], r['y'], r['x'] + r['w'], r['y'] + r['h'])]


def crop(im, atlas, i):
    return im.crop(box(im, atlas, i))


def inpaint(a, mask, radius=6, rounds=3):
    """Fill masked pixels with the median colour of unmasked neighbours, growing inward."""
    h, w = mask.shape
    m = mask.copy()
    for _ in range(rounds):
        ys, xs = np.where(m)
        if not len(ys):
            break
        out = a.copy()
        filled = np.zeros_like(m)
        for y, x in zip(ys, xs):
            y0, y1, x0, x1 = max(0, y - radius), min(h, y + radius + 1), max(0, x - radius), min(w, x + radius + 1)
            win = a[y0:y1, x0:x1][~m[y0:y1, x0:x1] & (a[y0:y1, x0:x1, 3] > 200)]
            if len(win) >= 6:
                out[y, x, :3] = np.median(win[:, :3], axis=0)
                out[y, x, 3] = 255
                filled[y, x] = True
        a[:] = out
        m &= ~filled
    return a


def hall_without_arms(hall):
    """The Guard hall's timber hall with its shields and banner painted out (the spear rack stays: painting it
    out smeared the doorway)."""
    a = np.array(hall).astype(np.int32)
    H, W = a.shape[:2]
    s = W / 503  # coordinates below were read on the 503-px Carta crop
    m = np.zeros((H, W), bool)
    yy, xx = np.mgrid[0:H, 0:W]
    for cx, cy in ((124, 241), (165, 259), (257, 305), (313, 333)):  # shields
        m |= (xx - cx * s) ** 2 + (yy - cy * s) ** 2 < (19 * s) ** 2
    m |= (xx > 188 * s) & (xx < 232 * s) & (yy > 246 * s) & (yy < 286 * s)  # banner
    m |= (xx > 189 * s) & (xx < 199 * s) & (yy > 246 * s) & (yy < 390 * s)  # banner pole
    a = inpaint(a, m, radius=int(7 * s) + 2, rounds=6)
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')


def recolour_roof(img, hue, sat, val, region):
    """Shift the roof's light thatch to another material. region(x, y) says which pixels are roof."""
    a = np.array(img).astype(np.float32) / 255
    H, W = a.shape[:2]
    out = a.copy()
    for y in range(H):
        for x in range(W):
            r, g, b, al = a[y, x]
            if al < 0.5 or not region(x / W, y / H):
                continue
            h, l, sv = colorsys.rgb_to_hls(r, g, b)
            if l < 0.22:  # ink lines stay ink
                continue
            nr, ng, nb = colorsys.hls_to_rgb(hue, min(1, l * val), min(1, sv * sat + 0.08))
            out[y, x, :3] = (nr, ng, nb)
    return Image.fromarray((out * 255).astype(np.uint8), 'RGBA')


def inside(poly, x, y):
    c = False
    for (x1, y1), (x2, y2) in zip(poly, poly[1:] + poly[:1]):
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            c = not c
    return c


# The roof plane (ridge, gable end, eave) and the thatch of the near gable, as fractions of the hall's crop.
ROOF = [(0.385, 0.0), (0.83, 0.205), (0.665, 0.73), (0.205, 0.475)]
GABLE = [(0.80, 0.21), (0.895, 0.355), (0.77, 0.42)]


def roof_region(fx, fy):
    return inside(ROOF, fx, fy) or inside(GABLE, fx, fy)


def gable_boards(img, ink):
    """Carved crossed boards at the near gable's peak, ending in two curled heads."""
    W, H = img.size
    S = 4
    big = Image.new('RGBA', (W * S, H * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(big)
    px, py = 0.775 * W * S, 0.205 * H * S  # the gable peak
    L = 0.09 * W * S
    lw = max(3, int(0.012 * W * S))
    for sx in (-1, 1):
        x2, y2 = px + sx * L * 0.55, py - L
        d.line((px - sx * L * 0.12, py + L * 0.18, x2, y2), fill=ink, width=lw)
        # a curled head
        r = L * 0.16
        d.arc((x2 - r + sx * r * 0.6, y2 - r, x2 + r + sx * r * 0.6, y2 + r), 180 if sx > 0 else 0, 360 if sx > 0 else 180, fill=ink, width=lw)
    big = big.resize((W, H), Image.LANCZOS)
    out = img.copy()
    out.alpha_composite(big)
    return out


def standing_stones(img, stone, n=5):
    W, H = img.size
    out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    st = stone.copy()
    st.thumbnail((int(W * 0.13), int(H * 0.13)), Image.LANCZOS)
    cx, cy, rx, ry = 0.5 * W, 0.86 * H, 0.47 * W, 0.12 * H
    import math
    spots = [(-0.95, 0.1), (-0.6, 0.75), (0.25, 0.95), (0.8, 0.55), (0.98, -0.05)][:n]
    for ux, uy in spots:
        out.alpha_composite(st, (int(cx + ux * rx - st.size[0] / 2), int(cy + uy * ry - st.size[1])))
    out.alpha_composite(img)
    return out


def place(sheet, atlas, i, img, scale=1.0):
    """Clear the sprite's box and draw img in it, scaled to fit, standing on the box's bottom centre."""
    x0, y0, x1, y1 = box(sheet, atlas, i)
    bw, bh = x1 - x0, y1 - y0
    f = min(bw / img.size[0], bh / img.size[1]) * scale
    im = img.resize((max(1, int(img.size[0] * f)), max(1, int(img.size[1] * f))), Image.LANCZOS)
    a = np.array(sheet)
    a[y0:y1, x0:x1, 3] = 0
    sheet = Image.fromarray(a, 'RGBA')
    sheet.alpha_composite(im, (x0 + (bw - im.size[0]) // 2, y1 - im.size[1]))
    return sheet


def threshing_floor(sheets, w, h, ink):
    folio = sheets['folio']
    hay = crop(folio, 'folio', 1)
    rocks = crop(folio, 'folio', 14)
    S = 2
    W, H = w * S, h * S
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # grass diamond, like every building's ground
    cx, cy = W / 2, H * 0.80
    rx, ry = W * 0.47, H * 0.17
    grass = (148, 170, 104, 255) if ink[0] < 80 else (140, 166, 98, 255)
    d.polygon([(cx - rx, cy), (cx, cy - ry), (cx + rx, cy), (cx, cy + ry)], fill=grass, outline=ink, width=3 * S)
    # the paved round floor
    fx, fy = W * 0.36, H * 0.83
    frx, fry = W * 0.27, H * 0.09
    d.ellipse((cx - frx, cy - fry, cx + frx, cy + fry), fill=(196, 182, 150, 255), outline=ink, width=3 * S)
    import math, random
    rnd = random.Random(985)
    for k in range(26):
        ang = rnd.random() * math.tau
        rr = math.sqrt(rnd.random()) * 0.86
        sx, sy = cx + math.cos(ang) * frx * rr, cy + math.sin(ang) * fry * rr
        sw, sh = W * 0.022, H * 0.01
        d.ellipse((sx - sw, sy - sh, sx + sw, sy + sh), outline=(120, 104, 80, 255), width=S)
    # scattered straw on the floor
    for k in range(40):
        ang = rnd.random() * math.tau
        rr = math.sqrt(rnd.random()) * 0.9
        sx, sy = cx + math.cos(ang) * frx * rr, cy + math.sin(ang) * fry * rr
        dx = rnd.uniform(-1, 1) * W * 0.02
        d.line((sx, sy, sx + dx, sy + abs(dx) * 0.3), fill=(214, 182, 96, 255), width=S)
    def put(src, fx, fy, fw):
        s = src.copy()
        sc = fw * W / s.size[0]
        s = s.resize((int(s.size[0] * sc), int(s.size[1] * sc)), Image.LANCZOS)
        img.alpha_composite(s, (int(fx * W - s.size[0] / 2), int(fy * H - s.size[1])))
    put(hay, 0.24, 0.80, 0.26)
    put(rocks, 0.53, 0.86, 0.28)
    put(hay, 0.78, 0.80, 0.24)
    put(hay, 0.56, 0.72, 0.22)
    return img.resize((w, h), Image.LANCZOS)


for style in ('carta', 'classic'):
    sheets = {n: Image.open(root / 'public/art' / style / f'{n}.webp').convert('RGBA') for n in ('norse', 'workshops', 'landmarks', 'folio')}
    ink = (52, 40, 32, 255) if style == 'carta' else (40, 32, 26, 255)
    hall = hall_without_arms(crop(sheets['norse'], 'norse', 2))
    stone = crop(sheets['folio'], 'folio', 14)
    # Harbor hof: turf roof
    hof = gable_boards(recolour_roof(hall, 0.25, 0.42, 0.84, roof_region), ink)
    sheets['workshops'] = place(sheets['workshops'], 'workshops', 10, hof)
    # Great hof: dark tarred shingles, a ring of stones
    great = gable_boards(recolour_roof(hall, 0.02, 0.35, 0.62, roof_region), ink)
    great = standing_stones(great, stone)
    sheets['landmarks'] = place(sheets['landmarks'], 'landmarks', 8, great)
    # Threshing floor in place of the windmill
    x0, y0, x1, y1 = box(sheets['landmarks'], 'landmarks', 1)
    floor = threshing_floor(sheets, x1 - x0, int((x1 - x0) * 0.62), ink)
    sheets['landmarks'] = place(sheets['landmarks'], 'landmarks', 1, floor)
    for name in ('workshops', 'landmarks'):
        dest = (outdir / style if outdir else root / 'public/art' / style)
        dest.mkdir(parents=True, exist_ok=True)
        p = dest / f'{name}.webp'
        sheets[name].save(p, 'WEBP', quality=92, alpha_quality=100, method=6, exact=True)
        print(style, name, p)
