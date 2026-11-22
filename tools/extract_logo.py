#!/usr/bin/env python3
"""Cut a logo out of a screenshot on a dark background into two transparent layers.
usage: python3 tools/extract_logo.py screenshot.jpg x0 y0 x1 y1
  -> assets/logo_silver.png (everything but the blue accent), assets/logo_blue.png (blue accent)
"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage
src, x0, y0, x1, y1 = sys.argv[1], *map(int, sys.argv[2:6])
a = np.asarray(Image.open(src).convert('RGB')).astype(float)[y0:y1, x0:x1]
alpha = np.clip((a.max(axis=2) - 22) / (150 - 22), 0, 1)
blue = ndimage.binary_dilation((a[..., 2] - a[..., 0] > 45) & (a[..., 2] > 120), iterations=2) & (alpha > .05)
rgb = np.clip(a / np.maximum(alpha[..., None], .08), 0, 255)
for mask, name in [(~blue, 'logo_silver'), (blue, 'logo_blue')]:
    Image.fromarray(np.dstack([rgb, alpha * mask * 255]).astype(np.uint8), 'RGBA').save(f'assets/{name}.png', optimize=True)
print('wrote assets/logo_silver.png, assets/logo_blue.png')
