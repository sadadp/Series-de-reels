"""Mezcla música y SFX reales (assets/audio, generados una vez con ElevenLabs). Sin síntesis en código.
Uso: python3 audio_fx.py props.json carpeta_salida   (espera carpeta_salida/voz.wav)
Salida: musica.wav (en bucle, ducking -20 dB bajo la voz) y sfx.wav (SFX a -15 dB, fade 20 ms)."""
import json, os, subprocess, sys
props = json.load(open(sys.argv[1])); out = sys.argv[2]
A = os.path.join(os.path.dirname(__file__), '../../assets/audio')
D = props['duration']
SW = ('mala', 'chingad', 'puta', 'pinche', 'mierda', 'verga')
ev = []  # (archivo, segundos)
for i, s in enumerate(props['scenes']):
    p = s.get('props') or {}
    if i == 0:
        ev.append(('sub_impact', 0.0)); continue
    ev.append(('whoosh_suave', max(0, s['from'] - 0.2)))
    if s['type'] in ('dato', 'lista', 'dilema'): ev.append(('pop_ui', s['from'] + 0.15))
    if s['obj'] == 'monedas' and s['type'] == 'dato': ev.append(('coin_clink', s['from'] + 0.3))
    if p.get('kicker') in ('GIRO', 'DATO BOMBA', 'EL DESTINO', 'TÚ QUÉ HARÍAS'):
        ev.append(('riser_corto', max(0, s['from'] - 1.5))); ev.append(('sub_impact', s['from']))
if props.get('tono') == 'bleep':
    ev += [('bleep', w['s']) for w in props['words'] if any(x in w['w'].lower() for x in SW[1:])]
ev = [e for e in ev if e[1] < D - 0.1]
dur = {n: float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f'{A}/{n}.mp3'])) for n in {e[0] for e in ev}}
inp = []; fc = []
for k, (n, t) in enumerate(ev):
    inp += ['-i', f'{A}/{n}.mp3']
    ms = int(t * 1000)
    fc.append(f'[{k}:a]volume=0.178,afade=t=in:d=0.02,afade=t=out:st={max(0, dur[n] - 0.02):.3f}:d=0.02,adelay={ms}|{ms},apad=whole_dur={D}[e{k}]')
fc.append(''.join(f'[e{k}]' for k in range(len(ev))) + f'amix=inputs={len(ev)}:normalize=0,atrim=0:{D},alimiter=limit=0.9[o]')
subprocess.run(['ffmpeg', '-y', '-v', 'error', *inp, '-filter_complex', ';'.join(fc), '-map', '[o]', '-ar', '48000', '-ac', '2', f'{out}/sfx.wav'], check=True)
# música: bucle, -20 dB y ducking bajo la voz
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-stream_loop', '-1', '-i', f'{A}/musica_tension.mp3', '-i', f'{out}/voz.wav', '-filter_complex',
  f'[0:a]atrim=0:{D},asetpts=PTS-STARTPTS,volume=0.5[m];[m][1:a]sidechaincompress=threshold=0.02:ratio=8:attack=5:release=250[d];[d]volume=0.2,afade=t=in:d=0.3,afade=t=out:st={D-1.5:.2f}:d=1.5[o]',
  '-map', '[o]', '-ar', '48000', '-ac', '2', f'{out}/musica.wav'], check=True)
print('audio listo')
