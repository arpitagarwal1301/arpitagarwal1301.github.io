import { Suspense, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html, useGLTF, useTexture } from "@react-three/drei";
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring, type MotionValue } from "motion/react";
import * as THREE from "three";
import { person, projects, type Project } from "../content";
import { Chevron } from "../components/icons";
import "./journey.css";

/** Distance between cities along the road. One city per project, in list order. */
const GAP = 14;
const LENGTH = GAP * (projects.length + 1);
const BUILDINGS = ["a", "b", "c", "d"].map((k) => `/models/city/building-small-${k}.glb`);
const TREES = ["/models/city/grass-trees.glb", "/models/city/grass-trees-tall.glb"];
const TRUCK = "/models/race/vehicle-truck-yellow.glb";
const PERSON = "/models/char/character.glb";

function rand(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** A ready-made model, scaled to a given size and set on the ground with a matte finish. */
function Model({ url, size, ...props }: { url: string; size: number } & JSX.IntrinsicElements["group"]) {
  const { scene } = useGLTF(url);
  const object = useMemo(() => {
    const copy = scene.clone(true);
    const box = new THREE.Box3().setFromObject(copy);
    const dim = box.getSize(new THREE.Vector3());
    copy.scale.setScalar(size / Math.max(dim.x, dim.y, dim.z));
    const fitted = new THREE.Box3().setFromObject(copy);
    copy.position.set(-(fitted.min.x + fitted.max.x) / 2, -fitted.min.y, -(fitted.min.z + fitted.max.z) / 2);
    copy.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const material = mesh.material as THREE.MeshStandardMaterial;
      material.roughness = 1;
      material.metalness = 0;
    });
    return copy;
  }, [scene, size]);
  return (
    <group {...props}>
      <primitive object={object} />
    </group>
  );
}

function Billboard({ project }: { project: Project }) {
  const map = useTexture(project.image);
  map.colorSpace = THREE.SRGBColorSpace;
  return (
    <group position={[0, 5.5, 0]}>
      <mesh position={[0, 0, -0.08]} castShadow>
        <boxGeometry args={[4.5, 2.9, 0.12]} />
        <meshStandardMaterial color="#1d3b34" roughness={1} />
      </mesh>
      <mesh>
        <planeGeometry args={[4.2, 2.6]} />
        <meshBasicMaterial map={map} toneMapped={false} />
      </mesh>
      {[-1.6, 1.6].map((x) => (
        <mesh key={x} position={[x, -2.2, -0.1]} castShadow>
          <boxGeometry args={[0.12, 1.6, 0.12]} />
          <meshStandardMaterial color="#33453f" roughness={1} />
        </mesh>
      ))}
      <Html position={[0, 1.95, 0]} center={false} zIndexRange={[5, 0]}>
        <div className="sign">{project.name}</div>
      </Html>
    </group>
  );
}

function City({ project, index }: { project: Project; index: number }) {
  const x = GAP * (index + 1);
  const r = useMemo(() => rand(index * 97 + 13), [index]);
  const plots = useMemo(
    () =>
      [-4.6, -2.4, 2.4, 4.6].map((dx, i) => ({
        dx,
        dz: -5.4 - r() * 1.6 - (i % 2) * 1.2,
        size: 2.3 + r() * 0.9,
        url: BUILDINGS[Math.floor(r() * BUILDINGS.length)],
        turn: Math.floor(r() * 4) * (Math.PI / 2),
      })),
    [r],
  );
  return (
    <group position={[x, 0, 0]}>
      {/* The penthouse: the tallest building, with the project on its roof. */}
      <Model url="/models/city/building-small-c.glb" size={4.4} position={[0, 0, -6.2]} />
      <group position={[0, 0, -6.2]}>
        <Billboard project={project} />
      </group>
      {plots.map((p) => (
        <Model key={p.dx} url={p.url} size={p.size} position={[p.dx, 0, p.dz]} rotation={[0, p.turn, 0]} />
      ))}
      <Model url="/models/city/pavement-fountain.glb" size={1.7} position={[2.6, 0, -2.6]} />
      <Model url="/models/city/building-garage.glb" size={2} position={[-3.4, 0, 3.6]} rotation={[0, Math.PI, 0]} />
    </group>
  );
}

function Scenery() {
  const trees = useMemo(() => {
    const r = rand(7);
    return Array.from({ length: Math.round(LENGTH / 1.6) }, (_, i) => {
      const x = -8 + (i / (LENGTH / 1.6)) * (LENGTH + 20) + r() * 1.2;
      const nearCity = Math.abs(((x + GAP / 2) % GAP) - GAP / 2) < 5.4;
      const far = r() < 0.62;
      return { x, z: far ? -(nearCity ? 10.5 : 3.4) - r() * 9 : 2.8 + r() * 2.6, size: 1.5 + r() * 1.3, url: TREES[i % 2], key: i };
    });
  }, []);
  const dashes = useMemo(() => Array.from({ length: Math.ceil((LENGTH + 30) / 1.6) }, (_, i) => -12 + i * 1.6), []);
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[LENGTH / 2, -0.01, 0]} receiveShadow>
        <planeGeometry args={[LENGTH + 240, 240]} />
        <meshStandardMaterial color="#9db388" roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[LENGTH / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[LENGTH + 60, 2.6]} />
        <meshStandardMaterial color="#4b5553" roughness={1} />
      </mesh>
      {dashes.map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.01, 0]}>
          <planeGeometry args={[0.7, 0.09]} />
          <meshBasicMaterial color="#e9e4d2" />
        </mesh>
      ))}
      {trees.map((t) => (
        <Model key={t.key} url={t.url} size={t.size} position={[t.x, 0, t.z]} />
      ))}
    </>
  );
}

/** The car, the camera and the sun all follow the scroll position. */
function Drive({ p, arrived }: { p: MotionValue<number>; arrived: boolean }) {
  const car = useRef<THREE.Group>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const guest = useRef<THREE.Group>(null);
  const out = useRef(0);
  useFrame(({ camera, clock }, dt) => {
    const x = p.get() * LENGTH;
    if (car.current) {
      car.current.position.x = x;
      car.current.position.y = Math.sin(clock.elapsedTime * 9) * 0.012;
    }
    camera.position.set(x - 7.5, 6.2, 11.5);
    camera.lookAt(x + 2.4, 2.1, -3);
    if (sun.current) {
      sun.current.position.set(x + 9, 16, 9);
      sun.current.target.position.set(x, 0, -2);
      sun.current.target.updateMatrixWorld();
    }
    // At the end of the road the driver steps out.
    out.current += ((arrived ? 1 : 0) - out.current) * Math.min(1, dt * 5);
    if (guest.current) {
      guest.current.position.set(LENGTH + 0.4, 0, 1.2 + out.current * 1.3);
      guest.current.scale.setScalar(0.001 + out.current);
    }
  });
  return (
    <>
      <hemisphereLight args={["#fff8ea", "#7f927a", 1.05]} />
      <directionalLight
        ref={sun}
        intensity={1.9}
        color="#fff1d6"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
        shadow-bias={-0.0004}
      />
      <group ref={car}>
        <Model url={TRUCK} size={2.3} rotation={[0, Math.PI / 2, 0]} />
      </group>
      <group ref={guest}>
        <Model url={PERSON} size={1.25} rotation={[0, Math.PI / 5, 0]} />
        {arrived && (
          <Html position={[0.3, 1.5, 0]} zIndexRange={[6, 0]}>
            <div className="bubble">
              Hi, I'm Arpit. I built everything you just drove past.
              <br />
              <a href={`mailto:${person.email}`}>Hire me</a>
            </div>
          </Html>
        )}
      </group>
    </>
  );
}

export default function Journey() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 160, damping: 34, mass: 0.7, restDelta: 0.0004 });
  const [near, setNear] = useState(-1);
  const [arrived, setArrived] = useState(false);
  const [moving, setMoving] = useState(false);

  useMotionValueEvent(p, "change", (v) => {
    const x = v * LENGTH;
    const i = Math.round(x / GAP) - 1;
    setNear(i >= 0 && i < projects.length && Math.abs(x - GAP * (i + 1)) < 4.2 ? i : -1);
    setArrived(v > 0.985);
    setMoving(v > 0.012);
  });
  const project = near >= 0 ? projects[near] : null;

  return (
    <section className="trip" ref={ref} style={{ height: `${(projects.length + 2) * 110}vh` }}>
      <div className="trip__sticky">
        <Canvas shadows dpr={[1, 2]} camera={{ fov: 36, near: 0.5, far: 220 }} gl={{ antialias: true }}>
          <color attach="background" args={["#cfe0dc"]} />
          <fog attach="fog" args={["#cfe0dc", 30, 78]} />
          <Suspense fallback={null}>
            <Scenery />
            {projects.map((pr, i) => (
              <City key={pr.id} project={pr} index={i} />
            ))}
            <Drive p={p} arrived={arrived} />
          </Suspense>
        </Canvas>

        <header className="trip__hud">
          <span className="trip__name">{person.name}</span>
          <a className="pill pill--sm" href={`mailto:${person.email}`}>
            Start a project
          </a>
        </header>

        <AnimatePresence>
          {!moving && (
            <motion.div className="trip__intro" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -24 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}>
              <h1>
                {person.headline.map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </h1>
              <p>Every town on this road is something I built. Scroll to drive.</p>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          {project && (
            <motion.article
              key={project.id}
              className="trip__card"
              initial={{ opacity: 0, y: 26 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 14, transition: { duration: 0.18 } }}
              transition={{ type: "spring", duration: 0.5, bounce: 0 }}
            >
              <h2>{project.name}</h2>
              <p>{project.line}</p>
              <small>
                {project.platform}. Version {project.version}, {project.released}.
              </small>
              <a className="link" href={project.href}>
                See {project.name} <Chevron />
              </a>
            </motion.article>
          )}
        </AnimatePresence>

        <div className="trip__dots" aria-hidden="true">
          {projects.map((pr, i) => (
            <i key={pr.id} data-on={near === i} />
          ))}
          <i data-on={arrived} />
        </div>
      </div>
    </section>
  );
}

[...BUILDINGS, ...TREES, TRUCK, PERSON, "/models/city/pavement-fountain.glb", "/models/city/building-garage.glb"].forEach((url) => useGLTF.preload(url));
