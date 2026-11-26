import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { person, statement } from "../content";
import { Chevron } from "./icons";

function Word({ word, p, from, to }: { word: string; p: MotionValue<number>; from: number; to: number }) {
  const opacity = useTransform(p, [from, to], [0.16, 1]);
  return <motion.span style={{ opacity }}>{word} </motion.span>;
}

export default function Statement() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.8", "end 0.55"] });
  const words = statement.split(" ");

  return (
    <section className="say" id="about" ref={ref}>
      <p className="say__text">
        {reduce
          ? statement
          : words.map((word, i) => (
              <Word key={i} word={word} p={scrollYProgress} from={i / words.length} to={(i + 2) / words.length} />
            ))}
      </p>
      <div className="say__acts">
        <a className="pill pill--lg" href={`mailto:${person.email}`}>
          Start a project
        </a>
        <a className="link" href={person.github}>
          All projects on GitHub <Chevron />
        </a>
      </div>
    </section>
  );
}
