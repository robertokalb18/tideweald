"""python3 art-source/v20/post.py: writes public/art/{carta,classic}/{faces,camp}.webp from the painted PNGs."""
from pathlib import Path
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
ART = HERE.parents[1] / 'public/art'
rs = np.random.RandomState(985)


def grain(im, amount):
    a = np.asarray(im.convert('RGBA')).astype(np.int16)
    n = (rs.rand(*a.shape[:2], 1) - 0.5) * 255 * amount
    a[..., :3] = np.clip(a[..., :3] + n, 0, 255)
    return a.astype(np.uint8)


camp = Image.open(HERE / 'camp-raw.png').convert('RGBA')
faces = Image.open(HERE / 'faces-raw.png').convert('RGBA').resize((1152, 1536), Image.LANCZOS)
for look in ('carta', 'classic'):
    c = grain(camp, 0.05 if look == 'carta' else 0.03)
    if look == 'carta':  # as the folio sheet: a little toward the paper, and the dark tones hatched
        rgb = c[..., :3].astype(np.float32) / 255
        lum = (rgb * [0.299, 0.587, 0.114]).sum(-1, keepdims=True)
        rgb = lum + (rgb - lum) * 0.92
        yy, xx = np.mgrid[0:c.shape[0], 0:c.shape[1]]
        hatch = ((xx + yy) % 7 < 1.3).astype(np.float32)[..., None]
        rgb *= 1 - hatch * np.clip((0.6 - lum) / 0.5, 0, 1) * 0.22
        c[..., :3] = np.clip(rgb * 255, 0, 255)
    Image.fromarray(c, 'RGBA').save(ART / look / 'camp.webp', 'WEBP', quality=88, method=6)
    Image.fromarray(grain(faces, 0.02), 'RGBA').save(ART / look / 'faces.webp', 'WEBP', quality=88, method=6)
    print(look, (ART / look / 'camp.webp').stat().st_size // 1024, (ART / look / 'faces.webp').stat().st_size // 1024, 'KB')
for name, size in (('wide', (1600, 900)), ('tall', (900, 1600))):
    im = Image.open(HERE / f'title-{name}-raw.png').convert('RGB').resize(size, Image.LANCZOS)
    im.save(ART / f'title-{name}.webp', 'WEBP', quality=80, method=6)
    print('title', name, (ART / f'title-{name}.webp').stat().st_size // 1024, 'KB')
