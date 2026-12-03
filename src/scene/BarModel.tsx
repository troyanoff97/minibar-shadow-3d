import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useThree, useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei/core/RoundedBox.js';
import { useTexture } from '@react-three/drei/core/Texture.js';
import {
  CanvasTexture,
  Color,
  Group,
  LatheGeometry,
  Matrix4,
  OrthographicCamera,
  MathUtils,
  SRGBColorSpace,
  Vector2,
  type InstancedMesh,
  type MeshBasicMaterial,
  type MeshStandardMaterial,
  type PointLight,
} from 'three';
import { mediaUrl } from '../lib/asset';

function surface(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  draw(ctx);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  return map;
}

function Cabinet({ active, moving, plaqueVisible, onReady }: Omit<SceneProps, 'onLoss'>) {
  const firstDraw = useRef(true);
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    invalidate();
  }, [invalidate, active, moving, plaqueVisible]);
  const strip = useRef<MeshStandardMaterial>(null);
  const plaque = useRef<MeshBasicMaterial>(null);
  const sweep = useRef<PointLight>(null);
  const lightProgress = useRef(0);

  useFrame((_, delta) => {
    if (!active || lightProgress.current === 1 || !strip.current || !plaque.current || !sweep.current) return;
    // Shader compilation or a hidden tab can leave a long gap between the first frames.
    const advance = plaqueVisible ? Math.min(delta, 0.1) / 1.15 : 0;
    const t = moving ? Math.min(1, lightProgress.current + advance) : 1;
    const ignition = MathUtils.smoothstep(t, 0.12, 0.46);
    const travel = MathUtils.smoothstep(t, 0.22, 0.92);

    strip.current.emissiveIntensity = 2 * ignition;
    strip.current.color.set('#ffcf7e').multiplyScalar(0.14 + 0.86 * ignition);
    sweep.current.position.x = MathUtils.lerp(-1.8, 1.8, travel);
    sweep.current.intensity = 5 * Math.sin(Math.PI * travel);
    plaque.current.color.setScalar(0.17 + 0.83 * MathUtils.smoothstep(t, 0.57, 1));

    lightProgress.current = t;
    if (plaqueVisible && t < 1) invalidate();
  });

  const battens = useRef<InstancedMesh>(null);
  const [grain, sign, crest, oak] = useMemo(
    () => [
      surface(512, 128, (c) => {
        c.fillStyle = '#95613a';
        c.fillRect(0, 0, 512, 128);
        let seed = 71;
        const random = () => {
          seed = (seed * 48271) % 2147483647;
          return seed / 2147483647;
        };
        for (let i = 0; i < 1000; i++) {
          const x = random() * 512,
            y = random() * 128,
            len = 15 + random() * 260;
          c.lineWidth = 0.4 + random() * 1.4;
          c.strokeStyle = random() > 0.5 ? 'rgba(45,21,10,.32)' : 'rgba(242,174,105,.33)';
          c.beginPath();
          c.moveTo(x, y);
          c.bezierCurveTo(x + len / 3, y + 3, x + (2 * len) / 3, y - 2, x + len, y + 1);
          c.stroke();
        }
      }),
      surface(768, 164, (c) => {
        c.fillStyle = '#17130e';
        c.fillRect(0, 0, 768, 164);
        c.strokeStyle = '#d9ad76';
        c.lineWidth = 7;
        c.strokeRect(6, 6, 756, 152);
        c.font = 'bold 129px Arial';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillStyle = '#f0d2a9';
        c.fillText('MINI BAR', 384, 87);
      }),
      surface(256, 128, (c) => {
        c.clearRect(0, 0, 256, 128);
        c.font = 'italic bold 48px Georgia';
        c.fillStyle = '#9d372a';
        c.textAlign = 'center';
        c.fillText('Fire Bat', 128, 65);
        c.font = 'bold 14px Arial';
        c.fillText('BREWERY', 128, 89);
      }),
      surface(24, 256, (c) => {
        const light = c.createLinearGradient(0, 0, 0, 256);
        for (const [y, tone] of [
          [0, '#fff0cc'],
          [0.12, '#fce4bb'],
          [0.45, '#e4c69f'],
          [0.88, '#c1a281'],
          [1, '#ba9d7b'],
        ] as const)
          light.addColorStop(y, tone);
        c.fillStyle = light;
        c.fillRect(0, 0, 24, 256);
        for (let i = 0; i < 20; i++) {
          c.fillStyle = i % 3 ? 'rgba(90,54,24,.08)' : 'rgba(255,241,212,.18)';
          c.fillRect((i * 7) % 24, 0, 0.8, 256);
        }
      }),
    ],
    [],
  );
  useEffect(
    () => () => {
      grain.dispose();
      sign.dispose();
      crest.dispose();
      oak.dispose();
    },
    [grain, sign, crest, oak],
  );
  useEffect(() => {
    if (!battens.current) return;
    const mesh = battens.current;
    let i = 0;
    const matrix = new Matrix4(),
      tint = new Color();
    const add = (x: number, z: number, side = false) => {
      matrix.makeRotationY(side ? Math.PI / 2 : 0).setPosition(x, 1.35, z);
      mesh.setMatrixAt(i, matrix);
      tint.setHSL(0.083 + (i % 3) * 0.003, 0.47, 0.39 + ((i * 7) % 11) * 0.012);
      mesh.setColorAt(i++, tint);
    };
    for (let n = 0; n < 43; n++) add(-1.68 + n * 0.08, 0.805);
    for (const side of [-1, 1]) for (let n = 0; n < 18; n++) add(side * 1.727, -0.72 + n * 0.082, true);
    mesh.instanceMatrix.needsUpdate = true;
  }, []);
  const column = useMemo(() => {
    const profile = [
      [0.23, 0],
      [0.24, 0.045],
      [0.205, 0.09],
      [0.18, 0.17],
      [0.17, 0.26],
      [0.205, 0.39],
      [0.23, 0.52],
      [0.225, 0.64],
      [0.19, 0.75],
      [0.14, 0.84],
      [0.14, 0.98],
      [0.18, 1.02],
      [0.18, 1.13],
      [0.137, 1.18],
      [0.125, 1.22],
      [0.08, 1.25],
    ];
    return new LatheGeometry(
      profile.map(([r, y]) => new Vector2(r, y)),
      64,
    );
  }, []);
  useEffect(() => () => column.dispose(), [column]);
  const figure = useTexture(mediaUrl('web/bartender-layer.webp'));
  figure.colorSpace = SRGBColorSpace;
  const metal = '#b39870';
  return (
    <group>
      <group scale-x={0.96}>
        <mesh position={[0, 1.33, 0]}>
          <boxGeometry args={[3.45, 2.56, 1.6]} />
          <meshStandardMaterial color="#211b16" />
        </mesh>
        <instancedMesh ref={battens} args={[undefined, undefined, 79]}>
          <boxGeometry args={[0.049, 2.42, 0.041]} />
          <meshStandardMaterial map={oak} roughness={0.61} />
        </instancedMesh>
        <mesh position={[0, 0.07, 0]}>
          <boxGeometry args={[3.5, 0.14, 1.65]} />
          <meshStandardMaterial color="#2b211b" />
        </mesh>
        <mesh position={[0, 2.59, 0]}>
          <boxGeometry args={[3.54, 0.045, 1.67]} />
          <meshStandardMaterial ref={strip} emissive="#ffb65a" emissiveIntensity={2} />
        </mesh>
      </group>
      <pointLight ref={sweep} position={[-1.8, 2.19, 1.35]} color="#ffad51" intensity={0} distance={3} />
      <RoundedBox args={[3.83, 0.18, 1.92]} radius={0.055} smoothness={3} position={[0, 2.71, 0]}>
        <meshStandardMaterial map={grain} roughness={0.42} />
      </RoundedBox>
      <mesh position={[0, 1.335, 0.854]}>
        <boxGeometry args={[2.82, 0.63, 0.065]} />
        <meshStandardMaterial color="#35291b" />
      </mesh>
      <mesh
        position={[0, 1.335, 0.892]}
        onAfterRender={() => {
          if (firstDraw.current) {
            firstDraw.current = false;
            onReady();
          }
        }}
      >
        <planeGeometry args={[2.8, 0.61]} />
        <meshBasicMaterial ref={plaque} map={sign} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 1.8, 1.3, 0]}>
          <mesh>
            <boxGeometry args={[0.045, 0.045, 1.46]} />
            <meshStandardMaterial color={metal} metalness={0.5} />
          </mesh>
          {[-0.7, 0.7].map((z) => (
            <mesh key={z} position={[-side * 0.047, 0, z]}>
              <boxGeometry args={[0.14, 0.044, 0.045]} />
              <meshStandardMaterial color={metal} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[-0.53, 3.75, -0.39]}>
        <planeGeometry args={[1.59, 1.93]} />
        <meshBasicMaterial map={figure} transparent alphaTest={0.03} toneMapped={false} />
      </mesh>
      <group position={[1.25, 2.8, 0]} scale={1.29}>
        <mesh geometry={column}>
          <meshStandardMaterial color="#efdfbd" roughness={0.23} />
        </mesh>
        {[
          [0.02, 0.25, 0.04],
          [0.12, 0.204, 0.035],
          [0.83, 0.15, 0.035],
          [0.92, 0.146, 0.13],
          [1.02, 0.187, 0.045],
          [1.17, 0.158, 0.03],
          [1.28, 0.067, 0.065],
        ].map(([y, r, h]) => (
          <mesh key={y} position={[0, y, 0]}>
            <cylinderGeometry args={[r, r, h, 48]} />
            <meshStandardMaterial color={metal} roughness={0.22} metalness={0.43} />
          </mesh>
        ))}
        <mesh position={[0, 1.34, 0]}>
          <sphereGeometry args={[0.059, 24, 16]} />
          <meshStandardMaterial color={metal} metalness={0.4} />
        </mesh>
        <mesh position={[0, 0.53, 0.233]}>
          <planeGeometry args={[0.252, 0.126]} />
          <meshBasicMaterial map={crest} transparent toneMapped={false} />
        </mesh>
        {[0.14, 0.797, 1.055, 1.15].map((y, i) => (
          <mesh key={y} position={[0, y, 0]}>
            <cylinderGeometry
              args={[[0.193, 0.168, 0.182, 0.163][i], [0.193, 0.168, 0.182, 0.163][i], 0.013, 48]}
            />
            <meshStandardMaterial color="#9d5441" />
          </mesh>
        ))}
        <group position={[-0.15, 0.94, 0.01]}>
          <mesh position={[-0.12, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.043, 0.044, 0.27, 24]} />
            <meshStandardMaterial color="#b5aa91" metalness={0.62} />
          </mesh>
          <mesh position={[-0.26, -0.045, 0.015]} rotation={[0.22, 0, -0.24]}>
            <cylinderGeometry args={[0.036, 0.025, 0.17, 20]} />
            <meshStandardMaterial color={metal} />
          </mesh>
          <mesh position={[-0.23, 0.12, 0]} rotation={[0, 0, -0.04]}>
            <cylinderGeometry args={[0.045, 0.033, 0.22, 24]} />
            <meshStandardMaterial color="#e8ceaa" />
          </mesh>
        </group>
      </group>
      <mesh position={[0.61, 2.809, 0.35]}>
        <boxGeometry args={[0.57, 0.015, 0.34]} />
        <meshStandardMaterial color="#857566" metalness={0.4} />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[0.37 + i * 0.06, 2.819, 0.35]}>
          <boxGeometry args={[0.024, 0.01, 0.28]} />
          <meshStandardMaterial color="#352e28" />
        </mesh>
      ))}
    </group>
  );
}

type SceneProps = {
  active: boolean;
  moving: boolean;
  plaqueVisible: boolean;
  onReady: () => void;
  onLoss: () => void;
};
function Display({ active, moving, plaqueVisible, onReady, onLoss }: SceneProps) {
  const root = useRef<Group>(null);
  const { gl, camera, invalidate, size } = useThree();
  const target = useRef({ x: 0, y: 0 });
  useEffect(() => {
    if (!(camera instanceof OrthographicCamera)) return;
    // In the source photo the 3.83-unit counter spans 468 of the 480 pixels.
    camera.zoom = (size.width / 480) * (468 / 3.83);
    camera.position.set(0, 3.41, 8);
    camera.lookAt(0, 2.41, 0);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, invalidate, size]);
  useEffect(() => {
    const el = gl.domElement;
    const lost = (e: Event) => {
      e.preventDefault();
      onLoss();
    };
    el.addEventListener('webglcontextlost', lost);
    return () => {
      el.removeEventListener('webglcontextlost', lost);
    };
  }, [gl, onLoss]);
  useEffect(() => {
    const area = gl.domElement.closest<HTMLElement>('.stage');
    const reset = () => {
      target.current = { x: 0, y: 0 };
      invalidate();
    };
    reset();
    if (
      !area ||
      !active ||
      !moving ||
      !matchMedia('(hover:hover) and (pointer:fine) and (min-width: 800px)').matches
    )
      return;
    const move = (e: PointerEvent) => {
      const rect = area.getBoundingClientRect();
      target.current = {
        x: ((e.clientX - rect.left) / rect.width - 0.5) * 0.12,
        y: ((e.clientY - rect.top) / rect.height - 0.5) * 0.04,
      };
      invalidate();
    };
    const scroll = () => {
      target.current.y = Math.min(0.025, window.scrollY / 20000);
      invalidate();
    };
    area.addEventListener('pointermove', move);
    area.addEventListener('pointerleave', reset);
    window.addEventListener('scroll', scroll, { passive: true });
    return () => {
      area.removeEventListener('pointermove', move);
      area.removeEventListener('pointerleave', reset);
      window.removeEventListener('scroll', scroll);
    };
  }, [active, moving, gl, invalidate]);
  useFrame((_, delta) => {
    if (!root.current || !active) return;
    const rot = root.current.rotation,
      t = target.current;
    const blend = moving ? 1 - Math.exp(-Math.min(delta, 0.05) * 12) : 1;
    rot.y += (t.x - rot.y) * blend;
    rot.x += (t.y - rot.x) * blend;
    if (Math.abs(rot.y - t.x) + Math.abs(rot.x - t.y) > 0.00025) invalidate();
  });
  return (
    <>
      <hemisphereLight args={['#fff1d9', '#6d4d36', 1.7]} />
      <directionalLight position={[-3, 6, 4]} color="#ffd099" intensity={2.2} />
      <directionalLight position={[4, 4, -1]} color="#f7d8b9" intensity={1.25} />
      <group ref={root} scale={[1, 1.075, 1]}>
        <Cabinet active={active} moving={moving} plaqueVisible={plaqueVisible} onReady={onReady} />
      </group>
    </>
  );
}
export default function BarModel(props: SceneProps) {
  return (
    <Canvas
      frameloop={props.active ? 'demand' : 'never'}
      orthographic
      camera={{ near: 0.1, far: 40 }}
      dpr={[1, 1.5]}
      gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
    >
      <Display {...props} />
    </Canvas>
  );
}
