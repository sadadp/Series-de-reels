import sys, os
d = sys.argv[1]; K = ("YT_CLIENT_ID", "YT_CLIENT_SECRET", "YT_REFRESH_TOKEN")
if not all(os.environ.get(k) for k in K): print("SKIP youtube: faltan secretos", K); sys.exit(0)
from google.oauth2.credentials import Credentials; from googleapiclient.discovery import build; from googleapiclient.http import MediaFileUpload
cr = Credentials(None, refresh_token=os.environ["YT_REFRESH_TOKEN"], client_id=os.environ["YT_CLIENT_ID"], client_secret=os.environ["YT_CLIENT_SECRET"], token_uri="https://oauth2.googleapis.com/token", scopes=["https://www.googleapis.com/auth/youtube.upload"])
yt = build("youtube", "v3", credentials=cr); lines = open(d + "/copy.txt").read().split("\n"); title = lines[0].replace("TITLE:", "").strip()[:95]; desc = "\n".join(lines[1:]).strip()
r = yt.videos().insert(part="snippet,status", body={"snippet": {"title": title + " #Shorts", "description": desc, "categoryId": "27"}, "status": {"privacyStatus": "public", "selfDeclaredMadeForKids": False}}, media_body=MediaFileUpload(d + "/video.mp4", resumable=True)).execute()
print("youtube ok", r["id"])
