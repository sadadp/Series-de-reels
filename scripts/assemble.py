#!/usr/bin/env python3
"""Uso: assemble.py <videoDir> <framesDir> <outDir>  — mezcla audio, codifica MP4 (CRF 22), genera .srt"""
import json, sys, subprocess, os, re
vd, frames, out = sys.argv[1:4]; os.makedirs(out, exist_ok=True)
sb = json.load(open(f"{vd}/" + os.environ.get("SB","storyboard.json"))); W = json.load(open(f"{vd}/words.json"))["words"]; A = "assets/audio"
T = lambda i: W[i]["s"]; dur = W[-1]["e"] + .3
dlen = lambda f: float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).decode())
ev = []
for i, s in enumerate(sb["scenes"]):
    if i: ev.append((T(s["w"]) - .05, "whoosh"))
    for c in s.get("cards", []):
        ta = T(c["at"]) if "at" in c else T(s["w"]) + .15
        if c.get("text") in ("PLOT TWIST", "SAVE THIS", "WOULD YOU TASTE IT?"): ev.append((max(0, ta - 1.7), "riser"))
        if c["kind"] == "stamp": ev.append((ta, "stamp"))
        elif c["color"] == "g" or "count" in c: ev.append((ta, "ding"))
        elif c["color"] == "w": ev.append((ta, "tick"))
        else: ev.append((ta, "pop"))
ev.sort(); inputs = ["-i", f"{vd}/work/voice.mp3", "-i", f"{A}/music.mp3"]; fl = []; labels = []
for k, (t, n) in enumerate(ev):
    inputs += ["-i", f"{A}/{n}.mp3"]; L = dlen(f"{A}/{n}.mp3"); ms = int(t * 1000)
    fl.append(f"[{k+3}:a]volume=-15dB,afade=t=in:d=0.02,afade=t=out:st={max(0,L-.02):.3f}:d=0.02,adelay={ms}|{ms}[s{k}]"); labels.append(f"[s{k}]")
fl.append(f"[1:a]asplit=2[vo][vsc]")
fl.append(f"[2:a]volume=-20dB,atrim=0:{dur:.3f},afade=t=out:st={dur-1.5:.3f}:d=1.5[mus]")
fl.append(f"[mus][vsc]sidechaincompress=threshold=0.03:ratio=10:attack=20:release=450[duck]")
fl.append("".join(labels) + f"amix=inputs={len(labels)}:normalize=0:dropout_transition=0[sfx]")
fl.append(f"[vo][duck][sfx]amix=inputs=3:normalize=0,apad,atrim=0:{dur:.3f},loudnorm=I=-14:TP=-1.5:LRA=11[a]")
subprocess.check_call(["ffmpeg", "-v", "error", "-y", "-framerate", "30", "-i", f"{frames}/%05d.jpg", *inputs, "-filter_complex", ";".join(fl), "-map", "0:v" if False else "0:v", "-map", "[a]",
    "-c:v", "libx264", "-preset", "slow", "-crf", "22", "-pix_fmt", "yuv420p", "-r", "30", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", "-t", f"{dur:.3f}", f"{out}/video.mp4"])
# SRT
def ts(x): h = int(x // 3600); m = int(x % 3600 // 60); s = x % 60; return f"{h:02d}:{m:02d}:{int(s):02d},{int(round((s - int(s)) * 1000)):03d}"
chunks = []; cur = []
for i, w in enumerate(W):
    cur.append(i)
    if re.search(r"[.,?:!]$", w["w"]) or len(cur) >= 5: chunks.append(cur); cur = []
if cur: chunks.append(cur)
open(f"{out}/video.srt", "w").write("\n".join(f"{n+1}\n{ts(W[c[0]]['s'])} --> {ts(W[c[-1]]['e'])}\n{' '.join(W[i]['w'] for i in c)}\n" for n, c in enumerate(chunks)))
print("ok", len(ev), "sfx events", f"{os.path.getsize(out + '/video.mp4') / 1e6:.1f} MB")
