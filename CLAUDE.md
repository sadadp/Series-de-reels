# Estudio Viral 3D · reglas de la casa

Estudio autónomo de reels verticales (TikTok, Reels, Shorts) en español mexicano. La meta es pasar de 20,000 seguidores antes del 31-dic-2026.
La configuración (IDs de Drive, voz, tono y nivel de publicación) está en `estudio.config.json`.

## Ciclo nocturno (`/ciclo-nocturno`)
Lo dispara una tarea programada a las 2:13 a.m. (hora de CDMX). Entrega 2 videos por día listos antes de las 6:00 a.m.; cada video se empuja directo a `main` en `entregas/<fecha>_<slug>/` y GitHub Actions lo publica (YouTube Shorts, Meta) y lo sube a Drive; TikTok queda como paquete manual. Los pasos completos están en `.claude/commands/ciclo-nocturno.md`.

## Reglas que no se rompen
- Cero desinformación: cada cifra, fecha o nombre lleva al menos 2 fuentes confiables en `sources.md`. Si un dato no se puede confirmar, sale del guion.
- Las fuentes NUNCA se mencionan dentro del video.
- Títulos, captions, hashtags y miniaturas siempre van limpios. Las groserías solo van en la voz y los subtítulos, y solo con TONO=irreverente.
- La duración va de 65 a 120 s. Estructura: hook en 0–3 s, contexto y giro hasta 25 s, re-hook 1 entre 25 y 55 s, re-hook 2 entre 55 y 90 s, remate con loop al final.
- Hooks variados: `referencias/hooks.md` tiene 15 fórmulas; nunca repetir fórmula en 6 videos ni abrir dos veces seguidas igual. Con TONO=irreverente la voz y los subtítulos van cargados de groserías en todo el guion, no solo en el hook.
- Prohibido: intros, logos, "hola amigos", "en conclusión", "sígueme", "dale like", "comenta X".
- Cada video lleva un dilema real (para comentarios), un dato bomba (para compartidos) y una tarjeta resumen guardable (para guardados).
- Hay un cambio visual cada 2–3 s. El motor ya lo hace con cortes de cámara cada 2.5 s, más una escena nueva cada 3–6 s.
- Disco limpio: en cuanto un archivo está en Drive, se borra `trabajo/<slug>/` y `motor/public/<slug>/`.
- Ahorro de tokens: los subagentes de tareas ligeras usan `ayudante-ligero` (haiku). Los skills se cargan solo cuando se necesitan.

## Motor de render (`motor/`)
Usa Remotion + three.js (@remotion/three). Pasos:
1. `trabajo/<slug>/guion.txt` → voz de ElevenLabs con timestamps (`motor/scripts/voz.py`)
2. `plan.json` con escenas ancladas a frases del guion
3. `node motor/scripts/render.mjs trabajo/<slug>` genera `<slug>.mp4` y la mezcla de música y SFX reales de `assets/audio/` (ElevenLabs, sin síntesis en código)

Tipos de escena: `hook`, `titulo`, `dato`, `lista`, `dilema`.
Objetos 3D: `monedas`, `tarjeta` (antes `casa`), `dona`, `flujo`, `corte`, `pilares`, `linea`.
Para un tema nuevo, primero reutiliza estos objetos. Agrega uno nuevo a `World3D.tsx` solo si el tema lo pide.

### Rendimiento (medido el 2026-12-02 en 4 núcleos, sin GPU)
- Video de 92 s: 265 s de render (antes 11.4 min). Uno de 120 s debería tardar unos 6 min.
- Optimizaciones aplicadas:
  - 3D interno al 75 % (`REMOTION_ESCALA3D`), escalado con CSS. Textos y subtítulos se quedan a 1080p.
  - Monedas con instancing.
  - Sombras de contacto falsas en lugar del shadow map.
  - Grano desactivado (`"grano": true` en plan.json lo prende, pero cuesta unos 80 s).
  - x264 en `veryfast` con CRF 22.
- No sirvió: material más barato en el piso, quitar una luz, backends GL swangle/swiftshader/vulkan (angle es el más rápido).
