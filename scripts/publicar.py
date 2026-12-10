"""Publica un MP4 de entregas/ en YouTube Shorts, Instagram Reels y Facebook Reels (APIs oficiales, $0),
sube la carpeta completa a Google Drive por API (sin el limite de 10 MB del conector) y prepara el paquete de TikTok.
Uso: python3 scripts/publicar.py entregas/<fecha>_<slug>/<fecha>_<slug>.mp4   (lee copy.txt de esa carpeta)
Cada destino se salta si faltan sus secrets. Solo libreria estandar."""
import json, os, re, shutil, sys, time, urllib.parse, urllib.request, urllib.error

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

# ---------- Google Drive (API, subida resumible; sin limite de 10 MB) ----------
def drive_token():
    cid = os.environ.get('GDRIVE_CLIENT_ID') or os.environ['YT_CLIENT_ID']
    sec = os.environ.get('GDRIVE_CLIENT_SECRET') or os.environ['YT_CLIENT_SECRET']
    rt = os.environ.get('GDRIVE_REFRESH_TOKEN') or os.environ['YT_REFRESH_TOKEN']
    return form('https://oauth2.googleapis.com/token', client_id=cid, client_secret=sec, refresh_token=rt, grant_type='refresh_token')['access_token']

def drive(c):
    parent = os.environ['GDRIVE_FOLDER_ID']
    tok = drive_token()
    H = {'Authorization': f'Bearer {tok}'}
    D = 'https://www.googleapis.com/drive/v3/files'
    nombre = os.path.basename(d.rstrip('/'))
    try:
        q = urllib.parse.quote(f"name='{nombre}' and '{parent}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false")
        hit = http(f'{D}?q={q}&fields=files(id)&supportsAllDrives=true&includeItemsFromAllDrives=true', headers=H)[1].get('files', [])
        if hit:
            carpeta = hit[0]['id']
        else:
            body = json.dumps({'name': nombre, 'mimeType': 'application/vnd.google-apps.folder', 'parents': [parent]}).encode()
            carpeta = http(f'{D}?supportsAllDrives=true&fields=id', body, {**H, 'Content-Type': 'application/json'}, 'POST')[1]['id']
        for f in sorted(os.listdir(d)):
            ruta = os.path.join(d, f)
            if not os.path.isfile(ruta) or f.startswith('.'):
                continue
            tipo = 'video/mp4' if f.endswith('.mp4') else 'text/plain'
            meta = json.dumps({'name': f, 'parents': [carpeta]}).encode()
            h, _ = http('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true&fields=id', meta,
                        {**H, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': tipo, 'X-Upload-Content-Length': str(os.path.getsize(ruta))}, 'POST')
            http(h['Location'], open(ruta, 'rb').read(), {'Content-Type': tipo}, 'PUT')
        return f'https://drive.google.com/drive/folders/{carpeta}'
    except RuntimeError as e:
        if '403' in str(e) or '401' in str(e) or '404' in str(e):
            raise RuntimeError(str(e) + ' | Revisa: (1) el refresh token debe incluir el scope https://www.googleapis.com/auth/drive (no solo youtube.upload); '
                               '(2) GDRIVE_FOLDER_ID debe ser una carpeta a la que esa cuenta tenga acceso de editor.')
        raise

def tiktok_paquete(c):
    out = os.path.join('tiktok-listo', os.path.basename(d.rstrip('/')))
    os.makedirs(out, exist_ok=True)
    shutil.copy(mp4, out)
    txt = os.path.join(d, 'tiktok.txt')
    if os.path.exists(txt):
        shutil.copy(txt, out)
    else:
        open(os.path.join(out, 'tiktok.txt'), 'w', encoding='utf-8').write(c['CAPTION'] + '\n\n' + c.get('HASHTAGS', '') + '\n')
    return out

c = leer_copy()
falla = False
destinos = [('YouTube Shorts', youtube, ['YT_CLIENT_ID', 'YT_CLIENT_SECRET', 'YT_REFRESH_TOKEN']),
            ('Instagram Reels', instagram, ['META_PAGE_TOKEN', 'META_IG_USER_ID']),
            ('Facebook Reels', facebook, ['META_PAGE_TOKEN', 'META_PAGE_ID']),
            ('Google Drive', drive, ['GDRIVE_FOLDER_ID'])]
for nombre, fn, req in destinos:
    if not all(os.environ.get(k) for k in req):
        print(f'SALTADO {nombre}: faltan secrets {[k for k in req if not os.environ.get(k)]}'); continue
    try: print(f'OK {nombre}: {fn(c)}')
    except Exception as e: print(f'FALLÓ {nombre}: {e}'); falla = True
print(f'OK TikTok (manual): {tiktok_paquete(c)}')
sys.exit(1 if falla else 0)
