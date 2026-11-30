# Changarro Digital — tercer canal sin rostro

Trucos gratis de presencia digital para dueños de negocios pequeños en México.
Texto animado + voz de ElevenLabs ("Arturo - Calm, Friendly, Natural", `svrHd8NySjbCTALnWLoS`, modelo `eleven_v4`).
Sirve de escaparate para la línea 1 (páginas web por WhatsApp): el link de la bio lleva al WhatsApp del negocio.

## Reglas
- Nada de estadísticas sin fuente. Solo pasos que el dueño puede hacer hoy, gratis.
- Antes de publicar, revisar que los menús de Google / WhatsApp sigan llamándose igual.
- Gancho distinto en cada video; cada video cambia su visual (`visual` en `render/videos.js`).
- Cierre: "guarda este video / síguenos". La venta NO va en la voz; va en la bio.
- Música: ninguna ajena. Si se agrega, solo la biblioteca comercial de cada red.

## Producir un video
1. Escribe las escenas en `render/videos.js` (una escena = un párrafo de voz).
2. Genera la voz en ElevenLabs con los párrafos separados por línea en blanco (las pausas marcan los cortes).
3. `node render/render.js <id> voz.mp3 salida.mp4` → 1080×1920, 30 fps, audio normalizado a -14 LUFS.
4. `node render/portada.js` → portadas y kit de perfil en `marca/`.

Los videos NO se guardan en el repo; van a la carpeta del proyecto `canales/changarro-digital/`.

## Usuario y bios
- **Usuario:** `@changarrodigital` (alternos: `@changarro.digital`, `@changarrodigital.mx`). Mismo en todas las redes.
- **TikTok (80):** `Trucos gratis para que te encuentren y te escriban 📍💬`
- **Instagram:** `📍 Trucos gratis para tu negocio` / `Google Maps · WhatsApp · reseñas` / `Guárdalos y aplícalos hoy` / `👇 ¿Quieres tu página? Escríbeme`
- **YouTube:** `Changarro Digital: trucos cortos y gratis para que los clientes encuentren tu negocio en Google y te escriban por WhatsApp. Un truco por video, paso a paso.`
