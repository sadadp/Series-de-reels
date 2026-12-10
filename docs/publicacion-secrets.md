# Publicación automática: secrets de GitHub

Repo > Settings > Secrets and variables > Actions. Cada destino se salta solo si faltan sus secrets.

| Destino | Secrets |
|---|---|
| YouTube Shorts | `YT_CLIENT_ID`, `YT_CLIENT_SECRET`, `YT_REFRESH_TOKEN` (scope `youtube.upload`) |
| Instagram Reels | `META_PAGE_TOKEN`, `META_IG_USER_ID` |
| Facebook Reels | `META_PAGE_TOKEN`, `META_PAGE_ID` |
| Google Drive | `GDRIVE_FOLDER_ID` (ID de la carpeta destino) y un refresh token con scope `https://www.googleapis.com/auth/drive` |
| TikTok | ninguno: artifact `tiktok-listo` en la corrida de Actions (descarga manual) |

Drive: el refresh token de YouTube solo trae `youtube.upload`. Genera UNO con ambos scopes
(`youtube.upload` y `drive`) con el mismo cliente OAuth (por ejemplo en developers.google.com/oauthplayground con "Use your own OAuth credentials")
y guárdalo como `YT_REFRESH_TOKEN` (sirve para los dos), o como `GDRIVE_REFRESH_TOKEN` si prefieres separarlo.
Se usa el scope `drive` completo porque `drive.file` no deja escribir en una carpeta que no creó la app.
Variable opcional (Variables, no Secrets): `YT_PRIVACY` (`public` por defecto; `private` o `unlisted`).
Nota: los proyectos de Google Cloud sin auditoría de YouTube API suben los videos como privados hasta que se verifiquen.
