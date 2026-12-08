#!/usr/bin/env python3
"""Mapa de profundidad local (Depth Anything v2 small, ONNX). Uso: depth.py <img.png>... -> <img>.depth.png"""
import sys, os, urllib.request, numpy as np
from PIL import Image
import onnxruntime as ort
M = os.path.join(os.path.dirname(__file__), '..', '.cache', 'depth.onnx')
URL = 'https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/main/onnx/model_quantized.onnx'
if not os.path.exists(M):
    os.makedirs(os.path.dirname(M), exist_ok=True); urllib.request.urlretrieve(URL, M)
s = ort.InferenceSession(M)
for f in sys.argv[1:]:
    im = Image.open(f).convert('RGB'); W, H = 518, 924
    x = (np.asarray(im.resize((W, H)), dtype=np.float32) / 255 - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]
    d = s.run(None, {s.get_inputs()[0].name: x.transpose(2, 0, 1)[None].astype(np.float32)})[0][0]
    d = (d - d.min()) / (d.max() - d.min())
    Image.fromarray((d * 255).astype('uint8')).resize(im.size, Image.BICUBIC).save(os.path.splitext(f)[0] + '.depth.png')
    print('ok', f)
