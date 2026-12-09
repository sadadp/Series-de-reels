# Kit Roblox R6 (Three.js)

Módulos ES sin dependencias de framework. Sirven igual en el render por cuadros (`scripts/render-escena.js`) y dentro de Remotion (`<ThreeCanvas>` + `useCurrentFrame()` → `renderAt(frame / fps)`).

| Archivo | Qué hace |
|---|---|
| `r6.js` | `createR6(opts)`: personaje R6 con proporciones en studs (torso 2×2×1, brazos y piernas 1×2×1), cabeza cilíndrica redondeada (torno con bisel) y pivotes en cuello, hombros y caderas. |
| `faces.js` | 8 caras 2D en canvas: `feliz`, `serio`, `sorprendido`, `asustado`, `enojado`, `sonrojado`, `llorando`, `guino`. Se cambian al instante con `ch.setFace('asustado')`. |
| `pueblo.js` | `createPueblo(scene, { night })`: el pueblo fijo (calle con línea amarilla, banquetas de piedra, 6 casas de color y ladrillo, plaza con edificio del reloj y fuente, árboles low-poly, faroles, cerca con flores, nubes; de noche: estrellas, luna, ventanas encendidas y faroles con luz). |
| `util.js` | Texturas de canvas, PRNG determinista y easings (`snap` = movimiento rápido y cómico con rebote). |

## Personaje

```js
const ch = createR6({
  skin: 0xf2c79a, shirt: 0x2f7de1, pants: 0x2b3a55,
  outfit: 'playera' | 'traje' | 'delantal', tie: 0xc0392b, logo: 'estrella',
  hair: { style: 'corto' | 'flequillo' | 'largo', color: 0x5a3a22 },
  hat: 'gorra' | 'copa' | 'casco', hatColor: 0xe0453a,
  glasses: true, mustache: true, face: 'feliz',
});
scene.add(ch.root);
```

Animación por cuadro (todo determinista a partir de `t`):

```js
ch.reset();                         // pose neutra
ch.walk(t * Math.PI * 2 * 1.25);    // caminata R6 (piernas y brazos opuestos + rebote)
ch.neck.rotation.y = snap(t, 3.3, 0.12, 0, -0.8); // giro de cabeza rápido
ch.armL.rotation.x = -2.7;          // levantar brazo (pivote en el hombro)
ch.body.rotation.x = -0.2;          // inclinarse sin mover los pies
ch.idle(t, seed);                   // micro-movimiento: nadie se queda congelado
ch.setFace('asustado');
```

## Escena y render

- `escenas/prueba-r6.html`: prueba de 10 s (caminata, vecinos `serio` → `asustado`, zoom a la cara, subtítulos TikTok, pop "HUSS").
  - `?m=catalogo` muestra las 8 caras; `?noche=1` usa el preset nocturno.
- Render:
  - Video: `node scripts/render-escena.js --html escenas/prueba-r6.html --dur 10 --out renders/x.mp4`
  - Cuadro suelto: `node scripts/render-escena.js --html escenas/prueba-r6.html --still 5.6 --out renders/x.png --query "noche=1"`
