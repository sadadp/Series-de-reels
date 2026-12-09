"""Optical/mathematical photo rescue for smudged POV lenses. No generative AI.

Per photo: EXIF orient -> blur reject (Laplacian var) -> soft Dark-Channel-Prior dehaze
(only if hazy) -> CLAHE on L (LAB) -> conservative auto-levels + gray-world WB ->
chroma-only denoise (only if noisy) -> subtle unsharp mask.
Writes tmp_media/enhanced/*.jpg and tmp_media/photos.json (metrics + capture time).
"""
import json

import cv2
import numpy as np
from PIL import ImageOps

from common import PHOTO_EXT, capture_time, load_config, media_dir, open_image_pil


def load_bgr(path, long_side):
    img = ImageOps.exif_transpose(open_image_pil(path)).convert("RGB")
    s = long_side / max(img.size)
    if s < 1:
        img = img.resize((round(img.width * s), round(img.height * s)), 3)  # LANCZOS
    return cv2.cvtColor(np.asarray(img), cv2.COLOR_RGB2BGR)


def sharpness(bgr):
    g = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
    s = 1000 / max(g.shape)
    g = cv2.resize(g, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
    return float(cv2.Laplacian(g, cv2.CV_64F).var())


def noise_sigma(bgr):
    """Immerkaer fast noise estimate (0-255 scale)."""
    g = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY).astype(np.float64)
    m = np.array([[1, -2, 1], [-2, 4, -2], [1, -2, 1]], np.float64)
    h, w = g.shape
    return float(np.sqrt(np.pi / 2) * np.abs(cv2.filter2D(g, -1, m)).sum() / (6 * (w - 2) * (h - 2)))


def guided_filter(I, p, r, eps):
    box = lambda x: cv2.boxFilter(x, -1, (r, r))
    mI, mp = box(I), box(p)
    a = (box(I * p) - mI * mp) / (box(I * I) - mI * mI + eps)
    b = mp - a * mI
    return box(a) * I + box(b)


def dark_channel(img, k=15):
    return cv2.erode(img.min(axis=2), cv2.getStructuringElement(cv2.MORPH_RECT, (k, k)))


def dehaze(bgr, omega, strength):
    I = bgr.astype(np.float32) / 255
    dc = dark_channel(I)
    flat = dc.ravel()
    idx = np.argsort(flat)[-max(1, flat.size // 1000):]
    A = np.minimum(I.reshape(-1, 3)[idx].mean(axis=0), 0.95)
    t = 1 - omega * dark_channel(I / A)
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
    t = np.clip(guided_filter(gray, t, 41, 1e-3), 0.45, 1)[..., None]
    J = np.clip((I - A) / t + A, 0, 1)
    # keep overall exposure: match mean luminance of the original
    J *= I.mean() / max(J.mean(), 1e-4)
    out = (1 - strength) * I + strength * np.clip(J, 0, 1)
    return (out * 255).clip(0, 255).astype(np.uint8)


def clahe_l(bgr, clip, strength):
    lab = cv2.cvtColor(bgr, cv2.COLOR_BGR2LAB)
    L = lab[..., 0]
    L2 = cv2.createCLAHE(clipLimit=clip, tileGridSize=(8, 8)).apply(L)
    lab[..., 0] = cv2.addWeighted(L, 1 - strength, L2, strength, 0)
    return cv2.cvtColor(lab, cv2.COLOR_LAB2BGR)


def levels_wb(bgr, pct, lv_strength, wb_strength):
    f = bgr.astype(np.float32)
    lo = np.percentile(f, pct, axis=(0, 1))
    hi = np.percentile(f, 100 - pct, axis=(0, 1))
    # common black/white point (preserves color balance), conservative blend
    lo_c, hi_c = lo.min(), hi.max()
    stretched = (f - lo_c) * 255 / max(hi_c - lo_c, 1)
    f = (1 - lv_strength) * f + lv_strength * stretched
    means = f.reshape(-1, 3).mean(axis=0)
    gains = means.mean() / np.maximum(means, 1)
    f *= 1 + wb_strength * (gains - 1)
    return f.clip(0, 255).astype(np.uint8)


def chroma_denoise(bgr, h):
    ycc = cv2.cvtColor(bgr, cv2.COLOR_BGR2YCrCb)
    for c in (1, 2):
        ycc[..., c] = cv2.fastNlMeansDenoising(ycc[..., c], None, h, 7, 21)
    return cv2.cvtColor(ycc, cv2.COLOR_YCrCb2BGR)


def unsharp(bgr, sigma, amount):
    blur = cv2.GaussianBlur(bgr, (0, 0), sigma)
    return cv2.addWeighted(bgr, 1 + amount, blur, -amount, 0)


def enhance(bgr, p):
    steps = []
    haze = float(dark_channel(bgr.astype(np.float32) / 255).mean())
    if haze > p["haze_threshold"]:
        bgr = dehaze(bgr, p["dehaze_omega"], p["dehaze_strength"])
        steps.append("dehaze")
    bgr = clahe_l(bgr, p["clahe_clip"], p["clahe_strength"])
    bgr = levels_wb(bgr, p["levels_percentile"], p["levels_strength"], p["wb_strength"])
    sigma = noise_sigma(bgr)
    if sigma > p["noise_sigma_threshold"]:
        bgr = chroma_denoise(bgr, p["chroma_denoise_h"])
        steps.append("denoise")
    bgr = unsharp(bgr, p["unsharp_sigma"], p["unsharp_amount"])
    return bgr, {"haze": round(haze, 3), "noise": round(sigma, 2), "steps": steps}


def main(cfg):
    p = cfg["photos"]
    raw, enh = media_dir(cfg, "raw"), media_dir(cfg, "enhanced")
    off = cfg["timeline"]["local_utc_offset_h"]
    report = []
    for f in sorted(x for x in raw.iterdir() if x.suffix.lower() in PHOTO_EXT):
        bgr = load_bgr(f, p["work_long_side"])
        sh = sharpness(bgr)
        t, tsrc = capture_time(f, off, with_source=True)
        item = {"src": f.name, "time": t.isoformat(), "time_src": tsrc, "sharpness": round(sh, 1)}
        if sh < p["blur_reject_laplacian"]:
            item["rejected"] = "blurry"
        else:
            bgr, info = enhance(bgr, p)
            dst = enh / (f.stem + ".jpg")
            cv2.imwrite(str(dst), bgr, [cv2.IMWRITE_JPEG_QUALITY, 95])
            item.update(info, path=str(dst), w=bgr.shape[1], h=bgr.shape[0])
        report.append(item)
        print(f"[enhance] {f.name:28s} sharp={sh:7.1f} "
              f"{item.get('rejected') or ','.join(item['steps']) or 'grade-only'}")
    (media_dir(cfg) / "photos.json").write_text(json.dumps(report, indent=1))
    kept = sum("path" in r for r in report)
    print(f"[enhance] kept {kept}/{len(report)}")
    return report


if __name__ == "__main__":
    main(load_config())
