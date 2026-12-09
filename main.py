"""Headless vlog pipeline: sync -> enhance -> curate -> render -> upload -> cleanup.

  python main.py                      # full run (rclone/gdown/existing tmp_media/raw)
  python main.py --from-dir DIR       # ingest files fetched elsewhere (Drive connector)
  python main.py --skip sync,enhance  # re-run later stages only
  python main.py --keep               # keep tmp_media/ for tweaking
"""
import argparse
import json
import shutil

import curate_clips
import drive_sync
import enhance_photos
import render_vlog
from common import ffprobe, load_config, media_dir

ap = argparse.ArgumentParser()
ap.add_argument("--config")
ap.add_argument("--skip", default="")
ap.add_argument("--url")
ap.add_argument("--from-dir")
ap.add_argument("--keep", action="store_true")
a = ap.parse_args()
cfg = load_config(a.config)
skip = set(filter(None, a.skip.split(",")))

if "sync" not in skip:
    drive_sync.download(cfg, a.url, a.from_dir)
if "enhance" not in skip:
    enhance_photos.main(cfg)
if "curate" not in skip:
    curate_clips.build(cfg)
final = render_vlog.main(cfg)

info = ffprobe(final)
streams = [s["codec_type"] for s in info["streams"]]
v = next(s for s in info["streams"] if s["codec_type"] == "video")
print(json.dumps({"file": str(final), "duration": round(float(info["format"]["duration"]), 2),
                  "size": f"{v['width']}x{v['height']}", "fps": v["r_frame_rate"],
                  "audio_streams": streams.count("audio")}))

uploaded = "upload" not in skip and drive_sync.upload(cfg, final)
if not uploaded and cfg["drive"].get("delivery_max_mb"):
    render_vlog.delivery_copy(cfg, final)  # small copy for the Drive connector
if cfg["cleanup"] and not a.keep:
    shutil.rmtree(media_dir(cfg), ignore_errors=True)
    print("[main] tmp_media/ removed")
