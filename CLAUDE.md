# Series-de-reels — pipeline headless de vlog (POV Ray-Ban Meta)

## Arquitectura (scripts desacoplados, todo parametrizado en `config.json`)
- `common.py` — config, rutas, ffprobe/exiftool, fecha real de captura, filtro de grade único.
- `drive_sync.py` — baja a `tmp_media/raw` (rclone `$RCLONE_REMOTE` > gdown `$GDOWN_URL` > `--from-dir`); sube a `<folder>/Output` (si no hay rclone imprime `UPLOAD_PENDING`).
- `enhance_photos.py` — OpenCV puro, sin IA generativa: rechazo blur (var. Laplaciano) → dehaze DCP suave (si hay velo) → CLAHE L(LAB) → auto-levels + WB gray-world → denoise solo croma (si hay ruido) → unsharp sutil. Sale `tmp_media/enhanced` + `photos.json`.
- `curate_clips.py` — orden cronológico (HEIC sin EXIF: interpola por nº de archivo), auto-editor `motion` + PySceneDetect en videos (clips <0.9s a 60fps → cámara lenta 0.5x cuadro a cuadro, sin interpolar), momentos/locaciones por gaps, ráfagas, ritmo humano (rápidas 0.9–1.6s / respiro 2.5–4s / ráfaga 0.6–1s), ≥90% cortes secos, tope `max_duration_s`. Sale `tmp_media/timeline.json` (EDL).
- `render_vlog.py` — fotos: smart crop + Ken Burns 2–5% subpíxel (OpenCV → pipe ffmpeg); videos: trim + vid.stab conservador; mismo grade + grano; concat sin recomprimir. `-an` siempre.
- `main.py` — orquesta todo, valida con ffprobe, sube, borra `tmp_media/`.

## Comandos
```
./setup.sh                                   # deps
RCLONE_REMOTE=gdrive python main.py          # flujo completo
python main.py --from-dir /ruta/descargas    # archivos bajados por el conector de Drive
python main.py --skip sync,enhance --keep    # re-render rápido tras tocar config
python curate_clips.py && python render_vlog.py   # solo re-edición
```

## Reglas
- Nunca abrir/inspeccionar binarios; solo `ffprobe` JSON y métricas numéricas.
- Cero media en git (`/tmp_media/`, `/output/` ignorados). Cero credenciales en el repo.
- Prohibido IA generativa / upscalers. Videos: solo estabilización + grade.
- Drive real: `Blog carda /Number 1` (id en config). Salida: subcarpeta `Output`.
- Fechas: fotos usan EXIF local; videos UTC → `local_utc_offset_h` (-6 CDMX).
