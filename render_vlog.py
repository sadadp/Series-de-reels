"""Render timeline.json -> output/vlog_final.mp4 (silent, -an).

Photos: smart crop (edge-energy centroid) + sub-pixel Ken Burns (2-5%) via OpenCV,
piped raw to FFmpeg (no zoompan integer jitter). Videos: trimmed, conservative
vid.stab two-pass, smart crop. Same editorial grade on everything. Hard cuts; optional
micro dip only between locations. Segments are uniform H.264 -> lossless concat.
"""
import json
import math
import subprocess

import cv2
import numpy as np

from common import aspect_size, grade_filter, load_config, media_dir, out_dir, run


def enc_args(cfg):
    f = cfg["format"]
    return ["-an", "-c:v", "libx264", "-preset", f["preset"], "-crf", str(f["crf"]),
            "-pix_fmt", "yuv420p", "-r", str(f["fps"]), "-video_track_timescale", "90000",
            "-x264-params", "keyint=60:min-keyint=1"]


def fade_chain(seg_dur, fade_in, fade_out, d):
    ch = []
    if fade_in:
        ch.append(f"fade=t=in:st=0:d={d}")
    if fade_out:
        ch.append(f"fade=t=out:st={max(seg_dur - d, 0):.3f}:d={d}")
    return ch


# ---------- photos ----------
def saliency_center(img):
    g = cv2.cvtColor(cv2.resize(img, (256, int(256 * img.shape[0] / img.shape[1]))), cv2.COLOR_BGR2GRAY)
    e = np.abs(cv2.Sobel(g, cv2.CV_32F, 1, 0)) + np.abs(cv2.Sobel(g, cv2.CV_32F, 0, 1))
    e = cv2.GaussianBlur(e, (0, 0), 6)
    ys, xs = np.indices(e.shape)
    tot = e.sum() + 1e-6
    return (xs * e).sum() / tot / e.shape[1], (ys * e).sum() / tot / e.shape[0]


def smart_box(img, W, H, bias):
    """Largest W:H box, pulled from center toward the edge-energy centroid by `bias`."""
    h, w = img.shape[:2]
    ar = W / H
    bw, bh = (w, w / ar) if w / h <= ar else (h * ar, h)
    cx, cy = saliency_center(img)
    cx = 0.5 + bias * (cx - 0.5)
    cy = 0.5 + bias * (cy - 0.5)
    x = min(max(cx * w - bw / 2, 0), w - bw)
    y = min(max(cy * h - bh / 2, 0), h - bh)
    return x, y, bw, bh


def move_rects(box, kind, a):
    x, y, bw, bh = box
    sw, sh = bw / (1 + a), bh / (1 + a)
    mx, my = bw - sw, bh - sh
    inner = lambda fx, fy: (x + mx * fx, y + my * fy, sw, sh)
    return {
        "push_in": (box, inner(0.5, 0.5)),
        "pull_out": (inner(0.5, 0.5), box),
        "drift_left": (inner(1, 0.5), inner(0, 0.5)),
        "drift_right": (inner(0, 0.5), inner(1, 0.5)),
        "drift_up": (inner(0.5, 1), inner(0.5, 0)),
    }[kind]


def ease(t):
    return 0.5 * t + 0.5 * (0.5 - 0.5 * math.cos(math.pi * t))  # half linear, half sine


def photo_frames(seg, cfg):
    W, H = aspect_size(cfg)
    fps = cfg["format"]["fps"]
    img = cv2.imread(seg["src"])
    box = smart_box(img, W, H, cfg["format"]["smart_crop_bias"])
    # pre-downscale so the crop box is ~1.3x output: sharp + fast, sub-pixel warps later
    s = min(1.0, 1.3 * W / box[2])
    if s < 1:
        img = cv2.resize(img, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
        box = tuple(v * s for v in box)
    bg = None
    if cfg["format"]["blur_bars"] and abs(img.shape[1] / img.shape[0] - W / H) > 0.15:
        bg = cv2.GaussianBlur(cv2.resize(img[int(box[1]):int(box[1] + box[3]), int(box[0]):int(box[0] + box[2])],
                                         (W, H)), (0, 0), 40)
        fh = W * img.shape[0] / img.shape[1]
        box = (0, 0, img.shape[1], img.shape[0]) if fh <= H else box
    mv = seg.get("move", {"kind": "push_in", "amount": 0})
    r0, r1 = move_rects(box, mv["kind"], mv["amount"])
    n = max(1, round(seg["dur"] * fps))
    for i in range(n):
        u = ease(i / max(n - 1, 1))
        rx, ry, rw, rh = (a + (b - a) * u for a, b in zip(r0, r1))
        sc = min(W / rw, H / rh)
        ox, oy = (W - rw * sc) / 2, (H - rh * sc) / 2
        M = np.float32([[sc, 0, ox - rx * sc], [0, sc, oy - ry * sc]])
        frame = cv2.warpAffine(img, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
        if bg is not None:
            mask = cv2.warpAffine(np.ones(img.shape[:2], np.uint8), M, (W, H))
            frame = np.where(mask[..., None] > 0, frame, bg)
        yield frame.tobytes()


def render_photo(seg, cfg, dst, fades):
    W, H = aspect_size(cfg)
    vf = ",".join([grade_filter(cfg), *fades, "format=yuv420p"])
    p = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgr24",
                          "-s", f"{W}x{H}", "-r", str(cfg["format"]["fps"]), "-i", "-",
                          "-vf", vf, *enc_args(cfg), str(dst)],
                         stdin=subprocess.PIPE, stderr=subprocess.PIPE)
    for fr in photo_frames(seg, cfg):
        p.stdin.write(fr)
    p.stdin.close()
    if p.wait() != 0:
        raise RuntimeError(p.stderr.read().decode()[-600:])


# ---------- videos ----------
def render_video(seg, cfg, dst, fades, work):
    W, H = aspect_size(cfg)
    v = cfg["video"]
    sp = seg.get("speed", 1.0)
    trim = ["-ss", str(seg["in"]), "-t", f"{seg['dur'] * sp + 0.05:.3f}", "-i", seg["src"]]
    pre = []
    if v["stabilize"]:
        trf = work / (dst.stem + ".trf")
        run(["ffmpeg", "-y", "-v", "error", *trim, "-vf",
             f"vidstabdetect=shakiness={v['vidstab_shakiness']}:accuracy=15:result={trf}",
             "-f", "null", "-"])
        pre.append(f"vidstabtransform=input={trf}:smoothing={v['vidstab_smoothing']}"
                   ":optzoom=1:interpol=bicubic")
    if cfg["format"]["blur_bars"]:
        geo = (f"split[a][b];[a]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},"
               f"gblur=sigma=40[bg];[b]scale={W}:{H}:force_original_aspect_ratio=decrease[fg];"
               f"[bg][fg]overlay=(W-w)/2:(H-h)/2")
    else:
        geo = f"scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,crop={W}:{H}"
    if sp != 1.0:
        pre.append(f"setpts=PTS/{sp}")
    vf = ",".join([*pre, f"fps={cfg['format']['fps']}", geo, "setsar=1", grade_filter(cfg),
                   *fades, "format=yuv420p"])
    run(["ffmpeg", "-y", "-v", "error", *trim, "-vf", vf, *enc_args(cfg), "-t", f"{seg['dur']:.3f}",
         str(dst)])


def delivery_copy(cfg, src):
    """2-pass H.264 copy under drive.delivery_max_mb (Drive connector upload limit)."""
    dst = src.with_name(src.stem + "_drive.mp4")
    dur = float(json.loads(run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                "-of", "json", str(src)]))["format"]["duration"])
    kbps = int(cfg["drive"]["delivery_max_mb"] * 8 * 1000 * 0.92 / dur)
    log = media_dir(cfg, "segments") / "x264pass"
    common = ["-an", "-c:v", "libx264", "-preset", "slow", "-b:v", f"{kbps}k", "-passlogfile", str(log)]
    run(["ffmpeg", "-y", "-v", "error", "-i", str(src), *common, "-pass", "1", "-f", "null", "-"])
    run(["ffmpeg", "-y", "-v", "error", "-i", str(src), *common, "-pass", "2",
         "-maxrate", f"{int(kbps * 1.6)}k", "-bufsize", f"{kbps * 2}k", "-pix_fmt", "yuv420p",
         "-movflags", "+faststart", str(dst)])
    print(f"[render] delivery copy {kbps}kbps -> {dst}")
    return dst


def main(cfg):
    tl = json.loads((media_dir(cfg) / "timeline.json").read_text())
    segs, d = tl["segments"], cfg["pacing"]["dip_s"]
    work = media_dir(cfg, "segments")
    parts = []
    for i, seg in enumerate(segs):
        dst = work / f"{i:03d}.mp4"
        fades = fade_chain(seg["dur"], seg["transition_in"] == "dip",
                           i + 1 < len(segs) and segs[i + 1]["transition_in"] == "dip", d)
        (render_photo if seg["type"] == "photo" else
         lambda s, c, o, f: render_video(s, c, o, f, work))(seg, cfg, dst, fades)
        parts.append(dst)
        print(f"[render] {i + 1:02d}/{len(segs)} {seg['type']:5s} {seg['role']:6s} {seg['dur']:.2f}s")
    lst = work / "concat.txt"
    lst.write_text("".join(f"file '{p}'\n" for p in parts))
    final = out_dir(cfg) / cfg["paths"]["final_name"]
    run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(lst),
         "-c", "copy", "-an", "-movflags", "+faststart", str(final)])
    print(f"[render] -> {final}")
    return final


if __name__ == "__main__":
    main(load_config())
