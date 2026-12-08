#!/usr/bin/env python3
"""Recorta un personaje generado sobre fondo verde. Uso: keyout.py in.png out.png"""
import sys, numpy as np
from PIL import Image, ImageFilter
im = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.float32)
r, g, b = im[..., 0], im[..., 1], im[..., 2]
spill = g - np.maximum(r, b)                      # cuánto domina el verde
a = 1 - np.clip((spill - 25) / 60, 0, 1)          # verde fuerte -> transparente
a = np.asarray(Image.fromarray((a * 255).astype('uint8')).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))) / 255.0
g2 = np.minimum(g, np.maximum(r, b) + 8)          # quitar halo verde
out = np.dstack([r, g2, b, a * 255]).clip(0, 255).astype('uint8')
img = Image.fromarray(out, 'RGBA'); img = img.crop(img.getbbox()); img.save(sys.argv[2]); print(sys.argv[2], img.size)
