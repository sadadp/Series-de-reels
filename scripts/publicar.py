"""Publica un MP4 de entregas/ en YouTube Shorts, Instagram Reels y Facebook Reels (APIs oficiales, $0).
Uso: python3 scripts/publicar.py entregas/<slug>/<slug>.mp4   (lee entregas/<slug>/copy.txt)
Cada red se salta si faltan sus secrets. Solo librería estándar."""
import json, os, re, sys, time, urllib.parse, urllib.request, urllib.error

mp4 = sys.argv[1]
d = os.path.dirname(mp4)
size = os.path.getsize(mp4)
G = 'https://graph.facebook.com/v21.0'

def leer_copy():
    t = open(os.path.join(d, 'copy.txt'), encoding='utf-8').read()
    campos = {}
    for k, v in re.findall(r'^(TITULO|CAPTION|HASHTAGS|DESCRIPCION_YT):\s*(.*?)(?=^\w+:|\Z)', t, re.S | re.M):
        campos[k] = v.strip()
    return campos

def http(url, data=None, headers=None, method=None):
    req = urllib.request.Request(url, data=data, headers=headers or {}, method=method)
    try:
        with urllib.request.urlopen(req, timeout=600) as r:
            b = r.read(); return r.headers, (json.loads(b) if b else {})
    except urllib.error.HTTPError as e:
        raise RuntimeError(f'{e.code} {url.split("?")[0]}: {e.read()[:400]!r}')

def form(url, **kw):
    return http(url, urllib.parse.urlencode(kw).encode(), {'Content-Type': 'application/x-www-form-urlencoded'}, 'POST')[1]

def youtube(c):
    tok = form('https://oauth2.googleapis.com/token', client_id=os.environ['YT_CLIENT_ID'], client_secret=os.environ['YT_CLIENT_SECRET'],
               refresh_token=os.environ['YT_REFRESH_TOKEN'], grant_type='refresh_token')['access_token']
    titulo = (c['TITULO'][:90] + ' #Shorts')
    desc = (c.get('DESCRIPCION_YT') or c['CAPTION']) + '\n\n' + c.get('HASHTAGS', '') + ' #Shorts'
    meta = {'snippet': {'title': titulo, 'description': desc, 'categoryId': '25'},
            'status': {'privacyStatus': os.environ.get('YT_PRIVACY', 'public'), 'selfDeclaredMadeForKids': False}}
    h, _ = http('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', json.dumps(meta).encode(),
                {'Authorization': f'Bearer {tok}', 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': 'video/mp4', 'X-Upload-Content-Length': str(size)}, 'POST')
    _, r = http(h['Location'], open(mp4, 'rb').read(), {'Content-Type': 'video/mp4'}, 'PUT')
    return f"https://youtube.com/shorts/{r['id']}"

def rupload(url, token):
    http(url, open(mp4, 'rb').read(), {'Authorization': f'OAuth {token}', 'offset': '0', 'file_size': str(size)}, 'POST')

def instagram(c):
    tok, ig = os.environ['META_PAGE_TOKEN'], os.environ['META_IG_USER_ID']
    cap = c['CAPTION'] + '\n\n' + c.get('HASHTAGS', '')
    r = form(f'{G}/{ig}/media', media_type='REELS', upload_type='resumable', caption=cap, access_token=tok)
    rupload(r['uri'], tok)
    for _ in range(60):
        s = http(f"{G}/{r['id']}?fields=status_code&access_token={tok}")[1].get('status_code')
        if s == 'FINISHED': break
        if s == 'ERROR': raise RuntimeError('IG procesó con error')
        time.sleep(10)
    return form(f'{G}/{ig}/media_publish', creation_id=r['id'], access_token=tok)['id']

def facebook(c):
    tok, page = os.environ['META_PAGE_TOKEN'], os.environ['META_PAGE_ID']
    r = form(f'{G}/{page}/video_reels', upload_phase='start', access_token=tok)
    rupload(r['upload_url'], tok)
    form(f'{G}/{page}/video_reels', upload_phase='finish', video_id=r['video_id'], video_state='PUBLISHED',
         description=c['CAPTION'] + '\n\n' + c.get('HASHTAGS', ''), access_token=tok)
    return r['video_id']

c = leer_copy()
falla = False
for nombre, fn, req in [('YouTube Shorts', youtube, ['YT_CLIENT_ID', 'YT_CLIENT_SECRET', 'YT_REFRESH_TOKEN']),
                        ('Instagram Reels', instagram, ['META_PAGE_TOKEN', 'META_IG_USER_ID']),
                        ('Facebook Reels', facebook, ['META_PAGE_TOKEN', 'META_PAGE_ID'])]:
    if not all(os.environ.get(k) for k in req):
        print(f'SALTADO {nombre}: faltan secrets'); continue
    try: print(f'OK {nombre}: {fn(c)}')
    except Exception as e: print(f'FALLÓ {nombre}: {e}'); falla = True
# TikTok: paquete manual listo
open(os.path.join(d, 'tiktok.txt'), 'w', encoding='utf-8').write(c['CAPTION'] + '\n\n' + c.get('HASHTAGS', '') + '\n')
sys.exit(1 if falla else 0)
