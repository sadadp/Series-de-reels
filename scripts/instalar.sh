#!/bin/bash
# Instala todo el entorno del Estudio Viral 3D. Idempotente: se puede correr varias veces.
# Uso: bash scripts/instalar.sh   (desde la raiz del repo, en Linux con git, python3, node y npm)
set +e
REPO="$(cd "$(dirname "$0")/.." && pwd)"
H="${HOME_TOOLS:-$HOME/herramientas}"; S="$HOME/.claude/skills"
mkdir -p "$H" "$S"; export PATH="$HOME/.local/bin:$PATH"
cl(){ [ -d "$2" ] || git clone -q --depth 1 "https://github.com/$1" "$2"; }
lnk(){ for d in "$1"/*/; do n=$(basename "$d"); [ -f "$d/SKILL.md" ] && [ ! -e "$S/$n" ] && ln -s "$d" "$S/$n"; done; }
echo "== 1/6 Motor de render (Remotion + three.js)"
(cd "$REPO/motor" && npm install --no-audit --no-fund)
echo "== 2/6 Herramientas base (uv, yt-dlp, ffmpeg)"
command -v uv >/dev/null || pip install -q uv
pip install -q -U yt-dlp
command -v ffmpeg >/dev/null || { python3 -m venv "$H/.ff" && "$H/.ff/bin/pip" install -q imageio-ffmpeg && ln -sf "$("$H/.ff/bin/python" -c 'import imageio_ffmpeg as i;print(i.get_ffmpeg_exe())')" "$HOME/.local/bin/ffmpeg"; }
echo "== 3/6 Repos de skills y herramientas"
cl mrpaidsocial/mrpaidsocial-video-editor-agent $H/video-editor-agent; lnk $H/video-editor-agent/.claude/skills
for p in explainer-video javascript-animation kinetic-typography motion-design tiktok-video webgl-animation; do
  cl iart-ai/$p-skills $H/motion-skills/$p-skills; lnk $H/motion-skills/$p-skills/skills; done
cl lemomo-ai/lemo-opuscar $H/lemo-opuscar; [ -e $S/lemo-opuscar ] || ln -s $H/lemo-opuscar/plugin/skills/lemo-opuscar $S/lemo-opuscar
cl DietrichGebert/ponytail $H/ponytail; lnk $H/ponytail/skills
[ -d $S/grill-me ] || { cl RobMitt/grill-me-skill $S/grill-me && rm -rf $S/grill-me/.git; }
cl garrytan/gstack $H/gstack
cl NVIDIA/SkillSpector $H/SkillSpector
cl OpenMontageInc/OpenMontage $H/OpenMontage
cl greensock/GSAP $H/GSAP
cl tashfeenahmed/freellmapi $H/freellmapi
for p in core-tools method; do npx -y skills add bmad-code-org/BMAD-METHOD/skills/$p --skill '*' --global --agent claude-code -y >/dev/null; done
echo "== 4/6 CLIs (uv tool)"
command -v agent-reach >/dev/null || uv tool install https://github.com/Panniantong/Agent-Reach/releases/latest/download/agent-reach.zip
command -v graphify >/dev/null || uv tool install graphifyy
command -v browser-use >/dev/null || uv tool install browser-use==1.0.6
echo "== 5/6 Plugins de Claude Code"
for m in blader/humanizer thedotmack/claude-mem open-gsd/gsd-core; do claude plugin marketplace add $m >/dev/null 2>&1; done
for p in humanizer@humanizer claude-mem@thedotmack gsd-core@gsd-core; do claude plugin install $p --scope user >/dev/null 2>&1; done
echo "== 6/6 last30days (ya viene en .claude/skills de este repo)"
python3 --version
echo "Listo. Falta, a mano: conectores MCP (ElevenLabs, Google Drive) y la red del entorno sin restricciones."
echo "Opcional: llave ScrapeCreators (TikTok/Instagram en last30days)."
