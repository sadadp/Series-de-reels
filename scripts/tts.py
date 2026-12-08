#!/usr/bin/env python3
"""ElevenLabs TTS con timestamps por palabra. Uso: tts.py script.txt out_dir [voice_id]"""
import sys, json, base64, re, urllib.request, os
txt = open(sys.argv[1]).read().strip(); out = sys.argv[2]; voice = sys.argv[3] if len(sys.argv) > 3 else "uju3wxzG5OhpWcoi3SMy"
os.makedirs(out, exist_ok=True)
body = json.dumps({"text": txt, "model_id": "eleven_v3", "voice_settings": {"stability": 0.35, "style": 0.75, "similarity_boost": 0.75, "use_speaker_boost": True, "speed": 1.14}}).encode()
req = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{voice}/with-timestamps?output_format=mp3_44100_128", body, {"xi-api-key": "dummy", "Content-Type": "application/json"})
r = json.load(urllib.request.urlopen(req, timeout=180))
open(f"{out}/voice.mp3", "wb").write(base64.b64decode(r["audio_base64"]))
al = r["alignment"]; ch, st, en = al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]
words, cur, s, e = [], "", None, None
for c, a, b in zip(ch, st, en):
    if c.isspace():
        if cur: words.append({"w": cur, "s": round(s, 3), "e": round(e, 3)}); cur = ""
    else:
        if not cur: s = a
        cur += c; e = b
if cur: words.append({"w": cur, "s": round(s, 3), "e": round(e, 3)})
json.dump({"duration": words[-1]["e"], "words": words}, open(f"{out}/words.json", "w"), indent=1)
print(len(words), "words", words[-1]["e"], "s")
