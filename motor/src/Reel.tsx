import React from 'react';
import {AbsoluteFill, Audio, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Sequence} from 'remotion';
import '@fontsource/anton';
import '@fontsource/montserrat/800.css';
import '@fontsource/montserrat/900.css';
import {World3D, Scene} from './World3D';
import {C, FONT_TITULO, FONT_TEXTO} from './theme';

export type Word = {w: string; s: number; e: number};
export type ReelProps = {audio: string; music?: string; sfx?: string; words: Word[]; scenes: Scene[]; duration: number; tono?: 'irreverente' | 'bleep' | 'limpio'; grano?: boolean};

const GROSERIAS = ['chingados', 'chingada', 'cabrona', 'cabrón', 'pinche', 'verga'];
const censura = (w: string) => {
  const low = w.toLowerCase();
  const g = GROSERIAS.find((x) => low.includes(x));
  return g ? w.replace(new RegExp(g, 'i'), g[0] + g[1] + '*' + g.slice(3)) : w;
};

// ---------- Tarjetas 2D en perspectiva ----------
const Card: React.FC<{t: number; children: React.ReactNode; tilt?: number; y?: number}> = ({t, children, tilt = 1, y = 330}) => {
  const {fps} = useVideoConfig();
  const s = spring({frame: t * fps, fps, config: {damping: 14, stiffness: 140}});
  const rotY = interpolate(s, [0, 1], [55, -10 * tilt]) + Math.sin(t * 0.9) * 4;
  const rotX = interpolate(s, [0, 1], [25, 8]);
  return (
    <div style={{position: 'absolute', top: y, left: 0, right: 0, display: 'flex', justifyContent: 'center', perspective: 1400}}>
      <div style={{transform: `rotateY(${rotY}deg) rotateX(${rotX}deg) scale(${interpolate(s, [0, 1], [0.6, 1])})`, opacity: Math.min(1, s * 1.5), transformStyle: 'preserve-3d', background: 'linear-gradient(160deg, rgba(25,30,55,0.88), rgba(8,9,16,0.92))', border: `3px solid ${C.acento}`, borderRadius: 34, padding: '38px 54px', boxShadow: `0 40px 90px rgba(0,0,0,0.7), 0 0 60px ${C.acento}55`, maxWidth: 940}}>
        {children}
      </div>
    </div>
  );
};

const Kicker: React.FC<{text: string; t: number; color?: string}> = ({text, t, color = C.acento}) => {
  const w = interpolate(t, [0, 0.35], [0, 1], {extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', top: 170, left: 70, fontFamily: FONT_TEXTO, fontWeight: 900, fontSize: 38, letterSpacing: 4, color: C.bg, background: color, padding: '10px 22px', clipPath: `inset(0 ${100 - w * 100}% 0 0)`, transform: 'skewX(-8deg)'}}>
      {text}
    </div>
  );
};

// Decimales: los que pida `decimales`; si no, los que tenga `numero` (2.6 -> 1, 3.96 -> 2). Nunca redondea de más.
const decimalesDe = (n: number) => {
  const m = String(n).match(/\.(\d+)/);
  return m ? Math.min(4, m[1].length) : 0;
};
const fmt = (n: number, dec = 0) => n.toLocaleString('en-US', {minimumFractionDigits: dec, maximumFractionDigits: dec});
// Ancho útil de la tarjeta: 940 - 2*54 de padding = 832 px; Anton ~0.54 em por carácter.
const ANCHO_UTIL = 832;
const tamanoQueCabe = (texto: string, max: number) => Math.min(max, Math.floor(ANCHO_UTIL / (Math.max(1, texto.length) * 0.54)));

const Overlay: React.FC<{scene: Scene; t: number}> = ({scene, t}) => {
  const p = scene.props || {};
  const big = {fontFamily: FONT_TITULO, color: C.texto, lineHeight: 1, textTransform: 'uppercase' as const};
  switch (scene.type) {
    case 'hook':
      return (
        <>
          {p.kicker && <Kicker text={p.kicker} t={t} color={C.alerta} />}
          <Card t={t} y={300}>
            <div style={{...big, fontSize: 150, color: C.acento, textShadow: `0 0 40px ${C.acento}88`}}>{p.titulo}</div>
            {p.sub && <div style={{...big, fontSize: 64, marginTop: 12}}>{p.sub}</div>}
          </Card>
        </>
      );
    case 'dato': {
      const meta = p.numero || 0;
      const dec = p.decimales ?? decimalesDe(meta);
      const v = interpolate(t, [0.1, 1.3], [0, meta], {extrapolateRight: 'clamp', easing: (x) => 1 - Math.pow(1 - x, 3)});
      const final = `${p.prefijo || ''}${fmt(meta, dec)}${p.sufijo || ''}`;
      return (
        <>
          {p.kicker && <Kicker text={p.kicker} t={t} />}
          <Card t={t}>
            <div style={{...big, fontSize: tamanoQueCabe(final, 150), color: C.acento, textShadow: `0 0 40px ${C.acento}88`, whiteSpace: 'nowrap'}}>
              {p.prefijo || ''}
              {fmt(t >= 1.3 ? meta : v, dec)}
              {p.sufijo || ''}
            </div>
            {p.label && <div style={{fontFamily: FONT_TEXTO, fontWeight: 800, fontSize: 44, color: C.texto, marginTop: 14}}>{p.label}</div>}
          </Card>
        </>
      );
    }
    case 'titulo':
      return (
        <>
          {p.kicker && <Kicker text={p.kicker} t={t} color={p.color === 'alerta' ? C.alerta : C.acento} />}
          <Card t={t} tilt={-1}>
            <div style={{...big, fontSize: 112, color: p.color === 'alerta' ? C.alerta : C.texto}}>{p.titulo}</div>
            {p.sub && <div style={{fontFamily: FONT_TEXTO, fontWeight: 800, fontSize: 44, color: C.gris, marginTop: 10}}>{p.sub}</div>}
          </Card>
        </>
      );
    case 'lista': {
      const items: string[] = p.items || [];
      return (
        <>
          {p.kicker && <Kicker text={p.kicker} t={t} />}
          <Card t={t} y={280}>
            {p.titulo && <div style={{...big, fontSize: 70, color: C.acento, marginBottom: 18}}>{p.titulo}</div>}
            {items.map((it, i) => {
              const a = interpolate(t, [0.3 + i * (p.paso || 0.45), 0.6 + i * (p.paso || 0.45)], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
              return (
                <div key={i} style={{display: 'flex', alignItems: 'center', gap: 22, opacity: a, transform: `translateX(${(1 - a) * 80}px)`, margin: '14px 0'}}>
                  <div style={{fontFamily: FONT_TITULO, fontSize: 60, color: C.bg, background: C.acento, width: 78, height: 78, borderRadius: 18, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{i + 1}</div>
                  <div style={{fontFamily: FONT_TEXTO, fontWeight: 900, fontSize: 46, color: C.texto, textTransform: 'uppercase'}}>{it}</div>
                </div>
              );
            })}
          </Card>
        </>
      );
    }
    case 'dilema': {
      const s = spring({frame: t * 30, fps: 30, config: {damping: 12}});
      const box = (txt: string, col: string, dir: number) => (
        <div style={{flex: 1, transform: `translateX(${(1 - s) * dir * 500}px) rotateY(${dir * -14}deg)`, background: col, borderRadius: 30, padding: '50px 20px', textAlign: 'center', ...big, fontSize: 84, color: C.bg, boxShadow: `0 30px 70px rgba(0,0,0,.6)`}}>{txt}</div>
      );
      return (
        <>
          {p.kicker && <Kicker text={p.kicker} t={t} />}
          <div style={{position: 'absolute', top: 360, left: 60, right: 60, display: 'flex', gap: 30, alignItems: 'center', perspective: 1200}}>
            {box(p.a, C.acento, -1)}
            <div style={{...big, fontSize: 90, color: C.texto, opacity: s}}>VS</div>
            {box(p.b, C.frio, 1)}
          </div>
        </>
      );
    }
    default:
      return null;
  }
};

// ---------- Subtítulos palabra por palabra ----------
const Captions: React.FC<{words: Word[]; tono: string}> = ({words, tono}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  // agrupar en bloques de hasta 3 palabras, cortando en puntuación
  const groups: Word[][] = [];
  let g: Word[] = [];
  words.forEach((w) => {
    g.push(w);
    if (g.length >= 3 || /[.,?!¿:…]$/.test(w.w)) {
      groups.push(g);
      g = [];
    }
  });
  if (g.length) groups.push(g);
  const cur = groups.find((gr, i) => t >= gr[0].s - 0.05 && t < (groups[i + 1] ? groups[i + 1][0].s - 0.05 : gr[gr.length - 1].e + 0.4));
  if (!cur) return null;
  const pop = spring({frame: frame - Math.round(cur[0].s * fps), fps, config: {damping: 11, stiffness: 220}});
  return (
    <div style={{position: 'absolute', top: 1180, left: 50, right: 50, textAlign: 'center', transform: `scale(${0.8 + pop * 0.2})`}}>
      {cur.map((w, i) => {
        const on = t >= w.s - 0.03 && t <= w.e + 0.05;
        const txt = (tono === 'irreverente' ? w.w : censura(w.w)).replace(/[.,…]+$/, '').toUpperCase();
        return (
          <span key={i} style={{display: 'inline-block', margin: '0 24px', fontFamily: FONT_TEXTO, fontWeight: 900, fontSize: 92, lineHeight: 1.1, color: on ? C.acento : C.texto, transform: on ? 'scale(1.08) translateY(-6px)' : 'none', WebkitTextStroke: '10px #000', paintOrder: 'stroke fill', textShadow: '0 8px 0 #000, 0 0 30px rgba(0,0,0,.9)'}}>
            {txt}
          </span>
        );
      })}
    </div>
  );
};

// Grano: textura de ruido precalculada, desplazada por cuadro (antes feTurbulence por cuadro)
const Grain: React.FC = () => {
  const frame = useCurrentFrame();
  const x = Math.floor(rnd2(frame) * 256), y = Math.floor(rnd2(frame + 99) * 256);
  return <AbsoluteFill style={{pointerEvents: 'none', opacity: 0.07, backgroundImage: `url(${staticFile('grano.png')})`, backgroundPosition: `${x}px ${y}px`}} />;
};
const rnd2 = (i: number) => { const v = Math.sin(i * 91.7 + 3.1) * 43758.5453; return v - Math.floor(v); };

export const Reel: React.FC<ReelProps> = ({audio, music, sfx, words, scenes, duration, tono = 'irreverente', grano = false}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{background: C.bg}}>
      {scenes.map((sc, i) => {
        const end = scenes[i + 1]?.from ?? duration;
        const from = Math.round(sc.from * fps);
        const dur = Math.max(1, Math.round(end * fps) - from);
        return (
          <Sequence key={i} from={from} durationInFrames={dur}>
            <SceneView scene={sc} idx={i} />
          </Sequence>
        );
      })}
      {/* flash en cada corte de escena */}
      {scenes.map((sc, i) => {
        const d = t - sc.from;
        return d >= 0 && d < 0.15 && i > 0 ? <AbsoluteFill key={'f' + i} style={{background: C.texto, opacity: 0.35 * (1 - d / 0.15)}} /> : null;
      })}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,0.75) 100%)'}} />
      {grano && <Grain />}
      <Captions words={words} tono={tono} />
      <div style={{position: 'absolute', bottom: 0, left: 0, height: 10, width: `${(t / duration) * 100}%`, background: C.acento}} />
      {audio && <Audio src={staticFile(audio)} />}
      {music && <Audio src={staticFile(music)} volume={1} />}
      {sfx && <Audio src={staticFile(sfx)} volume={1} />}
    </AbsoluteFill>
  );
};

const SceneView: React.FC<{scene: Scene; idx: number}> = ({scene, idx}) => {
  const frame = useCurrentFrame(); // relativo a la secuencia
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const abs = {...scene};
  return (
    <AbsoluteFill>
      <World3DLocal scene={abs} idx={idx} />
      <Overlay scene={scene} t={idx === 0 ? t + 0.8 : t} />
    </AbsoluteFill>
  );
};

// World3D espera tiempo absoluto: dentro de Sequence el frame es relativo, así que pasamos from=0
const World3DLocal: React.FC<{scene: Scene; idx: number}> = ({scene, idx}) => <World3D scene={{...scene, from: 0}} idx={idx} />;
