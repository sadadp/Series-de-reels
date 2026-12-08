import sys, os, time, requests
d, url = sys.argv[1], sys.argv[2]; tok = os.environ.get("META_TOKEN"); ig = os.environ.get("IG_USER_ID"); pg = os.environ.get("FB_PAGE_ID")
cap = open(d + "/copy.txt").read(); G = "https://graph.facebook.com/v21.0"
if not tok: print("SKIP meta: falta META_PAGE_TOKEN"); sys.exit(0)
if ig:
    c = requests.post(f"{G}/{ig}/media", data={"media_type": "REELS", "video_url": url, "caption": cap[:2200], "access_token": tok}).json(); print("ig container", c)
    for _ in range(40):
        st = requests.get(f"{G}/{c['id']}", params={"fields": "status_code", "access_token": tok}).json().get("status_code")
        if st == "FINISHED": break
        time.sleep(10)
    print("ig publish", requests.post(f"{G}/{ig}/media_publish", data={"creation_id": c["id"], "access_token": tok}).json())
if pg:
    s = requests.post(f"{G}/{pg}/video_reels", data={"upload_phase": "start", "access_token": tok}).json(); vid = s["video_id"]
    requests.post(s["upload_url"], headers={"Authorization": f"OAuth {tok}", "file_url": url}); time.sleep(20)
    print("fb finish", requests.post(f"{G}/{pg}/video_reels", data={"upload_phase": "finish", "video_id": vid, "video_state": "PUBLISHED", "description": cap[:2000], "access_token": tok}).json())
