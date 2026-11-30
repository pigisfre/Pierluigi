"""Texture Poly Haven -> texture per il web, neutralizzate per una galleria.
Il colore viene portato a un grigio neutro con media e contrasto controllati,
così la "sporcizia" originale diventa solo grana."""
import numpy as np
from PIL import Image
import os
HERE = os.path.dirname(os.path.abspath(__file__))
PH = os.path.join(HERE, 'polyhaven')
OUT = os.path.normpath(os.path.join(HERE, '..', 'app', 'public', 'textures'))
os.makedirs(OUT, exist_ok=True)

def highpass(lum, radius):
    """Toglie le macchie grandi (basse frequenze), tiene la grana."""
    from PIL import ImageFilter
    im = Image.fromarray(((lum - lum.min()) / (np.ptp(lum) + 1e-6) * 255).astype(np.uint8))
    blur = np.asarray(im.filter(ImageFilter.GaussianBlur(radius))).astype(np.float32) / 255
    return np.asarray(im).astype(np.float32) / 255 - blur

def neutral(src, dst, target_rgb, contrast, size, hp=0):
    a = np.asarray(Image.open(os.path.join(PH, src)).convert('RGB').resize((size, size), Image.LANCZOS)).astype(np.float32) / 255
    lum = a @ np.array([0.2126, 0.7152, 0.0722])
    if hp: lum = highpass(lum, hp)
    lum = (lum - lum.mean()) / (lum.std() + 1e-6)
    t = np.array(target_rgb) / 255
    out = np.clip(t[None, None, :] * (1 + contrast * lum[..., None]), 0, 1)
    Image.fromarray((out * 255 + 0.5).astype(np.uint8)).save(os.path.join(OUT, dst), quality=90)

def copy(src, dst, size):
    Image.open(os.path.join(PH, src)).resize((size, size), Image.LANCZOS).save(os.path.join(OUT, dst), quality=90)

neutral('garage_floor_diff_2k.jpg', 'floor_diff.jpg', (203, 201, 195), 0.045, 1024, hp=60)
copy('garage_floor_nor_2k.jpg', 'floor_nor.jpg', 1024)
copy('garage_floor_rough_2k.jpg', 'floor_rough.jpg', 1024)
neutral('white_plaster_02_diff_2k.jpg', 'wall_diff.jpg', (238, 237, 231), 0.025, 1024, hp=12)
copy('white_plaster_02_nor_2k.jpg', 'wall_nor.jpg', 1024)
copy('white_plaster_02_rough_2k.jpg', 'wall_rough.jpg', 1024)
neutral('asphalt_floor_diff_1k.jpg', 'asphalt_diff.jpg', (62, 62, 60), 0.22, 512)
copy('asphalt_floor_nor_1k.jpg', 'asphalt_nor.jpg', 512)
for f in sorted(os.listdir(OUT)): print(f, os.path.getsize(os.path.join(OUT, f)) // 1024, 'KB')

# Testo di sala come decal trasparente (le lettere sopra l'intonaco vero)
src = np.asarray(Image.open(os.path.join(HERE, 'textures', 'wall-progetti.png')).convert('RGB')).astype(np.float32) / 255
bg = np.array([0xef, 0xee, 0xe8]) / 255
lum = src @ np.array([0.2126, 0.7152, 0.0722]); lbg = bg @ np.array([0.2126, 0.7152, 0.0722])
alpha = np.clip((lbg - lum) / (lbg - 0.09), 0, 1)
rgba = np.dstack([src, alpha])
Image.fromarray((rgba * 255 + 0.5).astype(np.uint8), 'RGBA').save(os.path.join(OUT, 'wall-progetti.png'))
print('wall-progetti.png (decal)')
