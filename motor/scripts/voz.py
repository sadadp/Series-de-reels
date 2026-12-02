"""Voz ElevenLabs + timestamps por palabra + recorte de silencios muertos.
Uso: python3 motor/scripts/voz.py trabajo/<slug>
Lee guion.txt y estudio.config.json. Escribe voz_limpia.wav y palabras_cortadas.json."""
import json, sys, base64, subprocess, urllib.request, os
d = sys.argv[1]
cfg = json.load(open(os.path.join(os.path.dirname(__file__), '../../estudio.config.json')))['voz']
texto = open(f'{d}/guion.txt').read().replace('\n', ' ').strip()
body = json.dumps({"text": texto, "model_id": cfg['modelo'], "voice_settings": {"stability": cfg['stability'], "similarity_boost": 0.8, "style": cfg['style'], "use_speaker_boost": True, "speed": cfg['speed']}}).encode()
req = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{cfg['voice_id']}/with-timestamps?output_format=mp3_44100_192", data=body, headers={"xi-api-key": "proxy-injected", "Content-Type": "application/json"})
r = json.load(urllib.request.urlopen(req, timeout=300))
open(f'{d}/voz.mp3', 'wb').write(base64.b64decode(r['audio_base64']))
a = r['alignment']
W = []; cur = ''; s = pe = None
for c, b, e in zip(a['characters'], a['character_start_times_seconds'], a['character_end_times_seconds']):
    if c.isspace():
        if cur: W.append({'w': cur, 's': s, 'e': pe}); cur = ''
        continue
    if not cur: s = b
    cur += c; pe = e
if cur: W.append({'w': cur, 's': s, 'e': pe})
json.dump(W, open(f'{d}/palabras.json', 'w'), ensure_ascii=False)
# recorte de silencios > 0.21 s a 0.16 s
MAXGAP = 0.16
segs = []; start = max(0, W[0]['s'] - 0.03); prev = W[0]['e']
for w in W[1:]:
    if w['s'] - prev > MAXGAP + 0.05:
        segs.append((start, prev + MAXGAP / 2)); start = w['s'] - MAXGAP / 2
    prev = w['e']
segs.append((start, prev + 0.25))
mapped = []; off = 0
for x, y in segs: mapped.append((x, y, off)); off += y - x
def m(t):
    for x, y, o in mapped:
        if x - 1e-6 <= t <= y + 1e-6: return o + (t - x)
    x, y, o = min(mapped, key=lambda z: min(abs(t - z[0]), abs(t - z[1])))
    return o + (min(max(t, x), y) - x)
for w in W: w['s'] = round(m(w['s']), 3); w['e'] = round(m(w['e']), 3)
json.dump(W, open(f'{d}/palabras_cortadas.json', 'w'), ensure_ascii=False)
f = ''.join(f"[0:a]atrim={x:.3f}:{y:.3f},asetpts=PTS-STARTPTS,afade=t=in:d=0.01,afade=t=out:st={y-x-0.012:.3f}:d=0.012[s{i}];" for i, (x, y) in enumerate(segs))
f += ''.join(f"[s{i}]" for i in range(len(segs))) + f"concat=n={len(segs)}:v=0:a=1[o]"
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f'{d}/voz.mp3', '-filter_complex', f, '-map', '[o]', '-ar', '48000', f'{d}/voz_limpia.wav'], check=True)
print(f'voz lista: {off:.1f} s, {len(W)} palabras')
if off < 63: print('AVISO: menos de 63 s, alarga el guion'); sys.exit(2)
