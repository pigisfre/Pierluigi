"""Lightmap denoisata -> WebP per il web, con bilanciamento del bianco parziale.
Uso: python3 finalize_lightmap.py <input.png> <output.webp> [calore 0..1] [r,g,b]
Se si passano i guadagni r,g,b vengono usati quelli (stesso bilanciamento per più lightmap)."""
import sys
import numpy as np
from PIL import Image
inp, out = sys.argv[1], sys.argv[2]
keep_warmth = float(sys.argv[3]) if len(sys.argv) > 3 else 0.3
a = np.asarray(Image.open(inp).convert('RGB')).astype(np.float32) / 255.0
lin = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
lum = lin.mean(-1)
if len(sys.argv) > 4:
    gains = np.array([float(x) for x in sys.argv[4].split(',')])
else:
    mask = lum > np.percentile(lum[lum > 0.01], 50)
    means = lin[mask].mean(0)
    gains = (means.mean() / means) ** (1.0 - keep_warmth)
lin = np.clip(lin * gains, 0, 1)
srgb = np.where(lin <= 0.0031308, lin * 12.92, 1.055 * np.power(lin, 1 / 2.4) - 0.055)
Image.fromarray((srgb * 255 + 0.5).astype(np.uint8)).save(out, quality=92, method=6)
print(','.join(f'{g:.4f}' for g in gains))
