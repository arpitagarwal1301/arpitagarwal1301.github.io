import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { dayNight, projects } from "../content";
import { Chevron } from "../components/icons";

const pad = (n: number) => String(n).padStart(2, "0");

/** The night builds as cards on a ring. Scrolling turns the ring; any number of projects fits. */
export default function Ring() {
  const ref = useRef<HTMLElement>(null);
  const n = projects.length;
  const step = Math.min(360 / n, 34);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.6 });
  const [card, setCard] = useState({ w: 440, r: 830 });
  const turn = useTransform(p, (v) => -v * (n - 1) * step);
  const [active, setActive] = useState(0);
  const reduce = useReducedMotion();
  useMotionValueEvent(p, "change", (v) => setActive(Math.min(n - 1, Math.max(0, Math.round(v * (n - 1))))));

  useEffect(() => {
    const fit = () => {
      const w = Math.min(460, window.innerWidth * 0.72);
      setCard({ w, r: (w / 2 / Math.tan((step * Math.PI) / 360)) * 1.12 });
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [step]);

  const go = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (n > 1 ? i / (n - 1) : 0) * (el.offsetHeight - window.innerHeight) + 2, behavior: reduce ? "auto" : "smooth" });
  };
  const project = projects[active];

  return (
    <section id="night" ref={ref} className="dn-night" data-anchor="0 1.8 0.4" style={{ height: `${n * 70 + 60}vh` }}>
      <div className="dn-night__stage">
        <header className="dn-night__head">
          <p className="dn-eyebrow">{dayNight.night.eyebrow}</p>
          <span className="dn-count">
            {pad(active + 1)} / {pad(n)}
          </span>
        </header>

        <div className="dn-ring" style={{ "--w": `${card.w}px` } as React.CSSProperties}>
          <motion.div className="dn-ring__spin" style={{ z: -card.r, rotateY: turn }}>
            {projects.map((pr, i) => (
              <button
                key={pr.id}
                className="dn-card"
                data-on={i === active}
                data-kind={pr.kind}
                style={{ transform: `rotateY(${i * step}deg) translateZ(${card.r}px)` }}
                onClick={() => go(i)}
                aria-label={`Show ${pr.name}`}
              >
                <img src={pr.image} alt="" loading="lazy" />
              </button>
            ))}
          </motion.div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={project.id}
            className="dn-night__info"
            initial={{ opacity: 0, y: 14, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -8, filter: "blur(4px)", transition: { duration: 0.16 } }}
            transition={{ type: "spring", duration: 0.5, bounce: 0 }}
          >
            <h3>{project.name}</h3>
            <p>{project.line}</p>
            <small>
              {project.platform}. Version {project.version}, {project.released}.
            </small>
            <a className="dn-link" href={project.href}>
              See {project.name} <Chevron />
            </a>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
