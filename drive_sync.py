"""Google Drive I/O. Download raw media into tmp_media/raw, upload the final render.

Backends (first available wins):
  rclone  : remote name in $RCLONE_REMOTE (configured outside the repo).
  gdown   : shared folder/file link in $GDOWN_URL or --url.
  --from-dir DIR : ingest files already fetched (e.g. by the Claude Drive connector).
"""
import argparse
import os
import shutil
import sys
from pathlib import Path

from common import PHOTO_EXT, VIDEO_EXT, load_config, media_dir, out_dir, run

MEDIA_EXT = PHOTO_EXT | VIDEO_EXT


def _rclone_remote(cfg):
    r = os.environ.get(cfg["drive"]["rclone_remote_env"], "").rstrip(":")
    return r if r and shutil.which("rclone") else None


def download(cfg, url=None, from_dir=None):
    raw = media_dir(cfg, "raw")
    if from_dir:
        n = 0
        for p in Path(from_dir).iterdir():
            if p.suffix.lower() in MEDIA_EXT:
                shutil.copy2(p, raw / p.name)
                n += 1
        print(f"[sync] ingested {n} files from {from_dir}")
        return raw
    remote = _rclone_remote(cfg)
    if remote:
        src = f"{remote}:{cfg['drive']['folder_path']}"
        run(["rclone", "copy", src, str(raw), "--exclude", f"{cfg['drive']['output_subfolder']}/**",
             "--transfers", "4"])
        print(f"[sync] rclone {src} -> {raw}")
        return raw
    url = url or os.environ.get(cfg["drive"]["gdown_url_env"])
    if url:
        import gdown
        if "folders" in url:
            gdown.download_folder(url, output=str(raw), quiet=True)
        else:
            gdown.download(url, output=str(raw) + "/", quiet=True, fuzzy=True)
        print(f"[sync] gdown -> {raw}")
        return raw
    if any(raw.iterdir()):
        print(f"[sync] no backend configured; using existing files in {raw}")
        return raw
    sys.exit("[sync] no backend: set $RCLONE_REMOTE, $GDOWN_URL, or use --from-dir")


def upload(cfg, file_path):
    """Returns True when uploaded; False means the caller must upload (connector)."""
    remote = _rclone_remote(cfg)
    if not remote:
        print(f"[sync] UPLOAD_PENDING {file_path} -> "
              f"{cfg['drive']['folder_path']}/{cfg['drive']['output_subfolder']}")
        return False
    dst = f"{remote}:{cfg['drive']['folder_path']}/{cfg['drive']['output_subfolder']}"
    run(["rclone", "copy", str(file_path), dst])
    print(f"[sync] uploaded -> {dst}")
    return True


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("action", choices=["down", "up"])
    ap.add_argument("--url")
    ap.add_argument("--from-dir")
    a = ap.parse_args()
    c = load_config()
    if a.action == "down":
        download(c, a.url, a.from_dir)
    else:
        upload(c, out_dir(c) / c["paths"]["final_name"])
