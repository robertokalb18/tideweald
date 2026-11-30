"""Cartoon portraits for the three chapter voices, from public-domain illustrations (v19.7).

    python3 tools/portraits/cartoon.py            render all three into tools/portraits/out/
    python3 tools/portraits/cartoon.py --sheet    also write them into public/art/{classic,carta}/characters.webp

Sources (see public/art/credits.txt): pen drawings from the 1899 Norwegian Heimskringla, as printed in "The Sagas
of Olaf Tryggvason and of Harald the Tyrant" (London, 1911; Project Gutenberg ebook 22093, public domain). Erik
Werenskiold (1855-1938) drew Queen Sigrid and King Olaf (p. 75) and Gyda (p. 41).

How a drawing becomes a cartoon: the pen lines are kept only where they draw a face, a fold or an edge; each part of
the figure (skin, hair, scarf, dress...) is found by flood-filling the white paper between the lines from a seed
point, or by a polygon where the paper is hatched; it is filled with one flat colour, and the hatching becomes one
step of cel shading. Outlines between parts are redrawn thick. Nothing is generated: every shape is the
illustrator's, coloured.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT = HERE / 'out'
UP = 2  # work at twice the source resolution for smoother lines
INK = (43, 33, 24)


def hexrgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


# Each portrait: source file, crop box (source pixels), zones and where they are.
#   zones: name -> (colour, shade colour or None, keep pen lines inside?)
#   seeds: (x, y, zone) in crop pixels: flood-fill the paper region under that point
#   polys: (zone, [(x, y), ...]) filled first, in order (seeds win over polygons)
#   erase: polygons where pen lines are dropped (shading strokes that would read as stubble or dirt)
PORTRAITS = {
    'thora': dict(
        src='p075-image.jpg', box=(100, 200, 660, 760),
        zones={
            'bg': ('#d9e6e4', None, False),
            'skin': ('#f3c9a4', None, True),
            'scarf': ('#f1e6cc', '#d8c69f', True),
            'bodice': ('#efe3c4', '#d6c49a', True),
            'dress': ('#3f6f9f', '#2f5680', False),
            'bronze': ('#c8962e', None, True),
        },
        clip=[(280, 106), (322, 110), (346, 134), (354, 160), (380, 212), (370, 232), (368, 250), (370, 285),
              (347, 305), (356, 378), (405, 377), (490, 413), (512, 450), (522, 560), (34, 560), (44, 468),
              (64, 424), (150, 394), (188, 380), (163, 322), (138, 272), (130, 220), (133, 164), (168, 128),
              (230, 110)],
        polys=[
            ('dress', [(40, 560), (55, 470), (95, 455), (250, 455), (250, 560)]),
            ('dress', [(338, 455), (480, 455), (505, 470), (520, 560), (338, 560)]),
        ],
        seeds=[(290, 170, 'skin'), (300, 230, 'skin'), (270, 350, 'skin'), (175, 200, 'scarf'), (180, 290, 'scarf'),
               (250, 138, 'scarf'), (205, 165, 'scarf'), (300, 440, 'bodice'), (150, 430, 'bodice'),
               (430, 430, 'bodice'), (300, 520, 'bodice')],
        bronze=[(300, 440, 22), (300, 545, 18)],
        over=[('skin', [(273, 125), (320, 128), (350, 140), (378, 212), (368, 250), (368, 290), (345, 305),
                        (352, 380), (200, 380), (198, 330), (203, 290), (200, 250), (205, 215), (220, 198),
                        (245, 160)])],
        erase=[[(253, 262), (336, 262), (336, 322), (253, 322)]],
        blush=[(292, 222, 24)],
    ),
    'ivar': dict(
        src='p075-image.jpg', box=(830, 150, 1390, 710),
        zones={
            'bg': ('#dfe8dc', None, False),
            'skin': ('#efc19b', None, True),
            'hair': ('#e2bf6e', '#c49a45', True),
            'tunic': ('#567d3c', '#3f612a', False),
        },
        clip=[(170, 58), (220, 42), (300, 42), (352, 62), (372, 90), (388, 170), (383, 240), (370, 330), (420, 348),
              (500, 388), (542, 450), (556, 560), (18, 560), (33, 428), (78, 378), (150, 353), (222, 343),
              (214, 302), (178, 302), (163, 264), (157, 242), (145, 222), (158, 195), (158, 140), (160, 100)],
        polys=[('tunic', [(18, 560), (33, 420), (110, 370), (222, 347), (360, 340), (430, 360), (520, 420),
                          (548, 560)])],
        seeds=[(200, 200, 'skin'), (260, 280, 'skin'), (300, 320, 'skin'), (300, 80, 'skin')],
        over=[('hair', [(160, 58), (300, 36), (375, 80), (392, 170), (388, 248), (346, 246), (330, 200), (310, 160),
                        (280, 128), (240, 108), (200, 98), (165, 100)])],
        erase=[[(283, 252), (322, 252), (322, 318), (283, 318)]],
        blush=[(222, 222, 20)],
    ),
    'astrid': dict(
        src='p161-image.jpg', box=(290, 200, 750, 660),
        zones={
            'bg': ('#dbe5ea', None, False),
            'skin': ('#f2c8a2', None, True),
            'hair': ('#b45a2c', '#934521', True),
            'robe': ('#2f7d7a', '#25625f', False),
            'trim': ('#a5453a', None, True),
            'collar': ('#d9a441', '#bf8a2c', True),
        },
        clip=[(165, 45), (285, 45), (300, 100), (300, 165), (308, 225), (310, 262), (355, 285), (375, 330),
              (385, 460), (55, 460), (62, 330), (95, 285), (130, 262), (132, 225), (145, 165), (160, 100)],
        polys=[('robe', [(55, 460), (62, 340), (95, 285), (130, 265), (200, 262), (260, 262), (320, 268),
                         (355, 295), (372, 340), (385, 460)]),
               ('hair', [(163, 100), (168, 80), (183, 62), (205, 51), (228, 47), (252, 51), (272, 62), (284, 80),
                         (288, 100), (293, 140), (299, 190), (306, 240), (312, 262), (124, 262), (132, 240),
                         (141, 190), (149, 140)])],
        seeds=[(230, 170, 'skin'), (230, 250, 'skin')],
        over=[('skin', [(230, 113), (262, 118), (272, 140), (273, 190), (257, 230), (262, 262), (198, 262),
                        (201, 230), (185, 190), (188, 140), (200, 118)]),
              ('collar', [(115, 285), (122, 272), (160, 262), (200, 256), (260, 256), (300, 262), (325, 278),
                          (328, 292), (318, 302), (280, 297), (220, 292), (160, 294), (122, 302)]),
              ('trim', [(160, 302), (220, 298), (216, 460), (156, 460)])],
        erase=[[(165, 45), (285, 45), (284, 106), (166, 106)], [(210, 202), (247, 202), (247, 222), (210, 222)]],
        strokes=[[(219, 211), (225, 215), (232, 216), (239, 213)]],
        blush=[(210, 198, 12), (262, 198, 12)],
    ),
}


def render(name, spec, size=720):
    src = Image.open(HERE / spec['src']).convert('L').crop(spec['box'])
    w, h = src.size
    g = np.asarray(src.resize((w * UP, h * UP), Image.LANCZOS), dtype=np.float32)
    g = ndi.gaussian_filter(g, 1.2)
    ink = g < 150
    names = list(spec['zones'])
    zid = {n: i for i, n in enumerate(names)}
    zone = np.zeros(ink.shape, np.int16)
    sc = lambda pts: [(x * UP, y * UP) for x, y in pts]
    def poly(pts):
        im = Image.new('L', (w * UP, h * UP), 0)
        ImageDraw.Draw(im).polygon(sc(pts), fill=1)
        return np.asarray(im, bool)

    for zn, pts in spec['polys']:
        zone[poly(pts)] = zid[zn]
    clip = poly(spec['clip']) if 'clip' in spec else np.ones_like(ink)
    barrier = ndi.binary_dilation(ink, iterations=3)
    comps, _ = ndi.label(~barrier)
    for x, y, zn in spec['seeds']:
        X, Y = x * UP, y * UP
        if comps[Y, X] == 0:  # on a line: take the nearest paper within 14 px
            win = comps[Y - 28:Y + 29, X - 28:X + 29]
            pts = np.argwhere(win > 0)
            if not len(pts):
                print(f'  {name}: seed {x},{y} ({zn}) is on a line', flush=True)
                continue
            dy, dx = pts[np.argmin(((pts - 28) ** 2).sum(1))]
            Y, X = Y - 28 + dy, X - 28 + dx
        region = (comps == comps[Y, X]) & clip
        zone[region] = zid[zn]
    for zn, pts in spec.get('over', []):
        zone[poly(pts) & clip & (zone > 0)] = zid[zn]
    for x, y, r in spec.get('bronze', []):
        yy, xx = np.ogrid[:h * UP, :w * UP]
        disc = (xx - x * UP) ** 2 + (yy - y * UP) ** 2 <= (r * UP) ** 2
        zone[disc & ~ink] = zid['bronze']
    # the lines and the closing band around the figure belong to the nearest filled part
    figure = zone > 0
    fill = barrier & ~figure & ndi.binary_dilation(figure, iterations=6) & clip
    _, (iy, ix) = ndi.distance_transform_edt(~figure, return_indices=True)
    zone[fill] = zone[iy[fill], ix[fill]]
    # smooth the part boundaries (a majority vote), so the flat colours have clean edges
    votes = np.stack([ndi.gaussian_filter((zone == i).astype(np.float32), 3 * UP) for i in range(len(names))])
    zone = votes.argmax(0).astype(np.int16)
    dens = ndi.gaussian_filter(ink.astype(np.float32), 7 * UP / 2)
    out = np.zeros((h * UP, w * UP, 3), np.float32)
    for n, (col, shade, _) in spec['zones'].items():
        m = zone == zid[n]
        out[m] = hexrgb(col)
        if shade:
            s = m & (ndi.gaussian_filter((dens > 0.32).astype(np.float32), 4) > 0.5)
            out[s] = hexrgb(shade)
    # background: a soft vertical wash
    bgm = zone == 0
    top, bot = np.array(hexrgb(spec['zones']['bg'][0]), np.float32), np.array(hexrgb('#b9cfd4'), np.float32)
    t = np.linspace(0, 1, h * UP)[:, None, None]
    wash = top * (1 - t) + bot * t
    out[bgm] = np.broadcast_to(wash, out.shape)[bgm]
    for x, y, r in spec.get('blush', []):
        yy, xx = np.ogrid[:h * UP, :w * UP]
        d = np.sqrt(((xx - x * UP) / 1.3) ** 2 + (yy - y * UP) ** 2) / (r * UP)
        a = (np.clip(1 - d, 0, 1) ** 0.8 * 0.35 * (zone == zid['skin']))[..., None]
        out = out * (1 - a) + np.array(hexrgb('#e27d6b'), np.float32) * a
    # lines: pen lines inside parts that keep them, outside the erased patches, plus thick part outlines
    keep = np.zeros_like(ink)
    for n, (_, _, k) in spec['zones'].items():
        if k:
            keep |= zone == zid[n]
    er = Image.new('L', (w * UP, h * UP), 0)
    for pts in spec.get('erase', []):
        ImageDraw.Draw(er).polygon(sc(pts), fill=1)
    keep &= ~np.asarray(er, bool)
    lines = ink & ndi.binary_erosion(keep, iterations=2)
    if spec.get('strokes'):  # a few lines of our own where an erased mark needed one (a mouth)
        st = Image.new('L', (w * UP, h * UP), 0)
        for pts in spec['strokes']:
            ImageDraw.Draw(st).line(sc(pts), fill=1, width=3 * UP, joint='curve')
        lines |= np.asarray(st, bool)
    edge = np.zeros_like(ink)
    edge[:-1, :] |= zone[:-1, :] != zone[1:, :]
    edge[:, :-1] |= zone[:, :-1] != zone[:, 1:]
    edge = ndi.binary_dilation(edge, iterations=3)
    alpha = ndi.gaussian_filter((lines | edge).astype(np.float32), 1.1)
    alpha = np.clip((alpha - 0.25) * 2.2, 0, 1)[..., None]
    out = out * (1 - alpha) + np.array(INK, np.float32) * alpha
    im = Image.fromarray(out.clip(0, 255).astype(np.uint8)).resize((size, size), Image.LANCZOS)
    return framed(im, size)


def framed(im, size):
    """The medallion the old portraits had: a disc with a dark rim and a thin light ring."""
    s = size
    mask = Image.new('L', (s * 4, s * 4), 0)
    d = ImageDraw.Draw(mask)
    d.ellipse((10, 10, s * 4 - 10, s * 4 - 10), fill=255)
    mask = mask.resize((s, s), Image.LANCZOS)
    out = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    out.paste(im.convert('RGBA'), (0, 0), mask)
    ring = Image.new('RGBA', (s * 4, s * 4), (0, 0, 0, 0))
    d = ImageDraw.Draw(ring)
    d.ellipse((10, 10, s * 4 - 10, s * 4 - 10), outline=INK + (255,), width=26)
    d.ellipse((46, 46, s * 4 - 46, s * 4 - 46), outline=(250, 244, 230, 230), width=8)
    ring = ring.resize((s, s), Image.LANCZOS)
    return Image.alpha_composite(out, ring)


# Where the three medallions sit on the characters sheet (logical 1536x1024; spriteRect in render/sprites.js).
SLOTS = {'thora': (23, 17, 477, 511), 'ivar': (519, 12, 523, 510), 'astrid': (1047, 16, 475, 506)}


def write_sheets(imgs):
    for look in ('classic', 'carta'):
        p = ROOT / 'public/art' / look / 'characters.webp'
        sheet = Image.open(p).convert('RGBA')
        k = sheet.width / 1536
        for name, (x, y, w, h) in SLOTS.items():
            box = tuple(round(v * k) for v in (x, y, x + w, y + h))
            sheet.paste((0, 0, 0, 0), box)
            d = min(box[2] - box[0], box[3] - box[1])
            m = imgs[name].resize((d, d), Image.LANCZOS)
            if look == 'carta':  # the sea-chart look: a little warmer, like hand-coloured paper
                r, g, b, a = m.split()
                m = Image.merge('RGBA', (r.point(lambda v: min(255, v + 6)), g, b.point(lambda v: max(0, v - 8)), a))
            ox = box[0] + (box[2] - box[0] - d) // 2
            oy = box[1] + (box[3] - box[1] - d) // 2
            sheet.alpha_composite(m, (ox, oy))
        sheet.save(p, 'WEBP', quality=90, method=6)
        print('wrote', p.relative_to(ROOT))


def main(argv):
    OUT.mkdir(exist_ok=True)
    imgs = {}
    for name, spec in PORTRAITS.items():
        imgs[name] = render(name, spec)
        imgs[name].save(OUT / f'{name}.png')
        print('rendered', name)
    if '--sheet' in argv:
        write_sheets(imgs)


if __name__ == '__main__':
    main(sys.argv[1:])
