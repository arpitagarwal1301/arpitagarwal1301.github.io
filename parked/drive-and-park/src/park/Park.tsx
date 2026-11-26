import { useEffect, useMemo, useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
  type MotionValue,
} from "motion/react";
import { milestones, person, projects, secrets, type Project } from "../content";
import { Chevron } from "../components/icons";
import Fireflies from "./Fireflies";
import ListView from "./ListView";
import { FOCUS, H, SPACING, buildLayout, paintFar, paintFoliage, paintGround, paintNearTree } from "./scene";
import "./park.css";

const F_FAR = 0.3;
const F_CANOPY = 0.62;
const F_NEAR = 1.7;

function useViewport() {
  const read = () => ({ w: window.innerWidth, h: window.innerHeight });
  const [v, setV] = useState(read);
  useEffect(() => {
    const on = () => setV(read());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return v;
}

/** 0 when a lamp is far from the walker, 1 when the walker stands under it. */
function useGlow(cam: MotionValue<number>, x: number, focus: number) {
  return useTransform(cam, (c) => {
    const d = Math.abs(x - c - focus) / 760;
    const t = Math.max(0, 1 - d);
    return t * t * (3 - 2 * t);
  });
}

function Lamp({ x, glow, veil = true }: { x: number; glow: MotionValue<number>; veil?: boolean }) {
  const [lit, setLit] = useState(false);
  useMotionValueEvent(glow, "change", (v) => setLit(v > 0.22));
  const halo = useTransform(glow, [0, 1], [0.12, 1]);
  const dark = useTransform(glow, [0, 1], [1, 0]);
  return (
    <div className="lamp" data-lit={lit} style={{ left: x }}>
      {veil && <motion.div className="lamp__veil" style={{ opacity: dark }} />}
      <motion.div className="lamp__halo" style={{ opacity: halo }} />
      <motion.div className="lamp__pool" style={{ opacity: halo }} />
      <motion.div className="lamp__bulb" style={{ opacity: halo }} />
    </div>
  );
}

function Stop({ project, x, cam, focus, width, offset }: { project: Project; x: number; cam: MotionValue<number>; focus: number; width: number; offset: number }) {
  const glow = useGlow(cam, x, focus);
  const opacity = useTransform(glow, [0.2, 0.75], [0, 1]);
  const y = useTransform(glow, [0.2, 0.9], [18, 0]);
  const pointerEvents = useTransform(glow, (v) => (v > 0.6 ? "auto" : "none"));
  return (
    <>
      <Lamp x={x} glow={glow} />
      <motion.article className="board" style={{ left: x + offset, width, opacity, y, pointerEvents }}>
        <div className="board__shot" data-kind={project.kind}>
          <img src={project.image} alt={`${project.name} screenshot`} loading="lazy" />
        </div>
        <h2>{project.name}</h2>
        <p className="board__line">{project.line}</p>
        <p className="board__meta">
          {project.platform}. Version {project.version}, {project.released}.
        </p>
        <a className="link" href={project.href}>
          See {project.name} <Chevron />
        </a>
      </motion.article>
    </>
  );
}

function Bush({ x, note }: { x: number; note: string }) {
  const [open, setOpen] = useState(false);
  const spring = { type: "spring" as const, duration: 0.6, bounce: 0.18 };
  return (
    <button
      className="bush"
      style={{ left: x }}
      aria-expanded={open}
      aria-label={open ? note : "Something is hidden in this bush"}
      onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}
      onClick={() => setOpen((v) => !v)}
    >
      <motion.span className="bush__note" animate={{ opacity: open ? 1 : 0, y: open ? 0 : 14, scale: open ? 1 : 0.94 }} transition={spring}>
        {note}
      </motion.span>
      {[-52, -30, -10, 10, 30, 52].map((a, i) => (
        <motion.i
          key={a}
          style={{ background: ["#33452d", "#4a5c35", "#5c6e3e", "#526438", "#40522f", "#2f402a"][i] }}
          animate={{ rotate: open ? a * 1.75 : a * 0.55, y: open ? 16 : 0 }}
          transition={spring}
        />
      ))}
    </button>
  );
}

function Walk({ onList }: { onList: () => void }) {
  const { w, h } = useViewport();
  const scale = h / H;
  const view = w / scale;
  const narrow = view < 780;
  const focus = narrow ? 46 : FOCUS;
  const offset = narrow ? 30 : 78;
  const cardWidth = narrow ? Math.min(360, view - focus - offset - 16) : 520;

  const layout = useMemo(() => buildLayout(projects.length), []);
  const ref = useRef<HTMLElement>(null);
  const far = useRef<HTMLCanvasElement>(null);
  const canopy = useRef<HTMLCanvasElement>(null);
  const ground = useRef<HTMLCanvasElement>(null);
  // One close trunk per stop, placed so it frames the left edge when that stop is in focus and never covers the board.
  const nearTrees = useMemo(() => (narrow ? [] : layout.lamps.map((x) => F_NEAR * (x - focus) - 190)), [layout, narrow, focus]);
  const nearRefs = useRef<(HTMLCanvasElement | null)[]>([]);

  const travel = Math.max(1, layout.width - view);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 200, damping: 40, mass: 0.6, restDelta: 0.0004 });
  const cam = useTransform(p, (v) => v * travel);

  // The pointer nudges every layer by its depth, so the scene has parallax even when standing still.
  const pointer = useMotionValue(0);
  const lean = useSpring(pointer, { stiffness: 60, damping: 18 });
  useEffect(() => {
    const move = (e: PointerEvent) => e.pointerType === "mouse" && pointer.set((e.clientX / window.innerWidth - 0.5) * 2);
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, [pointer]);
  const xFar = useTransform([cam, lean], ([c, l]: number[]) => -c * F_FAR - l * 8);
  const xCanopy = useTransform([cam, lean], ([c, l]: number[]) => -c * F_CANOPY - l * 16);
  const xMid = useTransform([cam, lean], ([c, l]: number[]) => -c - l * 26);
  const xNear = useTransform([cam, lean], ([c, l]: number[]) => -c * F_NEAR - l * 48);

  useEffect(() => {
    // Lamps are painted into the canopy where they line up once their stop is in focus.
    const shifted = layout.lamps.map((x) => x * F_CANOPY + focus * (1 - F_CANOPY));
    if (far.current) paintFar(far.current, layout.width * F_FAR + view + 200);
    if (canopy.current) paintFoliage(canopy.current, layout.width * F_CANOPY + view + 200, shifted);
    if (ground.current) paintGround(ground.current, layout, cardWidth);
    nearRefs.current.forEach((c, i) => c && paintNearTree(c, 40 + i * 9));
  }, [layout, view, focus, cardWidth]);

  // The guide light stretches a little with walking speed.
  const speed = useSpring(useVelocity(cam), { stiffness: 120, damping: 24 });
  const stretch = useTransform(speed, (v) => 1 + Math.min(0.5, Math.abs(v) / 2600));
  const copyOpacity = useTransform(p, [0, 0.04], [1, 0]);
  const copyY = useTransform(p, [0, 0.05], [0, -40]);

  const stops = [{ name: "Gate", x: focus }, ...projects.map((pr, i) => ({ name: pr.name, x: layout.lamps[i] })), { name: "Bench", x: layout.end }];
  const [here, setHere] = useState(0);
  useMotionValueEvent(cam, "change", (c) => {
    let best = 0;
    stops.forEach((s, i) => {
      if (Math.abs(s.x - c - focus) < Math.abs(stops[best].x - c - focus)) best = i;
    });
    setHere(best);
  });
  const jump = (x: number) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const target = Math.min(1, Math.max(0, (x - focus) / travel));
    window.scrollTo({ top: top + target * (el.offsetHeight - window.innerHeight), behavior: "smooth" });
  };
  const endGlow = useGlow(cam, layout.end, focus);
  const endOpacity = useTransform(endGlow, [0.3, 0.8], [0, 1]);

  return (
    <section className="walk" ref={ref} style={{ height: `${(projects.length + 2) * 105}vh` }}>
      <div className="walk__sticky">
        <div className="stage" style={{ width: view, height: H, transform: `scale(${scale})` }}>
          <motion.div className="layer" style={{ x: xFar }}>
            <canvas ref={far} />
          </motion.div>
          <motion.div className="layer" style={{ x: xCanopy }}>
            <canvas ref={canopy} />
          </motion.div>

          <motion.div className="layer" style={{ x: xMid, width: layout.width }}>
            <canvas ref={ground} />
            {projects.map((project, i) => (
              <Stop key={project.id} project={project} x={layout.lamps[i]} cam={cam} focus={focus} width={cardWidth} offset={offset} />
            ))}
            <Lamp x={layout.end} glow={endGlow} />
            <motion.div className="finish" style={{ left: layout.end + offset, width: cardWidth, opacity: endOpacity }}>
              <h2>Sit down. Let's talk.</h2>
              <p>Tell me what you want built. I'll tell you how I'd ship it.</p>
              <div className="finish__acts">
                <a className="pill" href={`mailto:${person.email}`}>
                  Start a project
                </a>
                <a className="link" href={person.github}>
                  GitHub <Chevron />
                </a>
              </div>
            </motion.div>

            <div className="fence" />
            {milestones.map((m, i) => (
              <div className="plaque" key={m.years} style={{ left: SPACING * i + 760 }}>
                <b>{m.years}</b>
                <span>{m.text}</span>
              </div>
            ))}
            {secrets.slice(0, projects.length + 1).map((note, i) => (
              <Bush key={note} x={SPACING * i + 1150} note={note} />
            ))}
            <div className="path" />
          </motion.div>

          <motion.div className="layer layer--near" style={{ x: xNear }}>
            {nearTrees.map((x, i) => (
              <canvas key={x} ref={(el) => (nearRefs.current[i] = el)} style={{ left: x }} />
            ))}
          </motion.div>

          <div className="mist" aria-hidden="true" />
          <Fireflies count={narrow ? 18 : 34} />
          <div className="guide" style={{ left: focus - 96 }} aria-hidden="true">
            <motion.i style={{ scaleX: stretch }} />
          </div>
          <div className="vignette" aria-hidden="true" />
        </div>

        <motion.div className="gate" style={{ opacity: copyOpacity, y: copyY }}>
          <h1>
            {person.headline.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </h1>
          <p>{person.intro}</p>
          <div className="gate__acts">
            <a className="pill" href={`mailto:${person.email}`}>
              Start a project
            </a>
            <button className="link" onClick={() => jump(stops[1].x)}>
              Walk through the work <Chevron />
            </button>
          </div>
        </motion.div>

        <header className="hud">
          <a className="hud__name" href="#top">
            {person.name}
          </a>
          <button className="hud__skip" onClick={onList}>
            Skip the walk
          </button>
          <a className="pill pill--sm" href={`mailto:${person.email}`}>
            Start a project
          </a>
        </header>

        <nav className="trail" aria-label="Stops on the walk">
          {stops.map((s, i) => (
            <button key={s.name} aria-current={here === i} onClick={() => jump(s.x)}>
              <i />
              <span>{s.name}</span>
            </button>
          ))}
        </nav>
      </div>
    </section>
  );
}

export default function Park() {
  const reduce = useReducedMotion();
  const [list, setList] = useState(false);
  if (reduce || list) return <ListView onWalk={reduce ? undefined : () => setList(false)} />;
  return <Walk onList={() => setList(true)} />;
}
