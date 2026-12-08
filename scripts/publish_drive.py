import sys, os, json, glob
d = sys.argv[1]
if not (os.environ.get("GDRIVE_SA_JSON") and os.environ.get("GDRIVE_FOLDER_ID")): print("SKIP drive: faltan secretos GDRIVE_SA_JSON/GDRIVE_FOLDER_ID"); sys.exit(0)
from google.oauth2 import service_account; from googleapiclient.discovery import build; from googleapiclient.http import MediaFileUpload
cr = service_account.Credentials.from_service_account_info(json.loads(os.environ["GDRIVE_SA_JSON"]), scopes=["https://www.googleapis.com/auth/drive"])
dr = build("drive", "v3", credentials=cr); slug = os.path.basename(d.rstrip("/"))
sub = dr.files().create(body={"name": slug, "mimeType": "application/vnd.google-apps.folder", "parents": [os.environ["GDRIVE_FOLDER_ID"]]}, fields="id", supportsAllDrives=True).execute()["id"]
for f in sorted(glob.glob(d + "/*")):
    if os.path.isfile(f): dr.files().create(body={"name": os.path.basename(f), "parents": [sub]}, media_body=MediaFileUpload(f, resumable=True, chunksize=8 * 1024 * 1024), fields="id", supportsAllDrives=True).execute(); print("drive ok", f)
