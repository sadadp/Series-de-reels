"""Chronological curation + human editorial rhythm -> tmp_media/timeline.json (EDL).

- Orders photos and videos by real capture time.
- Videos: auto-editor (--edit motion) drops dead/static seconds, PySceneDetect splits
  the rest into shots; the most "alive" window of each shot is kept.
- Groups into moments / locations by time gaps; 3+ photos close together -> burst.
- Durations alternate quick runs (0.9-1.6s) with breath shots (2.5-4.0s), never equal.
"""
import json
import random
import re
import subprocess
from datetime import datetime
from pathlib import Path

from common import VIDEO_EXT, capture_time, ffprobe, load_config, media_dir


# ---------- video analysis ----------
def motion_ranges(path, cfg, tmp):
    """Kept (start, end) seconds from auto-editor motion analysis; full clip on failure."""
    dur = float(ffprobe(path)["format"]["duration"])
    out = tmp / (path.stem + ".v3")
    thr = cfg["video"]["motion_threshold"]
    p = subprocess.run(["auto-editor", str(path), "--edit", f"motion:threshold={thr}",
                        "--export", "v3", "-o", str(out), "--no-open"],
                       capture_output=True, text=True)
    if p.returncode != 0 or not out.exists():
        return dur, [(0.0, dur)]
    tl = json.loads(out.read_text())
    num, den = map(int, tl["timebase"].split("/"))
    tb = num / den
    rng = [(c["offset"] / tb, (c["offset"] + c["dur"]) / tb) for c in (tl["v"][0] if tl["v"] else [])]
    return dur, rng or [(0.0, dur)]


def scene_cuts(path, thr):
    try:
        from scenedetect import ContentDetector, detect
        return [(s.get_seconds(), e.get_seconds()) for s, e in detect(str(path), ContentDetector(threshold=thr))]
    except Exception:
        return []


def video_shots(path, cfg, tmp):
    dur, keep = motion_ranges(path, cfg, tmp)
    scenes = scene_cuts(path, cfg["video"]["scene_threshold"]) or [(0.0, dur)]
    shots = []
    for ks, ke in keep:
        for ss, se in scenes:
            s, e = max(ks, ss), min(ke, se)
            if e - s >= cfg["video"]["min_usable_s"]:
                shots.append((round(s, 3), round(e, 3)))
    return shots


# ---------- rhythm ----------
class Rhythm:
    """Human pacing: runs of quick cuts punctuated by breath shots; no two equal lengths."""

    def __init__(self, pc, fps, seed):
        self.pc, self.fps, self.r = pc, fps, random.Random(seed)
        self.hist, self.run_left = [], self.r.randint(*pc["quick_run"])
        self.last_role = None

    def _pick(self, lo, hi):
        for _ in range(40):
            d = round(self.r.uniform(lo, hi) * self.fps) / self.fps
            if all(abs(d - h) >= self.pc["min_delta_s"] for h in self.hist[-2:]):
                break
        self.hist.append(d)
        return d

    def next(self, force_breath=False, must=False):
        role, d = self._next(must or (force_breath and self.last_role != "breath"))
        self.last_role = role
        return role, d

    def _next(self, force_breath):
        if force_breath or self.run_left <= 0:
            self.run_left = self.r.randint(*self.pc["quick_run"])
            return "breath", self._pick(*self.pc["breath_s"])
        self.run_left -= 1
        return "quick", self._pick(*self.pc["quick_s"])

    def burst(self):
        self.last_role = "burst"
        return self._pick(*self.pc["burst_s"])


# ---------- assembly ----------
def gather(cfg):
    off = cfg["timeline"]["local_utc_offset_h"]
    items = []
    pj = media_dir(cfg) / "photos.json"
    for r in json.loads(pj.read_text()) if pj.exists() else []:
        if "path" in r:
            items.append({"type": "photo", "path": r["path"], "time": r["time"],
                          "time_src": r.get("time_src", "meta"), "score": r["sharpness"]})
    tmp = media_dir(cfg, "analysis")
    for v in sorted(p for p in media_dir(cfg, "raw").iterdir() if p.suffix.lower() in VIDEO_EXT):
        t0 = capture_time(v, off)
        shots = video_shots(v, cfg, tmp)
        vs = next(x for x in ffprobe(v)["streams"] if x["codec_type"] == "video")
        n, d = map(int, vs["r_frame_rate"].split("/"))
        src_fps = n / max(d, 1)
        print(f"[curate] {v.name}: {len(shots)} usable shots")
        for s, e in shots:
            items.append({"type": "video", "path": str(v), "time": t0.isoformat(),
                          "in": s, "out": e, "fps": src_fps, "score": 500 + (e - s)})
    fill_missing_times(items)
    items.sort(key=lambda x: (x["time"], x.get("in", 0)))
    return items


def _num(path):
    m = re.findall(r"\d+", Path(path).stem)
    return int(m[-1]) if m else None


def fill_missing_times(items):
    """Files without capture metadata (e.g. Ray-Ban Meta HEIC) get a time interpolated
    from neighbours by the camera's sequential file number."""
    known = sorted((_num(i["path"]), datetime.fromisoformat(i["time"])) for i in items
                   if i.get("time_src", "meta") == "meta" and _num(i["path"]) is not None)
    for it in items:
        n = _num(it["path"])
        if it.get("time_src", "meta") == "meta" or n is None or not known:
            continue
        lo = max((k for k in known if k[0] <= n), default=known[0])
        hi = min((k for k in known if k[0] >= n), default=known[-1])
        f = 0 if hi[0] == lo[0] else (n - lo[0]) / (hi[0] - lo[0])
        it["time"] = (lo[1] + (hi[1] - lo[1]) * f).isoformat()
        it["time_src"] = "interpolated"


def group(items, tl):
    """Assign location / moment ids and mark photo bursts."""
    loc = mom = 0
    prev = None
    for it in items:
        t = datetime.fromisoformat(it["time"])
        if prev is not None:
            gap = (t - prev).total_seconds()
            it["gap"] = gap
            if gap > tl["location_gap_s"]:
                loc += 1
                mom += 1
            elif gap > tl["moment_gap_s"]:
                mom += 1
        it["loc"], it["moment"], it["t"] = loc, mom, t
        prev = t
    # bursts: runs of photos within burst_gap_s of each other
    i = 0
    while i < len(items):
        j = i
        while (j + 1 < len(items) and items[j]["type"] == items[j + 1]["type"] == "photo"
               and (items[j + 1]["t"] - items[j]["t"]).total_seconds() <= tl["burst_gap_s"]):
            j += 1
        if j - i + 1 >= tl["burst_min_photos"]:
            for k in range(i, j + 1):
                items[k]["burst"] = True
        i = j + 1
    return items


def build(cfg):
    tl, pc = cfg["timeline"], cfg["pacing"]
    items = group(gather(cfg), tl)
    rh = Rhythm(pc, cfg["format"]["fps"], tl["seed"])
    rnd = random.Random(tl["seed"] + 1)
    moves = ["push_in", "pull_out", "drift_left", "drift_right", "drift_up"]
    segs, prev_loc, last_move = [], None, None
    fps = cfg["format"]["fps"]
    # final breath goes on the last item that can hold one (a micro-clip becomes the tail)
    can_hold = [i for i, it in enumerate(items) if it["type"] == "photo"
                or playable(it, cfg) >= pc["breath_s"][0]]
    last_hold = can_hold[-1] if can_hold else len(items) - 1
    for idx, it in enumerate(items):
        new_loc = it["loc"] != prev_loc
        last = idx == last_hold
        seg = {"type": it["type"], "src": it["path"], "loc": it["loc"], "moment": it["moment"],
               "score": it["score"], "gap": round(it.get("gap", 0)),
               "transition_in": pc["location_transition"] if new_loc and segs else "cut"}
        if it["type"] == "video" and playable(it, cfg) < pc["quick_s"][0]:
            # micro-clip: native-frame slow-mo, whole clip, no invented frames
            sp = speed_for(it, cfg)
            seg.update(role="micro", speed=sp, **{"in": it["in"]},
                       dur=round((it["out"] - it["in"]) / sp * fps) / fps)
        elif it.get("burst") and not last:
            seg.update(role="burst", dur=rh.burst(),
                       move={"kind": "push_in", "amount": cfg["photos"]["burst_motion"]})
        else:
            role, dur = rh.next(force_breath=new_loc, must=last)
            seg.update(role=role, dur=dur)
            if it["type"] == "video":
                sp = speed_for(it, cfg)
                avail = it["out"] - it["in"]
                seg["dur"] = round(min(dur, avail / sp) * fps) / fps
                mid = it["in"] + avail / 2  # centered window = most "alive" part of the shot
                seg["in"] = round(max(it["in"], mid - seg["dur"] * sp / 2), 3)
                seg["speed"] = sp
            else:
                mv = rnd.choice([m for m in moves if m != last_move])
                last_move = mv
                amt = rnd.uniform(cfg["photos"]["motion_min"], cfg["photos"]["motion_max"])
                if role == "quick":
                    amt *= 0.6  # short shots move less -> no "slideshow" feel
                seg["move"] = {"kind": mv, "amount": round(amt, 4)}
        segs.append(seg)
        prev_loc = it["loc"]
    segs = enforce_cap(segs, tl["max_duration_s"])
    limit_soft_transitions(segs, pc["max_soft_ratio"])
    total = round(sum(s["dur"] for s in segs), 2)
    out = media_dir(cfg) / "timeline.json"
    out.write_text(json.dumps({"total_s": total, "segments": segs}, indent=1))
    hard = sum(s["transition_in"] == "cut" for s in segs[1:])
    print(f"[curate] {len(segs)} segments, {total}s, hard cuts {hard}/{max(len(segs) - 1, 1)}")
    return out


def speed_for(it, cfg):
    """1.0 normally; clips too short for a quick cut and shot at >=2x timeline fps are
    conformed frame-for-frame (e.g. 60fps -> 30fps = 0.5x), never interpolated."""
    v, fps = cfg["video"], cfg["format"]["fps"]
    short = it["out"] - it["in"] < cfg["pacing"]["quick_s"][0]
    if v.get("conform_slowmo") and short and it.get("fps", fps) >= 1.9 * fps:
        return round(max(fps / it["fps"], v.get("min_speed", 0.5)), 4)
    return 1.0


def playable(it, cfg):
    return (it["out"] - it["in"]) / speed_for(it, cfg)


def limit_soft_transitions(segs, ratio):
    """Keep >= (1-ratio) hard cuts: only the biggest location jumps keep a micro-dip."""
    soft = [i for i, s in enumerate(segs) if i and s["transition_in"] != "cut"]
    allowed = int(ratio * (len(segs) - 1))
    for i in sorted(soft, key=lambda i: segs[i]["gap"], reverse=True)[allowed:]:
        segs[i]["transition_in"] = "cut"


def enforce_cap(segs, cap):
    """Drop weakest non-burst shots (keeping order and first/last) until under cap."""
    while sum(s["dur"] for s in segs) > cap and len(segs) > 2:
        cand = [i for i in range(1, len(segs) - 1) if segs[i]["role"] != "burst"] or list(range(1, len(segs) - 1))
        drop = min(cand, key=lambda i: segs[i]["score"])
        if segs[drop]["transition_in"] != "cut" and drop + 1 < len(segs):
            segs[drop + 1]["transition_in"] = segs[drop]["transition_in"]
        segs.pop(drop)
    return segs


if __name__ == "__main__":
    build(load_config())
