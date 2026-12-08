# RUNBOOK — producción nocturna (2 videos/día, listos antes de las 6:00 a.m. CDMX)

Estilo: "Stick Story 3D" (ver `design-system.json`). Idioma: inglés. Referencia completa: `videos/honey-myth/` (guion, storyboard, motor) y `entregas/honey-myth/`.

## Pasos por video (slug = tema en kebab-case)
1. **Tema**: toma el siguiente `[ ]` de `topics.md`. Verifica cada dato con ≥2 fuentes (WebSearch; `/last30days` si existe). Si algo está disputado, hazlo "mito vs. realidad" y redacta con cautela. Nunca inventes cifras ni fuentes.
2. **Guion** `videos/<slug>/script.txt`: 65–120 s (~190–290 palabras), una frase por línea. Hook brutal en 0.0 s, re-hook cada 20–25 s, dato bomba, tarjeta-resumen para guardar, pregunta/dilema real para comentarios (sin engagement-bait barato), final que enlaza con el inicio (loop). Títulos y captions limpios.
3. **Voz**: `python3 scripts/tts.py videos/<slug>/script.txt videos/<slug>/work` (genera `voice.mp3` + `words.json`; stability .35, style .75, speed 1.14, voz Michael). Copia `work/words.json` a `videos/<slug>/words.json`.
4. **Storyboard**: copia `videos/honey-myth/make_storyboard.py` a `videos/<slug>/`, reescribe las escenas (índices de palabra de `words.json`; cambio de escena cada 1.5–3 s; cámara nunca estática; tarjetas con `at` = índice de palabra). Sets disponibles en `lib/sets.js`: tomb, kitchen, meadow, micro, lab, dig. Si el tema necesita otro set, agrégalo a `lib/sets.js` (mismo patrón). Ajusta rutas del script y ejecútalo → `storyboard.json`.
5. **Style-frames**: `FRAMES=<n1>,<n2> node scripts/render.js videos/<slug> $TMP 0 0` — valida cuadro 0 y el clímax. Corrige antes del render completo.
6. **Render único**: `scripts/render_all.sh videos/<slug> $TMP/frames 4` (~10–12 min).
7. **Ensamblar**: `python3 scripts/assemble.py videos/<slug> $TMP/frames entregas/<slug>` (MP4 CRF 22, mezcla con SFX/música de `assets/audio/`, `video.srt`). No regeneres SFX ni música (se generaron UNA vez).
8. **Textos**: `entregas/<slug>/copy.txt` (línea 1 `TITLE: …`), `tiktok.txt`, `sources.md` (afirmación → 2 fuentes; nota de verificación honesta).
9. **Entrega**: `git add entregas/<slug> videos/<slug> topics.md && git commit && git push -u origin <rama>`. Borra temporales locales (`$TMP`). El push dispara `.github/workflows/publicar.yml`.

## Horario y plan B
- Arranque 2:13 a.m. CDMX. Video 1 debe estar en GitHub antes de ~4:00; video 2 antes de 5:30.
- **Si a las 5:30 a.m. el segundo no termina, entrega YA el primero** (nunca fallar las 6:00). Si el primero falla, entrega un `entregas/<slug>/ERROR.md` explicando por qué.
- Un solo render completo por video; sin benchmarks repetidos.

## Requisitos de calidad (innegociables)
Nada se mueve linealmente; nada se detiene del todo; ≥1.5 s de lectura por tarjeta; contadores con decimales reales; safe zones (captions y=1290–1450, tarjetas y=300–900); validar 2 style-frames antes del render.

## Secretos necesarios en GitHub (Settings → Secrets) para publicar
`GDRIVE_SA_JSON`, `GDRIVE_FOLDER_ID` (carpeta Canal_Motion_Pro/ compartida con la cuenta de servicio), `YT_CLIENT_ID`, `YT_CLIENT_SECRET`, `YT_REFRESH_TOKEN`, `META_PAGE_TOKEN`, `IG_USER_ID`, `FB_PAGE_ID`. Sin ellos cada paso se omite con aviso y el artefacto `tiktok-listo` se genera igual. Meta exige URL pública del MP4: el workflow usa un Release (el repo debe ser público para IG/FB).
