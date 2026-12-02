import React, {useMemo} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {C} from './theme';

export type Scene = {type: string; from: number; to?: number; obj?: string; props?: any};

const rnd = (i: number) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

// Presets de cámara: [posición, objetivo]
const SHOTS: [number[], number[]][] = [
  [[0, 2.2, 9], [0, 1.2, 0]],
  [[5.5, 3.5, 6.5], [0, 1.4, 0]],
  [[-6, 1.4, 5.5], [0, 1.8, 0]],
  [[0, 7.5, 5], [0, 0.6, 0]],
  [[2.5, 0.6, 4.2], [0, 1.6, 0]],
  [[-3.5, 4.5, 7.5], [0, 1, 0]],
];

const CameraRig: React.FC<{scene: Scene; idx: number}> = ({scene, idx}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {camera} = useThree();
  const t = frame / fps - scene.from;
  const SHOT = 2.5;
  const k = Math.max(0, Math.floor(t / SHOT));
  const pick = (n: number) => SHOTS[(n * 7 + idx * 3) % SHOTS.length];
  const cur = pick(k);
  const prev = k === 0 ? pick(k + 3) : pick(k - 1);
  const p = spring({frame: frame - Math.round((scene.from + k * SHOT) * fps), fps, config: {damping: 18, stiffness: 120, mass: 0.6}});
  const lerp = (a: number[], b: number[]) => a.map((v, i) => v + (b[i] - v) * p);
  const pos = lerp(prev[0], cur[0]);
  const tgt = lerp(prev[1], cur[1]);
  // dolly continuo: siempre hay movimiento
  const drift = t * 0.18;
  camera.position.set(pos[0] + Math.sin(drift) * 0.6, pos[1] + Math.sin(drift * 0.7) * 0.2, pos[2] - (t % SHOT) * 0.25);
  camera.lookAt(new THREE.Vector3(tgt[0], tgt[1], tgt[2]));
  return null;
};

const Gold = () => <meshStandardMaterial color={C.acento} metalness={0.9} roughness={0.25} emissive={'#4a3500'} />;

// Instancing: todas las monedas en 1 draw call (antes ~120)
const _m = new THREE.Matrix4();
const Monedas: React.FC<{t: number; n?: number}> = ({t, n = 9}) => {
  const stacks = useMemo(() => Array.from({length: n}, (_, i) => ({x: (i % 3 - 1) * 1.5 + (rnd(i) - 0.5) * 0.4, z: (Math.floor(i / 3) - 1) * 1.5, h: 4 + Math.floor(rnd(i + 3) * 10)})), [n]);
  const total = stacks.reduce((a, s) => a + s.h, 0);
  const ref = React.useRef<THREE.InstancedMesh>(null);
  let k = 0;
  const mats: THREE.Matrix4[] = [];
  stacks.forEach((s, i) => {
    const grown = Math.min(s.h, Math.floor(interpolate(t, [0.1 * i, 0.1 * i + 1.2], [0, s.h], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})));
    for (let j = 0; j < s.h; j++) {
      const vis = j < grown ? 1 : 0;
      mats.push(new THREE.Matrix4().compose(new THREE.Vector3(s.x + (rnd(i * 50 + j) - 0.5) * 0.06, 0.09 + j * 0.17, s.z), new THREE.Quaternion(), new THREE.Vector3(vis, vis, vis)));
      k++;
    }
  });
  React.useLayoutEffect(() => {
    if (!ref.current) return;
    mats.forEach((m, i) => ref.current!.setMatrixAt(i, m));
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <group>
      <instancedMesh ref={ref} args={[undefined as any, undefined as any, total]}>
        <cylinderGeometry args={[0.5, 0.5, 0.15, 32]} />
        <Gold />
      </instancedMesh>
      {stacks.map((s, i) => <Sombra key={i} x={s.x} z={s.z} r={0.75} />)}
    </group>
  );
};

// Sombra de contacto falsa (sustituye al shadow map, carísimo en render por software)
const sombraTex = (() => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(0,0,0,0.85)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
const Sombra: React.FC<{x?: number; z?: number; r?: number}> = ({x = 0, z = 0, r = 1.5}) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.012, z]}>
    <planeGeometry args={[r * 2.4, r * 2.4]} />
    <meshBasicMaterial map={sombraTex as any} transparent depthWrite={false} />
  </mesh>
);

const Casa: React.FC<{t: number}> = ({t}) => {
  const s = spring({frame: t * 30, fps: 30, config: {damping: 12}});
  return (
    <group scale={[s, s, s]} rotation={[0, t * 0.35, 0]}>
      <Sombra r={2} />
      <mesh position={[0, 1, 0]}>
        <boxGeometry args={[2.6, 2, 2.2]} />
        <meshStandardMaterial color={'#e9e4d8'} roughness={0.7} />
      </mesh>
      <mesh position={[0, 2.65, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[2.25, 1.3, 4]} />
        <meshStandardMaterial color={'#5b2b22'} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.55, 1.11]}>
        <boxGeometry args={[0.55, 1.1, 0.05]} />
        <meshStandardMaterial color={'#3a2618'} />
      </mesh>
      {[-0.8, 0.8].map((x) => (
        <mesh key={x} position={[x, 1.25, 1.11]}>
          <boxGeometry args={[0.5, 0.5, 0.05]} />
          <meshStandardMaterial color={C.acento} emissive={C.acento} emissiveIntensity={1.4} />
        </mesh>
      ))}
    </group>
  );
};

const Dona: React.FC<{t: number; pct?: number}> = ({t, pct = 99}) => {
  const a = interpolate(t, [0.2, 1.6], [0.001, (pct / 100) * Math.PI * 2], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <group position={[0, 2, 0]} rotation={[0.5, t * 0.3, 0]}>
      <mesh>
        <torusGeometry args={[1.8, 0.45, 32, 120, a]} />
        <Gold />
      </mesh>
      <mesh rotation={[0, 0, a]}>
        <torusGeometry args={[1.8, 0.45, 32, 40, Math.PI * 2 - a]} />
        <meshStandardMaterial color={C.frio} emissive={C.frio} emissiveIntensity={0.8} />
      </mesh>
    </group>
  );
};

const Flujo: React.FC<{t: number; cortado: boolean}> = ({t, cortado}) => (
  <group>
    {Array.from({length: 18}, (_, i) => {
      const ph = ((t * 0.6 + i / 18) % 1);
      const x = -4 + ph * 8;
      const vis = !cortado || x < -0.3;
      return vis ? (
        <mesh key={i} position={[x, 1.5 + Math.sin(ph * Math.PI) * 1.2, (rnd(i) - 0.5) * 1.2]} rotation={[Math.PI / 2, t * 3 + i, 0]}>
          <cylinderGeometry args={[0.3, 0.3, 0.08, 24]} />
          <Gold />
        </mesh>
      ) : null;
    })}
    <mesh position={[0, 1.6, 0]}>
      <boxGeometry args={[0.25, 4, 3]} />
      <meshStandardMaterial color={cortado ? C.alerta : C.gris} emissive={cortado ? C.alerta : '#000'} emissiveIntensity={cortado ? 1.2 : 0} transparent opacity={0.85} />
    </mesh>
    <mesh position={[3.6, 1.2, 0]}>
      <boxGeometry args={[1.6, 2.4, 1.6]} />
      <meshStandardMaterial color={'#1d2a4a'} metalness={0.3} roughness={0.4} />
    </mesh>
  </group>
);

const Pilares: React.FC<{t: number; n?: number}> = ({t, n = 4}) => (
  <group>
    <Sombra r={3.2} />
    {Array.from({length: n}, (_, i) => {
      const h = interpolate(t, [0.2 + i * 0.25, 1 + i * 0.25], [0.01, 2.2 + i * 0.4], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
      return (
        <mesh key={i} position={[(i - (n - 1) / 2) * 1.7, h / 2, 0]}>
          <boxGeometry args={[1.1, h, 1.1]} />
          <meshStandardMaterial color={i % 2 ? C.frio : C.acento} metalness={0.6} roughness={0.3} emissive={i % 2 ? '#03303a' : '#3a2a00'} />
        </mesh>
      );
    })}
  </group>
);

const Linea: React.FC<{t: number}> = ({t}) => {
  const m = interpolate(t, [0.3, 3], [-4, 4], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <group position={[0, 0.6, 0]}>
      <mesh>
        <boxGeometry args={[9, 0.08, 0.08]} />
        <meshStandardMaterial color={C.gris} emissive={C.gris} emissiveIntensity={0.4} />
      </mesh>
      {Array.from({length: 9}, (_, i) => (
        <mesh key={i} position={[-4 + i, 0, 0]}>
          <boxGeometry args={[0.12, 0.5, 0.12]} />
          <meshStandardMaterial color={i === 8 ? C.alerta : C.texto} emissive={i === 8 ? C.alerta : '#000'} emissiveIntensity={1} />
        </mesh>
      ))}
      <mesh position={[m, 0.7, 0]} rotation={[t, t * 1.3, 0]}>
        <octahedronGeometry args={[0.45]} />
        <Gold />
      </mesh>
    </group>
  );
};

const Particulas: React.FC<{t: number}> = ({t}) => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(600 * 3);
    for (let i = 0; i < 600; i++) {
      p[i * 3] = (rnd(i) - 0.5) * 30;
      p[i * 3 + 1] = rnd(i + 1000) * 12;
      p[i * 3 + 2] = (rnd(i + 2000) - 0.5) * 30;
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    return g;
  }, []);
  return (
    <points geometry={geo} rotation={[0, t * 0.03, 0]}>
      <pointsMaterial size={0.05} color={C.acento} transparent opacity={0.6} />
    </points>
  );
};

const OBJ: Record<string, React.FC<{t: number; props?: any}>> = {
  monedas: ({t, props}) => <Monedas t={t} n={props?.n} />,
  casa: ({t}) => <Casa t={t} />,
  dona: ({t, props}) => <Dona t={t} pct={props?.pct} />,
  flujo: ({t}) => <Flujo t={t} cortado={false} />,
  corte: ({t}) => <Flujo t={t} cortado />,
  pilares: ({t, props}) => <Pilares t={t} n={props?.n} />,
  linea: ({t}) => <Linea t={t} />,
};

export const World3D: React.FC<{scene: Scene; idx: number}> = ({scene, idx}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps - scene.from;
  const O = OBJ[scene.obj || 'monedas'] || OBJ.monedas;
  // Escala interna del 3D (textos/subtítulos siguen a 1080p porque son HTML)
  const k = Number(((globalThis as any).process?.env?.REMOTION_ESCALA3D) || 0.75);
  const w = Math.round(width * k), h = Math.round(height * k);
  return (
    <div style={{width, height, overflow: 'hidden'}}>
    <div style={{width: w, height: h, transform: `scale(${1 / k})`, transformOrigin: '0 0'}}>
    <ThreeCanvas width={w} height={h} camera={{fov: 42, near: 0.1, far: 100}} gl={{antialias: true, powerPreference: 'high-performance'}}>
      <color attach="background" args={[C.bg]} />
      <fog attach="fog" args={[C.bg, 8, 26]} />
      <CameraRig scene={scene} idx={idx} />
      <ambientLight intensity={0.25} />
      <spotLight position={[4, 9, 6]} angle={0.6} penumbra={0.6} intensity={180} color={'#ffe7b0'} />
      <pointLight position={[-6, 3, -3]} intensity={60} color={C.frio} />
      <pointLight position={[0, 1, 5]} intensity={15} color={C.acento} />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial color={'#0c0f1a'} metalness={0.5} roughness={0.55} />
      </mesh>
      <gridHelper args={[60, 60, '#2b3560', '#151b33']} position={[0, 0.005, 0]} />
      <Particulas t={t + scene.from} />
      <O t={scene.type === 'hook' ? t + 2 : t} props={scene.props} />
    </ThreeCanvas>
    </div>
    </div>
  );
};
