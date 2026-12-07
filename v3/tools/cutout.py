"""Scontorna l'avatar generato su sfondo grigio uniforme e lo salva in WebP con trasparenza.

Uso: python3 tools/cutout.py <immagine> public/img/avatar.webp
Sfondo: gradiente grigio chiaro e neutro. Si stima con un fit quadratico e si toglie
ciò che gli somiglia ed è collegato ai bordi; l'ombra sotto i piedi diventa trasparenza morbida.
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

src, dst = sys.argv[1], sys.argv[2]
im = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
H, W, _ = im.shape
lum = im.mean(2)
sat = im.max(2) - im.min(2)

# 1) modello dello sfondo: fit quadratico sui pixel chiari e neutri
cand = (sat < 12) & (lum > 175)
yy, xx = np.mgrid[0:H, 0:W]
xs, ys = xx / W, yy / H
A = np.stack([np.ones_like(xs), xs, ys, xs * xs, ys * ys, xs * ys], -1)
sel = cand[::4, ::4]
bg = np.zeros_like(im)
for ch in range(3):
    coef, *_ = np.linalg.lstsq(A[::4, ::4][sel], im[::4, ::4, ch][sel], rcond=None)
    bg[..., ch] = A @ coef
dist = np.sqrt(((im - bg) ** 2).sum(2))

# 2) sfondo = simile al modello e collegato ai bordi (+ sacche chiuse grandi e molto simili)
like = dist < 16
lab, n = ndi.label(like)
border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
back = np.isin(lab, border[border > 0])
sizes = ndi.sum(like, lab, index=np.arange(1, n + 1))
tight = dist < 9
for i, s in enumerate(sizes, start=1):
    if s > 60:
        comp = lab == i
        if not back[comp].any() and tight[comp].mean() > 0.6:
            back |= comp
fg = ~back
fg = ndi.binary_opening(fg, iterations=1)
# tieni solo il soggetto (componente più grande)
lab2, n2 = ndi.label(fg)
if n2 > 1:
    keep = np.argmax(ndi.sum(fg, lab2, index=np.arange(1, n2 + 1))) + 1
    fg = lab2 == keep
# riempi solo i buchi piccoli (rumore), non le sacche di sfondo tra braccia e busto
holes = ndi.binary_fill_holes(fg) & ~fg
hl, hn = ndi.label(holes)
if hn:
    hs = ndi.sum(holes, hl, index=np.arange(1, hn + 1))
    fg |= np.isin(hl, np.arange(1, hn + 1)[hs < 60])

# 3) bordo morbido: alpha dalla distanza di colore in una fascia di 3 px
inner = ndi.binary_erosion(fg, iterations=2)
band = fg & ~inner | (ndi.binary_dilation(fg, iterations=1) & ~fg)
alpha = fg.astype(np.float32)
soft = np.clip((dist - 8) / 34, 0, 1)
alpha[band] = soft[band]
alpha = np.maximum(alpha, inner.astype(np.float32))

# 4) ombra sotto i piedi → trasparenza scura e morbida
fy, fx = np.where(fg & (yy > 0.8 * H))
fx0, fx1 = fx.min(), fx.max()
mx = int((fx1 - fx0) * 0.12)
foot = (yy > 0.86 * H) & (xx > fx0 - mx) & (xx < fx1 + mx)
shadow = foot & (sat < 10) & (lum > 110) & (lum < bg.mean(2) - 7) & ~inner
shadow = ndi.binary_opening(shadow, iterations=2)
a_sh = np.clip((bg.mean(2) - lum) / bg.mean(2) * 2.2, 0, 0.55)
alpha = np.where(shadow, a_sh, alpha)

# 5) decontaminazione: togli il grigio dello sfondo dai pixel semi-trasparenti
a3 = np.clip(alpha, 1e-3, 1)[..., None]
col = np.clip((im - (1 - a3) * bg) / a3, 0, 255)
col = np.where(shadow[..., None], 0, col)
col = np.where((alpha > 0.98)[..., None], im, col)

rgba = np.dstack([col, alpha * 255]).astype(np.uint8)
alpha[alpha < 0.03] = 0
ys_, xs_ = np.where(alpha > 0.02)
pad = 12
y0, y1 = max(0, ys_.min() - pad), min(H, ys_.max() + pad)
x0, x1 = max(0, xs_.min() - pad), min(W, xs_.max() + pad)
out = Image.fromarray(rgba[y0:y1, x0:x1], 'RGBA')
target_h = 1400
out = out.resize((round(out.width * target_h / out.height), target_h), Image.LANCZOS)
out.save(dst, 'WEBP', quality=90, method=6)
print('salvato', dst, out.size)
