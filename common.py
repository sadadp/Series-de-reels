"""Shared helpers: config, paths, metadata (EXIF / ffprobe / exiftool)."""
import json
import shutil
import subprocess
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PHOTO_EXT = {".jpg", ".jpeg", ".png", ".heic", ".heif", ".webp", ".tif", ".tiff"}
VIDEO_EXT = {".mp4", ".mov", ".m4v", ".mkv", ".avi", ".webm"}


def load_config(path=None):
    with open(path or ROOT / "config.json") as f:
        return json.load(f)


def media_dir(cfg, sub=""):
    d = ROOT / cfg["paths"]["media"] / sub
    d.mkdir(parents=True, exist_ok=True)
    return d


def out_dir(cfg):
    d = ROOT / cfg["paths"]["output"]
    d.mkdir(parents=True, exist_ok=True)
    return d


def run(cmd, **kw):
    """Run quietly; raise with only the tail of stderr (no log flooding)."""
    p = subprocess.run(cmd, capture_output=True, text=True, **kw)
    if p.returncode != 0:
        raise RuntimeError(f"{cmd[0]} failed: {p.stderr.strip()[-600:]}")
    return p.stdout


def ffprobe(path):
    out = run(["ffprobe", "-v", "error", "-show_entries",
               "format=duration:format_tags=creation_time,com.apple.quicktime.creationdate"
               ":stream=codec_type,width,height,r_frame_rate:stream_side_data=rotation",
               "-of", "json", str(path)])
    return json.loads(out)


def _parse_dt(s):
    s = s.strip().replace("Z", "+00:00")
    for fmt in ("%Y:%m:%d %H:%M:%S%z", "%Y:%m:%d %H:%M:%S", "%Y-%m-%dT%H:%M:%S.%f%z",
                "%Y-%m-%dT%H:%M:%S%z", "%Y-%m-%dT%H:%M:%S"):
        try:
            return datetime.strptime(s[:32], fmt)
        except ValueError:
            continue
    return None


def capture_time(path, utc_offset_h=0, with_source=False):
    """Real capture time as naive *local* datetime. exiftool > EXIF > ffprobe > mtime.
    with_source=True returns (dt, "meta"|"mtime")."""
    dt, src = _capture_time(path, utc_offset_h)
    return (dt, src) if with_source else dt


def _capture_time(path, utc_offset_h):
    path = Path(path)
    tz_local = timezone(timedelta(hours=utc_offset_h))

    def to_local(dt):
        return dt.astimezone(tz_local).replace(tzinfo=None) if dt.tzinfo else dt

    if shutil.which("exiftool"):
        try:
            d = json.loads(run(["exiftool", "-j", "-api", "QuickTimeUTC", "-DateTimeOriginal",
                                "-CreationDate", "-CreateDate", str(path)]))[0]
            for k in ("DateTimeOriginal", "CreationDate", "CreateDate"):
                if k in d and (dt := _parse_dt(str(d[k]))):
                    return to_local(dt), "meta"
        except Exception:
            pass
    if path.suffix.lower() in PHOTO_EXT:
        try:
            img = open_image_pil(path)
            exif = img.getexif()
            s = exif.get_ifd(0x8769).get(36867) or exif.get(306)
            if s and (dt := _parse_dt(s)):
                return dt, "meta"
        except Exception:
            pass
    else:
        try:
            tags = ffprobe(path).get("format", {}).get("tags", {})
            s = tags.get("com.apple.quicktime.creationdate") or tags.get("creation_time")
            if s and (dt := _parse_dt(s)):
                return to_local(dt), "meta"
        except Exception:
            pass
    return datetime.fromtimestamp(path.stat().st_mtime), "mtime"


def open_image_pil(path):
    from PIL import Image
    if Path(path).suffix.lower() in {".heic", ".heif"}:
        import pillow_heif
        pillow_heif.register_heif_opener()
    return Image.open(path)


def aspect_size(cfg):
    return (1080, 1920) if cfg["format"]["aspect"] == "9:16" else (1920, 1080)


def grade_filter(cfg):
    """Single editorial grade applied identically to photos and videos."""
    g = cfg["grade"]
    parts = [
        f"eq=contrast={g['contrast']}:saturation={g['saturation']}",
        f"curves=master='{g['curve']}'",
        f"colorbalance=rs={g['warm_shadows']}:bs={-g['warm_shadows']}"
        f":rh={g['warm_highlights']}:bh={-g['warm_highlights']}",
    ]
    if g.get("grain", 0) > 0:
        parts.append(f"noise=c0s={g['grain']}:c0f=t")
    return ",".join(parts)
