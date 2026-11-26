import { useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { person, products, type Product } from "../content";
import { Chevron } from "./icons";
import { useMediaQuery } from "../useMediaQuery";

const EASE = [0.16, 1, 0.3, 1] as const;

/* ── Devices ─────────────────────────────────────────────────────────── */

function Phone({ p }: { p?: MotionValue<number> }) {
  const product = useFade(p, 0.21, 0.25);
  const cart = useFade(p, 0.29, 0.33);
  return (
    <div className="phone">
      <div className="phone__screen">
        <img src="/work/qc-home.webp" alt="QuickCrate home screen with aisles and favourites" />
        <motion.img src="/work/qc-crate.webp" alt="" style={{ opacity: product }} />
        <motion.img src="/work/qc-cart.webp" alt="" style={{ opacity: cart }} />
      </div>
    </div>
  );
}

function Mac({ p }: { p?: MotionValue<number> }) {
  const glass = useFade(p, 0.5, 0.56);
  const one = useMotionValue(1);
  const plaque = useTransform(p ?? one, [0.5, 0.58], [0.94, 1]);
  return (
    <div className="win win--mac">
      <div className="win__bar">
        <span className="lights" aria-hidden="true" />
        <span>Terminal</span>
      </div>
      <div className="desk">
        <div className="term" aria-hidden="true">
          <p>$ agent run "ship 1.9"</p>
          <p>reading 42 files</p>
          <p>editing LockController.swift</p>
          <p className="ok">214 tests passed</p>
          <p>building release</p>
          <p className="ok">notarized</p>
        </div>
        <motion.div className="ward" style={{ opacity: glass }}>
          <motion.div className="ward__plaque" style={{ scale: plaque }}>
            <img src="/work/wardlume-icon.png" alt="" width={44} height={44} />
            <strong>Input locked</strong>
            <span>Touch ID to unlock</span>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}

function Browser({ p }: { p?: MotionValue<number> }) {
  const answer = useFade(p, 0.82, 0.87);
  return (
    <div className="win win--browser">
      <div className="win__bar">
        <span className="lights" aria-hidden="true" />
        <span className="url">youtube.com</span>
      </div>
      <div className="shot">
        <img src="/work/knowit-button.webp" alt="A YouTube results page with a Know it button on a thumbnail" />
        <motion.img src="/work/knowit-answer.webp" alt="" style={{ opacity: answer }} />
      </div>
    </div>
  );
}

// Without a scroll value (the reduced-motion page) every layer shows its final state.
function useFade(p: MotionValue<number> | undefined, from: number, to: number) {
  const one = useMotionValue(1);
  return useTransform(p ?? one, [from, to], [0, 1]);
}

/* ── Captions ────────────────────────────────────────────────────────── */

function Caption({ product }: { product: Product }) {
  return (
    <>
      <h2>{product.name}</h2>
      <p className="cap__line">{product.line}</p>
      <p className="cap__detail">{product.detail}</p>
      <p className="cap__meta">
        {product.platform}. Version {product.version}, {product.released}.
      </p>
      <a className="link" href={product.href}>
        See {product.name} <Chevron />
      </a>
    </>
  );
}

function HeroCopy() {
  return (
    <>
      <h1>
        {person.headline.map((line) => (
          <span key={line}>{line}</span>
        ))}
      </h1>
      <p>{person.intro}</p>
      <div className="hero__acts">
        <a className="pill" href={`mailto:${person.email}`}>
          Start a project
        </a>
        <a className="link" href="#work">
          See the work <Chevron />
        </a>
      </div>
    </>
  );
}

/* ── Reduced motion: the same content as a plain page ────────────────── */

function StaticShowcase() {
  return (
    <>
      <section className="hero-static">
        <div className="hero__copy">
          <HeroCopy />
        </div>
      </section>
      <section id="work" className="rows">
        <article className="row">
          <Phone />
          <div className="cap cap--static">
            <Caption product={products[0]} />
          </div>
        </article>
        <article className="row">
          <Mac />
          <div className="cap cap--static">
            <Caption product={products[1]} />
          </div>
        </article>
        <article className="row">
          <Browser />
          <div className="cap cap--static">
            <Caption product={products[2]} />
          </div>
        </article>
      </section>
    </>
  );
}

/* ── The film ────────────────────────────────────────────────────────── */

const STAGES = [0.27, 0.56, 0.86];

export default function HeroFilm() {
  const reduce = useReducedMotion();
  const narrow = useMediaQuery("(max-width: 820px)");
  const ref = useRef<HTMLElement>(null);
  const [stage, setStage] = useState(-1);

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  // A critically damped spring keeps the scrub smooth without lagging behind the wheel.
  const p = useSpring(scrollYProgress, { stiffness: 220, damping: 40, mass: 0.6, restDelta: 0.0005 });

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    setStage(v < 0.13 ? -1 : v < 0.41 ? 0 : v < 0.7 ? 1 : 2);
  });

  // Where the focused device sits: beside its caption on wide screens, above it on narrow ones.
  const fx = (wide: string) => (narrow ? "0vw" : wide);
  const fy = narrow ? "-17vh" : "0vh";

  const copyOpacity = useTransform(p, [0, 0.08], [1, 0]);
  const copyY = useTransform(p, [0, 0.1], [0, -70]);

  const phoneX = useTransform(p, [0, 0.16], ["0vw", fx("13vw")]);
  const phoneY = useTransform(p, [0, 0.16, 0.36, 0.44], ["-17vh", fy, fy, narrow ? "-27vh" : "-10vh"]);
  const phoneScale = useTransform(p, [0, 0.16, 0.36, 0.44], [0.66, narrow ? 0.8 : 1, narrow ? 0.8 : 1, 0.92]);
  const phoneOpacity = useTransform(p, [0.36, 0.43], [1, 0]);

  const macX = useTransform(p, [0, 0.12, 0.38, 0.48], [narrow ? "-34vw" : "-24vw", "-44vw", fx("-30vw"), fx("-19vw")]);
  const macY = useTransform(p, [0, 0.38, 0.48, 0.64, 0.72], ["-19vh", "6vh", fy, fy, narrow ? "-27vh" : "-10vh"]);
  const macScale = useTransform(p, [0, 0.12, 0.38, 0.48, 0.64, 0.72], [0.6, 0.54, 0.9, 1, 1, 0.94]);
  const macRotate = useTransform(p, [0, 0.12, 0.38, 0.48], [14, 20, 8, 0]);
  const macOpacity = useTransform(p, [0, 0.11, 0.39, 0.47, 0.64, 0.71], [1, 0, 0, 1, 1, 0]);

  const webX = useTransform(p, [0, 0.12, 0.66, 0.76], [narrow ? "34vw" : "25vw", "44vw", fx("28vw"), fx("17vw")]);
  const webY = useTransform(p, [0, 0.66, 0.76], ["-18vh", "6vh", fy]);
  const webScale = useTransform(p, [0, 0.12, 0.66, 0.76], [0.56, 0.5, 0.9, 1]);
  const webRotate = useTransform(p, [0, 0.12, 0.66, 0.76], [-14, -20, -8, 0]);
  const webOpacity = useTransform(p, [0, 0.11, 0.67, 0.75], [1, 0, 0, 1]);

  const cap1 = useCaption(p, 0.15, 0.21, 0.34, 0.4);
  const cap2 = useCaption(p, 0.45, 0.51, 0.62, 0.68);
  const cap3 = useCaption(p, 0.73, 0.79, 2, 3);

  if (reduce) return <StaticShowcase />;

  const jump = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + STAGES[i] * (el.offsetHeight - window.innerHeight), behavior: "smooth" });
  };

  // One entrance for the whole lineup: back row first, the phone lands last. No bounce: nothing was thrown.
  const rise = (delay: number) => ({
    initial: { opacity: 0, y: 70, scale: 0.96 },
    animate: { opacity: 1, y: 0, scale: 1 },
    transition: { type: "spring" as const, duration: 1.1, bounce: 0, delay },
  });

  return (
    <section className="film" id="work" ref={ref}>
      <div className="film__sticky">
        <div className="film__glow" aria-hidden="true" />

        <div className="film__stage">
          <motion.div className="dev" style={{ x: macX, y: macY, scale: macScale, rotateY: macRotate, opacity: macOpacity }}>
            <motion.div {...rise(0.1)}>
              <Mac p={p} />
            </motion.div>
          </motion.div>
          <motion.div className="dev" style={{ x: webX, y: webY, scale: webScale, rotateY: webRotate, opacity: webOpacity }}>
            <motion.div {...rise(0.18)}>
              <Browser p={p} />
            </motion.div>
          </motion.div>
          <motion.div className="dev" style={{ x: phoneX, y: phoneY, scale: phoneScale, opacity: phoneOpacity }}>
            <motion.div {...rise(0.3)}>
              <Phone p={p} />
            </motion.div>
          </motion.div>
        </div>

        <motion.div className="hero__copy" style={{ opacity: copyOpacity, y: copyY }}>
          <motion.div
            initial="hidden"
            animate="shown"
            variants={{ shown: { transition: { staggerChildren: 0.07, delayChildren: 0.55 } } }}
          >
            <h1>
              {person.headline.map((line) => (
                <motion.span key={line} variants={LINE}>
                  {line}
                </motion.span>
              ))}
            </h1>
            <motion.p variants={LINE}>{person.intro}</motion.p>
            <motion.div className="hero__acts" variants={LINE}>
              <a className="pill" href={`mailto:${person.email}`}>
                Start a project
              </a>
              <button className="link" onClick={() => jump(0)}>
                See the work <Chevron />
              </button>
            </motion.div>
          </motion.div>
        </motion.div>

        <motion.div className="cap cap--left" style={cap1} aria-hidden={stage !== 0}>
          <Caption product={products[0]} />
        </motion.div>
        <motion.div className="cap cap--right" style={cap2} aria-hidden={stage !== 1}>
          <Caption product={products[1]} />
        </motion.div>
        <motion.div className="cap cap--left" style={cap3} aria-hidden={stage !== 2}>
          <Caption product={products[2]} />
        </motion.div>

        <nav className="dots" aria-label="Products" data-on={stage >= 0}>
          {products.map((product, i) => (
            <button key={product.id} aria-current={stage === i} onClick={() => jump(i)}>
              <span>{product.name}</span>
            </button>
          ))}
        </nav>
      </div>
    </section>
  );
}

const LINE = {
  hidden: { opacity: 0, y: 26, filter: "blur(10px)" },
  shown: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.9, ease: EASE } },
};

function useCaption(p: MotionValue<number>, a: number, b: number, c: number, d: number) {
  const opacity = useTransform(p, [a, b, c, d], [0, 1, 1, 0]);
  const y = useTransform(p, [a, b, c, d], [28, 0, 0, -28]);
  const pointerEvents = useTransform(opacity, (v) => (v > 0.6 ? "auto" : "none"));
  return { opacity, y, pointerEvents };
}
