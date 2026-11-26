import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import {
  AnimatePresence,
  MotionConfig,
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
import { dayNight, milestones, person, secrets, services } from "../content";
import { Chevron } from "../components/icons";
import Ring from "./Ring";
import "./daynight.css";

// three.js is the heaviest part of the page, so the words paint first and the sky fades in after.
const Sky = lazy(() => import("./Sky"));

const EASE = [0.19, 1, 0.22, 1] as const;
const MAIL = `mailto:${person.email}?subject=${encodeURIComponent("Project enquiry")}`;

/** If WebGL is missing or the sky fails to load, drop the 3D and keep the page. */
class Optional extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Copies through the Clipboard API, or the older command that in-app browsers still allow. */
async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.cssText = "position:fixed;opacity:0";
    document.body.appendChild(field);
    field.select();
    const ok = document.execCommand("copy");
    field.remove();
    return ok;
  }
}

function Download() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M3 13.5h10" />
    </svg>
  );
}

/**
 * The address itself, always visible. mailto does nothing on devices with no mail app,
 * so the address is a link people can long-press, and the button copies it.
 */
function CopyEmail() {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const addr = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    if (state !== "copied") return;
    const id = setTimeout(() => setState("idle"), 1800);
    return () => clearTimeout(id);
  }, [state]);
  const copy = async () => {
    if (await copyText(person.email)) return setState("copied");
    // Nothing allowed a copy: select the address so a long-press or Ctrl+C finishes the job.
    if (addr.current) window.getSelection()?.selectAllChildren(addr.current);
    setState("manual");
  };
  return (
    <div className="dn-copy">
      <a ref={addr} className="dn-copy__addr" href={MAIL}>
        {person.email}
      </a>
      <button type="button" className="dn-copy__btn" onClick={copy}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={state}
            initial={{ opacity: 0, y: 5, filter: "blur(3px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -5, filter: "blur(3px)" }}
            transition={{ duration: 0.18, ease: EASE }}
          >
            {state === "copied" ? "Copied" : state === "manual" ? "Selected, copy it from here" : "Copy address"}
          </motion.span>
        </AnimatePresence>
      </button>
      <span className="dn-sr" aria-live="polite">
        {state === "copied" ? "Email address copied" : ""}
      </span>
    </div>
  );
}

/** Lines that rise out of a mask as they come into view. */
function Lines({ lines, as: Tag = "h2", className, delay = 0 }: { lines: string[]; as?: "h1" | "h2"; className?: string; delay?: number }) {
  return (
    <motion.div initial="hidden" whileInView="shown" viewport={{ once: true, margin: "-10% 0px" }}>
      <Tag className={className} aria-label={lines.join(" ")}>
        {lines.map((line, i) => (
          <span className="dn-mask" key={line} aria-hidden="true">
            <motion.span
              variants={{ hidden: { y: "105%" }, shown: { y: "0%" } }}
              transition={{ duration: 1.1, ease: EASE, delay: delay + i * 0.08 }}
            >
              {line}
            </motion.span>
          </span>
        ))}
      </Tag>
    </motion.div>
  );
}

function Fade({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-8% 0px" }}
      transition={{ duration: 0.9, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}

/** Day job / Night builds. The knob springs across and stretches with its own speed. */
function Switch({ dark }: { dark: boolean }) {
  const knob = useSpring(dark ? 1 : 0, { stiffness: 300, damping: 22.4, mass: 0.9 });
  useEffect(() => knob.set(dark ? 1 : 0), [dark, knob]);
  const speed = useVelocity(knob);
  const scaleX = useTransform(speed, (v) => 1 + Math.min(0.2, Math.abs(v) / 18));
  const scaleY = useTransform(speed, (v) => 1 - Math.min(0.07, Math.abs(v) / 50));
  const x = useTransform(knob, (v) => `${v * 100}%`);
  const reduce = useReducedMotion();
  const go = () => document.getElementById(dark ? "day" : "night")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  return (
    <motion.button
      className="dn-switch"
      role="switch"
      aria-checked={dark}
      aria-label="Night builds"
      onClick={go}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 1, ease: EASE, delay: 0.9 }}
      whileTap={{ scale: 0.97 }}
    >
      <motion.i className="dn-switch__knob" style={{ x, scaleX, scaleY }} />
      <span data-on={!dark}>Day job</span>
      <span data-on={dark}>Night builds</span>
    </motion.button>
  );
}

function Dusk({ night }: { night: MotionValue<number> }) {
  const color = useTransform(night, [0.15, 0.55], ["#151714", "#efe8d8"]);
  return (
    <section id="dusk" className="dn-dusk" data-anchor="0 0 0.92" data-anchor-m="0 0.05 0.8">
      <motion.div className="dn-dusk__inner" style={{ color }}>
        <Lines lines={dayNight.dusk.title} className="dn-big dn-big--center" />
        <Fade delay={0.25}>
          <p className="dn-lede dn-lede--center">{dayNight.dusk.text}</p>
        </Fade>
      </motion.div>
    </section>
  );
}

/** What a client can hire me for, in the night tone just before contact. */
function Services() {
  return (
    <section id="services" className="dn-services" aria-labelledby="services-title" data-anchor="0 1.8 0.4">
      <div className="dn-wrap">
        <p className="dn-eyebrow">{services.eyebrow}</p>
        <div id="services-title">
          <Lines lines={services.title} className="dn-big" />
        </div>
        <ol className="dn-services__list">
          {services.items.map((item, i) => (
            <motion.li
              key={item.name}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-8% 0px" }}
              transition={{ duration: 0.8, ease: EASE, delay: i * 0.06 }}
            >
              <span className="dn-services__n">{String(i + 1).padStart(2, "0")}</span>
              <h3>{item.name}</h3>
              <p>{item.text}</p>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export default function DayNight() {
  const reduce = useReducedMotion() ?? false;
  const night = useMotionValue(0);
  const [dark, setDark] = useState(false);
  // The real headline is text, so it shows at once and without WebGL. The 3D marquee takes over when it is ready.
  const [skyReady, setSkyReady] = useState(false);
  const { scrollY } = useScroll();

  // The sky turns while the dusk section passes through the screen.
  const measure = () => {
    const dusk = document.getElementById("dusk");
    if (!dusk) return;
    const r = dusk.getBoundingClientRect();
    const h = window.innerHeight;
    const t = Math.min(1, Math.max(0, (h - r.top) / (r.height + h * 0.1)));
    night.set(t * t * (3 - 2 * t));
  };
  useMotionValueEvent(scrollY, "change", measure);
  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  useMotionValueEvent(night, "change", (v) => setDark(v > 0.5));

  return (
    <MotionConfig reducedMotion="user">
    <div className="dn" data-tone={dark ? "night" : "day"}>
      <Optional>
        <Suspense fallback={null}>
          <Sky night={night} reduce={reduce} onReady={() => setSkyReady(true)} />
        </Suspense>
      </Optional>

      <header className="dn-top">
        <a className="dn-top__name" href="#top">
          {person.name}
        </a>
        <nav className="dn-top__nav" aria-label="Sections">
          <a href="#day">Day job</a>
          <a href="#night">Night builds</a>
          <a href="#services">Services</a>
          <a href="#contact">Contact</a>
        </nav>
        <a className="dn-pill dn-pill--sm" href="#contact">
          Start a project
        </a>
      </header>

      <main>
        <section className="dn-hero" data-anchor="0 0 1" data-anchor-m="0 0.02 0.95">
          <motion.h1
            className="dn-hero__title"
            aria-label={person.headline.join(" ")}
            initial={{ opacity: 0, y: 24 }}
            animate={skyReady ? { opacity: 0, y: 0 } : { opacity: 1, y: 0 }}
            transition={{ duration: skyReady ? 0.9 : 1, ease: EASE, delay: skyReady ? 0 : 0.15 }}
          >
            {person.headline.map((line) => (
              <span key={line} aria-hidden="true">
                {line}
              </span>
            ))}
          </motion.h1>
          <motion.div className="dn-hero__foot" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, ease: EASE, delay: 0.6 }}>
            <p className="dn-hero__intro">{person.intro}</p>
            <div className="dn-hero__acts">
              <a className="dn-pill" href="#contact">
                Start a project
              </a>
              <a className="dn-link" href="#night">
                See the night builds <Chevron />
              </a>
            </div>
          </motion.div>
          <motion.span className="dn-hero__hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.4, duration: 1 }}>
            Scroll from day to night
          </motion.span>
        </section>

        <section id="day" className="dn-day" data-anchor="0.5 0 0.78" data-anchor-m="0.55 0.62 0.36">
          <div className="dn-wrap">
            <p className="dn-eyebrow">{dayNight.day.eyebrow}</p>
            <Lines lines={dayNight.day.title} className="dn-big" />
            <Fade delay={0.2}>
              <p className="dn-lede">{dayNight.day.text}</p>
            </Fade>
            <Fade delay={0.3}>
              <ul className="dn-skills">
                {secrets.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </Fade>
            <Fade delay={0.35}>
              <a className="dn-resume" href={person.resume} download>
                <Download /> Download résumé <small>PDF</small>
              </a>
            </Fade>
            <ol className="dn-timeline">
              {milestones.map((m, i) => (
                <motion.li
                  key={m.years}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-6% 0px" }}
                  transition={{ duration: 0.8, ease: EASE, delay: i * 0.05 }}
                >
                  <b>{m.years}</b>
                  <span>{m.text}</span>
                </motion.li>
              ))}
            </ol>
          </div>
        </section>

        <Dusk night={night} />
        <Ring />
        <Services />

        <section id="contact" className="dn-contact" data-anchor="0.68 0 0.6" data-anchor-m="0 1.8 0.3">
          <Fade>
            <p className="dn-avail">
              <i aria-hidden="true" />
              {services.availability}
            </p>
          </Fade>
          <Lines lines={dayNight.contact.title} className="dn-big dn-big--center" />
          <Fade delay={0.2}>
            <p className="dn-lede dn-lede--center">{dayNight.contact.text}</p>
          </Fade>
          <Fade delay={0.3} className="dn-contact__acts">
            <a className="dn-pill dn-pill--lg" href={MAIL}>
              Email me
            </a>
            <CopyEmail />
            <span className="dn-contact__links">
              <a className="dn-link" href={person.linkedin}>
                LinkedIn <Chevron />
              </a>
              <a className="dn-link" href={person.github}>
                GitHub <Chevron />
              </a>
            </span>
          </Fade>
          <p className="dn-foot">© 2026 {person.name}. Built with React, three.js and Motion.</p>
        </section>
      </main>

      <Switch dark={dark} />
    </div>
    </MotionConfig>
  );
}
