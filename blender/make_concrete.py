"""Texture di cemento lucidato, ripetibile senza cuciture (rumore spettrale via FFT)."""
import numpy as np
from PIL import Image
import sys
N = 1024
rng = np.random.default_rng(11)
def fnoise(power):
    f = np.fft.fftfreq(N)
    fx, fy = np.meshgrid(f, f)
    r = np.sqrt(fx**2 + fy**2); r[0, 0] = 1
    spec = (rng.normal(size=(N, N)) + 1j * rng.normal(size=(N, N))) / r**power
    spec[0, 0] = 0
    n = np.real(np.fft.ifft2(spec))
    return (n - n.mean()) / n.std()
base = 0.55 * fnoise(1.6) + 0.3 * fnoise(1.1) + 0.15 * fnoise(0.6)
speck = (rng.random((N, N)) > 0.9965).astype(float) * rng.uniform(-1, 1, (N, N))
val = 0.80 + 0.035 * base + 0.06 * speck
col = np.stack([val * 0.995, val * 0.985, val * 0.955], -1)
img = (np.clip(col, 0, 1) ** (1 / 1.0) * 255).astype(np.uint8)
Image.fromarray(img).save(sys.argv[1], quality=88)
print('ok', img.mean())
