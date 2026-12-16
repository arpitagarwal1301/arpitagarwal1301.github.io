import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, MeshTransmissionMaterial, RoundedBox } from "@react-three/drei";
import type { MotionValue } from "motion/react";
import * as THREE from "three";
import { person } from "../content";

const LINE = `${person.headline.join(" ")} `;
const FONT = '600 220px "Google Sans Flex Variable"';
const { damp, smoothstep } = THREE.MathUtils;

type Props = { night: MotionValue<number>; reduce: boolean; onReady?: () => void };

/** Paper by day, dusk in the middle, deep navy at night. Drawn in the scene so the glass refracts it. */
function Backdrop({ night }: Pick<Props, "night">) {
  const { camera, viewport } = useThree();
  const v = viewport.getCurrentViewport(camera, [0, 0, -6]);
  const uniforms = useMemo(() => ({ uN: { value: 0 } }), []);
  useFrame(() => {
    uniforms.uN.value = night.get();
  });
  return (
    <mesh position={[0, 0, -6]} scale={[v.width * 1.1, v.height * 1.1, 1]}>
      <planeGeometry />
      <shaderMaterial
        uniforms={uniforms}
        toneMapped={false}
        depthWrite={false}
        vertexShader="varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }"
        fragmentShader={`
          uniform float uN; varying vec2 vUv;
          void main(){
            float a = smoothstep(0.0, 0.5, uN), b = smoothstep(0.5, 1.0, uN);
            vec3 top = mix(mix(vec3(.929,.914,.878), vec3(.224,.259,.361), a), vec3(.027,.039,.071), b);
            vec3 low = mix(mix(vec3(.886,.866,.820), vec3(.788,.553,.424), a), vec3(.075,.106,.176), b);
            vec3 c = mix(low, top, smoothstep(0.0, 1.0, vUv.y));
            float g = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
            gl_FragColor = vec4(c + (g - 0.5) * 0.022, 1.0);
          }`}
      />
    </mesh>
  );
}

/** The headline, painted once into a canvas and scrolled as a seamless marquee behind the glass. */
function Headline({ night, reduce, onReady }: Props) {
  const { camera, viewport, size } = useThree();
  const v = viewport.getCurrentViewport(camera, [0, 0, -2]);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const [tex, setTex] = useState<{ map: THREE.CanvasTexture; aspect: number } | null>(null);

  useEffect(() => {
    let live = true;
    document.fonts.load(FONT).catch(() => []).then(() => {
      if (!live) return;
      const c = document.createElement("canvas");
      const ctx = c.getContext("2d")!;
      ctx.font = FONT;
      const w = Math.ceil(ctx.measureText(LINE).width);
      c.width = w;
      c.height = 260;
      ctx.font = FONT;
      ctx.fillStyle = "#fff";
      ctx.textBaseline = "middle";
      ctx.fillText(LINE, 0, 138);
      const map = new THREE.CanvasTexture(c);
      map.wrapS = THREE.RepeatWrapping;
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 8;
      setTex({ map, aspect: w / 260 });
    });
    return () => {
      live = false;
    };
  }, []);

  const narrow = size.width < 760;
  const h = v.height * (narrow ? 0.15 : 0.3);
  const ink = useMemo(() => new THREE.Color("#151714"), []);
  const cream = useMemo(() => new THREE.Color("#efe8d8"), []);
  const born = useRef(0);

  useFrame((_, dt) => {
    if (!tex || !mat.current) return;
    // Tell the page on the first drawn frame, so the text headline can hand over.
    if (born.current === 0) onReady?.();
    born.current = Math.min(1, born.current + dt / 1.4);
    const lineWidth = h * tex.aspect;
    tex.map.repeat.x = v.width / lineWidth;
    if (!reduce) tex.map.offset.x += (dt * Math.max(0.9, v.width * 0.055)) / lineWidth;
    const hero = 1 - smoothstep(window.scrollY, 0, window.innerHeight * 0.85);
    mat.current.opacity = hero * smoothstep(born.current, 0.1, 0.9);
    mat.current.color.copy(ink).lerp(cream, night.get());
  });

  if (!tex) return null;
  return (
    <mesh position={[0, 0, -2]} scale={[v.width, h, 1]}>
      <planeGeometry />
      <meshBasicMaterial ref={mat} map={tex.map} transparent opacity={0} toneMapped={false} depthWrite={false} />
    </mesh>
  );
}

/** A glass phone that drifts to whichever section is on screen. Its screen lights up at night. */
function Phone({ night, reduce }: Props) {
  // Phones get a cheaper glass: fewer refraction samples at a lower resolution.
  const light = useThree((s) => s.size.width < 760);
  const group = useRef<THREE.Group>(null);
  const screen = useRef<THREE.MeshBasicMaterial>(null);
  const anchors = useRef<HTMLElement[]>([]);
  const goal = useRef(new THREE.Vector3(0, 0, 1));
  const pointer = useRef({ x: 0, y: 0 });
  const born = useRef(0);
  // A soft lamp-like glow behind the glass, brightest in the middle of the screen.
  const glow = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 256;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(64, 118, 4, 64, 128, 128);
    g.addColorStop(0, "rgba(255, 214, 150, 1)");
    g.addColorStop(0.45, "rgba(242, 170, 98, 0.55)");
    g.addColorStop(1, "rgba(242, 170, 98, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 256);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    return map;
  }, []);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      pointer.current = { x: (e.clientX / window.innerWidth) * 2 - 1, y: (e.clientY / window.innerHeight) * 2 - 1 };
    };
    const reset = () => (anchors.current = []);
    window.addEventListener("pointermove", move);
    window.addEventListener("resize", reset);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("resize", reset);
    };
  }, []);

  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    if (!anchors.current.length) anchors.current = Array.from(document.querySelectorAll<HTMLElement>("[data-anchor]"));
    // Each section on screen pulls the phone toward its own spot, weighted by how much of it is visible.
    const vh = window.innerHeight;
    const narrow = window.innerWidth < 760;
    let sx = 0, sy = 0, ss = 0, sw = 0;
    for (const el of anchors.current) {
      const r = el.getBoundingClientRect();
      const w = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0)) / vh;
      if (!w) continue;
      const [x, y, s] = ((narrow && el.dataset.anchorM) || el.dataset.anchor || "0 0 1").split(" ").map(Number);
      sx += x * w;
      sy += y * w;
      ss += s * w;
      sw += w;
    }
    if (sw > 0) goal.current.set(sx / sw, sy / sw, ss / sw);

    const { width, height } = state.viewport;
    const tall = Math.min(height * 0.62, width * 0.9);
    born.current = Math.min(1, born.current + dt / 1.6);
    const grow = 1 - Math.pow(1 - born.current, 3);
    g.position.x = damp(g.position.x, (goal.current.x * width) / 2, 3.2, dt);
    g.position.y = damp(g.position.y, (goal.current.y * height) / 2 - (1 - grow) * height * 0.25, 3.2, dt);
    g.scale.setScalar(damp(g.scale.x, (goal.current.z * tall * grow) / 3.3 + 0.0001, 3.2, dt));

    const t = state.clock.elapsedTime;
    // Turns with time and scroll but never goes edge-on, so it always reads as a phone.
    const spin = reduce ? 0.3 : Math.sin(t * 0.35) * 0.28 + Math.sin(window.scrollY * 0.0011) * 0.55;
    g.rotation.y = damp(g.rotation.y, spin + pointer.current.x * 0.35, 4, dt);
    g.rotation.x = damp(g.rotation.x, 0.06 + pointer.current.y * 0.18, 4, dt);
    g.rotation.z = 0.08;
    if (screen.current) screen.current.opacity = Math.pow(night.get(), 2) * 0.85;
  });

  return (
    <group ref={group} scale={0.0001}>
      <RoundedBox args={[1.6, 3.3, 0.22]} radius={0.21} smoothness={8}>
        <MeshTransmissionMaterial
          samples={light ? 4 : 6}
          resolution={light ? 256 : 512}
          thickness={0.6}
          roughness={0.035}
          ior={1.42}
          chromaticAberration={0.4}
          anisotropy={0.25}
          distortion={0.14}
          distortionScale={0.35}
          temporalDistortion={0.06}
          backside
          backsideThickness={0.3}
          color="#f6f3ec"
        />
      </RoundedBox>
      <mesh>
        <planeGeometry args={[1.38, 3.06]} />
        <meshBasicMaterial ref={screen} map={glow} transparent opacity={0} toneMapped={false} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** Stars come out once the sky has turned. */
function Stars({ night }: Pick<Props, "night">) {
  const { camera, viewport } = useThree();
  const v = viewport.getCurrentViewport(camera, [0, 0, -4]);
  const mat = useRef<THREE.PointsMaterial>(null);
  const geometry = useMemo(() => {
    const pts = new Float32Array(260 * 3);
    for (let i = 0; i < 260; i++) {
      pts[i * 3] = (Math.random() - 0.5) * v.width * 1.05;
      pts[i * 3 + 1] = (Math.random() - 0.5) * v.height * 1.05;
      pts[i * 3 + 2] = -4;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pts, 3));
    return geo;
  }, [v.width, v.height]);
  useFrame(() => {
    if (mat.current) mat.current.opacity = smoothstep(night.get(), 0.62, 1) * 0.85;
  });
  return (
    <points geometry={geometry}>
      <pointsMaterial ref={mat} size={0.035} color="#f6e7c8" transparent opacity={0} depthWrite={false} toneMapped={false} />
    </points>
  );
}

export default function Sky(props: Props) {
  return (
    <Canvas className="dn-canvas" dpr={[1, 2]} flat camera={{ position: [0, 0, 10], fov: 32 }} gl={{ antialias: true }}>
      <Backdrop night={props.night} />
      <Stars night={props.night} />
      <Headline {...props} />
      <Phone {...props} />
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={3} position={[0, 4, 3]} scale={[8, 1.4, 1]} />
        <Lightformer form="rect" intensity={1.6} position={[-5, 0, 2]} rotation-y={Math.PI / 2} scale={[6, 3, 1]} />
        <Lightformer form="rect" intensity={1.2} position={[5, -1, 1]} rotation-y={-Math.PI / 2} scale={[6, 2, 1]} />
      </Environment>
    </Canvas>
  );
}
