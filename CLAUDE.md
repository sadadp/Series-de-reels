# Canal — estándar visual permanente (aprobado)

Estilo aprobado: **escenario 3D toon tipo videojuego + personaje rig 2D stickman** (`lib/rig2d.js`), igual a las referencias (@alexi.yt1).
Cuadro de validación aprobado: `proto25b/compara4.png` (escena: `proto25b/index.html`). Cualquier video nuevo debe verse así.

## Capas de cada escena
1. **Fondo**: imagen IA (Krea 2 Medium, 9:16, ~182 créditos) con el prompt base de abajo, VACÍA (sin personas), + mapa de profundidad local (`scripts/depth.py`) → malla desplazada en Three.js con cámara en movimiento (parallax real). Nunca ilustración plana ni render 3D "Pixar" difuso.
2. **Personaje**: SIEMPRE el rig `lib/rig2d.js` dibujado por código (nunca imágenes IA del personaje). Plano con `depthTest:false` sobre el fondo.
3. **Sombra proyectada** del personaje (silueta aplastada y cizallada en la dirección de las sombras del escenario), opacidad **0.42**.
4. **Subtítulo** en la franja inferior segura.

Prompt base de fondos: `Cel-shaded toon 3D environment from a cartoon animated short, vertical 9:16, like a 3D video game with comic ink outlines: every object and edge has crisp black hand-drawn outlines, clean flat colors with simple soft gradient shading, hand-drawn line details on textures. <ESCENA>. Bright saturated cheerful colors, clean simple geometry, camera at eye level with strong one-point perspective and depth. Empty scene, no people, no characters, no text.`

## Las 5 reglas (innegociables)
1. **Proporciones del rig**: cabeza ~38 % de la altura total, torso ~32 % (cápsula ancha con ropa bien marcada), piernas ~30 %. Brazos y piernas articulados con codos y rodillas curvos, nunca palos rectos tiesos. Contorno negro grueso y uniforme (#1b1b1d) y sombreado lateral suave en cabeza y torso para volumen 2.5D.
2. **Expresiones legibles**: ojos, cejas y boca grandes y de trazo grueso. Biblioteca: 6 bocas (`smile`, `teeth`, `shout`, `talk`, `serious`, `disgust`) y 5 cejas (`angry`, `happy`, `doubt`, `scared`, `confident`); deben cambiar en los beats del guion.
3. **Poses dinámicas y escala**: el personaje principal ocupa **55–70 % del alto del cuadro** (o plano medio/close-up), nunca chiquito al fondo. Prohibido pararlo recto viendo al frente: siempre inclinación de torso, un brazo haciendo gesto/acción y ligera rotación/inclinación de cabeza. Cuando la escena lo permita, segundo personaje o elemento en primer plano/fondo para profundidad — **solo siluetas nítidas; nada borroso que parezca mancha** (si no queda nítido, escena limpia).
4. **Integración con la luz**: rim light visible en celular (borde de luz del lado de la fuente de luz del fondo, `light: +1` = luz a la derecha, `-1` = izquierda; color según la escena, dorado `#FFC861` por defecto) y sombra proyectada en el piso con la misma dirección que las sombras del escenario.
5. **Subtítulos (regla dura)**: jamás cruzan la cara del personaje. Fijos en la franja inferior segura (**y = 78–84 %** de la altura; centro en y≈1555 px de 1920), Montserrat 800 blanco con borde negro grueso, 1–2 palabras.

## Otras reglas del canal
- Idioma de los videos: inglés. 1080×1920, 30 fps, 65–120 s. Voz ElevenLabs `eleven_v3` (stability .35, style .75, speed 1.14) con timestamps por palabra (`scripts/tts.py`).
- Validar style-frames (cuadro clave lado a lado con la referencia) antes de cualquier render completo.
- Cada dato verificado con ≥2 fuentes; si está disputado, "mito vs realidad".
- Créditos ElevenLabs limitados (plan creator): 1 generación por fondo (`generations_count: 1`), nunca repetir una generación para "reintentar".
