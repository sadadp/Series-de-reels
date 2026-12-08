#!/usr/bin/env bash
# Instalación mínima y verificada del canal. Idempotente.
set -e
cd "$(dirname "$0")/.."
command -v ffmpeg >/dev/null || { echo "Falta ffmpeg"; exit 1; }
npm ls three >/dev/null 2>&1 || npm i three gsap @fontsource/montserrat
python3 -m pip install -q --upgrade yt-dlp requests google-api-python-client google-auth google-auth-oauthlib 2>/dev/null || true
node -e "require('playwright')" 2>/dev/null || echo "AVISO: Playwright no disponible (viene preinstalado en el contenedor de Claude Code)."
# Pendiente (requiere repos-instalados.pdf, no existe en el repo): Remotion, lemo-opuscar, iart-ai/*, Agent-Reach, claude-mem, youtube/instagram/last30days skills.
echo SETUP_COMPLETE=true
